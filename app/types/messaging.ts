export interface Conversation {
  id: string
  clientId: string
  destinationId: string
  establishmentId: string
  createdAt: string
  updatedAt: string
}

export interface Message {
  id: string
  conversationId: string
  senderId: string
  content: string
  createdAt: string
}

export interface StartConversationPayload {
  destinationId: string
}

export interface SendMessagePayload {
  conversationId: string
  content: string
}

export interface CreateConversationRequest
  extends StartConversationPayload {
  clientId: string
  establishmentId: string
  createdAt: string
  updatedAt: string
}

export interface CreateMessageRequest
  extends SendMessagePayload {
  senderId: string
  createdAt: string
}
