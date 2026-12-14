<script setup lang="ts">
import type {
  DestinationViewModel,
  ReviewViewModel,
} from "~/types";

import { useDestinationService } from "~/services/destination.service";

import {
  toDestinationViewModel,
  toDestinationViewModels,
} from "~/utils/destination-adapter";

import { slugify } from "~/utils/places";

type GalleryVariant =
  | "bood"
  | "balangay"
  | "almont"
  | "margies";

const galleryVariants: Record<string, GalleryVariant> = {
  "Bood Promontory Eco Park": "bood",
  "Balangay Boat / Maritime Heritage": "balangay",
  "Almont Inland Resort": "almont",
  "Margie's Kitchen": "margies",
};

const route = useRoute();
const router = useRouter();

const destinationService = useDestinationService();

const {
  reviews,
  loading: reviewsLoading,
  error: reviewsError,
  refreshReviews,
} = useReviews();

const { user, profile, isClient, isAuthenticated } = useSession();

onMounted(refreshReviews);

const place = ref<DestinationViewModel | null>(null);
const allPlaces = ref<DestinationViewModel[]>([]);

const loading = ref(true);
const error = ref<string | null>(null);

const galleryIndex = ref(0);
const reviewOpen = ref(false);
const { startConversation, loading: chatLoading, error: chatApiError } = useMessaging();
const chatBusy = ref(false);
const chatError = ref("");
let chatVersion = 0;
const actionModal = ref<"booking" | "inquiry" | null>(null);
const canContact = computed(() => {
  const id = place.value?.establishmentId;
  return isAuthenticated.value && !!user.value && isClient.value &&
    typeof id === "string" && !!id.trim() && id === id.trim() && id !== "." && id !== "..";
});
const canBook = computed(() => canContact.value && place.value?.isBookable === true);
function openAction(action: "booking" | "inquiry") {
  if (chatBusy.value || actionModal.value || reviewOpen.value || !(action === "booking" ? canBook.value : canContact.value)) return;
  actionModal.value = action;
}
function resetChat() {
  chatVersion++;
  chatBusy.value = false;
  chatError.value = "";
}
watch([user, isClient, isAuthenticated, () => route.params.id, () => place.value?.establishmentId], () => {
  actionModal.value = null;
  resetChat();
}, { flush: "sync" });

async function openChat() {
  const destination = place.value;
  const clientId = user.value;
  if (!destination || !clientId || !canContact.value || chatBusy.value || chatLoading.value || actionModal.value || reviewOpen.value) return;
  const version = ++chatVersion;
  chatBusy.value = true;
  chatError.value = "";
  try {
    const result = await startConversation({ destinationId: destination.id });
    if (version !== chatVersion) return;
    if (!result) {
      chatError.value = chatApiError.value || "Unable to open chat. Please try again.";
      return;
    }
    if (result.clientId !== clientId || result.destinationId !== destination.id || result.establishmentId !== destination.establishmentId || !result.id?.trim() || result.id !== result.id.trim() || result.id === "." || result.id === "..") {
      chatError.value = "The returned conversation does not match this destination.";
      return;
    }
    const failure = await router.push({ path: "/messages", query: { c: result.id } });
    if (version === chatVersion && failure) chatError.value = "Unable to open Messages. Please try again.";
  } catch {
    if (version === chatVersion) chatError.value = "Unable to open chat. Please try again.";
  } finally {
    if (version === chatVersion) chatBusy.value = false;
  }
}

let requestVersion = 0;

const routeId = computed(() =>
  String(route.params.id ?? ""),
);

async function loadDestination() {
  const version = ++requestVersion;
  const requestedId = routeId.value;

  loading.value = true;
  error.value = null;
  place.value = null;
  allPlaces.value = [];
  galleryIndex.value = 0;
  reviewOpen.value = false;
  actionModal.value = null;

  try {
    const destinations =
      await destinationService.getDestinations();

    if (version !== requestVersion) return;

    // Prefer exact stable IDs.
    const exactMatch = destinations.find(
      (item) => item.id === requestedId,
    );

    // Temporarily support legacy name-based URLs.
    const legacyMatches = destinations.filter(
      (item) => slugify(item.name) === requestedId,
    );

    const matchedDestination =
      exactMatch ??
      (legacyMatches.length === 1
        ? legacyMatches[0]
        : undefined);

    if (!matchedDestination) return;

    const destination =
      await destinationService.getDestinationById(
        matchedDestination.id,
      );

    if (version !== requestVersion) return;

    place.value =
      toDestinationViewModel(destination);

    allPlaces.value =
      toDestinationViewModels(destinations);

    if (!place.value) {
      error.value =
        "This destination has an unsupported category.";
    }
  } catch {
    if (version === requestVersion) {
      error.value =
        "Failed to load destination details.";
    }
  } finally {
    if (version === requestVersion) {
      loading.value = false;
    }
  }
}

watch(routeId, loadDestination);

onMounted(loadDestination);

onBeforeUnmount(() => {
  requestVersion++;
  chatVersion++;
});

const variant = computed(() =>
  place.value
    ? galleryVariants[place.value.name]
    : undefined,
);

const hasHeaderFavorite = computed(
  () =>
    variant.value === "bood" ||
    variant.value === "balangay",
);

useHead(() => ({
  title: loading.value
    ? "Loading destination · Baklay Butuan"
    : place.value
      ? `${place.value.name} · Baklay Butuan`
      : "Destination · Baklay Butuan",
}));

const score = computed(() => ({
  rating: Number(place.value?.rating ?? 0),
}));

const placeReviews = computed(() =>
  place.value
    ? reviews.value.filter(
        (review) =>
          review.destinationId === place.value?.id,
      )
    : [],
);

const galleryLabels = computed(() => {
  if (!place.value) return [];

  const name = place.value.name;

  return place.value.photos.length
    ? place.value.photos.map(
        (_, index) => `${name} · view ${index + 1}`,
      )
    : [
        `${name} · main view`,
        `${name} · visitor perspective`,
        `${name} · interior or grounds`,
      ];
});

const thumbnailIndexes = computed(() => {
  if (!place.value) return [];

  if (
    variant.value === "almont" ||
    variant.value === "margies"
  ) {
    return place.value.photos
      .map((_, index) => index)
      .filter(
        (index) => index !== galleryIndex.value,
      );
  }

  return galleryLabels.value.map(
    (_, index) => index,
  );
});

const related = computed(() =>
  place.value
    ? allPlaces.value
        .filter(
          (item) =>
            item.category === place.value!.category &&
            item.id !== place.value!.id,
        )
        .slice(0, 3)
    : [],
);

const authorName = (review: ReviewViewModel) =>
  review.authorId === user.value
    ? profile.value.name
    : review.name;
</script>

<template>
  <main v-if="loading" class="directory-page">
    <div
      class="page-width detail-not-found no-results"
      role="status"
    >
      <h1>Loading destination...</h1>
      <p>Retrieving destination information.</p>
    </div>
  </main>

  <main v-else-if="error" class="directory-page">
    <div
      class="page-width detail-not-found no-results"
      role="alert"
    >
      <h1>Unable to load destination</h1>
      <p>{{ error }}</p>

      <AppButton @click="loadDestination">
        Try Again
      </AppButton>

      <AppButton to="/explore" variant="secondary">
        Browse establishments
      </AppButton>
    </div>
  </main>

  <main v-else-if="!place" class="directory-page">
    <div class="page-width detail-not-found no-results">
      <h1>Place not found</h1>
      <p>This destination is not available.</p>

      <AppButton to="/explore">
        Browse establishments
      </AppButton>
    </div>
  </main>

  <main v-else class="directory-page detail-page">
    <section
      :class="[
        'detail-header page-width',
        { 'detail-header--bood': variant === 'bood', 'detail-header--balangay': variant === 'balangay' },
      ]"
    >
      <button class="back-button" type="button" @click="router.back()">← Back</button>
      <div class="detail-heading">
        <div>
          <p class="eyebrow">{{ place.category.toUpperCase() }}</p>
          <h1>{{ place.name }}</h1>
          <p class="detail-location">{{ place.location }}</p>
        </div>
        <div class="detail-actions">
          <FavoriteButton
            :class="{
              'favorite-button--bood-header': hasHeaderFavorite
            }"
            :destination-id="place.id"
            :place-name="place.name"
          />
          <div class="detail-rating" role="img" :aria-label="`${score.rating.toFixed(1)} out of 5 stars, sample rating`">
            <AppIcon name="star" :size="20" />
              <strong>{{ score.rating.toFixed(1) }}</strong>
              <span>Sample rating</span>
          </div>
        </div>
      </div>
    </section>

    <section :class="['detail-gallery page-width', variant ? `detail-gallery--${variant}` : '']">
      <PlaceImage
        :alt="
          place.photos[galleryIndex]
            ? `Sample editorial view ${galleryIndex + 1} representing ${place.name}`
            : `${place.name} gallery image unavailable`
        "
        :class="{ 'balangay-main': variant === 'balangay' }"
        eager
        :fallback="galleryLabels[galleryIndex] ?? ''"
        :src="place.photos[galleryIndex]"
      />
      <FavoriteButton
        v-if="hasHeaderFavorite"
        class="favorite-button--bood-gallery"
        :destination-id="place.id"
        :place-name="place.name"
      />
      <div class="gallery-thumbnails" role="group" aria-label="Photo gallery">
        <button
          v-for="index in thumbnailIndexes"
          :key="galleryLabels[index]"
          :aria-label="`Show ${galleryLabels[index]}`"
          :class="{ 'is-active': galleryIndex === index }"
          :aria-pressed="galleryIndex === index"
          type="button"
          @click="galleryIndex = index"
        >
          <PlaceImage
            :alt="
              place.photos[index]
                ? `Select sample view ${index + 1} of ${place.name}`
                : `${place.name} photo ${index + 1} unavailable`
            "
            :fallback="`Photo ${index + 1} unavailable`"
            :src="place.photos[index]"
          />
        </button>
      </div>
    </section>

    <section class="detail-content page-width">
      <div class="detail-main">
        <p class="eyebrow">ABOUT THIS PLACE</p>
        <h2>A Butuan place worth discovering</h2>
        <p>{{ place.description }}</p>
        <p>
          This destination information is retrieved from the
          mock API for prototype demonstration.
          Confirm current details directly with the establishment
          before visiting.
        </p>
      </div>
      <aside class="place-info-card">
        <h3>Visitor information</h3>
        <dl>
          <div>
            <dt>Address</dt>
            <dd>{{ place.location }}</dd>
          </div>
          <div>
            <dt>Sample hours</dt>
            <dd>Daily · 8:00 AM–7:00 PM</dd>
          </div>
          <div>
            <dt>Sample contact</dt>
            <dd>Contact details unavailable</dd>
          </div>
          <div>
            <dt>Location</dt>
            <dd>Butuan City, Agusan del Norte</dd>
          </div>
        </dl>
        <div v-if="canContact" class="place-actions">
          <AppButton v-if="canBook" :disabled="chatBusy" @click="openAction('booking')">Request a Booking</AppButton>
          <AppButton variant="secondary" :disabled="chatBusy" @click="openAction('inquiry')">Send an Inquiry</AppButton>
          <AppButton variant="secondary" :disabled="chatBusy || chatLoading || !!actionModal || reviewOpen" @click="openChat">{{ chatBusy ? "Opening chat..." : "Chat" }}</AppButton>
          <p v-if="chatError" class="form-error" role="alert">{{ chatError }}</p>
        </div>
        <small>Hours and contact information are fictional prototype content.</small>
      </aside>
    </section>

    <section class="detail-reviews page-width">
      <div class="detail-section-heading">
        <div>
          <p class="eyebrow">COMMUNITY FEEDBACK</p>

          <h2>Reviews of {{ place.name }}</h2>

          <small v-if="!reviewsLoading && !reviewsError">
            {{ placeReviews.length }}
            {{ placeReviews.length === 1 ? "review" : "reviews" }}
            · Mock API
          </small>
        </div>

        <AppButton
          v-if="isClient"
           :disabled="chatBusy || !!actionModal"
          @click="reviewOpen = true"
        >
          Write a Review
        </AppButton>

        <small v-else>
          Only clients can submit reviews.
        </small>
      </div>

      <div
        v-if="reviewsLoading"
        class="no-results compact-empty"
        role="status"
      >
        <h3>Loading reviews...</h3>
      </div>

      <div
        v-else-if="reviewsError"
        class="no-results compact-empty"
        role="alert"
      >
        <h3>Unable to load reviews</h3>

        <p>{{ reviewsError }}</p>

        <AppButton @click="refreshReviews">
          Try Again
        </AppButton>
      </div>

      <div
        v-else-if="placeReviews.length"
        class="place-review-grid"
      >
        <article
          v-for="review in placeReviews"
          :key="review.id"
          class="place-review"
        >
          <div class="feed-user">
            <ReviewAvatar :review="review" />

            <span>
              <strong>{{ authorName(review) }}</strong>
              <small>{{ review.date }}</small>
            </span>

            <span class="feed-stars">
              <AppIcon
                v-for="index in review.rating"
                :key="index"
                name="star"
                :size="14"
              />
            </span>
          </div>

          <p
            v-if="review.verifiedBooking === true"
            class="review-verification"
          >
            ✓ Verified booking
          </p>

          <p>{{ review.text }}</p>

          <ReviewPhotos
            v-if="review.photo || review.photoUrls?.length"
            :review="review"
          />
        </article>
      </div>

      <div v-else class="no-results compact-empty">
        <h3>No reviews yet</h3>

        <p>
          No reviews have been submitted for this
          destination.
        </p>
      </div>
    </section>

    <section v-if="related.length" class="related-section page-width">
      <div class="detail-section-heading">
        <div>
          <p class="eyebrow">KEEP EXPLORING</p>
          <h2>Related establishments</h2>
        </div>
      </div>
      <div class="results-grid">
        <DestinationResultCard
          v-for="item in related"
          :key="item.id"
          :place="item"
        />
      </div>
    </section>

    <BookingModal v-if="actionModal === 'booking' && canBook" :place="place" @close="actionModal = null" />
    <InquiryModal v-if="actionModal === 'inquiry' && canContact" :place="place" @close="actionModal = null" />
    <ReviewModal
      v-if="reviewOpen"
      :initial-destination-id="place.id"
      @close="reviewOpen = false"
    />
  </main>
</template>
