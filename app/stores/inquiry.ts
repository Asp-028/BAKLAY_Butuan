import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type {
  Inquiry,
  RespondInquiryPayload,
  SubmitInquiryPayload
} from '~/types/inquiry'
import { useInquiryService } from '~/services/inquiry.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthService } from '~/services/auth.service'
import { useAuthStore } from '~/stores/auth'

interface NormalizedInquiryPayload {
  destinationId: string
  subject: string
  message: string
}

function validateText(
  value: unknown,
  label: 'Subject' | 'Message' | 'Response',
  minimum: number,
  maximum: number
) {
  const normalized =
    typeof value === 'string' ? value.trim() : ''
  const characterCount = Array.from(normalized).length

  if (
    characterCount < minimum ||
    characterCount > maximum
  ) {
    throw new Error(
      `${label} must contain ${minimum}-${maximum} characters.`
    )
  }

  if (!/\p{L}/u.test(normalized)) {
    throw new Error(
      `${label} must contain at least one letter.`
    )
  }

  return normalized
}

function normalizeDestinationId(value: unknown) {
  const normalized =
    typeof value === 'string' ? value.trim() : ''

  if (
    !normalized ||
    normalized === '.' ||
    normalized === '..'
  ) {
    throw new Error(
      'A valid destination ID is required.'
    )
  }

  return normalized
}

function validateEstablishmentOwnershipId(
  value: unknown
) {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value !== value.trim() ||
    value === '.' ||
    value === '..'
  ) {
    throw new Error(
      'Destination has invalid establishment ownership.'
    )
  }

  return value
}

function normalizeInquiryPayload(
  payload: SubmitInquiryPayload
) {
  const rawPayload =
    payload as unknown as Record<string, unknown>
  const destinationId =
    normalizeDestinationId(rawPayload.destinationId)

  return {
    destinationId,
    subject: validateText(
      rawPayload.subject,
      'Subject',
      5,
      100
    ),
    message: validateText(
      rawPayload.message,
      'Message',
      10,
      1000
    )
  }
}

function normalizeResponsePayload(
  payload: RespondInquiryPayload
) {
  const rawPayload =
    payload as unknown as Record<string, unknown>

  return validateText(
    rawPayload.response,
    'Response',
    10,
    1000
  )
}

export const useInquiryStore = defineStore('inquiry', () => {
  const service = useInquiryService()
  const destinationService = useDestinationService()
  const authService = useAuthService()
  const authStore = useAuthStore()

  const inquiries = ref<Inquiry[]>([])
  const selectedInquiry = ref<Inquiry | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let collectionRequestVersion = 0
  let selectedRequestVersion = 0
  let mutationRequestVersion = 0
  let mutationInProgress = false
  let pendingRequestCount = 0

  function beginRequest() {
    pendingRequestCount++
    loading.value = true
    error.value = null
  }

  function finishRequest() {
    pendingRequestCount = Math.max(
      0,
      pendingRequestCount - 1
    )
    loading.value =
      pendingRequestCount > 0 ||
      mutationInProgress
  }

  function isCurrentCollection(
    version: number,
    userId: string,
    role: 'client' | 'establishment'
  ) {
    return (
      authStore.isAuthenticated &&
      version === collectionRequestVersion &&
      authStore.currentUser?.id === userId &&
      authStore.currentUser?.role === role
    )
  }

  function isCurrentSelected(
    version: number,
    userId: string,
    role: 'client' | 'establishment'
  ) {
    return (
      authStore.isAuthenticated &&
      version === selectedRequestVersion &&
      authStore.currentUser?.id === userId &&
      authStore.currentUser?.role === role
    )
  }

  function isCurrentMutation(
    version: number,
    userId: string,
    role: 'client' | 'establishment'
  ) {
    return (
      authStore.isAuthenticated &&
      version === mutationRequestVersion &&
      authStore.currentUser?.id === userId &&
      authStore.currentUser?.role === role
    )
  }

  function replaceInquiry(updatedInquiry: Inquiry) {
    const index = inquiries.value.findIndex(
      inquiry => inquiry.id === updatedInquiry.id
    )

    if (index >= 0) {
      inquiries.value[index] = updatedInquiry
    } else {
      inquiries.value.push(updatedInquiry)
    }

    if (
      selectedInquiry.value?.id ===
      updatedInquiry.id
    ) {
      selectedInquiry.value = updatedInquiry
    }
  }

  function evictInquiry(inquiryId: string) {
    inquiries.value = inquiries.value.filter(
      inquiry => inquiry.id !== inquiryId
    )

    if (
      selectedInquiry.value?.id === inquiryId
    ) {
      selectedInquiry.value = null
    }
  }

  function reconcileSelectedInquiry(
    authorizedInquiries: Inquiry[]
  ) {
    const selectedId = selectedInquiry.value?.id

    if (!selectedId) {
      return
    }

    selectedInquiry.value =
      authorizedInquiries.find(
        inquiry => inquiry.id === selectedId
      ) ?? null
  }

  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role
    ],
    () => {
      collectionRequestVersion++
      selectedRequestVersion++
      mutationRequestVersion++
      mutationInProgress = false
      inquiries.value = []
      selectedInquiry.value = null
      error.value = null
      loading.value = pendingRequestCount > 0
    },
    { flush: 'sync' }
  )

  async function fetchMyInquiries() {
    if (loading.value) return

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to view inquiries.'
      inquiries.value = []
      selectedInquiry.value = null
      return
    }

    const version = ++collectionRequestVersion
    beginRequest()

    try {
      const fetchedInquiries =
        await service.getInquiriesByClientId(userId)

      if (
        isCurrentCollection(
          version,
          userId,
          'client'
        )
      ) {
        inquiries.value = fetchedInquiries
        reconcileSelectedInquiry(
          fetchedInquiries
        )
      }
    } catch {
      if (
        isCurrentCollection(
          version,
          userId,
          'client'
        )
      ) {
        inquiries.value = []
        selectedInquiry.value = null
        error.value = 'Failed to load inquiries.'
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchEstablishmentInquiries() {
    if (loading.value) return

    const userId = authStore.currentUser?.id

    if (!authStore.isEstablishment || !userId) {
      error.value =
        'Please log in as an establishment to view inquiries.'
      inquiries.value = []
      selectedInquiry.value = null
      return
    }

    const version = ++collectionRequestVersion
    beginRequest()

    try {
      const destinations =
        await destinationService.getDestinations()

      if (
        !isCurrentCollection(
          version,
          userId,
          'establishment'
        )
      ) {
        return
      }

      const ownedDestinationIds: string[] = []

      for (const destination of destinations) {
        if (destination.establishmentId === null) {
          continue
        }

        try {
          const establishmentId =
            validateEstablishmentOwnershipId(
              destination.establishmentId
            )

          if (establishmentId === userId) {
            ownedDestinationIds.push(
              destination.id
            )
          }
        } catch {
          throw new Error(
            'Unable to verify destination ownership.'
          )
        }
      }

      const fetchedInquiries =
        await service.getInquiriesByEstablishmentId(
          userId
        )

      if (
        isCurrentCollection(
          version,
          userId,
          'establishment'
        )
      ) {
        inquiries.value = fetchedInquiries.filter(
          inquiry =>
            inquiry.establishmentId === userId &&
            ownedDestinationIds.includes(
              inquiry.destinationId
            )
        )
        reconcileSelectedInquiry(
          inquiries.value
        )
      }
    } catch {
      if (
        isCurrentCollection(
          version,
          userId,
          'establishment'
        )
      ) {
        inquiries.value = []
        selectedInquiry.value = null
        error.value =
          'Failed to load establishment inquiries.'
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchInquiryById(id: string) {
    if (loading.value) return

    const userId = authStore.currentUser?.id
    const role = authStore.currentUser?.role

    if (
      !authStore.isAuthenticated ||
      !userId ||
      (role !== 'client' &&
        role !== 'establishment')
    ) {
      error.value =
        'Please log in to view inquiry details.'
      selectedInquiry.value = null
      return
    }

    const version = ++selectedRequestVersion
    beginRequest()
    selectedInquiry.value = null

    try {
      const inquiry =
        await service.getInquiryById(id)

      if (
        !isCurrentSelected(
          version,
          userId,
          role
        )
      ) {
        return
      }

      if (role === 'client') {
        if (inquiry.clientId !== userId) {
          evictInquiry(inquiry.id)
          error.value =
            'You can only view your own inquiries.'
          return
        }

        selectedInquiry.value = inquiry
        return
      }

      if (inquiry.establishmentId !== userId) {
        evictInquiry(inquiry.id)
        error.value =
          'You cannot view this inquiry.'
        return
      }

      let destination

      try {
        destination =
          await destinationService.getDestinationById(
            inquiry.destinationId
          )
      } catch {
        if (
          isCurrentSelected(
            version,
            userId,
            role
          )
        ) {
          evictInquiry(inquiry.id)
          error.value =
            'Unable to verify inquiry ownership.'
        }
        return
      }

      if (
        !isCurrentSelected(
          version,
          userId,
          role
        )
      ) {
        return
      }

      try {
        const destinationEstablishmentId =
          validateEstablishmentOwnershipId(
            destination.establishmentId
          )

        if (
          destinationEstablishmentId !== userId ||
          inquiry.establishmentId !== userId
        ) {
          evictInquiry(inquiry.id)
          error.value =
            'Inquiry ownership is no longer valid.'
          return
        }
      } catch {
        evictInquiry(inquiry.id)
        error.value =
          'Inquiry ownership is no longer valid.'
        return
      }

      selectedInquiry.value = inquiry
    } catch {
      if (
        isCurrentSelected(
          version,
          userId,
          role
        )
      ) {
        selectedInquiry.value = null
        error.value =
          'Failed to load inquiry details.'
      }
    } finally {
      finishRequest()
    }
  }

  async function createInquiry(
    payload: SubmitInquiryPayload
  ): Promise<Inquiry | null> {
    if (mutationInProgress || loading.value) {
      return null
    }

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to create an inquiry.'
      return null
    }

    let normalizedPayload: NormalizedInquiryPayload

    try {
      normalizedPayload =
        normalizeInquiryPayload(payload)
    } catch (validationError) {
      error.value =
        validationError instanceof Error
          ? validationError.message
          : 'Invalid inquiry details.'
      return null
    }

    const version = ++mutationRequestVersion
    mutationInProgress = true
    beginRequest()

    try {
      const destination =
        await destinationService.getDestinationById(
          normalizedPayload.destinationId
        )

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return null
      }

      let establishmentId: string

      try {
        establishmentId =
          validateEstablishmentOwnershipId(
            destination.establishmentId
          )
      } catch {
        error.value =
          'Destination has invalid establishment ownership.'
        return null
      }

      const users = await authService.getUsers()

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return null
      }

      const establishment = users.find(
        user =>
          user.id === establishmentId &&
          user.role === 'establishment'
      )

      if (!establishment) {
        error.value =
          'The destination has no valid establishment account.'
        return null
      }

      const timestamp = new Date().toISOString()
      const createdInquiry =
        await service.createInquiry({
          ...normalizedPayload,
          clientId: userId,
          establishmentId,
          status: 'pending',
          createdAt: timestamp,
          updatedAt: timestamp
        })

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return null
      }

      replaceInquiry(createdInquiry)
      return createdInquiry
    } catch {
      if (
        isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        error.value = 'Failed to create inquiry.'
      }
      return null
    } finally {
      if (
        version === mutationRequestVersion
      ) {
        mutationInProgress = false
      }
      finishRequest()
    }
  }

  async function respondToInquiry(
    id: string,
    payload: RespondInquiryPayload
  ): Promise<Inquiry | null> {
    if (mutationInProgress || loading.value) {
      return null
    }

    const userId = authStore.currentUser?.id

    if (!authStore.isEstablishment || !userId) {
      error.value =
        'Please log in as an establishment to respond.'
      return null
    }

    let response: string

    try {
      response = normalizeResponsePayload(payload)
    } catch (validationError) {
      error.value =
        validationError instanceof Error
          ? validationError.message
          : 'Invalid inquiry response.'
      return null
    }

    const version = ++mutationRequestVersion
    mutationInProgress = true
    beginRequest()

    try {
      const inquiry =
        await service.getInquiryById(id)

      if (
        !isCurrentMutation(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      if (
        inquiry.establishmentId !== userId ||
        inquiry.status !== 'pending' ||
        inquiry.response !== undefined
      ) {
        error.value =
          'This inquiry cannot receive a response.'
        return null
      }

      let destination

      try {
        destination =
          await destinationService.getDestinationById(
            inquiry.destinationId
          )
      } catch {
        if (
          isCurrentMutation(
            version,
            userId,
            'establishment'
          )
        ) {
          evictInquiry(inquiry.id)
          error.value =
            'Unable to verify inquiry ownership.'
        }
        return null
      }

      if (
        !isCurrentMutation(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      try {
        const destinationEstablishmentId =
          validateEstablishmentOwnershipId(
            destination.establishmentId
          )

        if (
          destinationEstablishmentId !== userId ||
          inquiry.establishmentId !== userId
        ) {
          evictInquiry(inquiry.id)
          error.value =
            'Inquiry ownership is no longer valid.'
          return null
        }
      } catch {
        evictInquiry(inquiry.id)
        error.value =
          'Inquiry ownership is no longer valid.'
        return null
      }

      const updatedInquiry =
        await service.respondToInquiry(id, {
          response
        })

      if (
        !isCurrentMutation(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      replaceInquiry(updatedInquiry)
      return updatedInquiry
    } catch {
      if (
        isCurrentMutation(
          version,
          userId,
          'establishment'
        )
      ) {
        error.value =
          'Failed to respond to inquiry.'
      }
      return null
    } finally {
      if (
        version === mutationRequestVersion
      ) {
        mutationInProgress = false
      }
      finishRequest()
    }
  }

  async function cancelInquiry(
    id: string
  ): Promise<boolean> {
    if (mutationInProgress || loading.value) {
      return false
    }

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to cancel inquiries.'
      return false
    }

    const version = ++mutationRequestVersion
    mutationInProgress = true
    beginRequest()

    try {
      const inquiry =
        await service.getInquiryById(id)

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return false
      }

      if (
        inquiry.clientId !== userId ||
        inquiry.status !== 'pending'
      ) {
        error.value =
          'Only your pending inquiries can be cancelled.'
        return false
      }

      const updatedInquiry =
        await service.updateInquiryStatus(
          id,
          'cancelled'
        )

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return false
      }

      replaceInquiry(updatedInquiry)
      return true
    } catch {
      if (
        isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        error.value =
          'Failed to cancel inquiry.'
      }
      return false
    } finally {
      if (
        version === mutationRequestVersion
      ) {
        mutationInProgress = false
      }
      finishRequest()
    }
  }

  async function closeInquiry(
    id: string
  ): Promise<boolean> {
    if (mutationInProgress || loading.value) {
      return false
    }

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to close inquiries.'
      return false
    }

    const version = ++mutationRequestVersion
    mutationInProgress = true
    beginRequest()

    try {
      const inquiry =
        await service.getInquiryById(id)

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return false
      }

      if (
        inquiry.clientId !== userId ||
        inquiry.status !== 'answered'
      ) {
        error.value =
          'Only your answered inquiries can be closed.'
        return false
      }

      const updatedInquiry =
        await service.updateInquiryStatus(
          id,
          'closed'
        )

      if (
        !isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        return false
      }

      replaceInquiry(updatedInquiry)
      return true
    } catch {
      if (
        isCurrentMutation(
          version,
          userId,
          'client'
        )
      ) {
        error.value =
          'Failed to close inquiry.'
      }
      return false
    } finally {
      if (
        version === mutationRequestVersion
      ) {
        mutationInProgress = false
      }
      finishRequest()
    }
  }

  return {
    inquiries,
    selectedInquiry,
    loading,
    error,
    fetchMyInquiries,
    fetchEstablishmentInquiries,
    fetchInquiryById,
    createInquiry,
    respondToInquiry,
    cancelInquiry,
    closeInquiry
  }
})
