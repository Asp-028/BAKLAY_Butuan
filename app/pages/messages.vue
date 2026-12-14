<script setup lang="ts">
import type { Conversation } from "~/types/messaging";
import { validMessagingId, messageError } from "~/utils/messaging";
import { useDestinationService } from "~/services/destination.service";
import { useAuthService } from "~/services/auth.service";

useHead({ title: "Messages · Baklay Butuan" });
const route = useRoute();
const { user, role, isAuthenticated } = useSession();
const { conversations, selectedConversation, messages, loading, error, refreshConversations, refreshMessages, sendMessage } = useMessaging();
const destinationService = useDestinationService();
const authService = useAuthService();
const requestedId = computed(() => typeof route.query.c === "string" && validMessagingId(route.query.c) ? route.query.c.trim() : "");
const active = computed(() => ready.value && requestedId.value ? conversations.value.find(item => item.id === requestedId.value) : undefined);
const history = computed(() => historyReady.value && active.value?.id === selectedConversation.value?.id ? messages.value : []);
const ready = ref(false);
const historyReady = ref(false);
const refreshing = ref(false);
const listError = ref("");
const historyError = ref("");
const destinationNames = ref<Record<string, string>>({});
const partyNames = ref<Record<string, string>>({});
const namesWarning = ref(false);
const draft = ref("");
const sending = ref(false);
const sendError = ref("");
const sendNotice = ref("");
const composerHelpId = useId();
const composerId = useId();
const canSend = computed(() => isAuthenticated.value && !!active.value && historyReady.value && active.value.id === selectedConversation.value?.id && !refreshing.value && !loading.value && !sending.value);
const log = ref<HTMLElement | null>(null);
let mounted = false;
let version = 0;
let needsRefresh = true;
const otherId = (item: Conversation) => role.value === "establishment" ? item.clientId : item.establishmentId;
const otherParty = (item: Conversation) => partyNames.value[otherId(item)] || `${role.value === "establishment" ? "Client" : "Establishment"} ${otherId(item)}`;
const destinationName = (item: Conversation) => destinationNames.value[item.destinationId] || `Destination ${item.destinationId}`;
const sentLabel = (value: string) => new Date(value).toLocaleString("en-PH", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

async function submitMessage() {
  const id = active.value?.id;
  if (!id || !canSend.value) return;
  sendNotice.value = "";
  const payload = { conversationId: id, content: draft.value.trim() };
  sendError.value = messageError(payload);
  if (sendError.value) return;
  const request = version;
  sending.value = true;
  try {
    const result = await sendMessage(payload);
    if (!mounted || request !== version) return;
    if (result) {
      draft.value = "";
      sendNotice.value = "Message sent.";
    } else {
      sendError.value = error.value || "Unable to send message. Please retry.";
    }
  } catch {
    if (mounted && request === version) sendError.value = "Unable to send message. Please retry.";
  } finally {
    if (mounted && request === version) sending.value = false;
  }
}

async function refresh() {
  if (!mounted || !isAuthenticated.value || !user.value || refreshing.value || loading.value || sending.value) return;
  needsRefresh = false;
  const request = ++version;
  refreshing.value = true;
  ready.value = false;
  historyReady.value = false;
  listError.value = "";
  historyError.value = "";
  namesWarning.value = false;
  try {
    await refreshConversations();
    if (request !== version) return;
    listError.value = error.value || "";
    if (listError.value) return;
    ready.value = true;
    const records = conversations.value.slice();
    const destinationIds = [...new Set(records.map(item => item.destinationId))];
    const partyIds = [...new Set(records.map(otherId))];
    const [destinations, parties] = await Promise.all([
      Promise.allSettled(destinationIds.map(id => destinationService.getDestinationById(id))),
      Promise.allSettled(partyIds.map(id => authService.getProfile(id))),
    ]);
    if (request !== version) return;
    destinationNames.value = Object.fromEntries(destinations.flatMap((result, i) => result.status === "fulfilled" && result.value?.id === destinationIds[i] ? [[result.value.id, result.value.name]] : []));
    partyNames.value = Object.fromEntries(parties.flatMap((result, i) => result.status === "fulfilled" && result.value?.id === partyIds[i] && result.value.role === (role.value === "client" ? "establishment" : "client") ? [[result.value.id, result.value.name]] : []));
    namesWarning.value = destinationIds.some(id => !destinationNames.value[id]) || partyIds.some(id => !partyNames.value[id]);
    if (route.query.c !== undefined && !active.value) {
      historyError.value = "This conversation is unavailable to your account.";
      return;
    }
    if (active.value) {
      const id = active.value.id;
      await refreshMessages(id);
      if (request !== version) return;
      historyError.value = error.value || (selectedConversation.value?.id !== id ? "Unable to load this conversation." : "");
      historyReady.value = !historyError.value;
    }
  } catch {
    if (request === version) {
      if (ready.value) historyError.value = "Unable to load messages. Please retry.";
      else listError.value = "Unable to load conversations. Please retry.";
    }
  } finally {
    if (request === version) refreshing.value = false;
  }
}
watch([user, role, isAuthenticated, () => route.query.c], () => {
  version++;
  draft.value = "";
  sending.value = false;
  sendError.value = "";
  sendNotice.value = "";
  refreshing.value = false;
  ready.value = false;
  historyReady.value = false;
  listError.value = "";
  historyError.value = "";
  destinationNames.value = {};
  partyNames.value = {};
  namesWarning.value = false;
  needsRefresh = true;
}, { flush: "sync" });
watch([user, role, isAuthenticated, () => route.query.c, loading], () => {
  if (needsRefresh && !loading.value) void refresh();
}, { flush: "post" });
watch([historyReady, () => history.value.length], async () => {
  await nextTick();
  log.value?.scrollTo({ top: log.value.scrollHeight });
});
onMounted(() => { mounted = true; void refresh(); });
onBeforeUnmount(() => { mounted = false; version++; });
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <div class="feed-toolbar">
        <div><p class="eyebrow">PRIVATE CHAT</p><h1>Messages</h1></div>
        <div class="feed-filters">
          <AppButton variant="secondary" to="/inquiries">Structured inquiries</AppButton>
          <AppButton variant="secondary" :disabled="refreshing || loading || sending" @click="refresh">{{ refreshing ? "Refreshing..." : "Refresh messages" }}</AppButton>
        </div>
      </div>
      <p class="prototype-note">Messages are stored in the mock API. Refresh to check for new messages.</p>
      <p v-if="listError" class="form-error" role="alert">{{ listError }}</p>
      <p v-if="historyError" class="form-error" role="alert">{{ historyError }}</p>
      <p v-if="sendError" class="form-error" role="alert">{{ sendError }}</p>
      <p v-if="sendNotice" role="status">{{ sendNotice }}</p>
      <p v-if="namesWarning" role="status">Some names could not be loaded. IDs are shown instead.</p>
      <p v-if="!ready && !listError" role="status">Loading conversations...</p>
      <div v-if="ready && conversations.length" :class="['messages-layout', { 'has-thread': active }]">
        <nav class="thread-list" aria-label="Conversations">
          <NuxtLink v-for="conversation in conversations" :key="conversation.id" :aria-current="conversation.id === active?.id ? 'true' : undefined" class="thread-link" :to="{ path: '/messages', query: { c: conversation.id } }">
            <span class="thread-link-top"><strong>{{ otherParty(conversation) }}</strong></span>
            <small>{{ destinationName(conversation) }}</small>
          </NuxtLink>
        </nav>
        <section v-if="active" class="thread" aria-labelledby="thread-title">
          <header class="thread-header">
            <NuxtLink class="thread-back" to="/messages">← All messages</NuxtLink>
            <h2 id="thread-title">{{ otherParty(active) }}</h2>
            <small>{{ destinationName(active) }}</small>
          </header>
          <div ref="log" class="thread-log" role="log" aria-label="Messages" tabindex="0">
            <p v-if="!historyReady && !historyError" class="thread-empty" role="status">Loading messages...</p>
            <p v-if="historyReady && !history.length" class="thread-empty">No messages in this conversation yet.</p>
            <div v-for="message in history" :key="message.id" :class="['message', { 'is-mine': message.senderId === user }]">
              <span class="sr-only">{{ message.senderId === user ? 'You' : otherParty(active) }}:</span>
              <p style="white-space: pre-wrap; overflow-wrap: anywhere">{{ message.content }}</p>
              <small>{{ sentLabel(message.createdAt) }}</small>
            </div>
          </div>
          <form v-if="historyReady" class="thread-compose" novalidate @submit.prevent="submitMessage">
            <FormField label="Your message">
              <textarea :id="composerId" name="message" v-model="draft" rows="2" required :aria-describedby="composerHelpId" :disabled="!canSend" placeholder="Write a message..." />
            </FormField>
            <div class="thread-compose-footer">
            <small :id="composerHelpId">1-1,000 characters. Emoji and multilingual messages are welcome.</small>
            <AppButton type="submit" :disabled="!canSend">{{ sending ? "Sending..." : "Send" }}</AppButton>
            </div>
          </form>
        </section>
        <p v-else class="thread thread-empty">Choose a conversation to read it.</p>
      </div>
      <div v-else-if="ready && !refreshing && !loading" class="no-results compact-empty">
        <h2>No messages yet</h2>
        <p>{{ role === 'establishment' ? 'Chats from clients will appear here.' : 'Start a chat from an eligible destination in the directory or Saved Places.' }}</p>
        <AppButton v-if="role === 'client'" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
