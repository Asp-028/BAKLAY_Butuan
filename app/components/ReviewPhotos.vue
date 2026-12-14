<script setup lang="ts">
import type { ReviewViewModel } from "~/types";

// Photos attached to a review, or a labelled placeholder for sample photos.
defineProps<{ review: ReviewViewModel }>();
</script>

<template>
  <div v-if="review.photoUrls?.length" class="review-photo-gallery">
    <img
      v-for="(src, index) in review.photoUrls"
      :key="src"
      :alt="`Prototype photo ${index + 1} uploaded with ${review.name}'s review of ${review.establishment}`"
      :src="src"
    />
  </div>
  <ImagePlaceholder v-else-if="review.photo" :label="review.photo" />
</template>
