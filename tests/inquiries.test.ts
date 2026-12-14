import assert from "node:assert/strict";
import { test } from "node:test";
import { inquiryError, inquiryResponseError, inquiryActions } from "../app/utils/inquiries.ts";
import type { Inquiry, SubmitInquiryPayload } from "../app/types/inquiry";
const payload: SubmitInquiryPayload = { destinationId: "1", subject: "Hours", message: "Open today?" };
const pending: Inquiry = { ...payload, id: "i1", clientId: "1", establishmentId: "3", status: "pending", createdAt: "2026-12-14T00:00:00Z", updatedAt: "2026-12-14T00:00:00Z" };
const validate = (patch: Partial<SubmitInquiryPayload> = {}) => inquiryError({ ...payload, ...patch });
test("H: destination ID and subject boundaries", () => {
  assert.equal(validate(), "");
  for (const destinationId of ["", " ", ".", "..", null as unknown as string]) assert.match(validate({ destinationId }), /destination ID/);
  for (const subject of ["a".repeat(4), "a".repeat(101)]) assert.match(validate({ subject }), /Subject/);
  for (const subject of ["a".repeat(5), "a".repeat(100)]) assert.equal(validate({ subject }), "");
});
test("I: message boundaries", () => {
  for (const message of ["a".repeat(9), "a".repeat(1001)]) assert.match(validate({ message }), /Message/);
  for (const message of ["a".repeat(10), "a".repeat(1000)]) assert.equal(validate({ message }), "");
});
test("J: whitespace, Unicode and letter requirements", () => {
  assert.equal(validate({ subject: "  Hours  ", message: "  " + "é" + "😀".repeat(999) + "  " }), "");
  assert.equal(validate({ subject: "日本語の質問" }), "");
  assert.match(validate({ subject: "12345" }), /letter/);
  assert.match(validate({ message: "😀".repeat(10) }), /letter/);
  assert.match(validate({ message: "   " }), /Message/);
});
test("K: response validation", () => {
  for (const response of ["a".repeat(9), "a".repeat(1001), "   "]) assert.match(inquiryResponseError({ response }), /Response/);
  for (const response of ["a".repeat(10), "  " + "a" + "😀".repeat(999) + "  "]) assert.equal(inquiryResponseError({ response }), "");
  assert.match(inquiryResponseError({ response: "1234567890" }), /letter/);
});
test("L: client ownership and status actions", () => {
  assert.deepEqual(inquiryActions("client", "1", pending), ["cancel"]);
  assert.deepEqual(inquiryActions("client", "1", { ...pending, status: "answered" }), ["close"]);
  assert.deepEqual(inquiryActions("client", "2", pending), []);
  assert.deepEqual(inquiryActions(null, "1", pending), []);
  assert.deepEqual(inquiryActions("client", null, pending), []);
});
test("M: establishment response eligibility", () => {
  assert.deepEqual(inquiryActions("establishment", "3", pending), ["respond"]);
  assert.deepEqual(inquiryActions("establishment", "4", pending), []);
  assert.deepEqual(inquiryActions("establishment", "3", { ...pending, status: "answered" }), []);
  for (const response of ["", "Existing response", null as unknown as string]) assert.deepEqual(inquiryActions("establishment", "3", { ...pending, response }), []);
});
test("N: terminal statuses", () => {
  for (const status of ["cancelled", "closed"] as const) {
    assert.deepEqual(inquiryActions("client", "1", { ...pending, status }), []);
    assert.deepEqual(inquiryActions("establishment", "3", { ...pending, status }), []);
  }
});
