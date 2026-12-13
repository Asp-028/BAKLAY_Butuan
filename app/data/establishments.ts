import type { CategoryName, Establishment, FeaturedPlace } from "~/types";

/** Sample directory content used until the backend API is connected. */
export const establishments: Establishment[] = [
  {
    name: "Balangay Boat / Maritime Heritage",
    category: "Tourist Spots",
    location: "Libertad, Butuan City",
    description:
      "Explore Butuan City's traditional boatbuilding, maritime history, and the cultural legacy of the balangay.",
    rating: "4.8",
    reviews: 126,
    placeholder: "Tourist spot",
    photos: ["/images/heritage/balangay-maritime-heritage.webp"],
  },
  {
    name: "Bood Promontory Eco Park",
    category: "Tourist Spots",
    location: "Bancasi, Butuan City",
    description: "A peaceful hilltop park with historical significance and wide city views.",
    rating: "4.7",
    reviews: 84,
    placeholder: "Tourist spot",
    photos: [
      "/images/places/bood-promontory-monument.webp",
      "/images/places/bood-promontory-grotto.webp",
      "/images/places/bood-promontory-balangay-marker.webp",
      "/images/places/bood-promontory-suspension-bridge.webp",
    ],
  },
  {
    name: "The River House",
    category: "Accommodations",
    location: "J.C. Aquino Avenue, Butuan City",
    description: "A calm, locally inspired stay close to the heart of the city.",
    rating: "4.9",
    reviews: 98,
    placeholder: "Hotel",
    photos: [
      "https://images.unsplash.com/photo-1590923135219-3476213d2cfd?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1605538032432-a9f0c8d9baac?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1785642548717-259afa62c791?auto=format&fit=crop&w=1600&q=82",
    ],
  },
  {
    name: "Almont Inland Resort",
    category: "Accommodations",
    location: "J.C. Aquino Avenue, Butuan City",
    description: "A garden resort offering restful rooms and warm Butuanon hospitality.",
    rating: "4.5",
    reviews: 214,
    placeholder: "Hotel",
    photos: [
      "/images/places/almont-inland-resort-sign.webp",
      "/images/places/almont-inland-resort-pool.webp",
      "/images/places/almont-inland-resort-dining.webp",
      "/images/places/almont-inland-resort-rooms.webp",
    ],
  },
  {
    name: "Moss & Mug Café",
    category: "Cafés",
    location: "South Montilla Boulevard, Butuan City",
    description: "Locally roasted coffee and comforting pastries in a leafy setting.",
    rating: "4.7",
    reviews: 72,
    placeholder: "Café",
    photos: [
      "https://images.unsplash.com/photo-1777709352854-ca94b4564d22?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1779231926942-95810fc8eb33?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1764175761426-d45812365326?auto=format&fit=crop&w=1600&q=82",
    ],
  },
  {
    name: "Lokal Butuan",
    category: "Restaurants",
    location: "Rosales Avenue, Butuan City",
    description: "Modern regional cooking inspired by familiar Caraga flavors.",
    rating: "4.6",
    reviews: 153,
    placeholder: "Restaurant",
    photos: [
      "https://images.unsplash.com/photo-1537495988501-f9cd94a78f3e?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1583913459026-781129ce061f?auto=format&fit=crop&w=1600&q=82",
      "https://images.unsplash.com/photo-1774896037166-a120b1433866?auto=format&fit=crop&w=1600&q=82",
    ],
  },
  {
    name: "Margie's Kitchen",
    category: "Restaurants",
    location: "J.C. Aquino Avenue, Butuan City",
    description: "A welcoming local favorite for hearty meals and well-loved desserts.",
    rating: "4.8",
    reviews: 189,
    placeholder: "Restaurant",
    photos: [
      "/images/places/margies-kitchen-storefront.jpg",
      "/images/places/margies-kitchen-interior.jpg",
      "/images/places/margies-kitchen-pastries.jpg",
      "/images/places/margies-kitchen-pasta.jpg",
    ],
  },
];

/** Places highlighted on the home page. */
export const featuredPlaces: FeaturedPlace[] = [
  {
    name: "Balangay Boat / Maritime Heritage",
    category: "Tourist spot",
    placeholder: "Tourist spot",
    rating: "4.8",
  },
  { name: "Moss & Mug Café", category: "Café", placeholder: "Café", rating: "4.7" },
  { name: "The River House", category: "Hotel", placeholder: "Hotel", rating: "4.9" },
  { name: "Lokal Butuan", category: "Restaurant", placeholder: "Restaurant", rating: "4.6" },
];

/** Directory categories, in display order. */
export const categoryNames: CategoryName[] = [
  "Tourist Spots",
  "Accommodations",
  "Cafés",
  "Restaurants",
];

export function findEstablishment(name: string): Establishment | undefined {
  return establishments.find((place) => place.name === name);
}
