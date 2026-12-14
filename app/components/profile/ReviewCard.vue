
<script setup lang="ts">
import type { ReviewViewModel } from "~/types";
import { destinationPath } from "~/utils/destination-adapter";

const props = defineProps<{
  review: ReviewViewModel;
}>();

const { destinations } = useReviews();

const place = computed(() =>
  destinations.value.find(
    (item) => item.id === props.review.destinationId,
  ),
);

const detailPath = computed(() =>
  place.value
    ? destinationPath(place.value.id)
    : "/explore",
);
</script>

<template>
  <article class="profile-review-card">
    <NuxtLink
      class="profile-review-place"
      :to="detailPath"
    >
      <PlaceImage
        v-if="place"
        :alt="`${place.name} thumbnail`"
        :fallback="`${place.name} photo unavailable`"
        :src="place.photos[0]"
      />

      <ImagePlaceholder
        v-else
        label="Place photo unavailable"
      />

      <span>
        <small>
          {{ place?.category ?? review.category }}
        </small>

        <strong>{{ review.establishment }}</strong>

        <em>
          {{ place?.location ?? "Location unavailable" }}
        </em>
      </span>
    </NuxtLink>

    <div class="profile-review-content">
      <div class="profile-review-meta">
        <span class="feed-stars">
          <AppIcon
            v-for="index in review.rating"
            :key="index"
            name="star"
            :size="14"
          />
        </span>

        <small>{{ review.date }}</small>
      </div>

      <p
        v-if="review.verifiedBooking === true"
        class="review-verification"
      >
        ✓ Verified booking
      </p>

      <p>{{ review.text }}</p>
    </div>
  </article>
</template>
