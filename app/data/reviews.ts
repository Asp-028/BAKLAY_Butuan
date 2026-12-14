import type { ReviewViewModel } from "~/types";

/** Demonstration reviews shown in the community feed. */
export const sampleReviews: ReviewViewModel[] = [
  {
    id: "sample-1",
    initials: "AM",
    name: "Amihan M.",
    date: "Sample review · 2 days ago",
    createdAt: 3,
    establishment: "Bood Promontory Eco Park",
    category: "Tourist Spots",
    rating: 5,
    text: "The morning view was peaceful, and the grounds were easy to explore. Bring water and take time to read the historical markers.",
    photo: "Visitor photo · Bood Promontory",
  },
  {
    id: "sample-2",
    initials: "JL",
    name: "Jules L.",
    date: "Sample review · 1 week ago",
    createdAt: 2,
    establishment: "Moss & Mug Café",
    category: "Cafés",
    rating: 4,
    text: "A calm place to catch up with friends. The local coffee recommendation was excellent and the staff were very welcoming.",
    photo: "Visitor photo · Café experience",
  },
  {
    id: "sample-3",
    initials: "RS",
    name: "Rina S.",
    date: "Sample review · 2 weeks ago",
    createdAt: 1,
    establishment: "The River House",
    category: "Accommodations",
    rating: 5,
    text: "Comfortable, thoughtful, and close to the places we wanted to visit. It felt like a lovely base for a weekend in Butuan.",
    photo: "",
  },
];
