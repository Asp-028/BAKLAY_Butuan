import assert from "node:assert/strict";
import test from "node:test";
import { validMessagingId, conversationError, messageError, isConversationParticipant, sortMessageHistory } from "../app/utils/messaging.ts";
import type { Conversation, Message } from "../app/types/messaging.ts";

const conversation: Conversation = { id: "c1", clientId: "1", destinationId: "d1", establishmentId: "3", createdAt: "2026-12-14T02:00:00Z", updatedAt: "2026-12-14T02:00:00Z" };
const message = (content: string, conversationId = "c1") => ({ conversationId, content });

test("O: conversation destination ID validation", () => {
  for (const id of ["", "  ", ".", "..", " .. ", null, undefined, 123]) assert.equal(validMessagingId(id), false);
  for (const id of ["d1", " d1 ", "001"]) { assert.equal(validMessagingId(id), true); assert.equal(conversationError({ destinationId: id }), ""); }
  for (const destinationId of ["", " ", ".", ".."]) assert.notEqual(conversationError({ destinationId }), "");
});
test("P: message conversation ID validation", () => {
  for (const id of ["", " ", ".", "..", " .. "]) assert.match(messageError(message("Hello", id)), /conversation ID/);
  assert.equal(messageError(message("Hello", " c1 ")), "");
});
test("Q: message length boundaries", () => {
  for (const length of [0, 1001]) assert.notEqual(messageError(message("a".repeat(length))), "");
  for (const length of [1, 999, 1000]) assert.equal(messageError(message("a".repeat(length))), "");
});
test("R: whitespace and Unicode support", () => {
  for (const content of [" ", "\n\t"]) assert.notEqual(messageError(message(content)), "");
  for (const content of ["  Kumusta!  ", "こんにちは", "123", "😊", "  " + "😊".repeat(1000) + "  "]) assert.equal(messageError(message(content)), "");
  assert.notEqual(messageError(message("😊".repeat(1001))), "");
});
test("S: client participant checks", () => {
  assert.equal(isConversationParticipant("client", "1", conversation), true);
  for (const id of ["2", "3", "01", "", null, undefined]) assert.equal(isConversationParticipant("client", id, conversation), false);
  assert.equal(isConversationParticipant(null, "1", conversation), false);
});
test("T: establishment participant checks", () => {
  assert.equal(isConversationParticipant("establishment", "3", conversation), true);
  for (const id of ["1", "2", "03", "", null, undefined]) assert.equal(isConversationParticipant("establishment", id, conversation), false);
  assert.equal(isConversationParticipant(null, "3", conversation), false);
});
test("U: chronological sorting, timestamp ties and immutability", () => {
  const make = (id: string, createdAt: string): Message => ({ id, createdAt, conversationId: "c1", senderId: "1", content: id });
  const input = [make("b", "2026-12-14T02:00:00Z"), make("c", "2026-12-14T03:00:00Z"), make("a", "2026-12-14T02:00:00Z"), make("d", "2026-12-13T23:00:00Z")];
  assert.deepEqual(sortMessageHistory(input).map(item => item.id), ["d", "a", "b", "c"]);
  assert.deepEqual(input.map(item => item.id), ["b", "c", "a", "d"]);
  assert.deepEqual(sortMessageHistory([]), []);
});
