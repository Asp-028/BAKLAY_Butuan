import type {
  Conversation,
  CreateConversationRequest,
  CreateMessageRequest,
  Message
} from '~/types/messaging'

export function useMessagingService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function normalizeId(
    id: string,
    label:
      | 'conversation'
      | 'client'
      | 'establishment'
      | 'message'
  ) {
    const normalizedId =
      typeof id === 'string' ? id.trim() : ''

    if (
      !normalizedId ||
      normalizedId === '.' ||
      normalizedId === '..'
    ) {
      throw new Error(`A valid ${label} ID is required.`)
    }

    return normalizedId
  }

  function getConversations() {
    return $fetch<Conversation[]>('/conversations', {
      baseURL
    })
  }

  function getMessages() {
    return $fetch<Message[]>('/messages', {
      baseURL
    })
  }

  async function getConversationsByClientId(
    clientId: string
  ) {
    const normalizedClientId =
      normalizeId(clientId, 'client')
    const conversations = await getConversations()

    return conversations.filter(
      conversation =>
        conversation.clientId === normalizedClientId
    )
  }

  async function getConversationsByEstablishmentId(
    establishmentId: string
  ) {
    const normalizedEstablishmentId =
      normalizeId(establishmentId, 'establishment')
    const conversations = await getConversations()

    return conversations.filter(
      conversation =>
        conversation.establishmentId ===
        normalizedEstablishmentId
    )
  }

  function getConversationById(id: string) {
    const normalizedId =
      normalizeId(id, 'conversation')

    return $fetch<Conversation>(
      `/conversations/${encodeURIComponent(
        normalizedId
      )}`,
      {
        baseURL
      }
    )
  }

  function createConversation(
    payload: CreateConversationRequest
  ) {
    return $fetch<Conversation>('/conversations', {
      baseURL,
      method: 'POST',
      body: payload
    })
  }

  async function getMessagesByConversationId(
    conversationId: string
  ) {
    const normalizedConversationId =
      normalizeId(conversationId, 'conversation')
    const messages = await getMessages()

    return messages.filter(
      message =>
        message.conversationId ===
        normalizedConversationId
    )
  }

  function createMessage(
    payload: CreateMessageRequest
  ) {
    return $fetch<Message>('/messages', {
      baseURL,
      method: 'POST',
      body: payload
    })
  }

  return {
    getConversationsByClientId,
    getConversationsByEstablishmentId,
    getConversationById,
    createConversation,
    getMessagesByConversationId,
    createMessage
  }
}
