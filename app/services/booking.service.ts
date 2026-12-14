import type {
  Booking,
  BookingStatus,
  CreateBookingRequest
} from '~/types/booking'

export function useBookingService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(
    id: string,
    label: 'booking' | 'client' | 'establishment'
  ) {
    const normalizedId =
      typeof id === 'string' ? id.trim() : ''

    if (
      !normalizedId ||
      normalizedId === '.' ||
      normalizedId === '..'
    ) {
      throw new Error(`A valid ${label} ID is required.`)
    }

    return normalizedId
  }

  function getBookings() {
    return $fetch<Booking[]>('/bookings', {
      baseURL
    })
  }

  async function getBookingsByClientId(clientId: string) {
    const normalizedClientId =
      normalizeId(clientId, 'client')
    const bookings = await getBookings()

    return bookings.filter(
      booking => booking.clientId === normalizedClientId
    )
  }

  async function getBookingsByEstablishmentId(
    establishmentId: string
  ) {
    const normalizedEstablishmentId =
      normalizeId(establishmentId, 'establishment')
    const bookings = await getBookings()

    return bookings.filter(
      booking =>
        booking.establishmentId ===
        normalizedEstablishmentId
    )
  }

  function getBookingById(id: string) {
    const normalizedId = normalizeId(id, 'booking')

    return $fetch<Booking>(
      `/bookings/${encodeURIComponent(normalizedId)}`,
      {
        baseURL
      }
    )
  }

  function createBooking(payload: CreateBookingRequest) {
    return $fetch<Booking>('/bookings', {
      baseURL,
      method: 'POST',
      body: payload
    })
  }

  function updateBookingStatus(
    id: string,
    status: BookingStatus
  ) {
    const normalizedId = normalizeId(id, 'booking')

    return $fetch<Booking>(
      `/bookings/${encodeURIComponent(normalizedId)}`,
      {
        baseURL,
        method: 'PATCH',
        body: {
          status,
          updatedAt: new Date().toISOString()
        }
      }
    )
  }

  return {
    getBookingsByClientId,
    getBookingsByEstablishmentId,
    getBookingById,
    createBooking,
    updateBookingStatus
  }
}
