import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type {
  Booking,
  BookingStatus,
  CreateBookingPayload
} from '~/types/booking'
import { useBookingService } from '~/services/booking.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthService } from '~/services/auth.service'
import { useAuthStore } from '~/stores/auth'

interface NormalizedBookingPayload {
  destinationId: string
  bookingDate: string
  bookingTime: string
  guestCount: number
  notes: string
}

function isValidCalendarDate(value: string) {
  const match =
    /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)

  if (!match) {
    return false
  }

  const year = Number(match[1])
  const month = Number(match[2])
  const day = Number(match[3])
  const date = new Date(
    `${value}T00:00:00.000Z`
  )

  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() + 1 === month &&
    date.getUTCDate() === day
  )
}

function getPhilippineNow() {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(new Date())

  const values = Object.fromEntries(
    parts
      .filter(part => part.type !== 'literal')
      .map(part => [part.type, part.value])
  )

  return {
    date: `${values.year}-${values.month}-${values.day}`,
    time: `${values.hour}:${values.minute}`
  }
}

function normalizeBookingPayload(
  payload: CreateBookingPayload
): NormalizedBookingPayload {
  const rawPayload =
    payload as unknown as Record<string, unknown>
  const destinationId =
    typeof rawPayload.destinationId === 'string'
      ? rawPayload.destinationId.trim()
      : ''
  const bookingDate =
    typeof rawPayload.bookingDate === 'string'
      ? rawPayload.bookingDate.trim()
      : ''
  const bookingTime =
    typeof rawPayload.bookingTime === 'string'
      ? rawPayload.bookingTime.trim()
      : ''
  const guestCount = rawPayload.guestCount
  const rawNotes = rawPayload.notes
  const notes =
    rawNotes === undefined
      ? ''
      : typeof rawNotes === 'string'
        ? rawNotes.trim()
        : null

  if (!destinationId) {
    throw new Error(
      'A valid destination ID is required.'
    )
  }

  if (!isValidCalendarDate(bookingDate)) {
    throw new Error(
      'Booking date must be a valid YYYY-MM-DD date.'
    )
  }

  if (
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(bookingTime)
  ) {
    throw new Error(
      'Booking time must be a valid HH:mm time.'
    )
  }

  const now = getPhilippineNow()

  if (bookingDate < now.date) {
    throw new Error(
      'Booking date cannot be in the past.'
    )
  }

  if (
    bookingDate === now.date &&
    bookingTime <= now.time
  ) {
    throw new Error(
      'Same-day booking time has already elapsed.'
    )
  }

  if (
    typeof guestCount !== 'number' ||
    !Number.isInteger(guestCount) ||
    guestCount < 1 ||
    guestCount > 20
  ) {
    throw new Error(
      'Guest count must be an integer from 1 to 20.'
    )
  }

  if (notes === null) {
    throw new Error('Notes must be text.')
  }

  if (notes.length > 500) {
    throw new Error(
      'Notes must be 500 characters or fewer.'
    )
  }

  return {
    destinationId,
    bookingDate,
    bookingTime,
    guestCount,
    notes
  }
}

function isAllowedEstablishmentTransition(
  currentStatus: BookingStatus,
  nextStatus: BookingStatus
) {
  return (
    (currentStatus === 'pending' &&
      (nextStatus === 'confirmed' ||
        nextStatus === 'rejected')) ||
    (currentStatus === 'confirmed' &&
      nextStatus === 'completed')
  )
}

function isCompletedBeforeSchedule(
  booking: Booking
) {
  if (
    !isValidCalendarDate(booking.bookingDate) ||
    !/^([01]\d|2[0-3]):[0-5]\d$/.test(
      booking.bookingTime
    )
  ) {
    return true
  }

  const now = getPhilippineNow()

  return (
    booking.bookingDate > now.date ||
    (booking.bookingDate === now.date &&
      booking.bookingTime > now.time)
  )
}

export const useBookingStore = defineStore('booking', () => {
  const service = useBookingService()
  const destinationService = useDestinationService()
  const authService = useAuthService()
  const authStore = useAuthStore()

  const bookings = ref<Booking[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let requestVersion = 0
  let submissionRequestVersion = 0
  let submissionInProgress = false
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
      submissionInProgress
  }

  function isCurrentRequest(
    version: number,
    userId: string,
    role: 'client' | 'establishment'
  ) {
    return (
      authStore.isAuthenticated &&
      version === requestVersion &&
      authStore.currentUser?.id === userId &&
      authStore.currentUser?.role === role
    )
  }

  function replaceBooking(updatedBooking: Booking) {
    const index = bookings.value.findIndex(
      booking => booking.id === updatedBooking.id
    )

    if (index >= 0) {
      bookings.value[index] = updatedBooking
    } else {
      bookings.value.push(updatedBooking)
    }
  }

  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role
    ],
    () => {
      requestVersion++
      submissionRequestVersion++
      submissionInProgress = false
      bookings.value = []
      error.value = null
      loading.value = pendingRequestCount > 0
    },
    { flush: 'sync' }
  )

  async function fetchMyBookings() {
    if (loading.value) return

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to view bookings.'
      bookings.value = []
      return
    }

    const version = requestVersion
    beginRequest()

    try {
      const fetchedBookings =
        await service.getBookingsByClientId(userId)

      if (
        isCurrentRequest(version, userId, 'client')
      ) {
        bookings.value = fetchedBookings
      }
    } catch {
      if (
        isCurrentRequest(version, userId, 'client')
      ) {
        error.value = 'Failed to load bookings.'
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchEstablishmentBookings() {
    if (loading.value) return

    const userId = authStore.currentUser?.id

    if (!authStore.isEstablishment || !userId) {
      error.value =
        'Please log in as an establishment to view bookings.'
      bookings.value = []
      return
    }

    const version = requestVersion
    beginRequest()

    try {
      const destinations =
        await destinationService.getDestinations()

      if (
        !isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        return
      }

      const ownedDestinationIds = destinations
        .filter(
          destination =>
            destination.establishmentId === userId
        )
        .map(destination => destination.id)

      const fetchedBookings =
        await service.getBookingsByEstablishmentId(
          userId
        )

      if (
        isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        bookings.value = fetchedBookings.filter(
          booking =>
            booking.establishmentId === userId &&
            ownedDestinationIds.includes(
              booking.destinationId
            )
        )
      }
    } catch {
      if (
        isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        error.value =
          'Failed to load establishment bookings.'
      }
    } finally {
      finishRequest()
    }
  }

  async function createBooking(
    payload: CreateBookingPayload
  ): Promise<Booking | null> {
    if (submissionInProgress || loading.value) {
      return null
    }

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to create a booking.'
      return null
    }

    let normalizedPayload: NormalizedBookingPayload

    try {
      normalizedPayload =
        normalizeBookingPayload(payload)
    } catch (validationError) {
      error.value =
        validationError instanceof Error
          ? validationError.message
          : 'Invalid booking details.'
      return null
    }

    const version = ++submissionRequestVersion
    submissionInProgress = true
    beginRequest()

    try {
      const destination =
        await destinationService.getDestinationById(
          normalizedPayload.destinationId
        )

      if (
        version !== submissionRequestVersion ||
        authStore.currentUser?.id !== userId ||
        !authStore.isClient
      ) {
        return null
      }

      if (
        !destination.isBookable ||
        !destination.establishmentId
      ) {
        error.value =
          'This destination is not available for booking.'
        return null
      }

      const users = await authService.getUsers()

      if (
        version !== submissionRequestVersion ||
        authStore.currentUser?.id !== userId ||
        !authStore.isClient
      ) {
        return null
      }

      const establishment = users.find(
        user =>
          user.id === destination.establishmentId &&
          user.role === 'establishment'
      )

      if (!establishment) {
        error.value =
          'The destination has no valid establishment account.'
        return null
      }

      let revalidatedPayload: NormalizedBookingPayload

      try {
        revalidatedPayload =
          normalizeBookingPayload(normalizedPayload)
      } catch (validationError) {
        error.value =
          validationError instanceof Error
            ? validationError.message
            : 'Invalid booking details.'
        return null
      }

      if (
        version !== submissionRequestVersion ||
        authStore.currentUser?.id !== userId ||
        !authStore.isClient
      ) {
        return null
      }

      const timestamp = new Date().toISOString()
      const createdBooking =
        await service.createBooking({
          ...revalidatedPayload,
          clientId: userId,
          establishmentId:
            destination.establishmentId,
          status: 'pending',
          createdAt: timestamp,
          updatedAt: timestamp
        })

      if (
        version !== submissionRequestVersion ||
        authStore.currentUser?.id !== userId ||
        !authStore.isClient
      ) {
        return null
      }

      replaceBooking(createdBooking)
      return createdBooking
    } catch {
      if (
        version === submissionRequestVersion &&
        authStore.currentUser?.id === userId &&
        authStore.isClient
      ) {
        error.value = 'Failed to create booking.'
      }
      return null
    } finally {
      if (version === submissionRequestVersion) {
        submissionInProgress = false
      }
      finishRequest()
    }
  }

  async function cancelBooking(
    id: string
  ): Promise<boolean> {
    if (loading.value) return false

    const userId = authStore.currentUser?.id

    if (!authStore.isClient || !userId) {
      error.value =
        'Please log in as a client to cancel bookings.'
      return false
    }

    const version = requestVersion
    beginRequest()

    try {
      const booking = await service.getBookingById(id)

      if (
        !isCurrentRequest(version, userId, 'client')
      ) {
        return false
      }

      if (
        booking.clientId !== userId ||
        booking.status !== 'pending'
      ) {
        error.value =
          'Only your pending bookings can be cancelled.'
        return false
      }

      const destination =
        await destinationService.getDestinationById(
          booking.destinationId
        )

      if (
        !isCurrentRequest(version, userId, 'client')
      ) {
        return false
      }

      if (
        !destination.establishmentId ||
        destination.establishmentId !==
          booking.establishmentId
      ) {
        error.value =
          'Booking ownership is no longer valid.'
        return false
      }

      const updatedBooking =
        await service.updateBookingStatus(
          id,
          'cancelled'
        )

      if (
        !isCurrentRequest(version, userId, 'client')
      ) {
        return false
      }

      replaceBooking(updatedBooking)
      return true
    } catch {
      if (
        isCurrentRequest(version, userId, 'client')
      ) {
        error.value = 'Failed to cancel booking.'
      }
      return false
    } finally {
      finishRequest()
    }
  }

  async function updateBookingStatus(
    id: string,
    status: BookingStatus
  ): Promise<Booking | null> {
    if (loading.value) return null

    const userId = authStore.currentUser?.id

    if (!authStore.isEstablishment || !userId) {
      error.value =
        'Please log in as an establishment to update bookings.'
      return null
    }

    if (
      status !== 'confirmed' &&
      status !== 'rejected' &&
      status !== 'completed'
    ) {
      error.value =
        'Invalid establishment booking status.'
      return null
    }

    const version = requestVersion
    beginRequest()

    try {
      const booking = await service.getBookingById(id)

      if (
        !isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      if (booking.establishmentId !== userId) {
        error.value =
          'You cannot manage this booking.'
        return null
      }

      if (
        !isAllowedEstablishmentTransition(
          booking.status,
          status
        )
      ) {
        error.value =
          'This booking status transition is not allowed.'
        return null
      }

      const destination =
        await destinationService.getDestinationById(
          booking.destinationId
        )

      if (
        !isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      if (
        destination.establishmentId !== userId ||
        booking.establishmentId !== userId
      ) {
        error.value =
          'Booking ownership is no longer valid.'
        return null
      }

      if (
        status === 'completed' &&
        isCompletedBeforeSchedule(booking)
      ) {
        error.value =
          'Completed bookings cannot be assigned before the scheduled date and time.'
        return null
      }

      const updatedBooking =
        await service.updateBookingStatus(id, status)

      if (
        !isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        return null
      }

      replaceBooking(updatedBooking)
      return updatedBooking
    } catch {
      if (
        isCurrentRequest(
          version,
          userId,
          'establishment'
        )
      ) {
        error.value =
          'Failed to update booking status.'
      }
      return null
    } finally {
      finishRequest()
    }
  }

  return {
    bookings,
    loading,
    error,
    fetchMyBookings,
    fetchEstablishmentBookings,
    createBooking,
    cancelBooking,
    updateBookingStatus
  }
})
