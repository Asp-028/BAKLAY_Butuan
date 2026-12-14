import { sampleReviews } from "~/data/reviews";
import type { Account, Booking, Conversation, Profile, Review, Theme } from "~/types";

// Shared application state. Each piece is created once with useState and
// starts from what this browser saved last time.

export const DEFAULT_BIO = "Discovering Butuan one place at a time.";

export const emptyProfile = (): Profile => ({ name: "", username: "", bio: "" });

export const newProfile = (name: string): Profile => ({
  name,
  username: `@${slugify(name)}`,
  bio: DEFAULT_BIO,
});

export const useUserState = () =>
  useState<string | null>("user", () => readTabItem(storageKeys.user) ?? readItem(storageKeys.user));

/** Accounts created before roles existed are clients. */
export const savedAccount = (accountId: string) =>
  readJson<Account>(storageKeys.account(accountId), { role: "client" });

export const useAccountState = () => {
  const user = useUserState();
  return useState<Account>("account", () =>
    user.value ? savedAccount(user.value) : { role: "client" },
  );
};

export const useProfileState = () => {
  const user = useUserState();
  return useState<Profile>("profile", () =>
    user.value
      ? readJson(storageKeys.profile(user.value), newProfile(user.value))
      : emptyProfile(),
  );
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
  useState<Review[]>("reviews", () => [
    ...readJson<Review[]>(storageKeys.reviews, []),
    ...sampleReviews,
  ]);

export const useBookingsState = () =>
  useState<Booking[]>("bookings", () => readJson<Booking[]>(storageKeys.bookings, []));

export const useConversationsState = () =>
  useState<Conversation[]>("conversations", () =>
    readJson<Conversation[]>(storageKeys.conversations, []),
  );

export const useThemeState = () =>
  useState<Theme>("theme", () => (readItem(storageKeys.theme) === "dark" ? "dark" : "light"));
