<script setup lang="ts">
import type { Establishment } from "~/types";

// "Request a booking" dialog. Accommodations ask for check-in and check-out
// dates; every other place asks for a date and an arrival time.
const props = defineProps<{ place: Establishment }>();
const emit = defineEmits<{ close: [] }>();

const { requestBooking } = useBookings();

const isStay = computed(() => props.place.category === "Accommodations");
const today = isoDate(new Date());
const details = reactive({ date: "", endDate: "", time: "", guests: 2, note: "" });
const error = ref("");
const submitted = ref(false);

function submit() {
  error.value = bookingError(details, isStay.value);
  if (error.value) return;
  requestBooking(props.place.name, { ...details, note: details.note.trim() });
  submitted.value = true;
}
</script>

<template>
  <AppDialog
    dialog-class="review-modal"
    :labelledby="submitted ? 'booking-confirmation-title' : 'booking-modal-title'"
    @close="emit('close')"
  >
    <div v-if="submitted" class="confirmation-state">
      <span class="confirmation-icon">✓</span>
      <p class="eyebrow">REQUEST SENT</p>
      <h2 id="booking-confirmation-title">Waiting for confirmation.</h2>
      <p>
        {{ place.name }} can now confirm or decline your request. This prototype keeps bookings in
        this browser only, so no real reservation was made.
      </p>
      <AppButton to="/bookings">View My Bookings</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">REQUEST A BOOKING</p>
      <h2 id="booking-modal-title">{{ place.name }}</h2>
      <p class="modal-intro">The establishment reviews every request before it is confirmed.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <div class="form-row">
          <FormField :label="isStay ? 'Check-in' : 'Date'">
            <input v-model="details.date" :min="today" name="date" type="date" />
          </FormField>
          <FormField v-if="isStay" label="Check-out">
            <input v-model="details.endDate" :min="details.date || today" name="endDate" type="date" />
          </FormField>
          <FormField v-else label="Time">
            <input v-model="details.time" :max="CLOSING_TIME" :min="OPENING_TIME" name="time" type="time" />
          </FormField>
        </div>
        <FormField label="Guests">
          <input v-model.number="details.guests" :max="MAX_GUESTS" min="1" name="guests" type="number" />
        </FormField>
        <FormField label="Note (optional)">
          <textarea
            v-model="details.note"
            maxlength="300"
            name="note"
            placeholder="Anything the establishment should know?"
            rows="3"
          />
        </FormField>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit">Send Request</AppButton>
          <AppButton variant="secondary" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
