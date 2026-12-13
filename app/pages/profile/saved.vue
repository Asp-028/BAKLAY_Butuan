<script setup lang="ts">
useHead({ title: "Saved Places · Baklay Butuan" });
const { savedPlaces } = useMyActivity();
</script>

<template>
  <div id="saved-places">
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">PLAN YOUR NEXT WALK</p>
        <h2>Saved Places</h2>
      </div>
      <span>{{ savedPlaces.length }} saved</span>
    </div>
    <div v-if="savedPlaces.length" class="results-grid">
      <DestinationResultCard v-for="place in savedPlaces" :key="place.name" :place="place" />
    </div>
    <div v-else class="no-results compact-empty">
      <span class="favorite-prompt-icon">
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path :d="heartPath" />
        </svg>
      </span>
      <h3>No saved places yet</h3>
      <p>Use the heart button on any establishment to add it here.</p>
      <AppButton to="/explore">Explore places</AppButton>
    </div>
  </div>
</template>
