import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { SavedPlace } from '~/types/saved-place'
import { useSavedPlaceService } from '~/services/saved-place.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthStore } from '~/stores/auth'

export const useSavedPlaceStore = defineStore('saved-place', () => {
  const service = useSavedPlaceService()
  const destinationService = useDestinationService()
  const authStore = useAuthStore()

  const savedPlaces = ref<SavedPlace[]>([])
  const loading = ref(false)
  const error = ref<string | null>(null)
  let requestVersion = 0

  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role
    ],
    () => {
      requestVersion++
      savedPlaces.value = []
      error.value = null
      loading.value = false
    },
    { flush: 'sync' }
  )

  async function fetchSavedPlaces() {
    const userId = authStore.currentUser?.id

    if (!userId) {
      error.value = 'Please log in to view saved places.'
      savedPlaces.value = []
      return
    }

    await fetchSavedPlacesByUserId(userId)
  }

  async function fetchSavedPlacesByUserId(userId: string) {
    if (
      !authStore.currentUser?.id ||
      authStore.currentUser.id !== userId
    ) {
      error.value =
        'You can only access your own saved places.'
      savedPlaces.value = []
      return
    }

    if (loading.value) return

    const version = requestVersion
    loading.value = true
    error.value = null
    savedPlaces.value = []

    try {
      const places =
        await service.getSavedPlacesByUserId(userId)

      if (version === requestVersion) {
        savedPlaces.value = places
      }
    } catch {
      if (version === requestVersion) {
        error.value = 'Failed to load saved places.'
      }
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  async function fetchCurrentUserSavedPlaces() {
    const userId = authStore.currentUser?.id

    if (!userId) {
      error.value = 'Please log in to view saved places.'
      savedPlaces.value = []
      return
    }

    await fetchSavedPlacesByUserId(userId)
  }

  function isSaved(destinationId: string) {
    return savedPlaces.value.some(
      place =>
        place.destinationId === destinationId &&
        place.userId === authStore.currentUser?.id
    )
  }

  async function savePlace(destinationId: string) {
    if (loading.value) return null

    const version = requestVersion
    loading.value = true
    error.value = null

    try {
      const userId = authStore.currentUser?.id

      if (!destinationId.trim()) {
        error.value = 'A destination ID is required.'
        return null
      }

      if (!userId) {
        error.value = 'Please log in to save places.'
        return null
      }

      if (!authStore.isClient) {
        error.value =
          'Only client accounts can save places.'
        return null
      }

      const userPlaces =
        await service.getSavedPlacesByUserId(userId)

      if (
        version !== requestVersion ||
        authStore.currentUser?.id !== userId
      ) {
        return null
      }

      savedPlaces.value = userPlaces

      const existingPlace = userPlaces.find(
        place => place.destinationId === destinationId
      )

      if (existingPlace) {
        return existingPlace
      }

      await destinationService.getDestinationById(destinationId)

      if (
        version !== requestVersion ||
        authStore.currentUser?.id !== userId
      ) {
        return null
      }

      const savedPlace = await service.savePlace({
        destinationId,
        userId
      })

      if (
        version !== requestVersion ||
        authStore.currentUser?.id !== userId
      ) {
        return null
      }

      savedPlaces.value.push(savedPlace)

      return savedPlace
    } catch {
      if (
        version === requestVersion &&
        authStore.currentUser?.id
      ) {
        error.value = 'Failed to save place.'
      }
      return null
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  async function unsavePlace(destinationId: string) {
    if (loading.value) return false

    const version = requestVersion
    loading.value = true
    error.value = null

    try {
      const userId = authStore.currentUser?.id

      if (!userId) {
        error.value = 'Please log in to remove saved places.'
        return false
      }

      if (!authStore.isClient) {
        error.value =
          'Only client accounts can remove saved places.'
        return false
      }

      const userPlaces =
        await service.getSavedPlacesByUserId(userId)

      if (
        version !== requestVersion ||
        authStore.currentUser?.id !== userId
      ) {
        return false
      }

      savedPlaces.value = userPlaces

      const savedPlace = userPlaces.find(
        place => place.destinationId === destinationId
      )

      if (!savedPlace) {
        return false
      }

      await service.unsavePlace(savedPlace.id)

      if (
        version !== requestVersion ||
        authStore.currentUser?.id !== userId
      ) {
        return false
      }

      savedPlaces.value = savedPlaces.value.filter(
        place => place.id !== savedPlace.id
      )

      return true
    } catch {
      if (
        version === requestVersion &&
        authStore.currentUser?.id
      ) {
        error.value = 'Failed to remove saved place.'
      }
      return false
    } finally {
      if (version === requestVersion) {
        loading.value = false
      }
    }
  }

  return {
    savedPlaces,
    loading,
    error,
    fetchSavedPlaces,
    fetchSavedPlacesByUserId,
    fetchCurrentUserSavedPlaces,
    isSaved,
    savePlace,
    unsavePlace
  }
})