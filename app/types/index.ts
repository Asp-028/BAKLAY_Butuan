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

export interface FeaturedPlace {
  name: string;
  category: string;
  placeholder: string;
  rating: string;
}

export interface Review {
  id: string;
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

export type NewReview = Omit<Review, "id" | "createdAt" | "date">;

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

export type BookingStatus = "pending" | "confirmed" | "declined" | "cancelled";

export interface BookingDetails {
  /** Local calendar date, YYYY-MM-DD. */
  date: string;
  /** Check-out date, for accommodations only. */
  endDate: string;
  /** Arrival time (HH:MM), for everything except accommodations. */
  time: string;
  guests: number;
  note: string;
}

export interface Booking extends BookingDetails {
  id: string;
  establishment: string;
  clientId: string;
  clientName: string;
  status: BookingStatus;
  createdAt: number;
}

export interface Message {
  id: string;
  from: Role;
  text: string;
  sentAt: number;
}

/** A thread between one client and one establishment. */
export interface Conversation {
  id: string;
  kind: "inquiry" | "chat";
  /** Inquiry topic; empty for a direct chat. */
  topic: string;
  establishment: string;
  clientId: string;
  clientName: string;
  messages: Message[];
  /** When each side last opened the thread. */
  readAt: Record<Role, number>;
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
