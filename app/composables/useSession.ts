import { storeToRefs } from "pinia";
import type { Profile } from "~/types";
import type {
  LoginPayload,
  RegisterPayload,
} from "~/types/auth";

export function useSession() {
  const authStore = useAuthStore();

  const {
    currentUser,
    isAuthenticated,
    isClient,
    isEstablishment,
    loading,
    error,
  } = storeToRefs(authStore);

  const user = useUserState();
  const profile = useProfileState();
  const profileImage = useProfileImageState();

  const displayName = computed(
    () => currentUser.value?.name ?? ""
  );

  async function signIn(payload: LoginPayload) {
    return await authStore.login(payload);
  }

  async function register(payload: RegisterPayload) {
    return await authStore.register(payload);
  }

  function logout() {
    authStore.logout();
    removeItem(storageKeys.user);
  }

  async function updateProfile(nextProfile: Profile) {
    const account = currentUser.value;

    if (!isAuthenticated.value || !account) {
      return false;
    }

    const accountId = account.id;

    const updatedUser = await authStore.updateProfile({
      name: nextProfile.name,
      email: account.email,
    });

    if (
      !updatedUser ||
      !isAuthenticated.value ||
      currentUser.value?.id !== accountId
    ) {
      return false;
    }

    profile.value = {
      name: updatedUser.name,
      username: nextProfile.username,
      bio: nextProfile.bio,
    };

    // Username and bio are browser-local until supported by the API.
    writeJson(
      storageKeys.profile(accountId),
      profile.value
    );

    return true;
  }

  function setProfileImage(image: string) {
    const accountId = user.value;
    if (!accountId || !isAuthenticated.value) return false;
    const key = storageKeys.profileImage(accountId);
    // Verify storage directly so blocked storage is not mistaken for removal.
    try {
      if (image) localStorage.setItem(key, image);
      else localStorage.removeItem(key);
      if (localStorage.getItem(key) !== (image || null)) return false;
    } catch {
      return false;
    }
    profileImage.value = image;
    return true;
  }

  return {
    user,
    currentUser,
    profile,
    profileImage,
    displayName,
    isAuthenticated,
    isClient,
    isEstablishment,
    loading,
    error,
    signIn,
    register,
    logout,
    updateProfile,
    setProfileImage,
  };
}
