<script setup lang="ts">
import { storeToRefs } from "pinia";
import { useDestinationStore } from "~/stores/destination";
import {
  toDestinationViewModels,
} from "~/utils/destination-adapter";

const destinationStore = useDestinationStore();

const {
  featuredDestinations,
  loading,
  error,
} = storeToRefs(destinationStore);

const featuredPlaces = computed(() =>
  toDestinationViewModels(featuredDestinations.value),
);

const grid = ref<HTMLElement | null>(null);

async function loadFeaturedPlaces() {
  await destinationStore.fetchFeaturedDestinations();
}

onMounted(loadFeaturedPlaces);

// Preserve the existing carousel behavior.
function scrollFeatured(direction: -1 | 1) {
  if (!grid.value) return;

  grid.value.scrollBy({
    left: direction * grid.value.clientWidth * 0.85,
    behavior: "smooth",
  });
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
        <div
          class="featured-carousel-controls"
          role="group"
          aria-label="Featured places controls"
        >
          <button
            aria-label="Show previous featured places"
            type="button"
            :disabled="loading || !featuredPlaces.length"
            @click="scrollFeatured(-1)"
          >
            <AppIcon name="arrow" :size="18" />
          </button>

          <button
            aria-label="Show next featured places"
            type="button"
            :disabled="loading || !featuredPlaces.length"
            @click="scrollFeatured(1)"
          >
            <AppIcon name="arrow" :size="18" />
          </button>
        </div>

        <NuxtLink to="/explore">
          View all places
          <AppIcon name="arrow" :size="18" />
        </NuxtLink>
      </div>
    </div>

    <div
      v-if="loading"
      class="no-results"
      role="status"
    >
      <h3>Loading featured places...</h3>
      <p>Discovering places worth exploring.</p>
    </div>

    <div
      v-else-if="error"
      class="no-results"
      role="alert"
    >
      <h3>Unable to load featured places</h3>
      <p>{{ error }}</p>

      <AppButton @click="loadFeaturedPlaces">
        Try Again
      </AppButton>
    </div>

    <div
      v-else-if="!featuredPlaces.length"
      class="no-results"
    >
      <h3>No featured places available</h3>
      <p>Explore our directory to discover more destinations.</p>

      <AppButton to="/explore">
        Browse Places
      </AppButton>
    </div>

    <div
      v-else
      ref="grid"
      aria-label="Featured places carousel"
      class="featured-grid"
      role="region"
      tabindex="0"
    >
      <DestinationCard
        v-for="place in featuredPlaces"
        :key="place.id"
        :place="place"
      />
    </div>
  </section>
</template>
