<script setup lang="ts">
import { establishments } from "~/data/establishments";
import type { Conversation } from "~/types";

useHead({ title: "Messages · Baklay Butuan" });

// ?c=<id> opens a thread. ?to=<place slug> and ?booking=<id> open the direct
// chat with that place or client, which is created by its first message.
const route = useRoute();
const { user, role, displayName } = useSession();
const { bookings } = useBookings();
const { conversations, unreadIn, startConversation, sendMessage, markRead } = useConversations();

const chatTarget = computed(() => {
  const booking = bookings.value.find((item) => item.id === route.query.booking);
  if (booking) {
    const { establishment, clientId, clientName } = booking;
    return { establishment, clientId, clientName };
  }
  const place = establishments.find((item) => slugify(item.name) === route.query.to);
  if (!place || !user.value || role.value !== "client") return undefined;
  return { establishment: place.name, clientId: user.value, clientName: displayName.value };
});

const active = computed(() => {
  const target = chatTarget.value;
  return conversations.value.find((item) =>
    target
      ? item.kind === "chat" && item.establishment === target.establishment && item.clientId === target.clientId
      : item.id === route.query.c,
  );
});

const otherParty = (thread: { establishment: string; clientName: string }) =>
  role.value === "establishment" ? thread.clientName : thread.establishment;

const current = computed(() => active.value ?? chatTarget.value);

const isAnswered = (conversation: Conversation) =>
  conversation.messages.some((message) => message.from === "establishment");

const kindLabel = (conversation: Conversation) =>
  conversation.kind === "inquiry"
    ? `Inquiry · ${conversation.topic} · ${isAnswered(conversation) ? "Answered" : "Open"}`
    : "Chat";

const sentLabel = (sentAt: number) =>
  new Date(sentAt).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });

const draft = ref("");

function send() {
  const text = draft.value.trim();
  if (!text) return;
  if (active.value) sendMessage(active.value.id, text);
  else if (chatTarget.value) startConversation({ ...chatTarget.value, kind: "chat", topic: "" }, text);
  draft.value = "";
}

watch(() => route.fullPath, () => (draft.value = ""));

// Opening a thread, or receiving a message in it, marks it read and scrolls down.
const log = ref<HTMLElement | null>(null);
watch(
  () => [active.value?.id, active.value?.messages.length],
  async () => {
    if (active.value) markRead(active.value);
    await nextTick();
    log.value?.scrollTo({ top: log.value.scrollHeight });
  },
  { immediate: true },
);
onMounted(() => log.value?.scrollTo({ top: log.value.scrollHeight }));
</script>

<template>
  <main class="directory-page">
    <section class="activity-page page-width">
      <p class="eyebrow">INQUIRIES AND CHAT</p>
      <h1>Messages</h1>
      <p class="prototype-note">
        Prototype messages are kept in this browser only. To see replies
        arrive live, log out in a second tab and sign in to the other account there.
      </p>
      <div v-if="conversations.length || current" :class="['messages-layout', { 'has-thread': current }]">
        <nav class="thread-list" aria-label="Conversations">
          <NuxtLink
            v-for="conversation in conversations"
            :key="conversation.id"
            :aria-current="conversation.id === active?.id ? 'true' : undefined"
            class="thread-link"
            :to="`/messages?c=${conversation.id}`"
          >
            <span class="thread-link-top">
              <strong>{{ otherParty(conversation) }}</strong>
              <span v-if="unreadIn(conversation)" class="count-badge">
                {{ unreadIn(conversation) }}<span class="sr-only"> unread</span>
              </span>
            </span>
            <small>{{ kindLabel(conversation) }}</small>
            <span class="thread-preview">{{ conversation.messages.at(-1)?.text }}</span>
          </NuxtLink>
          <p v-if="!conversations.length" class="thread-empty">Your conversations will be listed here.</p>
        </nav>

        <section v-if="current" class="thread" aria-labelledby="thread-title">
          <header class="thread-header">
            <NuxtLink class="thread-back" to="/messages">← All messages</NuxtLink>
            <h2 id="thread-title">{{ otherParty(current) }}</h2>
            <small>{{ active ? kindLabel(active) : "New chat" }}</small>
          </header>
          <div ref="log" class="thread-log" role="log" aria-label="Messages" tabindex="0">
            <p v-if="!active" class="thread-empty">Say hello to start the conversation.</p>
            <div
              v-for="message in active?.messages"
              :key="message.id"
              :class="['message', { 'is-mine': message.from === role }]"
            >
              <span class="sr-only">{{ message.from === role ? "You" : otherParty(current) }}:</span>
              <p>{{ message.text }}</p>
              <small>{{ sentLabel(message.sentAt) }}</small>
            </div>
          </div>
          <form class="thread-form" @submit.prevent="send">
            <label class="sr-only" for="message-text">Message</label>
            <input
              id="message-text"
              v-model="draft"
              autocomplete="off"
              maxlength="1000"
              placeholder="Write a message"
              type="text"
            />
            <AppButton type="submit">Send</AppButton>
          </form>
        </section>
        <p v-else class="thread thread-empty">Choose a conversation to read it.</p>
      </div>
      <div v-else class="no-results compact-empty">
        <h2>No messages yet</h2>
        <p>
          {{
            role === "establishment"
              ? "Inquiries and chats from clients will appear here."
              : "Send an inquiry or start a chat from any place in the directory."
          }}
        </p>
        <AppButton v-if="role === 'client'" to="/explore">Explore places</AppButton>
      </div>
    </section>
  </main>
</template>
