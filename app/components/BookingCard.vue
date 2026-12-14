<script setup lang="ts">
import type { Booking, BookingStatus } from "~/types/booking";
import { bookingActions, formatDate, formatTime } from "~/utils/bookings";

const props = defineProps<{ booking: Booking; destinationName?: string; clientName?: string; busy?: boolean }>();
const { role, user, isAuthenticated } = useSession();
const { loading } = useBookings();
const emit = defineEmits<{ changeStatus: [id: string, status: BookingStatus] }>();
const isOwner = computed(() => role.value === "establishment");
const destination = computed(() => props.destinationName || `Destination ${props.booking.destinationId}`);
const heading = computed(() => isOwner.value ? (props.clientName || `Client ${props.booking.clientId}`) : destination.value);
const now = ref(new Date());
let timer: ReturnType<typeof setInterval> | undefined;
onMounted(() => { timer = setInterval(() => { now.value = new Date(); }, 15000); });
onBeforeUnmount(() => { if (timer !== undefined) clearInterval(timer); });
const actions = computed(() => {
  if (!isAuthenticated.value || !user.value) return [];
  if (isOwner.value ? props.booking.establishmentId !== user.value : props.booking.clientId !== user.value) return [];
  return bookingActions(role.value, props.booking, now.value);
});
const actionLabels: Partial<Record<BookingStatus, string>> = {
  confirmed: "Confirm", rejected: "Reject", cancelled: "Cancel booking", completed: "Mark completed",
};
function change(status: BookingStatus) {
  if (props.busy || loading.value || !actions.value.includes(status)) return;
  if (status === "cancelled" && !window.confirm("Cancel this booking?")) return;
  emit("changeStatus", props.booking.id, status);
}
</script>

<template>
  <article class="booking-card">
    <div class="booking-card-heading">
      <h3>
        <template v-if="isOwner">{{ heading }}</template>
        <NuxtLink v-else :to="`/destinations/${encodeURIComponent(booking.destinationId)}`">{{ heading }}</NuxtLink>
      </h3>
      <span :class="['status-badge', `status-badge--${booking.status}`]">{{ booking.status }}</span>
    </div>
    <p v-if="isOwner">{{ destination }}</p>
    <dl class="booking-details">
      <div><dt>Date</dt><dd>{{ formatDate(booking.bookingDate) }}</dd></div>
      <div><dt>Time (PH)</dt><dd>{{ formatTime(booking.bookingTime) }}</dd></div>
      <div><dt>Guests</dt><dd>{{ booking.guestCount }}</dd></div>
    </dl>
    <p v-if="booking.notes" class="booking-note">“{{ booking.notes }}”</p>
    <div class="booking-actions">
      <AppButton v-for="status in actions" :key="status"
        :aria-label="`${actionLabels[status]}: ${heading}, ${formatDate(booking.bookingDate)}`"
        :variant="status === 'confirmed' ? 'primary' : 'secondary'"
        :disabled="busy || loading" @click="change(status)">
        {{ actionLabels[status] }}
      </AppButton>
      <AppButton variant="secondary" to="/messages">Open Messages</AppButton>
    </div>
  </article>
</template>
