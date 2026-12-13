<script setup lang="ts">
import type { Establishment } from "~/types";

// Directory listing card used on Explore, related places, and Saved Places.
const props = defineProps<{ place: Establishment }>();
const { ratingFor } = useReviews();
const score = computed(() => ratingFor(props.place));
const photo = computed(() => props.place.photos[0]);
</script>

<template>
  <article class="result-card">
    <FavoriteButton :place-name="place.name" />
    <NuxtLink class="result-card-link" :to="placePath(place.name)" :aria-label="`View ${place.name}`">
      <PlaceImage
        :alt="photo ? `Sample editorial photograph representing ${place.name}` : `${place.name} photograph unavailable`"
        :fallback="`${place.name} photo unavailable`"
        :src="photo"
      />
      <div class="result-card-content">
        <div class="result-card-topline">
          <span>{{ place.category }}</span>
          <span class="rating"><AppIcon name="star" :size="14" /> {{ score.rating.toFixed(1) }} ({{ score.count }})</span>
        </div>
        <h3>{{ place.name }}</h3>
        <p class="result-location">{{ place.location }}</p>
        <p>{{ place.description }}</p>
        <span class="text-link">View place <AppIcon name="arrow" :size="16" /></span>
      </div>
    </NuxtLink>
  </article>
</template>
