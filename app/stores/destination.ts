import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { Destination } from '~/types/destination'
import { useDestinationService } from '~/services/destination.service'

export const useDestinationStore = defineStore('destination', () => {
  const service = useDestinationService()

  const destinations = ref<Destination[]>([])
  const featuredDestinations = ref<Destination[]>([])
  const selectedDestination = ref<Destination | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)
  let destinationsRequestVersion = 0
  let featuredRequestVersion = 0
  let selectedRequestVersion = 0
  let pendingRequestCount = 0

  function beginRequest() {
    pendingRequestCount++
    loading.value = true
    error.value = null
  }

  function finishRequest() {
    pendingRequestCount = Math.max(
      0,
      pendingRequestCount - 1
    )
    loading.value = pendingRequestCount > 0
  }

  async function fetchDestinations() {
    const requestVersion = ++destinationsRequestVersion
    beginRequest()

    try {
      const fetchedDestinations =
        await service.getDestinations()

      if (requestVersion === destinationsRequestVersion) {
        destinations.value = fetchedDestinations
      }
    } catch {
      if (requestVersion === destinationsRequestVersion) {
        destinations.value = []
        error.value = 'Failed to load destinations.'
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchFeaturedDestinations() {
    const requestVersion = ++featuredRequestVersion
    beginRequest()

    try {
      const fetchedDestinations =
        await service.getFeaturedDestinations()

      if (requestVersion === featuredRequestVersion) {
        featuredDestinations.value = fetchedDestinations
      }
    } catch {
      if (requestVersion === featuredRequestVersion) {
        featuredDestinations.value = []
        error.value =
          'Failed to load featured destinations.'
      }
    } finally {
      finishRequest()
    }
  }

  async function fetchDestinationById(id: string) {
    const requestVersion = ++selectedRequestVersion
    beginRequest()
    selectedDestination.value = null

    try {
      const fetchedDestination =
        await service.getDestinationById(id)

      if (requestVersion === selectedRequestVersion) {
        selectedDestination.value = fetchedDestination
      }
    } catch {
      if (requestVersion === selectedRequestVersion) {
        error.value = 'Failed to load destination details.'
      }
    } finally {
      finishRequest()
    }
  }

  return {
    destinations,
    featuredDestinations,
    selectedDestination,
    loading,
    error,
    fetchDestinations,
    fetchFeaturedDestinations,
    fetchDestinationById
  }
})