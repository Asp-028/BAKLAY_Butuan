<script setup lang="ts">
import { establishments } from "~/data/establishments";
import type { Review } from "~/types";

type GalleryVariant = "bood" | "balangay" | "almont" | "margies";

// Places whose photo sets use a tailored gallery layout.
const galleryVariants: Record<string, GalleryVariant> = {
  "Bood Promontory Eco Park": "bood",
  "Balangay Boat / Maritime Heritage": "balangay",
  "Almont Inland Resort": "almont",
  "Margie's Kitchen": "margies",
};

const route = useRoute();
const router = useRouter();
const { reviews, ratingFor } = useReviews();
const { user, role, managedPlace, profile } = useSession();

const galleryIndex = ref(0);
const reviewOpen = ref(false);
const bookingOpen = ref(false);
const inquiryOpen = ref(false);

const slug = computed(() => String(route.params.id));
const place = computed(() => establishments.find((item) => slugify(item.name) === slug.value));
const variant = computed(() => (place.value ? galleryVariants[place.value.name] : undefined));
const hasHeaderFavorite = computed(() => variant.value === "bood" || variant.value === "balangay");

watch(slug, () => {
  galleryIndex.value = 0;
});

useHead(() => ({
  title: place.value ? `${place.value.name} · Baklay Butuan` : "Place not found · Baklay Butuan",
}));

const score = computed(() => (place.value ? ratingFor(place.value) : { rating: 0, count: 0 }));
const placeReviews = computed(() =>
  reviews.value.filter((review) => review.establishment === place.value?.name),
);

const galleryLabels = computed(() => {
  if (!place.value) return [];
  const name = place.value.name;
  return place.value.photos.length
    ? place.value.photos.map((_, index) => `${name} · view ${index + 1}`)
    : [`${name} · main view`, `${name} · visitor perspective`, `${name} · interior or grounds`];
});

// Four-photo galleries show the other photos beside the selected one.
const thumbnailIndexes = computed(() => {
  if (!place.value) return [];
  if (variant.value === "almont" || variant.value === "margies") {
    return place.value.photos.map((_, index) => index).filter((index) => index !== galleryIndex.value);
  }
  return galleryLabels.value.map((_, index) => index);
});

const related = computed(() =>
  place.value
    ? establishments
        .filter((item) => item.category === place.value!.category && item.name !== place.value!.name)
        .slice(0, 3)
    : [],
);

const authorName = (review: Review) => (review.authorId === user.value ? profile.value.name : review.name);
</script>

<template>
  <main v-if="!place" class="directory-page">
    <div class="page-width detail-not-found no-results">
      <h1>Place not found</h1>
      <p>This sample establishment is not available.</p>
      <AppButton to="/explore">Browse establishments</AppButton>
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
          <FavoriteButton :class="{ 'favorite-button--bood-header': hasHeaderFavorite }" :place-name="place.name" />
          <div class="detail-rating">
            <AppIcon name="star" :size="20" />
            <strong>{{ score.rating.toFixed(1) }}</strong>
            <span>{{ score.count }} reviews</span>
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
      <FavoriteButton v-if="hasHeaderFavorite" class="favorite-button--bood-gallery" :place-name="place.name" />
      <div class="gallery-thumbnails" role="group" aria-label="Photo gallery">
        <button
          v-for="index in thumbnailIndexes"
          :key="galleryLabels[index]"
          :aria-label="`Show ${galleryLabels[index]}`"
          :class="{ 'is-active': galleryIndex === index }"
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
          This directory profile uses sample descriptive content for prototype demonstration.
          Confirm current details directly with the establishment before visiting.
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
        <div v-if="role === 'client'" class="place-actions">
          <AppButton @click="bookingOpen = true">Request a Booking</AppButton>
          <AppButton variant="secondary" @click="inquiryOpen = true">Send an Inquiry</AppButton>
          <AppButton :to="`/messages?to=${slug}`" variant="secondary">Chat</AppButton>
        </div>
        <div v-else-if="managedPlace === place.name" class="place-actions">
          <AppButton to="/bookings">Manage Bookings</AppButton>
        </div>
        <small>Hours and contact information are fictional prototype content.</small>
      </aside>
    </section>

    <section class="detail-reviews page-width">
      <div class="detail-section-heading">
        <div>
          <p class="eyebrow">COMMUNITY FEEDBACK</p>
          <h2>Reviews of {{ place.name }}</h2>
        </div>
        <AppButton @click="reviewOpen = true">Write a Review</AppButton>
      </div>
      <div v-if="placeReviews.length" class="place-review-grid">
        <article v-for="review in placeReviews" :key="review.id" class="place-review">
          <div class="feed-user">
            <ReviewAvatar :review="review" />
            <span>
              <strong>{{ authorName(review) }}</strong>
              <small>{{ review.date }}</small>
            </span>
            <span class="feed-stars">
              <AppIcon v-for="index in review.rating" :key="index" name="star" :size="14" />
            </span>
          </div>
          <h3 v-if="review.title">{{ review.title }}</h3>
          <p>{{ review.text }}</p>
          <ReviewPhotos v-if="review.photo || review.photoUrls?.length" :review="review" />
        </article>
      </div>
      <div v-else class="no-results compact-empty">
        <h3>Be the first sample reviewer</h3>
        <p>No prototype reviews have been added for this place yet.</p>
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
        <DestinationResultCard v-for="item in related" :key="item.name" :place="item" />
      </div>
    </section>

    <ReviewModal v-if="reviewOpen" :initial-establishment="place.name" @close="reviewOpen = false" />
    <BookingModal v-if="bookingOpen" :place="place" @close="bookingOpen = false" />
    <InquiryModal v-if="inquiryOpen" :establishment="place.name" @close="inquiryOpen = false" />
  </main>
</template>
