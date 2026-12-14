import type {
  AuthUser,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
  User
} from '~/types/auth'

export function useAuthService() {
  const config = useRuntimeConfig()
  const baseURL = config.public.apiBase

  function getUsers() {
    return $fetch<User[]>('/users', {
      baseURL
    })
  }

  function toAuthUser(user: User): AuthUser {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      createdAt: user.createdAt,
      role: user.role
    }
  }

  async function getProfile(userId: string) {
    const normalizedUserId =
      typeof userId === 'string' ? userId.trim() : ''

    if (!normalizedUserId) {
      throw new Error('A valid user ID is required.')
    }

    const user = await $fetch<User>(
      `/users/${encodeURIComponent(normalizedUserId)}`,
      {
        baseURL
      }
    )

    return toAuthUser(user)
  }

  async function updateProfile(
    userId: string,
    payload: UpdateProfilePayload
  ) {
    const normalizedUserId =
      typeof userId === 'string' ? userId.trim() : ''
    const name =
      typeof payload.name === 'string'
        ? payload.name.trim()
        : ''
    const email =
      typeof payload.email === 'string'
        ? payload.email.trim().toLowerCase()
        : ''
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!normalizedUserId) {
      throw new Error('A valid user ID is required.')
    }

    if (!name || !email) {
      throw new Error('Name and email are required.')
    }

    if (!emailPattern.test(email)) {
      throw new Error('Please enter a valid email address.')
    }

    const users = await getUsers()
    const existingUser = users.find(
      user =>
        user.id !== normalizedUserId &&
        user.email.toLowerCase() === email
    )

    if (existingUser) {
      throw new Error('An account with this email already exists.')
    }

    const user = await $fetch<User>(
      `/users/${encodeURIComponent(normalizedUserId)}`,
      {
        baseURL,
        method: 'PATCH',
        body: {
          name,
          email
        }
      }
    )

    return toAuthUser(user)
  }

  async function login(payload: LoginPayload) {
    const email =
      typeof payload.email === 'string'
        ? payload.email.trim().toLowerCase()
        : ''
    const password = payload.password

    if (
      !email ||
      typeof password !== 'string' ||
      password.trim().length === 0
    ) {
      throw new Error('Email and password are required.')
    }

    const users = await getUsers()
    const user = users.find(
      currentUser =>
        currentUser.email.toLowerCase() === email &&
        currentUser.password === password
    )

    if (!user) {
      throw new Error('Invalid email or password.')
    }

    return user
  }

  async function register(payload: RegisterPayload) {
    const name =
      typeof payload.name === 'string'
        ? payload.name.trim()
        : ''
    const email =
      typeof payload.email === 'string'
        ? payload.email.trim().toLowerCase()
        : ''
    const password = payload.password
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (
      !name ||
      !email ||
      typeof password !== 'string' ||
      !password
    ) {
      throw new Error('Name, email, and password are required.')
    }

    if (!emailPattern.test(email)) {
      throw new Error('Please enter a valid email address.')
    }

    if (password.trim().length === 0) {
      throw new Error('Password cannot be only whitespace.')
    }

    if (password.length < 8) {
      throw new Error(
        'Password must be at least 8 characters long.'
      )
    }

    const users = await getUsers()
    const existingUser = users.find(
      user => user.email.toLowerCase() === email
    )

    if (existingUser) {
      throw new Error('An account with this email already exists.')
    }

    return $fetch<User>('/users', {
      baseURL,
      method: 'POST',
      body: {
        name,
        email,
        password,
        role: 'client',
        createdAt: new Date().toISOString()
      }
    })
  }

  return {
    getUsers,
    login,
    register,
    getProfile,
    updateProfile
  }
}
