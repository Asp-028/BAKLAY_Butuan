<script setup lang="ts">
import { featuredPlaces } from "~/data/establishments";

const grid = ref<HTMLElement | null>(null);

// Scrolls the carousel by most of its visible width (used on smaller screens).
function scrollFeatured(direction: -1 | 1) {
  if (!grid.value) return;
  grid.value.scrollBy({ left: direction * grid.value.clientWidth * 0.85, behavior: "smooth" });
}
</script>

<template>
  <section id="featured" class="featured-section">
    <div class="section-heading">
      <div>
        <p class="eyebrow">PLACES TO BEGIN</p>
        <h2>Featured Places</h2>
      </div>
      <div class="featured-heading-actions">
        <div class="featured-carousel-controls" role="group" aria-label="Featured places controls">
          <button aria-label="Show previous featured places" type="button" @click="scrollFeatured(-1)">
            <AppIcon name="arrow" :size="18" />
          </button>
          <button aria-label="Show next featured places" type="button" @click="scrollFeatured(1)">
            <AppIcon name="arrow" :size="18" />
          </button>
        </div>
        <NuxtLink to="/explore">View all places <AppIcon name="arrow" :size="18" /></NuxtLink>
      </div>
    </div>
    <div ref="grid" aria-label="Featured places carousel" class="featured-grid" role="region" tabindex="0">
      <DestinationCard v-for="place in featuredPlaces" :key="place.name" v-bind="place" />
    </div>
  </section>
</template>
