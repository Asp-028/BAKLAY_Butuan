/** Turns a place name into a URL slug, e.g. "Moss & Mug Café" -> "moss-and-mug-caf". */
export const slugify = (name: string) =>
  name
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[^\w]+/g, "-")
    .replace(/(^-|-$)/g, "");

/** Route of a destination's detail page. */
export const placePath = (name: string) => `/destinations/${slugify(name)}`;

/** Two-letter initials for avatars, e.g. "Amihan M." -> "AM". */
export const initialsOf = (name: string) =>
  name
    .split(/\s|@/)
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
