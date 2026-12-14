import { ref, watch } from 'vue'
import type { AuthUser } from '~/types/auth'
import type { Destination } from '~/types/destination'
import type { SavedPlace } from '~/types/saved-place'
import { useAuthService } from '~/services/auth.service'
import { useDestinationService } from '~/services/destination.service'
import { useAuthStore } from '~/stores/auth'
import { useMessagingStore } from '~/stores/messaging'
import { useSavedPlaceStore } from '~/stores/saved-place'

export type SavedPlaceAction =
  | 'viewDetails'
  | 'book'
  | 'inquire'
  | 'chat'
  | 'unsave'

export interface SavedPlaceActionAvailability {
  allowed: boolean
  reason: string
}

export interface SavedPlaceActionAvailabilityResult {
  destination: Destination | null
  actions: Record<
    SavedPlaceAction,
    SavedPlaceActionAvailability
  >
}

function isValidEstablishmentId(value: unknown) {
  return (
    typeof value === 'string' &&
    value.length > 0 &&
    value === value.trim() &&
    value !== '.' &&
    value !== '..'
  )
}

function getActionReason(
  allowed: boolean,
  reason: string
) {
  return {
    allowed,
    reason: allowed ? '' : reason
  }
}

export function evaluateSavedPlaceActions(
  savedPlace: SavedPlace,
  destination: Destination | null,
  currentUser: AuthUser | null,
  establishmentExists: boolean
): SavedPlaceActionAvailabilityResult {
  const isClient =
    currentUser?.role === 'client'
  const ownsSavedPlace =
    isClient &&
    savedPlace.userId === currentUser?.id
  const hasValidOwnership =
    destination !== null &&
    isValidEstablishmentId(
      destination.establishmentId
    ) &&
    establishmentExists
  const hasValidBookableMetadata =
    destination !== null &&
    typeof destination.isBookable === 'boolean'
  const canUseClientActions =
    isClient &&
    ownsSavedPlace &&
    hasValidOwnership

  return {
    destination,
    actions: {
      viewDetails: getActionReason(
        destination !== null,
        destination === null
          ? 'Destination not found.'
          : 'Destination details unavailable.'
      ),
      book: getActionReason(
        canUseClientActions &&
          hasValidBookableMetadata &&
          destination?.isBookable === true,
        !isClient
          ? 'Sign in as a client to book.'
          : !ownsSavedPlace
            ? 'You can only use actions for your own saved place.'
          : !hasValidOwnership
            ? 'Destination ownership is invalid.'
            : !hasValidBookableMetadata
              ? 'Destination booking metadata is invalid.'
              : 'Destination is not bookable.'
      ),
      inquire: getActionReason(
        canUseClientActions,
        !isClient
          ? 'Sign in as a client to inquire.'
          : !ownsSavedPlace
            ? 'You can only use actions for your own saved place.'
          : 'Destination ownership is invalid.'
      ),
      chat: getActionReason(
        canUseClientActions,
        !isClient
          ? 'Sign in as a client to chat.'
          : !ownsSavedPlace
            ? 'You can only use actions for your own saved place.'
          : 'Destination ownership is invalid.'
      ),
      unsave: getActionReason(
        ownsSavedPlace,
        !isClient
          ? 'Sign in as a client to unsave.'
          : 'You can only unsave your own saved place.'
      )
    }
  }
}

export function useSavedPlaceActions() {
  const authStore = useAuthStore()
  const authService = useAuthService()
  const destinationService =
    useDestinationService()
  const savedPlaceStore = useSavedPlaceStore()
  const messagingStore = useMessagingStore()
  const error = ref<string | null>(null)
  let errorRequestVersion = 0

  watch(
    [
      () => authStore.currentUser?.id,
      () => authStore.currentUser?.role
    ],
    () => {
      errorRequestVersion++
      error.value = null
    },
    { flush: 'sync' }
  )

  function isCurrentAuth(
    version: number,
    userId: string | undefined,
    role: AuthUser['role'] | undefined
  ) {
    return (
      authStore.isAuthenticated &&
      version === errorRequestVersion &&
      authStore.currentUser?.id === userId &&
      authStore.currentUser?.role === role
    )
  }

  async function getActionAvailabilityForRequest(
    savedPlace: SavedPlace,
    version: number,
    authSnapshot: AuthUser | null
  ): Promise<SavedPlaceActionAvailabilityResult> {
    let destination: Destination | null = null

    try {
      destination =
        await destinationService.getDestinationById(
          savedPlace.destinationId
        )
    } catch {
      if (
        isCurrentAuth(
          version,
          authSnapshot?.id,
          authSnapshot?.role
        )
      ) {
        error.value = 'Destination not found.'
      }
    }

    let establishmentExists = false

    if (
      destination &&
      isValidEstablishmentId(
        destination.establishmentId
      )
    ) {
      try {
        const users = await authService.getUsers()
        establishmentExists = users.some(
          user =>
            user.id ===
              destination?.establishmentId &&
            user.role === 'establishment'
        )
      } catch {
        if (
          isCurrentAuth(
            version,
            authSnapshot?.id,
            authSnapshot?.role
          )
        ) {
          error.value =
            'Unable to verify destination ownership.'
        }
      }
    }

    if (
      !isCurrentAuth(
        version,
        authSnapshot?.id,
        authSnapshot?.role
      )
    ) {
      return evaluateSavedPlaceActions(
        savedPlace,
        destination,
        authStore.currentUser,
        establishmentExists
      )
    }

    return evaluateSavedPlaceActions(
      savedPlace,
      destination,
      authSnapshot,
      establishmentExists
    )
  }

  async function getActionAvailability(
    savedPlace: SavedPlace
  ): Promise<SavedPlaceActionAvailabilityResult> {
    const authSnapshot = authStore.currentUser
    const version = ++errorRequestVersion
    error.value = null

    return getActionAvailabilityForRequest(
      savedPlace,
      version,
      authSnapshot
    )
  }

  async function getDestinationContext(
    savedPlace: SavedPlace
  ): Promise<Destination | null> {
    const authSnapshot = authStore.currentUser
    const version = ++errorRequestVersion
    error.value = null

    if (
      !authStore.isAuthenticated ||
      !authStore.isClient ||
      !authSnapshot ||
      authSnapshot.role !== 'client' ||
      savedPlace.userId !== authSnapshot.id
    ) {
      error.value =
        'You can only access your own saved place.'
      return null
    }

    try {
      const destination = await destinationService
        .getDestinationById(
          savedPlace.destinationId
        )

      if (
        !isCurrentAuth(
          version,
          authSnapshot.id,
          authSnapshot.role
        )
      ) {
        error.value =
          'Authentication changed; retry.'
        return null
      }

      return destination
    } catch {
      if (
        isCurrentAuth(
          version,
          authSnapshot.id,
          authSnapshot.role
        )
      ) {
        error.value = 'Destination not found.'
      }
      return null
    }
  }

  async function startChat(
    savedPlace: SavedPlace
  ) {
    const authSnapshot = authStore.currentUser
    const version = ++errorRequestVersion
    error.value = null

    if (
      !authStore.isAuthenticated ||
      !authStore.isClient ||
      !authSnapshot ||
      authSnapshot.role !== 'client' ||
      savedPlace.userId !== authSnapshot.id
    ) {
      error.value =
        'You can only use actions for your own saved place.'
      return null
    }

    const availability =
      await getActionAvailabilityForRequest(
        savedPlace,
        version,
        authSnapshot
      )

    if (!availability.actions.chat.allowed) {
      error.value =
        availability.actions.chat.reason
      return null
    }

    if (
      !isCurrentAuth(
        version,
        authSnapshot.id,
        authSnapshot.role
      )
    ) {
      error.value =
        'Authentication changed; retry.'
      return null
    }

    const conversation =
      await messagingStore.startConversation({
      destinationId:
        savedPlace.destinationId
    })

    if (
      !isCurrentAuth(
        version,
        authSnapshot.id,
        authSnapshot.role
      )
    ) {
      error.value =
        'Authentication changed; retry.'
      return null
    }

    if (!conversation) {
      error.value =
        messagingStore.error ??
        'Unable to start chat.'
    }

    return conversation
  }

  async function unsaveSavedPlace(
    savedPlace: SavedPlace
  ) {
    const authSnapshot = authStore.currentUser
    const version = ++errorRequestVersion
    error.value = null

    if (
      !authStore.isAuthenticated ||
      !authStore.isClient ||
      !authSnapshot ||
      authSnapshot.role !== 'client' ||
      savedPlace.userId !== authSnapshot.id
    ) {
      error.value =
        'You can only unsave your own saved place.'
      return false
    }

    const result =
      await savedPlaceStore.unsavePlace(
      savedPlace.destinationId
    )

    if (
      !isCurrentAuth(
        version,
        authSnapshot.id,
        authSnapshot.role
      )
    ) {
      error.value =
        'Authentication changed; retry.'
      return false
    }

    if (!result) {
      error.value =
        savedPlaceStore.error ??
        'Unable to unsave place.'
    }

    return result
  }

  return {
    error,
    getActionAvailability,
    evaluateSavedPlaceActions,
    getDestinationContext,
    startChat,
    unsaveSavedPlace
  }
}
