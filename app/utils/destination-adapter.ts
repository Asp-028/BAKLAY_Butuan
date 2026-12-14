
import type { Destination } from "~/types/destination";
import type {
  CategoryName,
  DestinationViewModel,
} from "~/types";

const categoryAliases: Record<string, CategoryName> = {
  "tourist spots": "Tourist Spots",
  heritage: "Tourist Spots",
  nature: "Tourist Spots",
  museum: "Tourist Spots",
  accommodations: "Accommodations",
  accommodation: "Accommodations",
  hotel: "Accommodations",
  hotels: "Accommodations",
  resort: "Accommodations",
  "cafés": "Cafés",
  "café": "Cafés",
  cafes: "Cafés",
  cafe: "Cafés",
  restaurants: "Restaurants",
  restaurant: "Restaurants",
};

const categoryPlaceholders: Record<CategoryName, string> = {
  "Tourist Spots": "Tourist spot",
  Accommodations: "Hotel",
  "Cafés": "Café",
  Restaurants: "Restaurant",
};

export function normalizeDestinationCategory(
  category: string,
): CategoryName | null {
  const normalized =
    typeof category === "string"
      ? category.trim().toLowerCase()
      : "";

  return Object.prototype.hasOwnProperty.call(
    categoryAliases,
    normalized,
  )
    ? categoryAliases[normalized]!
    : null;
}

export function getDestinationPhotos(
  destination: Destination,
): string[] {
  const photos = Array.isArray(destination.photos)
    ? destination.photos
    : [];

  const candidates = [destination.image, ...photos];

  return [
    ...new Set(
      candidates
        .filter(
          (photo): photo is string =>
            typeof photo === "string" &&
            photo.trim().length > 0,
        )
        .map((photo) => photo.trim()),
    ),
  ];
}

export function toDestinationViewModel(
  destination: Destination,
): DestinationViewModel | null {
  const category = normalizeDestinationCategory(
    destination.category,
  );

  if (!category) return null;

  const rating =
    typeof destination.rating === "number" &&
    Number.isFinite(destination.rating) &&
    destination.rating >= 0 &&
    destination.rating <= 5
      ? destination.rating
      : 0;

  return {
    id: destination.id,
    name: destination.name,
    location: destination.location,
    category,
    description: destination.description,
    rating: rating.toFixed(1),

    // Actual review counts will be integrated in Phase 7N.5D.
    reviews: 0,

    placeholder:
      destination.placeholder?.trim() ||
      categoryPlaceholders[category],

    photos: getDestinationPhotos(destination),
    featured: destination.featured === true,
    establishmentId: destination.establishmentId,
    isBookable: destination.isBookable === true,
  };
}

export function toDestinationViewModels(
  destinations: Destination[],
): DestinationViewModel[] {
  return destinations
    .map(toDestinationViewModel)
    .filter(
      (destination): destination is DestinationViewModel =>
        destination !== null,
    );
}

export function destinationPath(id: string): string {
  return `/destinations/${encodeURIComponent(id)}`;
}
