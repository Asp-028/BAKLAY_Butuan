import type { Booking, BookingStatus, CreateBookingPayload } from "../types/booking";
import type { UserRole } from "../types/auth";

export const MAX_GUESTS = 20;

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

export function getPhilippineNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Manila',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23'
  }).formatToParts(now)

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
  payload: CreateBookingPayload, nowDate = new Date()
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

  const now = getPhilippineNow(nowDate)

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

// UI validation mirrors the store; the store remains authoritative.
export function bookingError(payload: CreateBookingPayload, now = new Date()): string {
  try { normalizeBookingPayload(payload, now); return ""; }
  catch (error) { return error instanceof Error ? error.message : "Invalid booking details."; }
}

export const isoDate = (date: Date) => getPhilippineNow(date).date;

export function bookingActions(role: UserRole | null, booking: Booking, now = new Date()): BookingStatus[] {
  if (role === "client") return booking.status === "pending" ? ["cancelled"] : [];
  if (role !== "establishment") return [];
  if (booking.status === "pending") return ["confirmed", "rejected"];
  if (booking.status !== "confirmed" || !isValidCalendarDate(booking.bookingDate) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(booking.bookingTime)) return [];
  const current = getPhilippineNow(now);
  return booking.bookingDate < current.date || (booking.bookingDate === current.date && booking.bookingTime <= current.time) ? ["completed"] : [];
}

/** e.g. "Mon, Dec 14, 2026" */
export const formatDate = (date: string) =>
  new Date(`${date}T00:00`).toLocaleDateString("en-PH", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });

/** e.g. "6:30 PM" */
export const formatTime = (time: string) =>
  new Date(`2000-01-01T${time}`).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
