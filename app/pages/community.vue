
<script setup lang="ts">
import { categoryNames } from "~/data/establishments";
import type { ReviewViewModel } from "~/types";
import { destinationPath } from "~/utils/destination-adapter";

useHead({ title: "Community · Baklay Butuan" });

const route = useRoute();

const {
  reviews: allReviews,
  loading,
  error,
  refreshReviews,
} = useReviews();

const { user, profile, isClient } = useSession();

const category = ref("All");
const rating = ref("All ratings");
const reviewQuery = ref("");
const sort = ref("Newest");
const modalOpen = ref(false);

const mineOnly = computed(
  () => route.query.mine === "true",
);

const categoryOptions = ["All", ...categoryNames];

const ratingOptions = [
  "All ratings",
  ...[5, 4, 3, 2, 1].map((value) => ({
    value: String(value),
    label: `${value} ${value === 1 ? "star" : "stars"}`,
  })),
];

const sortOptions = ["Newest", "Highest rated"];

onMounted(refreshReviews);

const reviews = computed(() =>
  allReviews.value
    .filter(
      (review) =>
        (category.value === "All" ||
          review.category === category.value) &&
        (rating.value === "All ratings" ||
          review.rating === Number(rating.value)) &&
        review.establishment
          .toLowerCase()
          .includes(
            reviewQuery.value.trim().toLowerCase(),
          ) &&
        (!mineOnly.value ||
          (Boolean(user.value) &&
            review.authorId === user.value)),
    )
    .sort((a, b) =>
      sort.value === "Highest rated"
        ? b.rating - a.rating ||
          b.createdAt - a.createdAt
        : b.createdAt - a.createdAt,
    ),
);

const hasPhoto = (review: ReviewViewModel) =>
  Boolean(review.photo || review.photoUrls?.length);

const authorName = (review: ReviewViewModel) =>
  review.authorId === user.value
    ? profile.value.name
    : review.name;
</script>

<template>
  <main class="directory-page community-page">
    <section class="community-page-hero">
      <div class="page-width community-hero-grid">
        <div>
          <p class="eyebrow">DISCOVER TOGETHER</p>
          <h1>Community Reviews</h1>
          <p>
            Explore Butuan through shared experiences
            from local and traveler profiles, then
            add your own perspective.
          </p>

          <AppButton
            v-if="isClient"
            @click="modalOpen = true"
          >
            Write a Review
            <AppIcon name="arrow" :size="18" />
          </AppButton>

          <p v-else class="prototype-note">
            Only client accounts can submit reviews.
          </p>
        </div>
        <PlaceImage
          alt="People enjoying Butuan's riverfront park and waterfront promenade"
          class="image-placeholder"
          fallback="Community experiences"
          src="/images/community/community-experiences-riverfront.webp"
        />
      </div>
    </section>
    <section class="community-feed page-width">
      <div class="feed-toolbar">
        <div>
          <p class="eyebrow">COMMUNITY FEED</p>
          <h2>{{ mineOnly ? "My Reviews" : "Recent Experiences" }}</h2>
        </div>
        <div class="feed-filters">
          <FormField label="Find a place">
            <input v-model="reviewQuery" placeholder="Search reviews" type="search" />
          </FormField>
          <SelectField v-model="category" label="Category" :options="categoryOptions" />
          <SelectField v-model="rating" label="Rating" :options="ratingOptions" />
          <SelectField v-model="sort" label="Sort" :options="sortOptions" />
        </div>
      </div>
      <p class="prototype-note">
        Reviews are retrieved from the mock API
        for prototype demonstration.
      </p>

      <div v-if="loading" class="no-results" role="status">
        <h3>Loading reviews...</h3>
        <p>Retrieving community experiences.</p>
      </div>

      <div v-else-if="error" class="no-results" role="alert">
        <h3>Unable to load reviews</h3>
        <p>{{ error }}</p>

        <AppButton @click="refreshReviews">
          Try Again
        </AppButton>
      </div>
      <div v-else class="review-feed">
        <article
          v-for="review in reviews"
          :key="review.id"
          :class="['feed-card', { 'feed-card--text-only': !hasPhoto(review) }]"
        >
          <div class="feed-review-body">
            <div class="feed-user">
              <ReviewAvatar :review="review" />
              <span>
                <strong>{{ authorName(review) }}</strong>
                <small>{{ review.date }}</small>
              </span>
              <div class="feed-rating" role="img" :aria-label="`${review.rating.toFixed(1)} out of 5 stars`">
                <span class="feed-stars" aria-hidden="true">
                  <span
                    v-for="index in 5"
                    :key="index"
                    :class="['feed-star', { 'is-filled': index <= review.rating }]"
                  >
                    <AppIcon name="star" :size="14" />
                  </span>
                </span>
                <span class="feed-rating-number">{{ review.rating.toFixed(1) }} / 5</span>
              </div>
            </div>
            <NuxtLink
              v-if="review.destinationAvailable && review.destinationId"
              class="review-place"
              :to="destinationPath(review.destinationId)"
            >
              {{ review.establishment }}
              <AppIcon name="arrow" :size="15" />
            </NuxtLink>
            <p v-else class="review-place">
              Destination unavailable
            </p>

            <p
              v-if="review.verifiedBooking === true"
              class="review-verification"
            >
              ✓ Verified booking
            </p>
            <h3 v-if="review.title" class="review-title">{{ review.title }}</h3>
            <p>{{ review.text }}</p>
          </div>
          <ReviewPhotos v-if="hasPhoto(review)" :review="review" />
        </article>
        <div v-if="!reviews.length" class="no-results">
          <h3>No reviews match these filters.</h3>
          <p>Try choosing another category or rating.</p>
        </div>
      </div>
    </section>
    <ReviewModal v-if="modalOpen" @close="modalOpen = false" />
  </main>
</template>
