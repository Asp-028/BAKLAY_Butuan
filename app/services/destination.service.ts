import type { Destination } from '~/types/destination'

export function useDestinationService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(id: string) {
    const normalizedId =
      typeof id === 'string' ? id.trim() : ''

    if (
      !normalizedId ||
      normalizedId === '.' ||
      normalizedId === '..'
    ) {
      throw new Error('A valid destination ID is required.')
    }

    return normalizedId
  }

  function getDestinations() {
    return $fetch<Destination[]>('/destinations', {
      baseURL
    })
  }

  function getDestinationById(id: string) {
    const normalizedId = normalizeId(id)

    return $fetch<Destination>(
      `/destinations/${encodeURIComponent(normalizedId)}`,
      {
        baseURL
      }
    )
  }

  function getFeaturedDestinations(): Promise<Destination[]> {
    return $fetch<Destination[]>('/destinations', {
      baseURL,
      query: {
        featured: true
      }
    }).then(destinations =>
      destinations.filter(destination => destination.featured === true)
    )
  }

  return {
    getDestinations,
    getDestinationById,
    getFeaturedDestinations
  }
}