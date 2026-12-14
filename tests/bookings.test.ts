import assert from "node:assert/strict";
import { test } from "node:test";
import { bookingActions, bookingError } from "../app/utils/bookings.ts";

const now = new Date(2026, 11, 14, 10, 30);
const visit = { date: "2026-12-14", endDate: "", time: "11:00", guests: 2, note: "" };
const stay = { date: "2026-12-14", endDate: "2026-12-15", time: "", guests: 2, note: "" };

test("validates visits", () => {
  assert.equal(bookingError(visit, false, now), "");
  assert.match(bookingError({ ...visit, date: "2026-12-13" }, false, now), /not passed/);
  assert.match(bookingError({ ...visit, time: "10:30" }, false, now), /later today/);
  assert.match(bookingError({ ...visit, time: "19:30" }, false, now), /between/);
  assert.match(bookingError({ ...visit, guests: 0 }, false, now), /guests/);
  assert.match(bookingError({ ...visit, guests: 1.5 }, false, now), /guests/);
});

test("validates stays", () => {
  assert.equal(bookingError(stay, true, now), "");
  assert.match(bookingError({ ...stay, endDate: stay.date }, true, now), /after check-in/);
});

test("limits status changes by role", () => {
  const pending = { status: "pending", date: "2026-12-14" } as const;
  assert.deepEqual(bookingActions("client", pending, now), ["cancelled"]);
  assert.deepEqual(bookingActions("establishment", pending, now), ["confirmed", "declined"]);
  assert.deepEqual(bookingActions("client", { ...pending, status: "declined" }, now), []);
  assert.deepEqual(bookingActions("establishment", { ...pending, date: "2026-12-13" }, now), []);
});
