
export default defineNuxtPlugin(() => {
  const authStore = useAuthStore();
  const savedPlaceStore = useSavedPlaceStore();

  const profile = useProfileState();
  const profileImage = useProfileImageState();
  const favoritePrompt = useFavoritePromptState();

  watch(
    () =>
      authStore.isAuthenticated
        ? authStore.currentUser?.id ?? null
        : null,

    (accountId) => {
      removeItem(storageKeys.user);

      favoritePrompt.value = null;

      if (!accountId || !authStore.currentUser) {
        profile.value = emptyProfile();
        profileImage.value = "";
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

  watch(
    [
      () => authStore.isAuthenticated,
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role,
    ],
    async () => {
      favoritePrompt.value = null;

      if (authStore.isClient) {
        await savedPlaceStore.fetchCurrentUserSavedPlaces();
      }
    },
    { immediate: true, flush: "post" }
  );
});
