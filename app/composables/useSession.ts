import type { Account, Profile } from "~/types";

/**
 * Prototype account session. Nothing is sent to a server: the account id and
 * profile live in this browser only, until the backend API is connected.
 */
export function useSession() {
  const user = useUserState();
  const account = useAccountState();
  const profile = useProfileState();
  const profileImage = useProfileImageState();
  const favorites = useFavoritesState();
  const pendingFavorite = usePendingFavoriteState();
  const favoritePrompt = useFavoritePromptState();

  const displayName = computed(() => profile.value.name || user.value || "");

  const role = computed(() => account.value.role);
  const managedPlace = computed(() => account.value.establishment ?? "");

  /** Pass `newAccount` when registering; otherwise the saved role is used. */
  function signIn(accountId: string, displayName?: string, newAccount?: Account) {
    const fallbackName = displayName || accountId.split("@")[0] || accountId;
    user.value = accountId;
    writeItem(storageKeys.user, accountId);
    writeTabItem(storageKeys.user, accountId);

    account.value = newAccount ?? savedAccount(accountId);
    writeJson(storageKeys.account(accountId), account.value);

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
    writeTabItem(storageKeys.user, null);
    account.value = { role: "client" };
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
    role,
    managedPlace,
    profile,
    profileImage,
    displayName,
    signIn,
    logout,
    updateProfile,
    setProfileImage,
  };
}
