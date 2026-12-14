
import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useAuthStore } from "~/stores/auth";
import { useSavedPlaceStore } from "~/stores/saved-place";

export function useFavorites() {
  const authStore = useAuthStore();
  const savedPlaceStore = useSavedPlaceStore();

  const { savedPlaces, loading, error } =
    storeToRefs(savedPlaceStore);

  const favoritePrompt = useFavoritePromptState();

  const favorites = computed(() =>
    authStore.isClient
      ? savedPlaces.value.map((place) => place.destinationId)
      : []
  );

  const canSave = computed(() => authStore.isClient);

  function isSaved(destinationId: string) {
    return (
      authStore.isClient &&
      savedPlaceStore.isSaved(destinationId)
    );
  }

  async function toggleFavorite(
    destinationId: string,
    placeName: string
  ) {
    if (!authStore.isAuthenticated) {
      favoritePrompt.value = placeName;
      return false;
    }

    if (!canSave.value || loading.value) {
      return false;
    }

    if (!destinationId.trim()) {
      return false;
    }

    if (isSaved(destinationId)) {
      return await savedPlaceStore.unsavePlace(destinationId);
    }

    const result =
      await savedPlaceStore.savePlace(destinationId);

    return result !== null;
  }

  async function refreshFavorites() {
    if (!authStore.isClient) return;

    await savedPlaceStore.fetchCurrentUserSavedPlaces();
  }

  function dismissFavoritePrompt() {
    favoritePrompt.value = null;
  }

  return {
    favorites,
    savedPlaces,
    favoritePrompt,
    loading,
    error,
    canSave,
    isSaved,
    toggleFavorite,
    refreshFavorites,
    dismissFavoritePrompt,
  };
}
