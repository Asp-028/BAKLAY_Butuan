import type { Profile } from "~/types";

/**
 * Prototype account session. Nothing is sent to a server: the account id and
 * profile live in this browser only, until the backend API is connected.
 */
export function useSession() {
  const user = useUserState();
  const profile = useProfileState();
  const profileImage = useProfileImageState();
  const favorites = useFavoritesState();
  const pendingFavorite = usePendingFavoriteState();
  const favoritePrompt = useFavoritePromptState();

  const displayName = computed(() => profile.value.name || user.value || "");

  function signIn(accountId: string, displayName?: string) {
    const fallbackName = displayName || accountId.split("@")[0] || accountId;
    user.value = accountId;
    writeItem(storageKeys.user, accountId);

    const nextProfile = readJson(storageKeys.profile(accountId), newProfile(fallbackName));
    profile.value = nextProfile;
    writeJson(storageKeys.profile(accountId), nextProfile);

    profileImage.value = readItem(storageKeys.profileImage(accountId)) ?? "";
    favorites.value = readJson<string[]>(storageKeys.favorites(accountId), []);

    const pending = pendingFavorite.value;
    if (pending) {
      if (!favorites.value.includes(pending)) favorites.value = [...favorites.value, pending];
      pendingFavorite.value = null;
      favoritePrompt.value = null;
    }
    writeJson(storageKeys.favorites(accountId), favorites.value);
  }

  function logout() {
    user.value = null;
    removeItem(storageKeys.user);
    profile.value = emptyProfile();
    profileImage.value = "";
    favorites.value = [];
  }

  function updateProfile(nextProfile: Profile) {
    profile.value = nextProfile;
    if (user.value) writeJson(storageKeys.profile(user.value), nextProfile);
  }

  function setProfileImage(image: string) {
    profileImage.value = image;
    if (!user.value) return;
    if (image) writeItem(storageKeys.profileImage(user.value), image);
    else removeItem(storageKeys.profileImage(user.value));
  }

  return {
    user,
    profile,
    profileImage,
    displayName,
    signIn,
    logout,
    updateProfile,
    setProfileImage,
  };
}
