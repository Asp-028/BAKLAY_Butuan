<script setup lang="ts">
import type { Booking, BookingStatus } from "~/types";

// One booking, with the status changes the signed-in role may make.
const props = defineProps<{ booking: Booking }>();

const { role } = useSession();
const { setStatus } = useBookings();

const isOwner = computed(() => role.value === "establishment");
const actions = computed(() => bookingActions(role.value, props.booking));
const heading = computed(() => (isOwner.value ? props.booking.clientName : props.booking.establishment));

const actionLabels: Partial<Record<BookingStatus, string>> = {
  confirmed: "Confirm",
  declined: "Decline",
  cancelled: "Cancel booking",
};

function change(status: BookingStatus) {
  if (status === "cancelled" && !window.confirm("Cancel this booking?")) return;
  setStatus(props.booking.id, status);
}
</script>

<template>
  <article class="booking-card">
    <div class="booking-card-heading">
      <h3>
        <template v-if="isOwner">{{ heading }}</template>
        <NuxtLink v-else :to="placePath(booking.establishment)">{{ heading }}</NuxtLink>
      </h3>
      <span :class="['status-badge', `status-badge--${booking.status}`]">{{ booking.status }}</span>
    </div>
    <dl class="booking-details">
      <div>
        <dt>{{ booking.endDate ? "Check-in" : "Date" }}</dt>
        <dd>{{ formatDate(booking.date) }}</dd>
      </div>
      <div>
        <dt>{{ booking.endDate ? "Check-out" : "Time" }}</dt>
        <dd>{{ booking.endDate ? formatDate(booking.endDate) : formatTime(booking.time) }}</dd>
      </div>
      <div>
        <dt>Guests</dt>
        <dd>{{ booking.guests }}</dd>
      </div>
    </dl>
    <p v-if="booking.note" class="booking-note">“{{ booking.note }}”</p>
    <div class="booking-actions">
      <AppButton
        v-for="status in actions"
        :key="status"
        :aria-label="`${actionLabels[status]}: ${heading}, ${formatDate(booking.date)}`"
        :variant="status === 'confirmed' ? 'primary' : 'secondary'"
        @click="change(status)"
      >
        {{ actionLabels[status] }}
      </AppButton>
      <AppButton :to="`/messages?booking=${booking.id}`" variant="secondary">Message</AppButton>
    </div>
  </article>
</template>
