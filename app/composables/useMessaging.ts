import { computed } from "vue";
import { storeToRefs } from "pinia";
import { useMessagingStore } from "~/stores/messaging";
import { useAuthStore } from "~/stores/auth";
import type { SendMessagePayload, StartConversationPayload } from "~/types/messaging";
import { isConversationParticipant, sortMessageHistory } from "~/utils/messaging";

export function useMessaging() {
  const store = useMessagingStore();
  const auth = useAuthStore();
  const { loading, error } = storeToRefs(store);
  const conversations = computed(() => {
    const user = auth.currentUser;
    if (!auth.isAuthenticated || !user) return [];
    return store.conversations.filter(item => isConversationParticipant(user.role, user.id, item))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.id.localeCompare(b.id));
  });
  const selectedConversation = computed(() => {
    const user = auth.currentUser;
    const item = store.selectedConversation;
    return auth.isAuthenticated && user && item && isConversationParticipant(user.role, user.id, item) ? item : null;
  });
  const messages = computed(() => {
    const item = selectedConversation.value;
    return item ? sortMessageHistory(store.messages.filter(message => message.conversationId === item.id &&
      (message.senderId === item.clientId || message.senderId === item.establishmentId))) : [];
  });
  async function refreshConversations() {
    if (!auth.isAuthenticated || loading.value) return;
    await store.fetchMyConversations();
  }
  async function refreshMessages(id: string) {
    if (!auth.isAuthenticated || loading.value) return;
    await store.fetchMessages(id);
  }
  return {
    conversations, selectedConversation, messages, loading, error,
    refreshConversations, refreshMessages,
    startConversation: (payload: StartConversationPayload) => store.startConversation(payload),
    sendMessage: (payload: SendMessagePayload) => store.sendMessage(payload),
  };
}
