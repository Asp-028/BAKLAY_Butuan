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

/** localStorage keys, shared with the Figma prototype. */
export const storageKeys = {
  user: "baklay-user",
  theme: "baklay-theme",
  reviews: "baklay-reviews",
  profile: (account: string) => `baklay-profile:${account}`,
  profileImage: (account: string) => `baklay-profile-image:${account}`,
  favorites: (account: string) => `baklay-favorites:${account}`,
};
