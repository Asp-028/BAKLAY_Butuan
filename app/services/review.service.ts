import type {
  CreateReviewPayload,
  Review
} from '~/types/review'

export function useReviewService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(
    id: string,
    label: 'destination' | 'user' | 'review'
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

  function getReviews() {
    return $fetch<Review[]>('/reviews', {
      baseURL
    })
  }

  function getReviewById(id: string) {
    const normalizedId = normalizeId(id, 'review')

    return $fetch<Review>(
      `/reviews/${encodeURIComponent(normalizedId)}`,
      {
        baseURL
      }
    )
  }

  async function getReviewsByDestinationId(
    destinationId: string
  ) {
    const normalizedDestinationId =
      normalizeId(destinationId, 'destination')
    const reviews = await getReviews()

    return reviews.filter(
      review =>
        review.destinationId === normalizedDestinationId
    )
  }

  function createReview(payload: CreateReviewPayload) {
    const destinationId =
      normalizeId(payload.destinationId, 'destination')
    const userId = normalizeId(payload.userId, 'user')

    return $fetch<Review>('/reviews', {
      baseURL,
      method: 'POST',
      body: {
        ...payload,
        destinationId,
        userId,
        createdAt: new Date().toISOString()
      }
    })
  }

  return {
    getReviews,
    getReviewById,
    getReviewsByDestinationId,
    createReview
  }
}