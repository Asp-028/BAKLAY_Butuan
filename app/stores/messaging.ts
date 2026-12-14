import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type {
  Conversation,
  Message,
  SendMessagePayload,
  StartConversationPayload
} from '~/types/messaging'
import { useMessagingService } from '~/services/messaging.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthService } from '~/services/auth.service'
import { useAuthStore } from '~/stores/auth'

function normalizeDestinationId(value: unknown) {
  const normalized =
    typeof value === 'string' ? value.trim() : ''

  if (
    !normalized ||
    normalized === '.' ||
    normalized === '..'
  ) {
    throw new Error(
      'A valid destination ID is required.'
    )
  }

  return normalized
}

function normalizeConversationId(value: unknown) {
  const normalized =
    typeof value === 'string' ? value.trim() : ''

  if (
    !normalized ||
    normalized === '.' ||
    normalized === '..'
  ) {
    throw new Error(
      'A valid conversation ID is required.'
    )
  }

  return normalized
}

function validateEstablishmentOwnershipId(
  value: unknown
) {
  if (
    typeof value !== 'string' ||
    value.length === 0 ||
    value !== value.trim() ||
    value === '.' ||
    value === '..'
  ) {
    throw new Error(
      'Destination has invalid establishment ownership.'
    )
  }

  return value
}

function normalizeMessageContent(value: unknown) {
  const normalized =
    typeof value === 'string' ? value.trim() : ''
  const characterCount = Array.from(normalized).length

  if (
    characterCount < 1 ||
    characterCount > 1000
  ) {
    throw new Error(
      'Message content must contain 1-1000 characters.'
    )
  }

  return normalized
}

function sortMessages(messages: Message[]) {
  return [...messages].sort((left, right) => {
    const timestampComparison =
      left.createdAt.localeCompare(right.createdAt)

    return timestampComparison !== 0
      ? timestampComparison
      : left.id.localeCompare(right.id)
  })
}

export const useMessagingStore = defineStore(
  'messaging',
  () => {
    const service = useMessagingService()
    const destinationService =
      useDestinationService()
    const authService = useAuthService()
    const authStore = useAuthStore()

    const conversations = ref<Conversation[]>([])
    const selectedConversation =
      ref<Conversation | null>(null)
    const messages = ref<Message[]>([])
    const loading = ref(false)
    const error = ref<string | null>(null)
    let collectionRequestVersion = 0
    let selectedRequestVersion = 0
    let messagesRequestVersion = 0
    let mutationRequestVersion = 0
    let mutationInProgress = false
    let pendingRequestCount = 0
    let activeConversationId: string | null = null

    function beginRequest() {
      pendingRequestCount++
      loading.value = true
      error.value = null
    }

    function finishRequest() {
      pendingRequestCount = Math.max(
        0,
        pendingRequestCount - 1
      )
      loading.value =
        pendingRequestCount > 0 ||
        mutationInProgress
    }

    function isCurrentCollection(
      version: number,
      userId: string,
      role: 'client' | 'establishment'
    ) {
      return (
        authStore.isAuthenticated &&
        version === collectionRequestVersion &&
        authStore.currentUser?.id === userId &&
        authStore.currentUser?.role === role
      )
    }

    function isCurrentSelected(
      version: number,
      userId: string,
      role: 'client' | 'establishment'
    ) {
      return (
        authStore.isAuthenticated &&
        version === selectedRequestVersion &&
        authStore.currentUser?.id === userId &&
        authStore.currentUser?.role === role
      )
    }

    function isCurrentMessages(
      version: number,
      userId: string,
      role: 'client' | 'establishment',
      conversationId: string
    ) {
      return (
        authStore.isAuthenticated &&
        version === messagesRequestVersion &&
        activeConversationId === conversationId &&
        authStore.currentUser?.id === userId &&
        authStore.currentUser?.role === role
      )
    }

    function isCurrentMutation(
      version: number,
      userId: string,
      role: 'client' | 'establishment'
    ) {
      return (
        authStore.isAuthenticated &&
        version === mutationRequestVersion &&
        authStore.currentUser?.id === userId &&
        authStore.currentUser?.role === role
      )
    }

    function replaceConversation(
      conversation: Conversation
    ) {
      const index = conversations.value.findIndex(
        item => item.id === conversation.id
      )

      if (index >= 0) {
        conversations.value[index] = conversation
      } else {
        conversations.value.push(conversation)
      }

      if (
        selectedConversation.value?.id ===
        conversation.id
      ) {
        selectedConversation.value = conversation
      }
    }

    function evictConversation(
      conversationId: string
    ) {
      conversations.value =
        conversations.value.filter(
          conversation =>
            conversation.id !== conversationId
        )

      if (
        selectedConversation.value?.id ===
        conversationId
      ) {
        selectedConversation.value = null
      }

      if (
        activeConversationId === conversationId
      ) {
        activeConversationId = null
        messages.value = []
      }
    }

    function reconcileSelectedConversation(
      authorizedConversations: Conversation[]
    ) {
      const selectedId =
        selectedConversation.value?.id ??
        activeConversationId

      if (!selectedId) {
        return
      }

      const authorizedConversation =
        authorizedConversations.find(
          conversation =>
            conversation.id === selectedId
        )

      if (!authorizedConversation) {
        selectedConversation.value = null

        if (activeConversationId === selectedId) {
          activeConversationId = null
          messages.value = []
        }

        return
      }

      selectedConversation.value =
        authorizedConversation

      if (activeConversationId !== selectedId) {
        activeConversationId = selectedId
        messages.value = []
      }
    }

    function replaceMessage(message: Message) {
      const index = messages.value.findIndex(
        item => item.id === message.id
      )

      if (index >= 0) {
        messages.value[index] = message
      } else {
        messages.value.push(message)
      }

      messages.value = sortMessages(messages.value)
    }

    watch(
      [
        () => authStore.currentUser?.id,
        () => authStore.currentUser?.role
      ],
      () => {
        collectionRequestVersion++
        selectedRequestVersion++
        messagesRequestVersion++
        mutationRequestVersion++
        mutationInProgress = false
        conversations.value = []
        selectedConversation.value = null
        messages.value = []
        activeConversationId = null
        error.value = null
        loading.value = pendingRequestCount > 0
      },
      { flush: 'sync' }
    )

    async function fetchMyConversations() {
      if (loading.value) return

      const userId = authStore.currentUser?.id
      const role = authStore.currentUser?.role

      if (
        !authStore.isAuthenticated ||
        !userId ||
        (role !== 'client' &&
          role !== 'establishment')
      ) {
        error.value =
          'Please log in to view conversations.'
        conversations.value = []
        selectedConversation.value = null
        messages.value = []
        activeConversationId = null
        return
      }

      const version = ++collectionRequestVersion
      beginRequest()

      try {
        let fetched: Conversation[]

        if (role === 'client') {
          fetched =
            await service.getConversationsByClientId(
              userId
            )
        } else {
          const destinations =
            await destinationService.getDestinations()

          if (
            !isCurrentCollection(
              version,
              userId,
              role
            )
          ) {
            return
          }

          const ownedDestinationIds: string[] = []

          for (const destination of destinations) {
            if (
              destination.establishmentId === null
            ) {
              continue
            }

            try {
              const establishmentId =
                validateEstablishmentOwnershipId(
                  destination.establishmentId
                )

              if (establishmentId === userId) {
                ownedDestinationIds.push(
                  destination.id
                )
              }
            } catch {
              throw new Error(
                'Unable to verify destination ownership.'
              )
            }
          }

          const establishmentConversations =
            await service.getConversationsByEstablishmentId(
              userId
            )

          if (
            !isCurrentCollection(
              version,
              userId,
              role
            )
          ) {
            return
          }

          fetched =
            establishmentConversations.filter(
              conversation =>
                conversation.establishmentId ===
                  userId &&
                ownedDestinationIds.includes(
                  conversation.destinationId
                )
            )
        }

        if (
          isCurrentCollection(
            version,
            userId,
            role
          )
        ) {
          conversations.value = fetched
          reconcileSelectedConversation(fetched)
        }
      } catch {
        if (
          isCurrentCollection(
            version,
            userId,
            role
          )
        ) {
          conversations.value = []
          selectedConversation.value = null
          messages.value = []
          activeConversationId = null
          error.value =
            'Failed to load conversations.'
        }
      } finally {
        finishRequest()
      }
    }

    async function fetchConversationById(
      id: string
    ) {
      if (loading.value) return

      const userId = authStore.currentUser?.id
      const role = authStore.currentUser?.role

      if (
        !authStore.isAuthenticated ||
        !userId ||
        (role !== 'client' &&
          role !== 'establishment')
      ) {
        error.value =
          'Please log in to view conversation details.'
        selectedConversation.value = null
        messages.value = []
        activeConversationId = null
        return
      }

      const version = ++selectedRequestVersion
      beginRequest()
      selectedConversation.value = null
      messages.value = []
      activeConversationId = null

      try {
        const conversation =
          await service.getConversationById(id)

        if (
          !isCurrentSelected(
            version,
            userId,
            role
          )
        ) {
          return
        }

        if (role === 'client') {
          if (
            conversation.clientId !== userId
          ) {
            evictConversation(conversation.id)
            error.value =
              'You can only view your own conversations.'
            return
          }

          selectedConversation.value =
            conversation
          activeConversationId = conversation.id
          return
        }

        if (
          conversation.establishmentId !== userId
        ) {
          evictConversation(conversation.id)
          error.value =
            'You cannot view this conversation.'
          return
        }

        let destination

        try {
          destination =
            await destinationService.getDestinationById(
              conversation.destinationId
            )
        } catch {
          if (
            isCurrentSelected(
              version,
              userId,
              role
            )
          ) {
            evictConversation(conversation.id)
            error.value =
              'Unable to verify conversation ownership.'
          }
          return
        }

        if (
          !isCurrentSelected(
            version,
            userId,
            role
          )
        ) {
          return
        }

        try {
          const destinationEstablishmentId =
            validateEstablishmentOwnershipId(
              destination.establishmentId
            )

          if (
            destinationEstablishmentId !== userId ||
            conversation.establishmentId !== userId
          ) {
            evictConversation(conversation.id)
            error.value =
              'Conversation ownership is no longer valid.'
            return
          }
        } catch {
          evictConversation(conversation.id)
          error.value =
            'Conversation ownership is no longer valid.'
          return
        }

        selectedConversation.value =
          conversation
        activeConversationId = conversation.id
      } catch {
        if (
          isCurrentSelected(
            version,
            userId,
            role
          )
        ) {
          selectedConversation.value = null
          messages.value = []
          activeConversationId = null
          error.value =
            'Failed to load conversation details.'
        }
      } finally {
        finishRequest()
      }
    }

    async function startConversation(
      payload: StartConversationPayload
    ): Promise<Conversation | null> {
      if (mutationInProgress || loading.value) {
        return null
      }

      const userId = authStore.currentUser?.id

      if (!authStore.isClient || !userId) {
        error.value =
          'Please log in as a client to start a conversation.'
        return null
      }

      let destinationId: string

      try {
        destinationId =
          normalizeDestinationId(
            (payload as unknown as {
              destinationId?: unknown
            }).destinationId
          )
      } catch (validationError) {
        error.value =
          validationError instanceof Error
            ? validationError.message
            : 'Invalid destination.'
        return null
      }

      const version = ++mutationRequestVersion
      mutationInProgress = true
      beginRequest()

      try {
        const destination =
          await destinationService.getDestinationById(
            destinationId
          )

        if (
          !isCurrentMutation(
            version,
            userId,
            'client'
          )
        ) {
          return null
        }

        let establishmentId: string

        try {
          establishmentId =
            validateEstablishmentOwnershipId(
              destination.establishmentId
            )
        } catch {
          error.value =
            'Destination has invalid establishment ownership.'
          return null
        }

        const users = await authService.getUsers()

        if (
          !isCurrentMutation(
            version,
            userId,
            'client'
          )
        ) {
          return null
        }

        const establishment = users.find(
          user =>
            user.id === establishmentId &&
            user.role === 'establishment'
        )

        if (!establishment) {
          error.value =
            'The destination has no valid establishment account.'
          return null
        }

        const existing =
          await service.getConversationsByClientId(
            userId
          )

        if (
          !isCurrentMutation(
            version,
            userId,
            'client'
          )
        ) {
          return null
        }

        const matchingConversation =
          existing.find(
            conversation =>
              conversation.clientId === userId &&
              conversation.destinationId ===
                destinationId &&
              conversation.establishmentId ===
                establishmentId
          )

        if (matchingConversation) {
          replaceConversation(
            matchingConversation
          )
          selectedConversation.value =
            matchingConversation
          if (
            activeConversationId !==
            matchingConversation.id
          ) {
            messages.value = []
          }
          activeConversationId =
            matchingConversation.id
          return matchingConversation
        }

        const timestamp =
          new Date().toISOString()
        const createdConversation =
          await service.createConversation({
            destinationId,
            clientId: userId,
            establishmentId,
            createdAt: timestamp,
            updatedAt: timestamp
          })

        if (
          !isCurrentMutation(
            version,
            userId,
            'client'
          )
        ) {
          return null
        }

        replaceConversation(createdConversation)
        selectedConversation.value =
          createdConversation
        activeConversationId =
          createdConversation.id
        messages.value = []
        return createdConversation
      } catch {
        if (
          isCurrentMutation(
            version,
            userId,
            'client'
          )
        ) {
          error.value =
            'Failed to start conversation.'
        }
        return null
      } finally {
        if (
          version === mutationRequestVersion
        ) {
          mutationInProgress = false
        }
        finishRequest()
      }
    }

    async function fetchMessages(
      conversationId: string
    ): Promise<void> {
      if (loading.value) return

      const userId = authStore.currentUser?.id
      const role = authStore.currentUser?.role

      if (
        !authStore.isAuthenticated ||
        !userId ||
        (role !== 'client' &&
          role !== 'establishment')
      ) {
        error.value =
          'Please log in to view messages.'
        messages.value = []
        activeConversationId = null
        return
      }

      let normalizedConversationId: string

      try {
        normalizedConversationId =
          normalizeConversationId(conversationId)
      } catch {
        error.value =
          'A valid conversation ID is required.'
        return
      }

      const version = ++messagesRequestVersion

      if (
        activeConversationId !==
        normalizedConversationId
      ) {
        activeConversationId =
          normalizedConversationId
        messages.value = []
      }

      beginRequest()

      try {
        const conversation =
          await service.getConversationById(
            normalizedConversationId
          )

        if (
          !isCurrentMessages(
            version,
            userId,
            role,
            normalizedConversationId
          )
        ) {
          return
        }

        if (role === 'client') {
          if (
            conversation.clientId !== userId
          ) {
            evictConversation(conversation.id)
            error.value =
              'You can only view messages for your own conversations.'
            return
          }
        } else {
          if (
            conversation.establishmentId !== userId
          ) {
            evictConversation(conversation.id)
            error.value =
              'You cannot view messages for this conversation.'
            return
          }

          let destination

          try {
            destination =
              await destinationService.getDestinationById(
                conversation.destinationId
              )
          } catch {
            if (
              isCurrentMessages(
                version,
                userId,
                role,
                normalizedConversationId
              )
            ) {
              evictConversation(conversation.id)
              error.value =
                'Unable to verify conversation ownership.'
            }
            return
          }

          if (
            !isCurrentMessages(
              version,
              userId,
              role,
              normalizedConversationId
            )
          ) {
            return
          }

          try {
            const destinationEstablishmentId =
              validateEstablishmentOwnershipId(
                destination.establishmentId
              )

            if (
              destinationEstablishmentId !== userId ||
              conversation.establishmentId !== userId
            ) {
              evictConversation(conversation.id)
              error.value =
                'Conversation ownership is no longer valid.'
              return
            }
          } catch {
            evictConversation(conversation.id)
            error.value =
              'Conversation ownership is no longer valid.'
            return
          }
        }

        const fetchedMessages =
          await service.getMessagesByConversationId(
            normalizedConversationId
          )

        if (
          isCurrentMessages(
            version,
            userId,
            role,
            normalizedConversationId
          )
        ) {
          selectedConversation.value =
            conversation
          messages.value =
            sortMessages(fetchedMessages)
        }
      } catch {
        if (
          isCurrentMessages(
            version,
            userId,
            role,
            normalizedConversationId
          )
        ) {
          messages.value = []
          error.value =
            'Failed to load messages.'
        }
      } finally {
        finishRequest()
      }
    }

    async function sendMessage(
      payload: SendMessagePayload
    ): Promise<Message | null> {
      if (mutationInProgress || loading.value) {
        return null
      }

      const userId = authStore.currentUser?.id
      const role = authStore.currentUser?.role

      if (
        !authStore.isAuthenticated ||
        !userId ||
        (role !== 'client' &&
          role !== 'establishment')
      ) {
        error.value =
          'Please log in to send messages.'
        return null
      }

      const rawPayload =
        payload as unknown as Record<string, unknown>
      let conversationId: string
      let content: string

      try {
        conversationId =
          normalizeConversationId(
            rawPayload.conversationId
          )
        content = normalizeMessageContent(
          rawPayload.content
        )
      } catch (validationError) {
        error.value =
          validationError instanceof Error
            ? validationError.message
            : 'Invalid message.'
        return null
      }

      const version = ++mutationRequestVersion
      mutationInProgress = true
      beginRequest()

      try {
        const conversation =
          await service.getConversationById(
            conversationId
          )

        if (
          !isCurrentMutation(
            version,
            userId,
            role
          )
        ) {
          return null
        }

        if (
          conversation.clientId !== userId &&
          conversation.establishmentId !== userId
        ) {
          evictConversation(conversation.id)
          error.value =
            'You cannot send messages to this conversation.'
          return null
        }

        if (
          role === 'client' &&
          conversation.clientId !== userId
        ) {
          evictConversation(conversation.id)
          error.value =
            'You cannot send messages to this conversation.'
          return null
        }

        if (
          role === 'establishment' &&
          conversation.establishmentId !== userId
        ) {
          evictConversation(conversation.id)
          error.value =
            'You cannot send messages to this conversation.'
          return null
        }

        let destination

        try {
          destination =
            await destinationService.getDestinationById(
              conversation.destinationId
            )
        } catch {
          if (
            isCurrentMutation(
              version,
              userId,
              role
            )
          ) {
            if (role === 'client') {
              error.value =
                'Unable to verify conversation ownership.'
            } else {
              evictConversation(conversation.id)
              error.value =
                'Unable to verify conversation ownership.'
            }
          }
          return null
        }

        if (
          !isCurrentMutation(
            version,
            userId,
            role
          )
        ) {
          return null
        }

        try {
          const destinationEstablishmentId =
            validateEstablishmentOwnershipId(
              destination.establishmentId
            )

          if (
            destinationEstablishmentId !==
              conversation.establishmentId
          ) {
            if (role === 'client') {
              error.value =
                'Conversation ownership is no longer valid.'
            } else {
              evictConversation(conversation.id)
              error.value =
                'Conversation ownership is no longer valid.'
            }
            return null
          }
        } catch {
          if (role === 'client') {
            error.value =
              'Conversation ownership is no longer valid.'
          } else {
            evictConversation(conversation.id)
            error.value =
              'Conversation ownership is no longer valid.'
          }
          return null
        }

        const timestamp =
          new Date().toISOString()
        const createdMessage =
          await service.createMessage({
            conversationId,
            senderId: userId,
            content,
            createdAt: timestamp
          })

        if (
          !isCurrentMutation(
            version,
            userId,
            role
          )
        ) {
          return null
        }

        if (
          activeConversationId === conversationId
        ) {
          replaceMessage(createdMessage)
        }

        return createdMessage
      } catch {
        if (
          isCurrentMutation(
            version,
            userId,
            role
          )
        ) {
          error.value =
            'Failed to send message.'
        }
        return null
      } finally {
        if (
          version === mutationRequestVersion
        ) {
          mutationInProgress = false
        }
        finishRequest()
      }
    }

    return {
      conversations,
      selectedConversation,
      messages,
      loading,
      error,
      fetchMyConversations,
      fetchConversationById,
      startConversation,
      fetchMessages,
      sendMessage
    }
  }
)
