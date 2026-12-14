<script setup lang="ts">
const {
  myReviews,
  reviewsLoading,
  reviewsError,
  refreshReviews,
  savedPlaces,
  savedLoading,
  savedError,
  refreshSavedPlaces,
} = useMyActivity();
const { isClient } = useSession();
</script>

<template>
  <div class="profile-overview">
    <!-- Recent Reviews -->
    <section>
      <div class="profile-section-heading">
        <div>
          <p class="eyebrow">RECENT ACTIVITY</p>
          <h2>My Latest Reviews</h2>
        </div>

        <button
          type="button"
          @click="navigateTo('/profile/reviews')"
        >
          View all
        </button>
      </div>

      <div
        v-if="reviewsLoading"
        class="profile-empty-inline"
        role="status"
      >
        <p>Loading your recent reviews...</p>
      </div>

      <div
        v-else-if="reviewsError"
        class="profile-empty-inline"
        role="alert"
      >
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
          v-for="review in myReviews.slice(0, 2)"
          :key="review.id"
          :review="review"
        />
      </div>

      <div v-else class="profile-empty-inline">
        <template v-if="isClient">
          <p>You have not reviewed a place yet.</p>
          <NuxtLink to="/explore">Find a place to review</NuxtLink>
        </template>
        <p v-else>Only client accounts can submit reviews.</p>
      </div>
    </section>

    <!-- Recent Bookmarks -->
    <section>
      <div class="profile-section-heading">
        <div>
          <p class="eyebrow">SAVED FOR LATER</p>
          <h2>Recent Bookmarks</h2>
        </div>

        <button
          type="button"
          @click="navigateTo('/profile/saved')"
        >
          View all
        </button>
      </div>

      <!-- Loading state -->
      <div
        v-if="savedLoading"
        class="profile-empty-inline"
        role="status"
      >
        <p>Loading bookmarked places...</p>
      </div>

      <!-- Error state -->
      <div
        v-else-if="savedError"
        class="profile-empty-inline"
        role="alert"
      >
        <p>{{ savedError }}</p>

        <AppButton @click="refreshSavedPlaces">
          Try Again
        </AppButton>
      </div>

      <!-- Saved destination cards -->
      <div
        v-else-if="savedPlaces.length"
        class="results-grid profile-mini-grid"
      >
        <DestinationResultCard
          v-for="place in savedPlaces.slice(0, 3)"
          :key="place.id"
          :place="place"
        />
      </div>

      <!-- Empty state -->
      <div v-else class="profile-empty-inline">
        <template v-if="isClient">
          <p>Your bookmarked places will appear here.</p>
          <NuxtLink to="/explore">Explore Butuan</NuxtLink>
        </template>
        <p v-else>Saved Places is available to client accounts only.</p>
      </div>
    </section>
  </div>
</template>
