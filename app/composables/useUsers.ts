import type { UsersListResponse } from '~/types/user'

export interface UserListFilters {
  page?: number
  limit?: number
  q?: string
  status?: string
  role?: string
}

export const useUsers = () => {
  const { apiFetch } = useApi()

  const listUsers = (filters: UserListFilters = {}) => {
    const params: Record<string, string> = {}
    if (filters.page) params.page = String(filters.page)
    if (filters.limit) params.limit = String(filters.limit)
    if (filters.q && filters.q.trim()) params.q = filters.q.trim()
    if (filters.status && filters.status !== 'all') params.status = filters.status
    if (filters.role) params.role = filters.role
    return apiFetch<UsersListResponse>('/api/users', { params })
  }

  return { listUsers }
}
