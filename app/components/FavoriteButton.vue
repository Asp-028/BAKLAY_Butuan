<script setup lang="ts">
// Heart button that saves a place to the signed-in user's Saved Places.
const props = defineProps<{ placeName: string }>();
const { isSaved, toggleFavorite } = useFavorites();
const saved = computed(() => isSaved(props.placeName));
</script>

<template>
  <button
    :aria-label="saved ? `Remove ${placeName} from saved places` : `Save ${placeName}`"
    :aria-pressed="saved"
    :class="['favorite-button', { 'is-saved': saved }]"
    :title="saved ? 'Remove from saved places' : 'Save place'"
    type="button"
    @click.prevent.stop="toggleFavorite(placeName)"
  >
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path :d="heartPath" />
    </svg>
  </button>
</template>
