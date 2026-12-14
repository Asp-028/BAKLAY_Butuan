import type {
  CreateSavedPlacePayload,
  SavedPlace
} from '~/types/saved-place'

export function useSavedPlaceService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(
    id: string,
    label: 'destination' | 'user' | 'saved place'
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

  function getSavedPlaces() {
    return $fetch<SavedPlace[]>('/savedPlaces', {
      baseURL
    })
  }

  async function getSavedPlacesByUserId(userId: string) {
    const normalizedUserId =
      normalizeId(userId, 'user')
    const savedPlaces = await getSavedPlaces()

    return savedPlaces.filter(
      place => place.userId === normalizedUserId
    )
  }

  function savePlace(payload: CreateSavedPlacePayload) {
    const destinationId =
      normalizeId(payload.destinationId, 'destination')
    const userId = normalizeId(payload.userId, 'user')

    return $fetch<SavedPlace>('/savedPlaces', {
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

  function unsavePlace(id: string) {
    const normalizedId = normalizeId(id, 'saved place')

    return $fetch<void>(
      `/savedPlaces/${encodeURIComponent(normalizedId)}`,
      {
        baseURL,
        method: 'DELETE'
      }
    )
  }

  return {
    getSavedPlaces,
    getSavedPlacesByUserId,
    savePlace,
    unsavePlace
  }
}