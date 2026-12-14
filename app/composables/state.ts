import { sampleReviews } from "~/data/reviews";
import type { Profile, ReviewViewModel, Theme } from "~/types";

// Shared application state. Each piece is created once with useState and
// starts from what this browser saved last time.

export const DEFAULT_BIO = "Discovering Butuan one place at a time.";

export const emptyProfile = (): Profile => ({ name: "", username: "", bio: "" });

export const newProfile = (name: string): Profile => ({
  name,
  username: `@${slugify(name)}`,
  bio: DEFAULT_BIO,
});

export const useUserState = () => {
  const authStore = useAuthStore();

  return computed<string | null>(() =>
    authStore.isAuthenticated
      ? authStore.currentUser?.id ?? null
      : null
  );
};

export const useProfileState = () => {
  const authStore = useAuthStore();

  return useState<Profile>("profile", () => {
    const account = authStore.currentUser;

    if (!authStore.isAuthenticated || !account) {
      return emptyProfile();
    }

    const localProfile = readJson(
      storageKeys.profile(account.id),
      newProfile(account.name)
    );

    return {
      ...localProfile,
      name: account.name,
    };
  });
};

export const useProfileImageState = () => {
  const user = useUserState();
  return useState<string>("profile-image", () =>
    user.value ? (readItem(storageKeys.profileImage(user.value)) ?? "") : "",
  );
};

export const useFavoritesState = () => {
  const user = useUserState();
  return useState<string[]>("favorites", () =>
    user.value ? readJson<string[]>(storageKeys.favorites(user.value), []) : [],
  );
};

/** A place a signed-out visitor tried to save; it is saved after they sign in. */
export const usePendingFavoriteState = () =>
  useState<string | null>("pending-favorite", () => null);

/** Place name shown in the "sign in to save" dialog, or null when closed. */
export const useFavoritePromptState = () =>
  useState<string | null>("favorite-prompt", () => null);

export const useReviewsState = () =>
  useState<ReviewViewModel[]>("reviews", () => [
    ...readJson<ReviewViewModel[]>(storageKeys.reviews, []),
    ...sampleReviews,
  ]);

export const useThemeState = () =>
  useState<Theme>("theme", () => (readItem(storageKeys.theme) === "dark" ? "dark" : "light"));
