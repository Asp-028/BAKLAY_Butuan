
<script setup lang="ts">
const props = defineProps<{
  destinationId: string;
  placeName: string;
}>();

const {
  isSaved,
  toggleFavorite,
  loading,
  canSave,
  error,
} = useFavorites();

const authStore = useAuthStore();

const saved = computed(() =>
  isSaved(props.destinationId)
);

const disabled = computed(
  () =>
    loading.value ||
    (authStore.isAuthenticated && !canSave.value)
);

const buttonTitle = computed(() => {
  if (authStore.isAuthenticated && !canSave.value) {
    return "Only client accounts can save places";
  }

  if (loading.value) {
    return "Updating saved places...";
  }

  if (error.value) {
    return error.value;
  }

  return saved.value
    ? "Remove from saved places"
    : "Save place";
});
</script>

<template>
  <button
    :aria-label="
      saved
        ? `Remove ${placeName} from saved places`
        : `Save ${placeName}`
    "
    :aria-pressed="saved"
    :aria-busy="loading"
    :class="['favorite-button', { 'is-saved': saved }]"
    :title="buttonTitle"
    :disabled="disabled"
    type="button"
    @click.prevent.stop="
      toggleFavorite(destinationId, placeName)
    "
  >
    <svg aria-hidden="true" viewBox="0 0 24 24">
      <path :d="heartPath" />
    </svg>
  </button>
</template>
