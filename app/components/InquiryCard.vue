<script setup lang="ts">
import type { Inquiry } from "~/types/inquiry";
import { inquiryActions, inquiryResponseError, type InquiryAction } from "~/utils/inquiries";
const props = defineProps<{ inquiry: Inquiry; destinationName?: string; clientName?: string; busy?: boolean }>();
const emit = defineEmits<{ act: [id: string, action: InquiryAction, response: string] }>();
const { role, user, isAuthenticated } = useSession();
const { loading } = useInquiries();
const response = ref("");
const feedback = ref("");
const responseHelpId = useId();
const responseId = useId();
const actions = computed(() => isAuthenticated.value ? inquiryActions(role.value, user.value, props.inquiry) : []);
watch([user, role, isAuthenticated, () => props.inquiry.id], () => {
  response.value = ""; feedback.value = "";
}, { flush: "sync" });
function act(action: InquiryAction) {
  if (props.busy || loading.value || !actions.value.includes(action)) return;
  feedback.value = "";
  const payload = { response: response.value.trim() };
  if (action === "respond") {
    feedback.value = inquiryResponseError(payload);
    if (feedback.value) return;
  } else if (!window.confirm(action === "cancel" ? "Cancel this inquiry?" : "Close this inquiry?")) return;
  emit("act", props.inquiry.id, action, payload.response);
}
</script>
<template>
  <article class="booking-card">
    <div class="booking-card-heading">
      <h3>{{ inquiry.subject }}</h3>
      <span class="status-badge" :class="`status-badge--${inquiry.status === 'answered' ? 'confirmed' : inquiry.status === 'closed' ? 'completed' : inquiry.status}`">{{ inquiry.status }}</span>
    </div>
    <p><NuxtLink :to="`/destinations/${encodeURIComponent(inquiry.destinationId)}`">{{ destinationName || `Destination ${inquiry.destinationId}` }}</NuxtLink></p>
    <p v-if="role === 'establishment'">From: {{ clientName || `Client ${inquiry.clientId}` }}</p>
    <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ inquiry.message }}</p>
    <div v-if="typeof inquiry.response === 'string'">
      <strong>Establishment response</strong>
      <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ inquiry.response }}</p>
    </div>
    <form v-if="actions.includes('respond')" class="review-form" novalidate @submit.prevent="act('respond')">
      <FormField label="Your response"><textarea :id="responseId" name="response" v-model="response" rows="4" :aria-describedby="responseHelpId" required :disabled="busy || loading" /></FormField>
      <small :id="responseHelpId">10-1,000 characters, including at least one letter.</small>
      <AppButton type="submit" :disabled="busy || loading">{{ busy ? 'Sending...' : 'Send response' }}</AppButton>
    </form>
    <div v-if="actions.includes('cancel') || actions.includes('close')" class="form-actions">
      <AppButton v-if="actions.includes('cancel')" variant="secondary" :disabled="busy || loading" @click="act('cancel')">Cancel inquiry</AppButton>
      <AppButton v-if="actions.includes('close')" variant="secondary" :disabled="busy || loading" @click="act('close')">Close inquiry</AppButton>
    </div>
    <p v-if="feedback" class="form-error" role="alert">{{ feedback }}</p>
  </article>
</template>
