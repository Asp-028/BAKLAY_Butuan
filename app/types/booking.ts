export type BookingStatus =
  | 'pending'
  | 'confirmed'
  | 'rejected'
  | 'cancelled'
  | 'completed'

export interface Booking {
  id: string
  clientId: string
  destinationId: string
  establishmentId: string
  bookingDate: string
  bookingTime: string
  guestCount: number
  notes: string
  status: BookingStatus
  createdAt: string
  updatedAt: string
}

export interface CreateBookingPayload {
  destinationId: string
  bookingDate: string
  bookingTime: string
  guestCount: number
  notes?: string
}

export interface CreateBookingRequest
  extends CreateBookingPayload {
  clientId: string
  establishmentId: string
  notes: string
  status: BookingStatus
  createdAt: string
  updatedAt: string
}
