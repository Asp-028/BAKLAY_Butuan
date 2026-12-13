import type { Establishment, NewReview } from "~/types";

/** Community reviews: the sample feed plus reviews written in this browser. */
export function useReviews() {
  const reviews = useReviewsState();

  function persist() {
    // Uploaded photos are temporary object URLs, so they are not stored.
    const written = reviews.value
      .filter((review) => review.prototype)
      .map((review) => ({ ...review, photoUrls: [] }));
    writeJson(storageKeys.reviews, written);
  }

  function addReview(review: NewReview) {
    const now = Date.now();
    reviews.value = [
      {
        ...review,
        id: `prototype-${now}`,
        createdAt: now,
        date: "Prototype review · just now",
        prototype: true,
      },
      ...reviews.value,
    ];
    persist();
  }

  function deleteReview(reviewId: string) {
    reviews.value = reviews.value.filter((review) => review.id !== reviewId);
    persist();
  }

  /** Listed rating and count, including reviews written in this browser. */
  function ratingFor(place: Establishment) {
    const added = reviews.value.filter(
      (review) => review.prototype && review.establishment === place.name,
    );
    const count = place.reviews + added.length;
    const total = Number(place.rating) * place.reviews + added.reduce((sum, r) => sum + r.rating, 0);
    return { rating: total / count, count };
  }

  return { reviews, addReview, deleteReview, ratingFor };
}
