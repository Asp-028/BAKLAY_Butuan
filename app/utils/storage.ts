// Safe localStorage helpers. Storage can be unavailable (private mode, blocked
// cookies) or full, so every access is wrapped and falls back quietly.

export function readItem(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function readJson<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) ?? "") as T;
  } catch {
    return fallback;
  }
}

export function writeItem(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Ignore: the value simply won't persist.
  }
}

export function writeJson(key: string, value: unknown) {
  writeItem(key, JSON.stringify(value));
}

export function removeItem(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    // Ignore.
  }
}

// The signed-in account is also kept per tab, so a client and an establishment
// can be signed in side by side in the same browser.

export function readTabItem(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeTabItem(key: string, value: string | null) {
  try {
    if (value === null) sessionStorage.removeItem(key);
    else sessionStorage.setItem(key, value);
  } catch {
    // Ignore: the account is still remembered for the whole browser.
  }
}

/** localStorage keys, shared with the Figma prototype. */
export const storageKeys = {
  user: "baklay-user",
  theme: "baklay-theme",
  reviews: "baklay-reviews",
  bookings: "baklay-bookings",
  conversations: "baklay-conversations",
  account: (account: string) => `baklay-account:${account}`,
  profile: (account: string) => `baklay-profile:${account}`,
  profileImage: (account: string) => `baklay-profile-image:${account}`,
  favorites: (account: string) => `baklay-favorites:${account}`,
};
