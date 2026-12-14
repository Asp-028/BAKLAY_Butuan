import type { Conversation, Message } from "~/types";

type NewConversation = Pick<Conversation, "kind" | "topic" | "establishment" | "clientId" | "clientName">;

const lastSentAt = (conversation: Conversation) => conversation.messages.at(-1)?.sentAt ?? 0;

/** Inquiries and chats the signed-in account takes part in, newest first. */
export function useConversations() {
  const { user, role, managedPlace } = useSession();
  const allConversations = useConversationsState();

  const conversations = computed(() =>
    allConversations.value
      .filter((conversation) =>
        role.value === "establishment"
          ? conversation.establishment === managedPlace.value
          : conversation.clientId === user.value,
      )
      .sort((a, b) => lastSentAt(b) - lastSentAt(a)),
  );

  const unreadIn = (conversation: Conversation) =>
    conversation.messages.filter(
      (message) => message.from !== role.value && message.sentAt > conversation.readAt[role.value],
    ).length;

  const unreadCount = computed(() =>
    conversations.value.reduce((total, conversation) => total + unreadIn(conversation), 0),
  );

  // Start from storage so a message sent in another tab is not overwritten.
  function update(change: (current: Conversation[]) => Conversation[]) {
    allConversations.value = change(readJson(storageKeys.conversations, allConversations.value));
    writeJson(storageKeys.conversations, allConversations.value);
  }

  const newMessage = (text: string): Message => ({
    id: newId(),
    from: role.value,
    text,
    sentAt: Date.now(),
  });

  /** Opens a thread with its first message and returns the thread id. */
  function startConversation(conversation: NewConversation, text: string) {
    const id = newId();
    update((current) => [
      ...current,
      {
        ...conversation,
        id,
        messages: [newMessage(text)],
        readAt: { client: 0, establishment: 0 },
      },
    ]);
    return id;
  }

  function sendMessage(id: string, text: string) {
    if (!conversations.value.some((conversation) => conversation.id === id)) return;
    update((current) =>
      current.map((conversation) =>
        conversation.id === id
          ? { ...conversation, messages: [...conversation.messages, newMessage(text)] }
          : conversation,
      ),
    );
  }

  function markRead(conversation: Conversation) {
    if (!unreadIn(conversation)) return;
    update((current) =>
      current.map((item) =>
        item.id === conversation.id
          ? { ...item, readAt: { ...item.readAt, [role.value]: lastSentAt(item) } }
          : item,
      ),
    );
  }

  return { conversations, unreadCount, unreadIn, startConversation, sendMessage, markRead };
}
