import { establishments } from "~/data/establishments";

/** The signed-in user's own reviews (newest first) and saved places. */
export function useMyActivity() {
  const { user } = useSession();
  const { reviews } = useReviews();
  const { favorites } = useFavorites();

  const myReviews = computed(() =>
    reviews.value
      .filter((review) => review.authorId === user.value)
      .sort((a, b) => b.createdAt - a.createdAt),
  );

  const savedPlaces = computed(() =>
    establishments.filter((place) => favorites.value.includes(place.name)),
  );

  return { myReviews, savedPlaces, favorites };
}
