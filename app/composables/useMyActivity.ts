
import { useDestinationService } from "~/services/destination.service";
import { toDestinationViewModels } from "~/utils/destination-adapter";

export function useMyActivity() {
  const { user } = useSession();
  const {
    reviews,
    loading: reviewsLoading,
    error: reviewsError,
    refreshReviews,
  } = useReviews();

  const {
    favorites,
    savedPlaces: savedRecords,
    loading: favoritesLoading,
    error: favoritesError,
    refreshFavorites,
  } = useFavorites();

  const destinationService = useDestinationService();

  const {
    data: destinations,
    pending: destinationsLoading,
    error: destinationsError,
    refresh: refreshDestinations,
  } = useAsyncData(
    "profile-saved-destinations",
    () => destinationService.getDestinations(),
    {
      default: () => [],
      server: false,
    }
  );

  const myReviews = computed(() => {
    if (!user.value) return [];

    return reviews.value
      .filter(
        (review) => review.authorId === user.value,
      )
      .sort((a, b) => b.createdAt - a.createdAt);
  });

  const savedPlaces = computed(() => {
    const places = toDestinationViewModels(
      destinations.value ?? []
    );

    const byId = new Map(
      places.map((place) => [place.id, place])
    );

    return [...savedRecords.value]
      .filter((record) =>
        favorites.value.includes(record.destinationId)
      )
      .sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      )
      .flatMap((record) => {
        const place = byId.get(record.destinationId);
        return place ? [place] : [];
      });
  });

  const savedLoading = computed(
    () =>
      favoritesLoading.value ||
      destinationsLoading.value
  );

  const savedError = computed(
    () =>
      favoritesError.value ??
      (destinationsError.value
        ? "Failed to load saved destination details."
        : null)
  );

  async function refreshSavedPlaces() {
    await Promise.all([
      refreshFavorites(),
      refreshDestinations(),
    ]);
  }

  return {
    myReviews,
    reviewsLoading,
    reviewsError,
    refreshReviews,
    savedPlaces,
    favorites,
    savedRecords,
    savedLoading,
    savedError,
    favoritesLoading,
    favoritesError,
    refreshSavedPlaces,
  };
}