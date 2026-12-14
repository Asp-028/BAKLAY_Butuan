<script setup lang="ts">
import { categoryNames } from "~/data/establishments";
import type { ReviewViewModel } from "~/types";

useHead({ title: "Community · Baklay Butuan" });

const route = useRoute();
const { reviews: allReviews } = useReviews();
const { user, profile } = useSession();

const category = ref("All");
const rating = ref("All ratings");
const reviewQuery = ref("");
const sort = ref("Newest");
const modalOpen = ref(false);

// /community?mine=true shows only the signed-in user's reviews.
const mineOnly = computed(() => route.query.mine === "true");

const categoryOptions = ["All", ...categoryNames];
const ratingOptions = ["All ratings", { value: "5", label: "5 stars" }, { value: "4", label: "4 stars" }];
const sortOptions = ["Newest", "Highest rated"];

const reviews = computed(() =>
  allReviews.value
    .filter(
      (review) =>
        (category.value === "All" || review.category === category.value) &&
        (rating.value === "All ratings" || review.rating === Number(rating.value)) &&
        review.establishment.toLowerCase().includes(reviewQuery.value.trim().toLowerCase()) &&
        (!mineOnly.value || review.authorId === user.value),
    )
    .sort((a, b) =>
      sort.value === "Highest rated" ? b.rating - a.rating : b.createdAt - a.createdAt,
    ),
);

const hasPhoto = (review: ReviewViewModel) => Boolean(review.photo || review.photoUrls?.length);
const authorName = (review: ReviewViewModel) => (review.authorId === user.value ? profile.value.name : review.name);
</script>

<template>
  <main class="directory-page community-page">
    <section class="community-page-hero">
      <div class="page-width community-hero-grid">
        <div>
          <p class="eyebrow">DISCOVER TOGETHER</p>
          <h1>Community Reviews</h1>
          <p>
            Explore Butuan through shared experiences from sample local and traveler profiles, then
            add your own perspective.
          </p>
          <AppButton @click="modalOpen = true">Write a Review <AppIcon name="arrow" :size="18" /></AppButton>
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
          <p class="eyebrow">SAMPLE COMMUNITY FEED</p>
          <h2>{{ mineOnly ? "My Prototype Reviews" : "Recent Experiences" }}</h2>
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
        Demonstration content only — these reviews are not actual user submissions.
      </p>
      <div class="review-feed">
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
              <div class="feed-rating" :aria-label="`${review.rating.toFixed(1)} out of 5 stars`">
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
            <NuxtLink class="review-place" :to="placePath(review.establishment)">
              {{ review.establishment }} <AppIcon name="arrow" :size="15" />
            </NuxtLink>
            <h3 v-if="review.title" class="review-title">{{ review.title }}</h3>
            <p>{{ review.text }}</p>
          </div>
          <ReviewPhotos v-if="hasPhoto(review)" :review="review" />
        </article>
        <div v-if="!reviews.length" class="no-results">
          <h3>No sample reviews match these filters.</h3>
          <p>Try choosing another category or rating.</p>
        </div>
      </div>
    </section>
    <ReviewModal v-if="modalOpen" @close="modalOpen = false" />
  </main>
</template>
