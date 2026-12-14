
import type {
  Establishment,
  DestinationViewModel,
} from "~/types";

import type { SubmitReviewPayload } from "~/types/review";
import { storeToRefs } from "pinia";
import { useReviewStore } from "~/stores/review";
import { useDestinationService } from "~/services/destination.service";
import { toDestinationViewModels } from "~/utils/destination-adapter";
import { toReviewViewModels } from "~/utils/review-adapter";

export function useReviews() {
  const reviewStore = useReviewStore();
  const destinationService = useDestinationService();

  const {
    reviews: reviewRecords,
    loading: reviewLoading,
    error: reviewError,
  } = storeToRefs(reviewStore);

  const destinations = useState<DestinationViewModel[]>(
    "review-destinations",
    () => [],
  );

  const loading = useState(
    "review-feed-loading",
    () => false,
  );

  const error = useState<string | null>(
    "review-feed-error",
    () => null,
  );

  const reviews = computed(() =>
    toReviewViewModels(
      reviewRecords.value,
      destinations.value,
    ),
  );

  async function refreshReviews() {
    if (loading.value || reviewLoading.value) return;

    loading.value = true;
    error.value = null;

    try {
      const records =
        await destinationService.getDestinations();

      destinations.value =
        toDestinationViewModels(records);

      await reviewStore.fetchReviews();

      if (reviewStore.error) {
        error.value = reviewStore.error;
      }
    } catch {
      destinations.value = [];
      reviewStore.reviews = [];
      error.value = "Failed to load community reviews.";
    } finally {
      loading.value = false;
    }
  }

  async function addReview(payload: SubmitReviewPayload) {
    if (loading.value || reviewLoading.value) return null;

    return await reviewStore.createReview(payload);
  }

  function ratingFor(place: Establishment) {
    const destinationId =
      "id" in place ? place.id : undefined;

    const matching = reviews.value.filter(
      (review) =>
        Boolean(destinationId) &&
        review.destinationId === destinationId &&
        review.rating >= 1 &&
        review.rating <= 5,
    );

    const count = matching.length;

    const total = matching.reduce(
      (sum, review) => sum + review.rating,
      0,
    );

    return {
      rating: count ? total / count : Number(place.rating),
      count,
    };
  }

  return {
    reviews,
    reviewRecords,
    destinations,
    loading,
    error,
    reviewLoading,
    reviewError,
    refreshReviews,
    addReview,
    ratingFor,
  };
}
