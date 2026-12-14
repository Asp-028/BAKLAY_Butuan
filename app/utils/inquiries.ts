import type { Inquiry, SubmitInquiryPayload, RespondInquiryPayload } from "../types/inquiry";
import type { UserRole } from "../types/auth";

function textError(value: unknown, label: string, min: number, max: number): string {
  const text = typeof value === "string" ? value.trim() : "";
  const length = Array.from(text).length;
  if (length < min || length > max) return `${label} must contain ${min}-${max} characters.`;
  if (!/\p{L}/u.test(text)) return `${label} must contain at least one letter.`;
  return "";
}

export function inquiryError(payload: SubmitInquiryPayload): string {
  const id = typeof payload.destinationId === "string" ? payload.destinationId.trim() : "";
  if (!id || id === "." || id === "..") return "A valid destination ID is required.";
  return textError(payload.subject, "Subject", 5, 100) || textError(payload.message, "Message", 10, 1000);
}

export function inquiryResponseError(payload: RespondInquiryPayload): string {
  return textError(payload.response, "Response", 10, 1000);
}

export type InquiryAction = "respond" | "cancel" | "close";

export function inquiryActions(role: UserRole | null, userId: string | null | undefined, inquiry: Inquiry): InquiryAction[] {
  if (!userId) return [];
  if (role === "client" && inquiry.clientId === userId) {
    if (inquiry.status === "pending") return ["cancel"];
    if (inquiry.status === "answered") return ["close"];
  }
  if (role === "establishment" && inquiry.establishmentId === userId && inquiry.status === "pending" && inquiry.response === undefined) return ["respond"];
  return [];
}
