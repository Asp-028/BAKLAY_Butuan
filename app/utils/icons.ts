import type { IconName } from "~/types";

export interface IconShape {
  tag: "path" | "circle" | "rect";
  attrs: Record<string, string>;
}

const path = (d: string): IconShape => ({ tag: "path", attrs: { d } });
const circle = (cx: string, cy: string, r: string): IconShape => ({
  tag: "circle",
  attrs: { cx, cy, r },
});

/** Line icons drawn on a 24 × 24 grid with a 1.8 stroke. */
export const iconShapes: Record<IconName, IconShape[]> = {
  arrow: [path("M5 12h14"), path("m14 7 5 5-5 5")],
  bed: [path("M3 18v-7h18v7"), path("M5 11V6h6a3 3 0 0 1 3 3v2"), path("M3 15h18M5 18v2M19 18v2")],
  calendar: [
    { tag: "rect", attrs: { x: "3", y: "5", width: "18", height: "16", rx: "2" } },
    path("M3 10h18M8 3v4M16 3v4"),
  ],
  camera: [
    path(
      "M14.5 5 13 3h-2L9.5 5H5a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2z",
    ),
    circle("12", "12", "3.5"),
  ],
  coffee: [path("M4 8h13v5a6 6 0 0 1-6 6H10a6 6 0 0 1-6-6z"), path("M17 10h1a3 3 0 0 1 0 6h-2M7 3v2M11 3v2M15 3v2")],
  compass: [circle("12", "12", "9"), path("m15.5 8.5-2 5-5 2 2-5z")],
  cutlery: [path("M7 3v8M4 3v5a3 3 0 0 0 6 0V3M7 11v10M16 3v18M16 3c3 2 4 6 0 10")],
  home: [path("m3 11 9-8 9 8"), path("M5 10v10h14V10M9 20v-6h6v6")],
  image: [
    { tag: "rect", attrs: { x: "3", y: "4", width: "18", height: "16", rx: "2" } },
    circle("9", "9", "1.5"),
    path("m4 17 5-5 3 3 2-2 6 5"),
  ],
  bookmark: [path("M6 4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v18l-6-4-6 4z")],
  logout: [path("M10 5H5a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h5"), path("M14 8l4 4-4 4M18 12H8")],
  menu: [path("M4 7h16M4 12h16M4 17h16")],
  moon: [path("M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5 8.5 8.5 0 1 0 20.5 14.2Z")],
  pin: [path("M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"), circle("12", "10", "2.5")],
  review: [path("M4 4h16v12H9l-5 4z"), path("M8 8h8M8 12h5")],
  search: [circle("11", "11", "7"), path("m20 20-4-4")],
  star: [path("m12 3 2.7 5.5 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z")],
  sun: [
    circle("12", "12", "4"),
    path(
      "M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
    ),
  ],
  user: [circle("12", "8", "4"), path("M4 21a8 8 0 0 1 16 0")],
  users: [circle("9", "8", "3"), circle("17", "10", "2.5"), path("M3 20a6 6 0 0 1 12 0M14 16a5 5 0 0 1 7 4")],
};

/** Icon that matches a directory category. */
export function categoryIcon(category: string): IconName {
  if (category === "Cafés") return "coffee";
  if (category === "Restaurants") return "cutlery";
  if (category === "Accommodations") return "bed";
  return "compass";
}

/** Heart outline used by the save-place buttons. */
export const heartPath =
  "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z";
