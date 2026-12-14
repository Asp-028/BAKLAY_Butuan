import type { BookingDetails, BookingStatus, Role } from "~/types";

/** Sample visiting hours listed on every place. */
export const OPENING_TIME = "08:00";
export const CLOSING_TIME = "19:00";
export const MAX_GUESTS = 20;

const pad = (value: number) => String(value).padStart(2, "0");

/** Local calendar date as YYYY-MM-DD, so dates compare as plain text. */
export const isoDate = (date: Date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

/** First problem with a booking request, or "" when it can be sent. */
export function bookingError(details: BookingDetails, isStay: boolean, now = new Date()): string {
  const { date, endDate, time, guests } = details;
  const today = isoDate(now);
  if (!date) return isStay ? "Choose a check-in date." : "Choose a date.";
  if (date < today) return "Choose a date that has not passed.";
  if (isStay) {
    if (!endDate) return "Choose a check-out date.";
    if (endDate <= date) return "Check-out must be after check-in.";
  } else {
    if (!time) return "Choose a time.";
    if (time < OPENING_TIME || time > CLOSING_TIME) return "Choose a time between 8:00 AM and 7:00 PM.";
    if (date === today && time <= `${pad(now.getHours())}:${pad(now.getMinutes())}`) {
      return "Choose a time later today.";
    }
  }
  if (!Number.isInteger(guests) || guests < 1 || guests > MAX_GUESTS) {
    return `Enter between 1 and ${MAX_GUESTS} guests.`;
  }
  return "";
}

/** Status changes a role may make. Past bookings can no longer change. */
export function bookingActions(
  role: Role,
  booking: { status: BookingStatus; date: string },
  now = new Date(),
): BookingStatus[] {
  if (booking.date < isoDate(now)) return [];
  if (booking.status === "pending") {
    return role === "establishment" ? ["confirmed", "declined"] : ["cancelled"];
  }
  return booking.status === "confirmed" ? ["cancelled"] : [];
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

export const newId = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
