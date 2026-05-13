import { apiRequest } from './client'

export interface AdminUser {
  id: number
  email: string
  name: string | null
  role: 'ADMIN'
}

export interface LoginResponse {
  token: string
  user: AdminUser
}

export async function adminLogin(email: string, password: string): Promise<LoginResponse> {
  return apiRequest<LoginResponse>('/api/admin/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
}

export async function adminMe(): Promise<AdminUser> {
  return apiRequest<AdminUser>('/api/admin/auth/me')
}
