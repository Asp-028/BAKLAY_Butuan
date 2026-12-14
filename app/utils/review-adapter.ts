
import type { Review } from "~/types/review";

import type {
  DestinationViewModel,
  ReviewViewModel,
} from "~/types";

export function toReviewViewModel(
  review: Review,
  destination?: DestinationViewModel,
): ReviewViewModel {
  const timestamp = Date.parse(review.createdAt);

  const validTimestamp = Number.isFinite(timestamp);

  const name = review.userName?.trim() || "Unknown reviewer";

  const initials = name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toUpperCase();

  const rating =
    Number.isInteger(review.rating) &&
    review.rating >= 1 &&
    review.rating <= 5
      ? review.rating
      : 0;

  return {
    id: review.id,
    destinationId: review.destinationId,
    authorId: review.userId,

    name,
    initials,

    date: validTimestamp
      ? new Intl.DateTimeFormat("en-PH", {
          dateStyle: "medium",
          timeZone: "Asia/Manila",
        }).format(timestamp)
      : "Date unavailable",

    createdAt: validTimestamp ? timestamp : 0,

    establishment:
      destination?.name ?? "Destination unavailable",

    category:
      destination?.category ?? "Uncategorized",

    destinationAvailable: Boolean(destination),

    rating,
    text: review.comment,

    photo: "",
    photoUrls: [],

    verifiedBooking: review.verifiedBooking,
    bookingId: review.bookingId,
  };
}

export function toReviewViewModels(
  reviews: Review[],
  destinations: DestinationViewModel[],
): ReviewViewModel[] {
  const destinationsById = new Map(
    destinations.map((destination) => [
      destination.id,
      destination,
    ]),
  );

  return reviews
    .map((review) =>
      toReviewViewModel(
        review,
        destinationsById.get(review.destinationId),
      ),
    )
    .sort((a, b) => b.createdAt - a.createdAt);
}
