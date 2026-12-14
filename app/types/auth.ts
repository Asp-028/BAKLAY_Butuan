export type UserRole = 'client' | 'establishment'

export interface User {
  id: string
  name: string
  email: string
  password: string
  createdAt: string
  role: UserRole
}

export interface AuthUser {
  id: string
  name: string
  email: string
  createdAt: string
  role: UserRole
}

export interface LoginPayload {
  email: string
  password: string
}

export interface RegisterPayload {
  name: string
  email: string
  password: string
}

export interface UpdateProfilePayload {
  name: string
  email: string
}
