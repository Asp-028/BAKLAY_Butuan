import type {
  Inquiry,
  InquiryStatus,
  RespondInquiryPayload,
  CreateInquiryRequest,
  RespondInquiryRequest,
  UpdateInquiryStatusRequest
} from '~/types/inquiry'

export function useInquiryService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(
    id: string,
    label: 'inquiry' | 'client' | 'establishment'
  ) {
    const normalizedId =
      typeof id === 'string' ? id.trim() : ''

    if (
      !normalizedId ||
      normalizedId === '.' ||
      normalizedId === '..'
    ) {
      throw new Error(`A valid ${label} ID is required.`)
    }

    return normalizedId
  }

  function getInquiries() {
    return $fetch<Inquiry[]>('/inquiries', {
      baseURL
    })
  }

  async function getInquiriesByClientId(clientId: string) {
    const normalizedClientId =
      normalizeId(clientId, 'client')
    const inquiries = await getInquiries()

    return inquiries.filter(
      inquiry =>
        inquiry.clientId === normalizedClientId
    )
  }

  async function getInquiriesByEstablishmentId(
    establishmentId: string
  ) {
    const normalizedEstablishmentId =
      normalizeId(establishmentId, 'establishment')
    const inquiries = await getInquiries()

    return inquiries.filter(
      inquiry =>
        inquiry.establishmentId ===
        normalizedEstablishmentId
    )
  }

  function getInquiryById(id: string) {
    const normalizedId = normalizeId(id, 'inquiry')

    return $fetch<Inquiry>(
      `/inquiries/${encodeURIComponent(normalizedId)}`,
      {
        baseURL
      }
    )
  }

  function createInquiry(payload: CreateInquiryRequest) {
    return $fetch<Inquiry>('/inquiries', {
      baseURL,
      method: 'POST',
      body: payload
    })
  }

  function respondToInquiry(
    id: string,
    payload: RespondInquiryPayload
  ) {
    const normalizedId = normalizeId(id, 'inquiry')
    const timestamp = new Date().toISOString()
    const request: RespondInquiryRequest = {
      response: payload.response,
      status: 'answered',
      respondedAt: timestamp,
      updatedAt: timestamp
    }

    return $fetch<Inquiry>(
      `/inquiries/${encodeURIComponent(normalizedId)}`,
      {
        baseURL,
        method: 'PATCH',
        body: request
      }
    )
  }

  function updateInquiryStatus(
    id: string,
    status: InquiryStatus
  ) {
    const normalizedId = normalizeId(id, 'inquiry')
    const request: UpdateInquiryStatusRequest = {
      status,
      updatedAt: new Date().toISOString()
    }

    return $fetch<Inquiry>(
      `/inquiries/${encodeURIComponent(normalizedId)}`,
      {
        baseURL,
        method: 'PATCH',
        body: request
      }
    )
  }

  return {
    getInquiriesByClientId,
    getInquiriesByEstablishmentId,
    getInquiryById,
    createInquiry,
    respondToInquiry,
    updateInquiryStatus
  }
}
