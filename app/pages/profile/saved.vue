<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import type { SavedPlace } from "~/types/saved-place";
import { useSavedPlaceActions } from "~/composables/use-saved-place-actions";
import { toDestinationViewModel } from "~/utils/destination-adapter";
import { validMessagingId } from "~/utils/messaging";

useHead({ title: "Saved Places · Baklay Butuan" });
const authStore = useAuthStore();
const router = useRouter();
const { savedPlaces, savedRecords, savedLoading, savedError, refreshSavedPlaces } = useMyActivity();
const { getActionAvailability, startChat, unsaveSavedPlace, error: helperError } = useSavedPlaceActions();
const busy = ref(false);
const actionError = ref("");
const actionNotice = ref("");
const modal = ref<{ kind: "book" | "inquire"; place: DestinationViewModel; recordId: string } | null>(null);
let version = 0;

const ownedRecords = computed(() => authStore.isAuthenticated && authStore.isClient
  ? savedRecords.value.filter(record => record.userId === authStore.currentUser?.id) : []);
const visiblePlaces = computed(() => savedPlaces.value.filter(place =>
  ownedRecords.value.some(record => record.destinationId === place.id)));
const unavailableRecords = computed(() => ownedRecords.value.filter(record =>
  !visiblePlaces.value.some(place => place.id === record.destinationId)));
const recordFor = (id: string) => ownedRecords.value.find(record => record.destinationId === id);
const canContact = (place: DestinationViewModel) => {
  const id = place.establishmentId;
  return typeof id === "string" && validMessagingId(id) && id === id.trim();
};
watch([() => authStore.currentUser?.id, () => authStore.currentUser?.role, () => authStore.isAuthenticated], () => {
  version++;
  busy.value = false;
  modal.value = null;
  actionError.value = "";
  actionNotice.value = "";
}, { flush: "sync" });
watch(ownedRecords, records => {
  if (modal.value && !records.some(record => record.id === modal.value?.recordId)) modal.value = null;
});
onBeforeUnmount(() => { version++; });

async function runAction(record: SavedPlace | undefined, kind: "book" | "inquire" | "chat" | "unsave") {
  if (!record || busy.value || savedLoading.value || modal.value ||
      !ownedRecords.value.some(item => item.id === record.id)) return;
  const request = ++version;
  const current = () => request === version && authStore.isAuthenticated &&
    authStore.isClient && authStore.currentUser?.id === record.userId;
  busy.value = true;
  actionError.value = "";
  actionNotice.value = "";
  try {
    if (kind === "unsave") {
      if (!window.confirm("Remove this bookmark?")) return;
      const removed = await unsaveSavedPlace(record);
      if (!current()) return;
      if (removed) actionNotice.value = "Bookmark removed.";
      else actionError.value = helperError.value || "Unable to remove bookmark.";
      return;
    }
    const availability = await getActionAvailability(record);
    if (!current() || !ownedRecords.value.some(item => item.id === record.id)) return;
    if (!availability.actions[kind].allowed || !availability.destination) {
      actionError.value = helperError.value || availability.actions[kind].reason || "Action unavailable.";
      return;
    }
    const place = toDestinationViewModel(availability.destination);
    if (!place || place.id !== record.destinationId) {
      actionError.value = "Destination details unavailable.";
      return;
    }
    if (kind === "chat") {
      const result = await startChat(record);
      if (!current() || !ownedRecords.value.some(item => item.id === record.id)) return;
      if (!result || !validMessagingId(result.id) || result.id !== result.id.trim() ||
          result.clientId !== record.userId || result.destinationId !== record.destinationId ||
          result.establishmentId !== place.establishmentId) {
        actionError.value = helperError.value || "Unable to open a matching conversation.";
        return;
      }
      const failure = await router.push({ path: "/messages", query: { c: result.id } });
      if (current() && failure) actionError.value = "Unable to open Messages. Please try again.";
    } else {
      modal.value = { kind, place, recordId: record.id };
    }
  } catch {
    if (current()) actionError.value = "Unable to complete this action. Please try again.";
  } finally {
    if (current()) busy.value = false;
  }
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
        {{ ownedRecords.length }} saved
      </span>
    </div>

    <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>
    <p v-if="actionNotice" role="status">{{ actionNotice }}</p>
    <p v-if="busy" role="status">Processing saved place action...</p>

    <div
      v-if="!authStore.isAuthenticated || !authStore.isClient"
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

    <template v-else-if="ownedRecords.length">
      <div v-if="visiblePlaces.length" class="results-grid">
        <DestinationResultCard
          v-for="place in visiblePlaces"
          :key="place.id"
          :place="place"
          hide-favorite
        >
          <div class="place-actions saved-place-actions">
            <AppButton v-if="canContact(place) && place.isBookable" :disabled="busy || !!modal" @click="runAction(recordFor(place.id), 'book')">Book</AppButton>
            <AppButton v-if="canContact(place)" variant="secondary" :disabled="busy || !!modal" @click="runAction(recordFor(place.id), 'inquire')">Inquire</AppButton>
            <AppButton v-if="canContact(place)" variant="secondary" :disabled="busy || !!modal" @click="runAction(recordFor(place.id), 'chat')">Chat</AppButton>
            <AppButton variant="secondary" :disabled="busy || !!modal" @click="runAction(recordFor(place.id), 'unsave')">Remove bookmark</AppButton>
          </div>
        </DestinationResultCard>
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
          :disabled="savedLoading || busy || !!modal"
          @click="runAction(record, 'unsave')"
        >
          Remove bookmark
        </AppButton>
      </div>

      <div class="profile-empty-inline">
        <p>
          Booking, inquiry and chat actions use the mock API. Eligibility is checked again before opening an action.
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
    <BookingModal v-if="modal?.kind === 'book'" :place="modal.place" @close="modal = null" />
    <InquiryModal v-if="modal?.kind === 'inquire'" :place="modal.place" @close="modal = null" />
  </div>
</template>
