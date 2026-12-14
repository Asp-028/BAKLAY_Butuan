import { defineStore } from 'pinia'
import { computed, ref, watch } from 'vue'
import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User,
  UserRole
} from '~/types/auth'
import { useAuthService } from '~/services/auth.service'

function toAuthUser(user: User | AuthUser): AuthUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    createdAt: user.createdAt,
    role: user.role
  }
}

function isUserRole(value: unknown): value is UserRole {
  return (
    value === 'client' ||
    value === 'establishment'
  )
}

function isAuthUser(value: unknown): value is AuthUser {
  if (!value || typeof value !== 'object') {
    return false
  }

  const user = value as Record<string, unknown>

  return (
    typeof user.id === 'string' &&
    user.id.trim().length > 0 &&
    typeof user.name === 'string' &&
    user.name.trim().length > 0 &&
    typeof user.email === 'string' &&
    user.email.trim().length > 0 &&
    typeof user.createdAt === 'string' &&
    user.createdAt.trim().length > 0 &&
    isUserRole(user.role)
  )
}

const knownAuthErrors = new Set([
  'A valid user ID is required.',
  'Name and email are required.',
  'Please enter a valid email address.',
  'An account with this email already exists.',
  'Email and password are required.',
  'Invalid email or password.',
  'Name, email, and password are required.',
  'Password cannot be only whitespace.',
  'Password must be at least 8 characters long.'
])

function getAuthErrorMessage(
  error: unknown,
  fallback: string
) {
  return error instanceof Error &&
    knownAuthErrors.has(error.message)
    ? error.message
    : fallback
}

export const useAuthStore = defineStore('auth', () => {
  const service = useAuthService()
  const currentUser = useCookie<AuthUser | null>('auth-user', {
    default: () => null,
    maxAge: 60 * 60 * 24 * 7,
    path: '/',
    sameSite: 'lax'
  })

  watch(
    currentUser,
    value => {
      if (value !== null && !isAuthUser(value)) {
        currentUser.value = null
      }
    },
    { immediate: true, flush: 'sync' }
  )

  const loading = ref(false)
  const error = ref<string | null>(null)
  let authRequestId = 0
  const isAuthenticated = computed(
    () => isAuthUser(currentUser.value)
  )
  const isClient = computed(
    () =>
      isAuthenticated.value &&
      currentUser.value?.role === 'client'
  )
  const isEstablishment = computed(
    () =>
      isAuthenticated.value &&
      currentUser.value?.role === 'establishment'
  )

  function hasRole(role: UserRole) {
    return (
      isAuthenticated.value &&
      currentUser.value?.role === role
    )
  }

  async function login(payload: LoginPayload) {
    if (loading.value) return null

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.login(payload)

      if (requestId !== authRequestId) return null

      currentUser.value = toAuthUser(user)
      return currentUser.value
    } catch (loginError) {
      if (requestId !== authRequestId) return null

      error.value = getAuthErrorMessage(
        loginError,
        'Failed to log in.'
      )
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  async function register(payload: RegisterPayload) {
    if (loading.value) return null

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.register(payload)

      if (requestId !== authRequestId) return null

      currentUser.value = toAuthUser(user)
      return currentUser.value
    } catch (registrationError) {
      if (requestId !== authRequestId) return null

      error.value = getAuthErrorMessage(
        registrationError,
        'Failed to register.'
      )
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  async function fetchProfile() {
    if (loading.value) return null

    const userId = currentUser.value?.id
    if (!userId) {
      error.value = 'You must be logged in to access your profile.'
      return null
    }

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.getProfile(userId)

      if (
        requestId !== authRequestId ||
        currentUser.value?.id !== userId
      ) {
        return null
      }

      currentUser.value = toAuthUser(user)
      return currentUser.value
    } catch (profileError) {
      if (requestId !== authRequestId) return null

      error.value = getAuthErrorMessage(
        profileError,
        'Failed to retrieve profile.'
      )
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  async function updateProfile(payload: UpdateProfilePayload) {
    if (loading.value) return null

    const userId = currentUser.value?.id
    if (!userId) {
      error.value = 'You must be logged in to access your profile.'
      return null
    }

    const requestId = ++authRequestId
    loading.value = true
    error.value = null

    try {
      const user = await service.updateProfile(userId, payload)

      if (
        requestId !== authRequestId ||
        currentUser.value?.id !== userId
      ) {
        return null
      }

      currentUser.value = toAuthUser(user)
      return currentUser.value
    } catch (profileError) {
      if (requestId !== authRequestId) return null

      error.value = getAuthErrorMessage(
        profileError,
        'Failed to update profile.'
      )
      return null
    } finally {
      if (requestId === authRequestId) {
        loading.value = false
      }
    }
  }

  function logout() {
    authRequestId++
    currentUser.value = null
    error.value = null
    loading.value = false
  }

  return {
    currentUser,
    isAuthenticated,
    isClient,
    isEstablishment,
    hasRole,
    loading,
    error,
    login,
    register,
    fetchProfile,
    updateProfile,
    logout
  }
})
