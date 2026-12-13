<script setup lang="ts">
import { findEstablishment } from "~/data/establishments";
import type { FeaturedPlace } from "~/types";

// Large card used for featured destinations on the home page.
const props = defineProps<FeaturedPlace>();
const place = computed(() => findEstablishment(props.name));
const photo = computed(() => place.value?.photos[0]);
</script>

<template>
  <article class="place-card">
    <FavoriteButton :place-name="name" />
    <NuxtLink class="place-card-link" :to="placePath(name)">
      <PlaceImage
        :alt="photo ? `Sample editorial photograph representing ${name}` : `${name} photograph unavailable`"
        :fallback="`${placeholder} photo unavailable`"
        :src="photo"
      />
      <div class="place-details">
        <div>
          <p class="place-category">{{ category }}</p>
          <h3>{{ name }}</h3>
          <p v-if="place" class="place-location">{{ place.location }}</p>
        </div>
        <span class="rating" role="img" :aria-label="`${rating} out of 5 stars`"><AppIcon name="star" :size="15" />{{ rating }}<small v-if="place">({{ place.reviews }})</small></span>
      </div>
    </NuxtLink>
  </article>
</template>
