/** Saved places for the signed-in account. */
export function useFavorites() {
  const user = useUserState();
  const favorites = useFavoritesState();
  const pendingFavorite = usePendingFavoriteState();
  const favoritePrompt = useFavoritePromptState();

  function persist() {
    if (user.value) writeJson(storageKeys.favorites(user.value), favorites.value);
  }

  function isSaved(placeName: string) {
    return Boolean(user.value) && favorites.value.includes(placeName);
  }

  /** Saves or unsaves a place. Signed-out visitors are asked to sign in first. */
  function toggleFavorite(placeName: string) {
    if (!user.value) {
      pendingFavorite.value = placeName;
      favoritePrompt.value = placeName;
      return false;
    }
    favorites.value = favorites.value.includes(placeName)
      ? favorites.value.filter((name) => name !== placeName)
      : [...favorites.value, placeName];
    persist();
    return true;
  }

  function dismissFavoritePrompt() {
    favoritePrompt.value = null;
    pendingFavorite.value = null;
  }

  return { favorites, favoritePrompt, isSaved, toggleFavorite, dismissFavoritePrompt };
}
