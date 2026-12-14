import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingActions, bookingError, getPhilippineNow, isoDate } from "../app/utils/bookings.ts";
import type { Booking, CreateBookingPayload } from "../app/types/booking";

const now = new Date("2026-12-14T02:30:00Z");
const visit: CreateBookingPayload = { destinationId: "1", bookingDate: "2026-12-14", bookingTime: "11:00", guestCount: 2 };
const pending: Booking = { ...visit, notes: "", id: "b1", clientId: "1", establishmentId: "3", status: "pending", createdAt: now.toISOString(), updatedAt: now.toISOString() };
const validate = (patch: Partial<CreateBookingPayload> = {}) => bookingError({ ...visit, ...patch }, now);

test("A: calendar and destination validation", () => {
  assert.equal(validate(), "");
  assert.match(validate({ destinationId: " " }), /destination ID/);
  for (const bookingDate of ["2027-02-29", "2027-04-31", "2027-13-01", "2027-1-01", ""]) assert.match(validate({ bookingDate }), /valid YYYY-MM-DD/);
  assert.equal(validate({ bookingDate: "2028-02-29" }), "");
  assert.match(validate({ bookingDate: "2026-12-13" }), /past/);
});
test("B: Philippine time and future schedule", () => {
  assert.deepEqual(getPhilippineNow(now), { date: "2026-12-14", time: "10:30" });
  assert.equal(isoDate(new Date("2026-12-14T16:00:00Z")), "2026-12-15");
  for (const bookingTime of ["10:29", "10:30"]) assert.match(validate({ bookingTime }), /elapsed/);
  for (const bookingTime of ["24:00", "11:60", "9:00", ""]) assert.match(validate({ bookingTime }), /valid HH:mm/);
  for (const bookingTime of ["10:31", "23:59"]) assert.equal(validate({ bookingTime }), "");
  assert.equal(validate({ bookingDate: "2026-12-15", bookingTime: "00:00" }), "");
});
test("C: guest count boundaries", () => {
  for (const guestCount of [1, 20]) assert.equal(validate({ guestCount }), "");
  for (const guestCount of [0, 21, -1, 1.5, NaN, Infinity, "2" as unknown as number]) assert.match(validate({ guestCount }), /Guest count/);
});
test("D: optional notes and trimmed length", () => {
  for (const notes of [undefined, "", "  ", "a".repeat(500), "  " + "a".repeat(500) + "  "]) assert.equal(validate({ notes }), "");
  assert.match(validate({ notes: "a".repeat(501) }), /500 characters/);
  assert.match(validate({ notes: null as unknown as string }), /Notes must be text/);
});
test("E: client cancellation only", () => {
  assert.deepEqual(bookingActions("client", pending, now), ["cancelled"]);
  assert.deepEqual(bookingActions("client", { ...pending, bookingDate: "2026-12-13" }, now), ["cancelled"]);
  assert.deepEqual(bookingActions("client", { ...pending, status: "confirmed" }, now), []);
  assert.deepEqual(bookingActions(null, pending, now), []);
});
test("F: establishment actions and scheduled completion", () => {
  assert.deepEqual(bookingActions("establishment", pending, now), ["confirmed", "rejected"]);
  assert.deepEqual(bookingActions("establishment", { ...pending, bookingDate: "2026-12-13" }, now), ["confirmed", "rejected"]);
  const confirmed: Booking = { ...pending, status: "confirmed" };
  assert.deepEqual(bookingActions("establishment", confirmed, now), []);
  for (const bookingTime of ["10:29", "10:30"]) assert.deepEqual(bookingActions("establishment", { ...confirmed, bookingTime }, now), ["completed"]);
  assert.deepEqual(bookingActions("establishment", { ...confirmed, bookingDate: "2026-12-13" }, now), ["completed"]);
  assert.deepEqual(bookingActions("establishment", { ...confirmed, bookingDate: "2026-12-15" }, now), []);
  assert.deepEqual(bookingActions("establishment", { ...confirmed, bookingDate: "2026-02-30" }, now), []);
  assert.deepEqual(bookingActions("establishment", { ...confirmed, bookingTime: "24:00" }, now), []);
});
test("G: terminal statuses have no actions", () => {
  for (const status of ["rejected", "cancelled", "completed"] as const) {
    for (const role of ["client", "establishment", null] as const) assert.deepEqual(bookingActions(role, { ...pending, status }, now), []);
  }
});
