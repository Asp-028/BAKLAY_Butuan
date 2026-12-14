import type { Conversation, Message, SendMessagePayload, StartConversationPayload } from "../types/messaging";
import type { UserRole } from "../types/auth";

export function validMessagingId(value: unknown): boolean {
  const id = typeof value === "string" ? value.trim() : "";
  return !!id && id !== "." && id !== "..";
}

export function conversationError(payload: StartConversationPayload): string {
  return validMessagingId(payload.destinationId) ? "" : "A valid destination ID is required.";
}

export function messageError(payload: SendMessagePayload): string {
  if (!validMessagingId(payload.conversationId)) return "A valid conversation ID is required.";
  const content = typeof payload.content === "string" ? payload.content.trim() : "";
  const length = Array.from(content).length;
  return length >= 1 && length <= 1000 ? "" : "Message content must contain 1-1000 characters.";
}

export function isConversationParticipant(role: UserRole | null, userId: string | null | undefined, conversation: Conversation): boolean {
  return !!userId && ((role === "client" && conversation.clientId === userId) ||
    (role === "establishment" && conversation.establishmentId === userId));
}

export function sortMessageHistory(messages: Message[]): Message[] {
  return [...messages].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
}
