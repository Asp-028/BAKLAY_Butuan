<script setup lang="ts">
// "Send an inquiry" dialog. Each inquiry opens its own thread in Messages.
const props = defineProps<{ establishment: string }>();
const emit = defineEmits<{ close: [] }>();

const { user, displayName } = useSession();
const { startConversation } = useConversations();

const topics = [
  "Rates and availability",
  "Opening hours",
  "Groups and events",
  "Directions and access",
  "Something else",
];

const topic = ref("");
const text = ref("");
const error = ref("");
const conversationId = ref("");

function submit() {
  error.value = "";
  if (!topic.value) error.value = "Choose a topic.";
  else if (text.value.trim().length < 10) error.value = "Write at least 10 characters.";
  if (error.value || !user.value) return;

  conversationId.value = startConversation(
    {
      kind: "inquiry",
      topic: topic.value,
      establishment: props.establishment,
      clientId: user.value,
      clientName: displayName.value,
    },
    text.value.trim(),
  );
}
</script>

<template>
  <AppDialog
    dialog-class="review-modal"
    :labelledby="conversationId ? 'inquiry-confirmation-title' : 'inquiry-modal-title'"
    @close="emit('close')"
  >
    <div v-if="conversationId" class="confirmation-state">
      <span class="confirmation-icon">✓</span>
      <p class="eyebrow">INQUIRY SENT</p>
      <h2 id="inquiry-confirmation-title">Your question is on its way.</h2>
      <p>
        Replies from {{ establishment }} will appear in Messages. This prototype keeps messages in
        this browser only.
      </p>
      <AppButton :to="`/messages?c=${conversationId}`">Open in Messages</AppButton>
    </div>
    <template v-else>
      <p class="eyebrow">SEND AN INQUIRY</p>
      <h2 id="inquiry-modal-title">Ask {{ establishment }}</h2>
      <p class="modal-intro">Get the details you need before you visit.</p>
      <form class="review-form" novalidate @submit.prevent="submit">
        <SelectField v-model="topic" label="Topic" name="topic" :options="topics" placeholder="Select a topic" />
        <FormField label="Your question">
          <textarea v-model="text" maxlength="1000" name="question" placeholder="What would you like to know?" rows="5" />
        </FormField>
        <p v-if="error" class="form-error" role="alert">{{ error }}</p>
        <div class="form-actions">
          <AppButton type="submit">Send Inquiry</AppButton>
          <AppButton variant="secondary" @click="emit('close')">Cancel</AppButton>
        </div>
      </form>
    </template>
  </AppDialog>
</template>
