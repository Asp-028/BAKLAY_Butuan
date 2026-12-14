import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type {
  Review,
  SubmitReviewPayload
} from '~/types/review'
import type { Booking as BookingRecord } from '~/types/booking'
import { useReviewService } from '~/services/review.service'
import { useDestinationService } from '~/services/destination.service'
import { useBookingService } from '~/services/booking.service'
import { useAuthStore } from '~/stores/auth'

const commonReviewWords = new Set([
  'a',
  'and',
  'ang',
  'at',
  'ay',
  'in',
  'is',
  'it',
  'ka',
  'ko',
  'na',
  'ng',
  'ni',
  'of',
  'sa',
  'si',
  'that',
  'the',
  'this',
  'to'
])

function validateReviewComment(comment: string) {
  const characterCount = Array.from(comment).length

  if (characterCount < 10) {
    throw new Error(
      'Review comment must be at least 10 characters.'
    )
  }

  if (characterCount > 1000) {
    throw new Error(
      'Review comment must be 1000 characters or fewer.'
    )
  }

  if (!/\p{L}/u.test(comment)) {
    throw new Error(
      'Review comment must contain at least one letter.'
    )
  }

  const characters = Array.from(comment)
  let repeatedCharacterCount = 1

  for (let index = 1; index < characters.length; index++) {
    if (
      characters[index] === characters[index - 1]
    ) {
      repeatedCharacterCount++

      if (
        repeatedCharacterCount >= 8 &&
        /[\p{L}\p{N}]/u.test(characters[index])
      ) {
        throw new Error(
          'Review comment contains excessive repeated characters.'
        )
      }
    } else {
      repeatedCharacterCount = 1
    }
  }

  const words =
    comment.match(
      /[\p{L}\p{N}]+(?:['’\-][\p{L}\p{N}]+)*/gu
    ) ?? []
  const wordCounts = new Map<string, number>()
  const meaningfulWordCounts =
    new Map<string, number>()
  let consecutiveRepeatedWordCount = 0
  let previousWord = ''

  for (const word of words) {
    const normalized = word.toLocaleLowerCase()
    const count = (wordCounts.get(normalized) ?? 0) + 1
    wordCounts.set(normalized, count)

    if (commonReviewWords.has(normalized)) {
      previousWord = ''
      consecutiveRepeatedWordCount = 0
      continue
    }

    const meaningfulCount =
      (meaningfulWordCounts.get(normalized) ?? 0) + 1
    meaningfulWordCounts.set(
      normalized,
      meaningfulCount
    )

    if (normalized === previousWord) {
      consecutiveRepeatedWordCount++
    } else {
      consecutiveRepeatedWordCount = 1
      previousWord = normalized
    }

    if (consecutiveRepeatedWordCount >= 4) {
      throw new Error(
        'Review comment contains excessive repeated words.'
      )
    }
  }

  if (
    words.length >= 6 &&
    [...meaningfulWordCounts.values()].some(
      count => count / words.length >= 0.8
    )
  ) {
    throw new Error(
      'Review comment contains excessive repeated words.'
    )
  }
}

export const useReviewStore = defineStore('review', () => {
  const service = useReviewService()
  const destinationService = useDestinationService()
  const bookingService = useBookingService()
  const authStore = useAuthStore()

  const reviews = ref<Review[]>([])
  const selectedReview = ref<Review | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let activeDestinationId: string | null = null
  let collectionRequestVersion = 0
  let selectedRequestVersion = 0
  let submissionRequestVersion = 0
  let submissionInProgress = false
  let pendingRetrievalCount = 0

  function beginRetrieval() {
    pendingRetrievalCount++
    loading.value = true
    error.value = null
  }

  function finishRetrieval() {
    pendingRetrievalCount = Math.max(
      0,
      pendingRetrievalCount - 1
    )
    loading.value =
      pendingRetrievalCount > 0 || submissionInProgress
  }

  function getErrorStatus(error: unknown) {
    if (!error || typeof error !== 'object') {
      return null
    }

    const candidate = error as {
      statusCode?: unknown
      status?: unknown
      response?: {
        status?: unknown
      }
    }

    if (typeof candidate.statusCode === 'number') {
      return candidate.statusCode
    }

    if (typeof candidate.status === 'number') {
      return candidate.status
    }

    if (
      candidate.response &&
      typeof candidate.response.status === 'number'
    ) {
      return candidate.response.status
    }

    return null
  }

  function getSubmissionErrorMessage(error: unknown) {
    if (getErrorStatus(error) === 404) {
      return 'Destination not found.'
    }

    if (
      error instanceof Error &&
      error.message === 'A valid destination ID is required.'
    ) {
      return error.message
    }

    if (
      error instanceof Error &&
      (
        error.message ===
          'Unable to verify review eligibility.' ||
        error.message ===
          'Unable to verify existing reviews.'
      )
    ) {
      return error.message
    }

    return 'Failed to submit review.'
  }

  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.name,
      () => authStore.currentUser?.role
    ],
    () => {
      submissionRequestVersion++

      if (submissionInProgress) {
        submissionInProgress = false
        loading.value = pendingRetrievalCount > 0
      }
    },
    { flush: 'sync' }
  )

  async function fetchReviews() {
    if (submissionInProgress) return

    const requestVersion = ++collectionRequestVersion
    activeDestinationId = null
    beginRetrieval()

    try {
      const fetchedReviews = await service.getReviews()

      if (requestVersion === collectionRequestVersion) {
        reviews.value = fetchedReviews
      }
    } catch {
      if (requestVersion === collectionRequestVersion) {
        reviews.value = []
        error.value = 'Failed to load reviews.'
      }
    } finally {
      finishRetrieval()
    }
  }

  async function fetchReviewById(id: string) {
    if (submissionInProgress) return

    const requestVersion = ++selectedRequestVersion
    beginRetrieval()
    selectedReview.value = null

    try {
      const fetchedReview = await service.getReviewById(id)

      if (requestVersion === selectedRequestVersion) {
        selectedReview.value = fetchedReview
      }
    } catch {
      if (requestVersion === selectedRequestVersion) {
        error.value = 'Failed to load review details.'
      }
    } finally {
      finishRetrieval()
    }
  }

  async function fetchReviewsByDestinationId(
    destinationId: string
  ) {
    if (submissionInProgress) return

    const requestVersion = ++collectionRequestVersion
    let normalizedDestinationId = ''

    try {
      normalizedDestinationId =
        typeof destinationId === 'string'
          ? destinationId.trim()
          : ''

      if (
        !normalizedDestinationId ||
        normalizedDestinationId === '.' ||
        normalizedDestinationId === '..'
      ) {
        error.value = 'A valid destination ID is required.'
        return
      }
    } catch {
      error.value = 'A valid destination ID is required.'
      return
    }

    activeDestinationId = normalizedDestinationId
    beginRetrieval()
    reviews.value = []

    try {
      const fetchedReviews =
        await service.getReviewsByDestinationId(
          normalizedDestinationId
        )

      if (requestVersion === collectionRequestVersion) {
        reviews.value = fetchedReviews
      }
    } catch {
      if (requestVersion === collectionRequestVersion) {
        error.value =
          'Failed to load destination reviews.'
      }
    } finally {
      finishRetrieval()
    }
  }

  async function createReview(
    payload: SubmitReviewPayload
  ): Promise<Review | null> {
    if (submissionInProgress || loading.value) return null

    const submittingUserId = authStore.currentUser?.id
    const submittingUserName = authStore.currentUser?.name

    if (!submittingUserId || !submittingUserName) {
      error.value = 'Please log in to submit a review.'
      return null
    }

    if (!authStore.isClient) {
      error.value =
        'Only client accounts can submit reviews.'
      return null
    }

    const destinationId =
      typeof payload.destinationId === 'string'
        ? payload.destinationId.trim()
        : ''
    const rating = payload.rating
    const comment =
      typeof payload.comment === 'string'
        ? payload.comment.trim()
        : ''

    if (!destinationId) {
      error.value = 'A destination ID is required.'
      return null
    }

    if (
      typeof rating !== 'number' ||
      !Number.isInteger(rating) ||
      rating < 1 ||
      rating > 5
    ) {
      error.value =
        'Rating must be an integer from 1 to 5.'
      return null
    }

    if (!comment) {
      error.value = 'A review comment is required.'
      return null
    }

    try {
      validateReviewComment(comment)
    } catch (validationError) {
      error.value =
        validationError instanceof Error
          ? validationError.message
          : 'Invalid review comment.'
      return null
    }

    const requestVersion = ++submissionRequestVersion
    submissionInProgress = true
    loading.value = true
    error.value = null

    try {
      const destination =
        await destinationService.getDestinationById(
          destinationId
        )

      if (
        typeof destination.isBookable !== 'boolean'
      ) {
        error.value =
          'Unable to verify destination booking eligibility.'
        return null
      }

      if (
        requestVersion !== submissionRequestVersion ||
        authStore.currentUser?.id !== submittingUserId ||
        authStore.currentUser?.name !==
          submittingUserName ||
        !authStore.isAuthenticated ||
        !authStore.isClient
      ) {
        return null
      }

      let verifiedBooking = false
      let bookingId: string | undefined

      if (destination.isBookable) {
        let bookings: BookingRecord[]

        try {
          bookings =
            await bookingService.getBookingsByClientId(
              submittingUserId
            )
        } catch {
          throw new Error(
            'Unable to verify review eligibility.'
          )
        }

        if (
          requestVersion !== submissionRequestVersion ||
          authStore.currentUser?.id !== submittingUserId ||
          authStore.currentUser?.name !==
            submittingUserName ||
          !authStore.isAuthenticated ||
          !authStore.isClient
        ) {
          return null
        }

        const qualifyingBookings = bookings
          .filter(
            booking =>
              booking.clientId === submittingUserId &&
              booking.destinationId === destinationId &&
              booking.status === 'completed'
          )
          .sort((left, right) =>
            left.id.localeCompare(right.id)
          )

        if (qualifyingBookings.length === 0) {
          error.value =
            'A completed booking is required to review this destination.'
          return null
        }

        verifiedBooking = true
        bookingId = qualifyingBookings[0].id
      }

      let persistedReviews: Review[]

      try {
        persistedReviews =
          await service.getReviewsByDestinationId(
            destinationId
          )
      } catch {
        throw new Error(
          'Unable to verify existing reviews.'
        )
      }

      if (
        requestVersion !== submissionRequestVersion ||
        authStore.currentUser?.id !== submittingUserId ||
        authStore.currentUser?.name !==
          submittingUserName ||
        !authStore.isAuthenticated ||
        !authStore.isClient
      ) {
        return null
      }

      const duplicateReview =
        persistedReviews.some(
          review =>
            review.userId === submittingUserId &&
            review.destinationId === destinationId
        )

      if (duplicateReview) {
        error.value =
          'You have already reviewed this destination.'
        return null
      }

      if (
        requestVersion !== submissionRequestVersion ||
        authStore.currentUser?.id !== submittingUserId ||
        authStore.currentUser?.name !==
          submittingUserName ||
        !authStore.isAuthenticated ||
        !authStore.isClient
      ) {
        return null
      }

      const review = await service.createReview({
        destinationId,
        userId: submittingUserId,
        userName: submittingUserName,
        rating,
        comment,
        verifiedBooking,
        bookingId
      })

      if (
        requestVersion !== submissionRequestVersion ||
        authStore.currentUser?.id !== submittingUserId ||
        authStore.currentUser?.name !==
          submittingUserName ||
        !authStore.isAuthenticated ||
        !authStore.isClient
      ) {
        return null
      }

      if (
        activeDestinationId === null ||
        activeDestinationId === review.destinationId
      ) {
        const existingReview = reviews.value.find(
          currentReview => currentReview.id === review.id
        )

        if (!existingReview) {
          reviews.value.push(review)
        }
      }

      return review
    } catch (submissionError) {
      if (requestVersion !== submissionRequestVersion) {
        return null
      }

      error.value =
        getSubmissionErrorMessage(submissionError)
      return null
    } finally {
      if (requestVersion === submissionRequestVersion) {
        submissionInProgress = false
        loading.value = pendingRetrievalCount > 0
      }
    }
  }

  return {
    reviews,
    selectedReview,
    loading,
    error,
    fetchReviews,
    fetchReviewById,
    fetchReviewsByDestinationId,
    createReview
  }
})
