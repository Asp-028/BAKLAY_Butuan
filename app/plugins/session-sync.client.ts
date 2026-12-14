export default defineNuxtPlugin(() => {
  const authStore = useAuthStore();

  const profile = useProfileState();
  const profileImage = useProfileImageState();
  const favorites = useFavoritesState();
  const pendingFavorite = usePendingFavoriteState();
  const favoritePrompt = useFavoritePromptState();

  watch(
    () =>
      authStore.isAuthenticated
        ? authStore.currentUser?.id ?? null
        : null,

    (accountId) => {
      // The legacy prototype session is no longer authoritative.
      removeItem(storageKeys.user);

      pendingFavorite.value = null;
      favoritePrompt.value = null;

      if (!accountId || !authStore.currentUser) {
        profile.value = emptyProfile();
        profileImage.value = "";
        favorites.value = [];
        return;
      }

      const account = authStore.currentUser;

      const localProfile = readJson(
        storageKeys.profile(accountId),
        newProfile(account.name)
      );

      profile.value = {
        ...localProfile,
        name: account.name,
      };

      profileImage.value =
        readItem(storageKeys.profileImage(accountId)) ?? "";

      favorites.value = readJson<string[]>(
        storageKeys.favorites(accountId),
        []
      );
    },

    { immediate: true, flush: "sync" }
  );

  watch(
    () => authStore.currentUser?.name,
    (name) => {
      if (authStore.isAuthenticated && name) {
        profile.value = {
          ...profile.value,
          name,
        };
      }
    },
    { flush: "sync" }
  );
});