export type CategoryName = "Tourist Spots" | "Accommodations" | "Cafés" | "Restaurants";

export interface Establishment {
  name: string;
  category: CategoryName;
  location: string;
  description: string;
  rating: string;
  reviews: number;
  /** Short label used when a photo is unavailable. */
  placeholder: string;
  photos: string[];
}

export interface DestinationViewModel extends Establishment {
  id: string;
  featured: boolean;
  establishmentId: string | null;
  isBookable: boolean;
}

export interface FeaturedPlace {
  name: string;
  category: string;
  placeholder: string;
  rating: string;
}

export interface ReviewViewModel {
  id: string;
  destinationId?: string;
  verifiedBooking?: boolean;
  bookingId?: string;
  destinationAvailable?: boolean;
  initials: string;
  name: string;
  date: string;
  createdAt: number;
  establishment: string;
  category: string;
  rating: number;
  title?: string;
  text: string;
  /** Placeholder label shown when a sample review mentions a photo. */
  photo: string;
  photoUrls?: string[];
  avatarUrl?: string;
  authorId?: string;
  /** True for reviews written in this browser (not sample content). */
  prototype?: boolean;
}

export type NewReview = Omit<ReviewViewModel, "id" | "createdAt" | "date">;

export interface Profile {
  name: string;
  username: string;
  bio: string;
}

export type Role = "client" | "establishment";

export interface Account {
  role: Role;
  /** Name of the place an establishment account manages. */
  establishment?: string;
}

export type Theme = "light" | "dark";

export type IconName =
  | "arrow"
  | "bed"
  | "calendar"
  | "camera"
  | "coffee"
  | "compass"
  | "cutlery"
  | "home"
  | "image"
  | "bookmark"
  | "logout"
  | "menu"
  | "moon"
  | "pin"
  | "review"
  | "search"
  | "star"
  | "sun"
  | "user"
  | "users";
