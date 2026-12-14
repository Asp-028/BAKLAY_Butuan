<script setup lang="ts">
import { inquiryActions, inquiryResponseError, type InquiryAction } from "~/utils/inquiries";
import type { InquiryStatus } from "~/types/inquiry";
import { useDestinationService } from "~/services/destination.service";
import { useAuthService } from "~/services/auth.service";

const { role, user, isAuthenticated } = useSession();
const { inquiries, loading, error, refreshInquiries, respondToInquiry, cancelInquiry, closeInquiry } = useInquiries();
const destinationService = useDestinationService();
const authService = useAuthService();
const isOwner = computed(() => role.value === "establishment");
const title = computed(() => isOwner.value ? "Received Inquiries" : "My Inquiries");
useHead({ title: () => `${title.value} · Baklay Butuan` });

const status = ref<InquiryStatus | "all">("all");
const statusOptions = [
  { value: "all", label: "All inquiries" },
  { value: "pending", label: "Pending" },
  { value: "answered", label: "Answered" },
  { value: "cancelled", label: "Cancelled" },
  { value: "closed", label: "Closed" },
];
const shown = computed(() => inquiries.value.filter(inquiry => status.value === "all" || inquiry.status === status.value));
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
async function act(id: string, action: InquiryAction, response: string) {
  const item = inquiries.value.find(record => record.id === id);
  if (!mounted || !isAuthenticated.value || !user.value || actionBusy.value || refreshing.value || loading.value || !item || !inquiryActions(role.value, user.value, item).includes(action)) return;
  actionError.value = ""; actionNotice.value = "";
  if (action === "respond") {
    actionError.value = inquiryResponseError({ response });
    if (actionError.value) return;
  }
  const request = version;
  actionBusy.value = true;
  try {
    const ok = action === "respond" ? await respondToInquiry(id, { response }) : action === "cancel" ? await cancelInquiry(id) : await closeInquiry(id);
    if (request !== version || !mounted) return;
    if (ok) actionNotice.value = "Inquiry updated.";
    else actionError.value = error.value || "Unable to update inquiry. Please retry.";
  } catch {
    if (request === version && mounted) actionError.value = "Unable to update inquiry. Please retry.";
  } finally { if (request === version && mounted) actionBusy.value = false; }
}

async function refresh() {
  if (!mounted || !isAuthenticated.value || !user.value || refreshing.value || loading.value || actionBusy.value) return;
  needsRefresh = false;
  const request = ++version;
  refreshing.value = true;
  namesWarning.value = false;
  pageError.value = "";
  actionError.value = "";
  actionNotice.value = "";
  try {
    await refreshInquiries();
    if (request !== version) return;
    // Snapshot retrieval errors only; card mutations own their feedback.
    pageError.value = error.value || "";
    ready.value = !pageError.value;
    if (pageError.value) return;
    const records = inquiries.value.slice();
    const destinationIds = [...new Set(records.map(inquiry => inquiry.destinationId))];
    const clientIds = isOwner.value ? [...new Set(records.map(inquiry => inquiry.clientId))] : [];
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
    if (request === version) { ready.value = false; pageError.value = "Unable to load inquiries. Please try again."; }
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
  actionError.value = "";
  actionNotice.value = "";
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
          <p class="eyebrow">{{ isOwner ? "MANAGE YOUR INQUIRIES" : "ASK BEFORE YOU VISIT" }}</p>
          <h1>{{ title }}</h1>
          <p v-if="ready && !retrievalError" class="activity-summary" role="status">
            {{ inquiries.filter(item => item.status === "pending").length }} pending inquiries
          </p>
        </div>
        <div class="feed-filters inquiry-filters">
          <SelectField v-model="status" label="Status" :options="statusOptions" />
          <AppButton variant="secondary" to="/messages">Private messages</AppButton>
          <AppButton variant="secondary" :disabled="refreshing || loading || actionBusy" @click="refresh">
            {{ refreshing ? "Refreshing..." : "Refresh inquiries" }}
          </AppButton>
        </div>
      </div>
      <p class="prototype-note">Inquiries are stored in the mock API. Refresh to check for responses.</p>
      <p v-if="retrievalError" class="form-error" role="alert">{{ retrievalError }} Use Refresh inquiries to retry.</p>
      <p v-if="actionError" class="form-error" role="alert">{{ actionError }}</p>
      <p v-if="actionNotice" role="status">{{ actionNotice }}</p>
      <p v-if="namesWarning" role="status">Some names could not be loaded. IDs are shown instead; refresh to retry.</p>
      <p v-if="!ready && (refreshing || loading || !retrievalError)" role="status">Loading inquiries...</p>
      <div v-if="ready && shown.length" class="booking-list">
        <InquiryCard v-for="inquiry in shown" :key="inquiry.id" :inquiry="inquiry" :busy="actionBusy || refreshing" @act="act"
          :destination-name="destinationNames[inquiry.destinationId]" :client-name="clientNames[inquiry.clientId]" />
      </div>
      <div v-else-if="ready && !retrievalError && !refreshing && !loading" class="no-results compact-empty">
        <h2>{{ inquiries.length ? "No inquiries with this status" : "No inquiries yet" }}</h2>
        <p>{{ isOwner ? "Inquiries from clients will appear here." : "Open a place with an establishment account to send an inquiry." }}</p>
        <AppButton v-if="!isOwner" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
