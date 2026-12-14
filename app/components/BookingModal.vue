<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import { bookingError, isoDate, MAX_GUESTS } from "~/utils/bookings";

const props = defineProps<{ place: DestinationViewModel }>();
const emit = defineEmits<{ close: [] }>();
const { requestBooking, loading, error: apiError } = useBookings();
const { user, isClient, isAuthenticated } = useSession();
const today = isoDate(new Date());
const details = reactive({ bookingDate: "", bookingTime: "", guestCount: 2, notes: "" });
const error = ref("");
const submitted = ref(false);
const submitting = ref(false);
let active = true;
watch([user, isClient, isAuthenticated, () => props.place.id], () => {
  active = false;
  emit("close");
}, { flush: "sync" });
onBeforeUnmount(() => { active = false; });

async function submit() {
  if (submitting.value || loading.value || submitted.value || !active) return;
  if (!isAuthenticated.value || !isClient.value || !props.place.isBookable || !props.place.establishmentId) {
    error.value = "This booking is not available to your account.";
    return;
  }
  const payload = { destinationId: props.place.id, ...details };
  error.value = bookingError(payload);
  if (error.value) return;
  submitting.value = true;
  try {
    const result = await requestBooking(payload);
    if (!active) return;
    if (result) submitted.value = true;
    else error.value = apiError.value || "Unable to submit booking. Please try again.";
  } catch {
    if (active) error.value = "Unable to submit booking. Please try again.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal"
    :labelledby="submitted ? 'booking-confirmation-title' : 'booking-modal-title'"
    :close-disabled="submitting" @close="emit('close')">
    <div v-if="submitted" class="confirmation-state" role="status">
      <span class="confirmation-icon" aria-hidden="true">✓</span>
      <p class="eyebrow">REQUEST SENT</p>
      <h2 id="booking-confirmation-title">Waiting for confirmation.</h2>
      <p>Your request for {{ place.name }} was saved to the mock API. The establishment can confirm or reject it. No real reservation was made.</p>
      <AppButton to="/bookings">View My Bookings</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">REQUEST A BOOKING</p>
      <h2 id="booking-modal-title">{{ place.name }}</h2>
      <p class="modal-intro">Choose a date and time in Philippine time. The establishment reviews each request.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <div class="form-row">
          <FormField label="Date">
            <input v-model="details.bookingDate" :min="today" name="date" type="date" required :disabled="submitting" />
          </FormField>
          <FormField label="Time (Philippine time)">
            <input v-model="details.bookingTime" name="time" type="time" required :disabled="submitting" />
          </FormField>
        </div>
        <FormField label="Guests">
          <input v-model.number="details.guestCount" :max="MAX_GUESTS" min="1" step="1" name="guests" type="number" required :disabled="submitting" />
        </FormField>
        <FormField label="Note (optional)">
          <textarea v-model="details.notes" maxlength="500" name="note" placeholder="Anything the establishment should know?" rows="3" :disabled="submitting" />
        </FormField>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="submitting || loading">{{ submitting ? "Sending..." : "Send Request" }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
