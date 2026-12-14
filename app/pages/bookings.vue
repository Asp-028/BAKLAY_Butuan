<script setup lang="ts">
import { bookingActions } from "~/utils/bookings";
import type { BookingStatus } from "~/types/booking";
import { useDestinationService } from "~/services/destination.service";
import { useAuthService } from "~/services/auth.service";

const { role, user, isAuthenticated } = useSession();
const { bookings, pendingCount, loading, error, refreshBookings, setStatus } = useBookings();
const destinationService = useDestinationService();
const authService = useAuthService();
const isOwner = computed(() => role.value === "establishment");
const title = computed(() => isOwner.value ? "Booking Requests" : "My Bookings");
useHead({ title: () => `${title.value} · Baklay Butuan` });

const status = ref<BookingStatus | "all">("all");
const statusOptions = [
  { value: "all", label: "All bookings" },
  { value: "pending", label: "Pending" },
  { value: "confirmed", label: "Confirmed" },
  { value: "rejected", label: "Rejected" },
  { value: "cancelled", label: "Cancelled" },
  { value: "completed", label: "Completed" },
];
const shown = computed(() => bookings.value.filter(booking => status.value === "all" || booking.status === status.value));
const destinationNames = ref<Record<string, string>>({});
const clientNames = ref<Record<string, string>>({});
const namesWarning = ref(false);
const refreshing = ref(false);
const ready = ref(false);
const pageError = ref("");
const actionError = ref("");
const actionNotice = ref("");
const retrievalError = computed(() => pageError.value);
let version = 0;
let mounted = false;
let needsRefresh = true;

const actionBusy = ref(false);
async function changeStatus(id: string, next: BookingStatus) {
  const item = bookings.value.find(record => record.id === id);
  if (!mounted || !isAuthenticated.value || !user.value || actionBusy.value || refreshing.value || loading.value || !item) return;
  if ((isOwner.value ? item.establishmentId : item.clientId) !== user.value || !bookingActions(role.value, item, new Date()).includes(next)) return;
  const request = version;
  actionBusy.value = true;
  actionError.value = ""; actionNotice.value = "";
  try {
    const ok = await setStatus(id, next);
    if (request !== version || !mounted) return;
    if (ok) actionNotice.value = `Booking ${next}.`;
    else actionError.value = error.value || "Unable to update booking. Please retry.";
  } catch {
    if (request === version && mounted) actionError.value = "Unable to update booking. Please retry.";
  } finally { if (request === version && mounted) actionBusy.value = false; }
}

async function refresh() {
  if (!mounted || !isAuthenticated.value || !user.value || refreshing.value || loading.value || actionBusy.value) return;
  needsRefresh = false;
  const request = ++version;
  refreshing.value = true;
  namesWarning.value = false;
  pageError.value = "";
  actionError.value = ""; actionNotice.value = "";
  try {
    await refreshBookings();
    if (request !== version) return;
    // Snapshot retrieval errors only; card mutations own their feedback.
    pageError.value = error.value || "";
    ready.value = !pageError.value;
    if (pageError.value) return;
    const records = bookings.value.slice();
    const destinationIds = [...new Set(records.map(booking => booking.destinationId))];
    const clientIds = isOwner.value ? [...new Set(records.map(booking => booking.clientId))] : [];
    const [destinations, clients] = await Promise.all([
      Promise.allSettled(destinationIds.map(id => destinationService.getDestinationById(id))),
      Promise.allSettled(clientIds.map(id => authService.getProfile(id))),
    ]);
    if (request !== version) return;
    destinationNames.value = Object.fromEntries(destinations.flatMap((result, index) =>
      result.status === "fulfilled" && result.value && result.value.id === destinationIds[index] ? [[result.value.id, result.value.name]] : []));
    clientNames.value = Object.fromEntries(clients.flatMap((result, index) =>
      result.status === "fulfilled" && result.value && result.value.id === clientIds[index] && result.value.role === "client" ? [[result.value.id, result.value.name]] : []));
    namesWarning.value = destinationIds.some(id => !destinationNames.value[id]) || clientIds.some(id => !clientNames.value[id]);
  } catch {
    if (request === version) { ready.value = false; pageError.value = "Unable to load bookings. Please try again."; }
  } finally {
    if (request === version) refreshing.value = false;
  }
}

watch([user, role, isAuthenticated], () => {
  version++;
  actionBusy.value = false;
  refreshing.value = false;
  ready.value = false;
  status.value = "all";
  pageError.value = "";
  actionError.value = ""; actionNotice.value = "";
  destinationNames.value = {};
  clientNames.value = {};
  namesWarning.value = false;
  needsRefresh = true;
}, { flush: "sync" });
watch([user, role, isAuthenticated, loading], () => {
  if (needsRefresh && !loading.value) void refresh();
}, { flush: "post" });
onMounted(() => { mounted = true; void refresh(); });
onBeforeUnmount(() => { mounted = false; version++; });
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <div class="feed-toolbar">
        <div>
          <p class="eyebrow">{{ isOwner ? "MANAGE YOUR REQUESTS" : "PLAN YOUR VISIT" }}</p>
          <h1>{{ title }}</h1>
          <p v-if="ready && !retrievalError" class="activity-summary" role="status">
            {{ pendingCount }} {{ isOwner ? "waiting for your reply" : "waiting for confirmation" }}
          </p>
        </div>
        <div class="feed-filters">
          <SelectField v-model="status" label="Status" :options="statusOptions" />
          <AppButton variant="secondary" :disabled="refreshing || loading || actionBusy" @click="refresh">
            {{ refreshing ? "Refreshing..." : "Refresh bookings" }}
          </AppButton>
        </div>
      </div>
      <p class="prototype-note">Bookings are stored in the mock API. No real reservation or payment is made.</p>
      <p v-if="retrievalError" class="form-error" role="alert">{{ retrievalError }} Use Refresh bookings to retry.</p>
      <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>
      <p v-if="actionNotice" role="status">{{ actionNotice }}</p>
      <p v-if="namesWarning" role="status">Some names could not be loaded. IDs are shown instead; refresh to retry.</p>
      <p v-if="!ready && (refreshing || loading || !retrievalError)" role="status">Loading bookings...</p>
      <div v-if="ready && shown.length" class="booking-list">
        <BookingCard v-for="booking in shown" :key="booking.id" :booking="booking" :busy="actionBusy || refreshing" @change-status="changeStatus"
          :destination-name="destinationNames[booking.destinationId]" :client-name="clientNames[booking.clientId]" />
      </div>
      <div v-else-if="ready && !retrievalError && !refreshing && !loading" class="no-results compact-empty">
        <h2>{{ bookings.length ? "No bookings with this status" : "No bookings yet" }}</h2>
        <p>{{ isOwner ? "Requests from clients will appear here." : "Open a bookable place in the directory to request a booking." }}</p>
        <AppButton v-if="!isOwner" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
