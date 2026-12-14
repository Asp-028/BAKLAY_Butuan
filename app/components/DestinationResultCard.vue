<script setup lang="ts">
import type {
  Establishment,
  DestinationViewModel,
} from "~/types";

import { destinationPath } from "~/utils/destination-adapter";
import { placePath } from "~/utils/places";

const props = defineProps<{
  place: Establishment | DestinationViewModel;
  hideFavorite?: boolean;
}>();

const { ratingFor } = useReviews();

const isApiDestination = computed(
  () => "id" in props.place,
);

const score = computed(() => {
  if (isApiDestination.value) {
    return {
      rating: Number(props.place.rating),
      count: null,
    };
  }

  return ratingFor(props.place);
});

const detailPath = computed(() => {
  if ("id" in props.place) {
    return destinationPath(props.place.id);
  }

  return placePath(props.place.name);
});

const photo = computed(() => props.place.photos[0]);
</script>

<template>
  <article class="result-card">
    <FavoriteButton
      v-if="!hideFavorite && 'id' in place"
      :destination-id="place.id"
      :place-name="place.name"
    />

    <NuxtLink
      class="result-card-link"
      :to="detailPath"
      :aria-label="`View ${place.name}`"
    >
      <PlaceImage
        :alt="
          photo
            ? `Sample editorial photograph representing ${place.name}`
            : `${place.name} photograph unavailable`
        "
        :fallback="`${place.name} photo unavailable`"
        :src="photo"
      />

      <div class="result-card-content">
        <div class="result-card-topline">
          <span>{{ place.category }}</span>

          <span class="rating" role="img" :aria-label="`${score.rating.toFixed(1)} out of 5 stars`">
            <AppIcon name="star" :size="14" />
            {{ score.rating.toFixed(1) }}
            <template v-if="score.count !== null">
              ({{ score.count }})
            </template>
          </span>
        </div>

        <h3>{{ place.name }}</h3>

        <p class="result-location">
          {{ place.location }}
        </p>

        <p>{{ place.description }}</p>

        <span class="text-link">
          View place
          <AppIcon name="arrow" :size="16" />
        </span>
      </div>
    </NuxtLink>
    <slot />
  </article>
</template>
