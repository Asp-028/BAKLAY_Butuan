<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import { destinationPath } from "~/utils/destination-adapter";

const props = defineProps<{
  place: DestinationViewModel;
}>();

const photo = computed(() => props.place.photos[0]);
</script>

<template>
  <article class="place-card">
    <FavoriteButton
      :destination-id="place.id"
      :place-name="place.name"
    />

    <NuxtLink
      class="place-card-link"
      :to="destinationPath(place.id)"
    >
      <PlaceImage
        :alt="
          photo
            ? `Sample editorial photograph representing ${place.name}`
            : `${place.name} photograph unavailable`
        "
        :fallback="`${place.placeholder} photo unavailable`"
        :src="photo"
      />

      <div class="place-details">
        <div>
          <p class="place-category">
            {{ place.placeholder }}
          </p>

          <h3>{{ place.name }}</h3>

          <p class="place-location">
            {{ place.location }}
          </p>
        </div>

        <span
          class="rating"
          role="img"
          :aria-label="`${place.rating} out of 5 stars`"
        >
          <AppIcon name="star" :size="15" />
          {{ place.rating }}
        </span>
      </div>
    </NuxtLink>
  </article>
</template>
