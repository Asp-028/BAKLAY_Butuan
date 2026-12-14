export type InquiryStatus =
  | 'pending'
  | 'answered'
  | 'cancelled'
  | 'closed'

export interface Inquiry {
  id: string
  clientId: string
  destinationId: string
  establishmentId: string
  subject: string
  message: string
  response?: string
  status: InquiryStatus
  createdAt: string
  updatedAt: string
  respondedAt?: string
}

export interface SubmitInquiryPayload {
  destinationId: string
  subject: string
  message: string
}

export interface RespondInquiryPayload {
  response: string
}

export interface CreateInquiryRequest
  extends SubmitInquiryPayload {
  clientId: string
  establishmentId: string
  status: InquiryStatus
  createdAt: string
  updatedAt: string
}

export interface RespondInquiryRequest {
  response: string
  status: InquiryStatus
  respondedAt: string
  updatedAt: string
}

export interface UpdateInquiryStatusRequest {
  status: InquiryStatus
  updatedAt: string
}
