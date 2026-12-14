<script setup lang="ts">
const { role, managedPlace } = useSession();
const { bookings, pendingCount } = useBookings();

const isOwner = computed(() => role.value === "establishment");
const title = computed(() => (isOwner.value ? "Booking Requests" : "My Bookings"));
useHead({ title: () => `${title.value} · Baklay Butuan` });

const status = ref("all");
const statusOptions = [
  { value: "all", label: "All bookings" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "declined", label: "Declined" },
  { value: "cancelled", label: "Cancelled" },
];

const shown = computed(() =>
  bookings.value.filter((booking) => status.value === "all" || booking.status === status.value),
);
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <div class="feed-toolbar">
        <div>
          <p class="eyebrow">{{ isOwner ? managedPlace.toUpperCase() : "PLAN YOUR VISIT" }}</p>
          <h1>{{ title }}</h1>
          <p class="activity-summary" role="status">
            {{ pendingCount }} {{ isOwner ? "waiting for your reply" : "waiting for confirmation" }}
          </p>
        </div>
        <div class="feed-filters">
          <SelectField v-model="status" label="Status" :options="statusOptions" />
        </div>
      </div>
      <p class="prototype-note">
        Prototype bookings are kept in this browser only. No real reservation or payment is made.
      </p>
      <div v-if="shown.length" class="booking-list">
        <BookingCard v-for="booking in shown" :key="booking.id" :booking="booking" />
      </div>
      <div v-else class="no-results compact-empty">
        <h2>{{ bookings.length ? "No bookings with this status" : "No bookings yet" }}</h2>
        <p>
          {{
            isOwner
              ? "Requests from clients will appear here."
              : "Open any place in the directory to request a booking."
          }}
        </p>
        <AppButton v-if="!isOwner" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
