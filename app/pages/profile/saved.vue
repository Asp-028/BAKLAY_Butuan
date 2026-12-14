
<script setup lang="ts">
useHead({ title: "Saved Places · Baklay Butuan" });

const authStore = useAuthStore();

const {
  savedPlaces,
  savedRecords,
  savedLoading,
  savedError,
  refreshSavedPlaces,
} = useMyActivity();

const unavailableRecords = computed(() => {
  const visibleIds = new Set(
    savedPlaces.value.map((place) => place.id)
  );

  return savedRecords.value.filter(
    (record) => !visibleIds.has(record.destinationId)
  );
});

const savedPlaceStore = useSavedPlaceStore();

async function removeUnavailable(destinationId: string) {
  await savedPlaceStore.unsavePlace(destinationId);
}
</script>

<template>
  <div id="saved-places">
    <div class="profile-section-heading">
      <div>
        <p class="eyebrow">PLAN YOUR NEXT WALK</p>
        <h2>Saved Places</h2>
      </div>

      <span v-if="!savedLoading && !savedError && authStore.isClient">
        {{ savedRecords.length }} saved
      </span>
    </div>

    <div
      v-if="!authStore.isClient"
      class="no-results compact-empty"
    >
      <h3>Saved Places is for client accounts</h3>
      <p>Establishment accounts cannot bookmark destinations.</p>
      <AppButton to="/explore">Explore places</AppButton>
    </div>

    <div
      v-else-if="savedLoading"
      class="no-results compact-empty"
      role="status"
    >
      <h3>Loading saved places...</h3>
      <p>Retrieving your bookmarks.</p>
    </div>

    <div
      v-else-if="savedError"
      class="no-results compact-empty"
      role="alert"
    >
      <h3>Unable to load saved places</h3>
      <p>{{ savedError }}</p>
      <AppButton @click="refreshSavedPlaces">
        Try Again
      </AppButton>
    </div>

    <template v-else-if="savedRecords.length">
      <div v-if="savedPlaces.length" class="results-grid">
        <DestinationResultCard
          v-for="place in savedPlaces"
          :key="place.id"
          :place="place"
        />
      </div>

      <div
        v-for="record in unavailableRecords"
        :key="record.id"
        class="no-results compact-empty"
      >
        <h3>Destination unavailable</h3>
        <p>This bookmarked destination cannot be displayed.</p>

        <AppButton
          variant="secondary"
          :disabled="savedLoading"
          @click="removeUnavailable(record.destinationId)"
        >
          Remove bookmark
        </AppButton>
      </div>

      <div class="profile-empty-inline">
        <p>
          Booking, inquiry, and chat options will be available
          when their interfaces are integrated.
        </p>
      </div>
    </template>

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
