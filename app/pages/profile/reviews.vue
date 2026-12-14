<script setup lang="ts">
useHead({ title: "My Reviews · Baklay Butuan" });

const {
  myReviews,
  reviewsLoading,
  reviewsError,
  refreshReviews,
} = useMyActivity();

const { isClient } = useSession();
</script>

<template>
  <div>
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">YOUR TRAVEL DIARY</p>
        <h2>My Reviews</h2>
      </div>

      <span>
        {{
          reviewsLoading || reviewsError
            ? "—"
            : myReviews.length
        }}
        {{ myReviews.length === 1 && !reviewsLoading && !reviewsError ? "review" : "reviews" }}
      </span>
    </div>

    <div
      v-if="reviewsLoading"
      class="no-results compact-empty"
      role="status"
    >
      <h3>Loading your reviews...</h3>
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
      v-else-if="myReviews.length"
      class="profile-review-list"
    >
      <ProfileReviewCard
        v-for="review in myReviews"
        :key="review.id"
        :review="review"
      />
    </div>

    <div v-else class="no-results compact-empty">
      <h3>No reviews yet</h3>

      <template v-if="isClient">
        <p>
          Write a review from an eligible
          destination detail page.
        </p>

        <AppButton to="/explore">
          Explore places
        </AppButton>
      </template>

      <p v-else>
        Only client accounts can submit reviews.
      </p>
    </div>

    <p class="prototype-note">
      Review editing and deletion are not supported
      by the current mock API.
    </p>
  </div>
</template>
