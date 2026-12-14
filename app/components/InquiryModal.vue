<script setup lang="ts">
import type { DestinationViewModel } from "~/types";
import { inquiryError } from "~/utils/inquiries";

const props = defineProps<{ place: DestinationViewModel }>();
const emit = defineEmits<{ close: [] }>();
const { user, isClient, isAuthenticated } = useSession();
const { submitInquiry, loading, error: apiError } = useInquiries();
const subject = ref("");
const message = ref("");
const error = ref("");
const submitting = ref(false);
const submitted = ref(false);
let active = true;
watch([user, isClient, isAuthenticated, () => props.place.id, () => props.place.establishmentId], () => {
  active = false;
  emit("close");
}, { flush: "sync" });
onBeforeUnmount(() => { active = false; });

async function submit() {
  if (!active || submitting.value || loading.value || submitted.value) return;
  if (!isAuthenticated.value || !isClient.value || !user.value || !props.place.establishmentId) {
    error.value = "This inquiry is not available to your account.";
    return;
  }
  const payload = { destinationId: props.place.id, subject: subject.value.trim(), message: message.value.trim() };
  error.value = inquiryError(payload);
  if (error.value) return;
  submitting.value = true;
  try {
    const result = await submitInquiry(payload);
    if (!active) return;
    if (result) submitted.value = true;
    else error.value = apiError.value || "Unable to send inquiry. Please try again.";
  } catch {
    if (active) error.value = "Unable to send inquiry. Please try again.";
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <AppDialog dialog-class="review-modal"
    :labelledby="submitted ? 'inquiry-confirmation-title' : 'inquiry-modal-title'"
    :close-disabled="submitting" @close="emit('close')">
    <div v-if="submitted" class="confirmation-state" role="status">
      <span class="confirmation-icon" aria-hidden="true">✓</span>
      <p class="eyebrow">INQUIRY SENT</p>
      <h2 id="inquiry-confirmation-title">Your question is on its way.</h2>
      <p>Your inquiry about {{ place.name }} was saved to the mock API. The establishment can respond to it.</p>
      <AppButton to="/inquiries">View My Inquiries</AppButton>
      <AppButton variant="secondary" @click="emit('close')">Done</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">SEND AN INQUIRY</p>
      <h2 id="inquiry-modal-title">Ask about {{ place.name }}</h2>
      <p class="modal-intro">Get the details you need before you visit.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <FormField label="Subject">
          <input v-model="subject" name="subject" type="text" required :disabled="submitting" aria-describedby="inquiry-subject-help" placeholder="e.g. Opening hours" />
        </FormField>
        <small id="inquiry-subject-help">5–100 characters, including at least one letter.</small>
        <FormField label="Your question">
          <textarea v-model="message" name="question" required :disabled="submitting" aria-describedby="inquiry-message-help" placeholder="What would you like to know?" rows="5" />
        </FormField>
        <small id="inquiry-message-help">10–1,000 characters, including at least one letter.</small>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit" :disabled="submitting || loading">{{ submitting ? "Sending..." : "Send Inquiry" }}</AppButton>
          <AppButton variant="secondary" :disabled="submitting" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
