<script setup lang="ts">
import { findEstablishment } from "~/data/establishments";
import type { ReviewViewModel } from "~/types";

// One of the signed-in user's reviews, with the place it is about.
const props = defineProps<{ review: ReviewViewModel }>();
const { deleteReview } = useReviews();
const place = computed(() => findEstablishment(props.review.establishment));

function confirmDelete() {
  if (window.confirm("Delete this prototype review?")) deleteReview(props.review.id);
}
</script>

<template>
  <article class="profile-review-card">
    <NuxtLink class="profile-review-place" :to="place ? placePath(place.name) : '/explore'">
      <PlaceImage
        v-if="place"
        :alt="`${place.name} thumbnail`"
        :fallback="`${place.name} photo unavailable`"
        :src="place.photos[0]"
      />
      <ImagePlaceholder v-else label="Place photo unavailable" />
      <span>
        <small>{{ place?.category ?? review.category }}</small>
        <strong>{{ review.establishment }}</strong>
        <em>{{ place?.location ?? "Butuan City" }}</em>
      </span>
    </NuxtLink>
    <div class="profile-review-content">
      <div class="profile-review-meta">
        <span class="feed-stars">
          <AppIcon v-for="index in review.rating" :key="index" name="star" :size="14" />
        </span>
        <small>{{ review.date }}</small>
      </div>
      <h3 v-if="review.title">{{ review.title }}</h3>
      <p>{{ review.text }}</p>
      <button class="review-delete" type="button" @click="confirmDelete">Delete review</button>
    </div>
  </article>
</template>
