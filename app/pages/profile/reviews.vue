<script setup lang="ts">
useHead({ title: "My Reviews · Baklay Butuan" });
const { myReviews } = useMyActivity();
</script>

<template>
  <div>
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">YOUR TRAVEL DIARY</p>
        <h2>My Reviews</h2>
      </div>
      <span>{{ myReviews.length }} reviews</span>
    </div>
    <div v-if="myReviews.length" class="profile-review-list">
      <ProfileReviewCard v-for="review in myReviews" :key="review.id" :review="review" />
    </div>
    <div v-else class="no-results compact-empty">
      <h3>No reviews yet</h3>
      <p>Write a review from any establishment detail page.</p>
      <AppButton to="/explore">Explore places</AppButton>
    </div>
  </div>
</template>
