import { apiUrl, sendWithSession } from './api'

export type AdminUserRow = {
  id: number
  name: string
  email: string
  is_admin: boolean
  email_verified: boolean
  member_since: string
}

export type AdminUsersPage = {
  users: AdminUserRow[]
  currentPage: number
  lastPage: number
  total: number
}

async function readAdminUsers(response: Response): Promise<AdminUsersPage> {
  if (response.status === 403) throw new Error('forbidden')
  if (!response.ok) throw new Error('Admin request failed')

  const { data, meta } = (await response.json()) as {
    data: AdminUserRow[]
    meta: { current_page: number; last_page: number; total: number }
  }

  return {
    users: data,
    currentPage: meta.current_page,
    lastPage: meta.last_page,
    total: meta.total,
  }
}

export async function getAdminUsers(page = 1): Promise<AdminUsersPage> {
  const params = new URLSearchParams({ page: String(page) })
  const response = await fetch(`${apiUrl}/admin/users?${params}`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  return readAdminUsers(response)
}

export async function setUserAdmin(userId: number, isAdmin: boolean): Promise<AdminUserRow> {
  const response = await sendWithSession(`${apiUrl}/admin/users/${userId}`, 'PUT', {
    is_admin: isAdmin,
  })

  if (response.status === 422) {
    throw new Error('self_demote')
  }
  if (response.status === 403) throw new Error('forbidden')
  if (!response.ok) throw new Error('Admin request failed')

  const { data } = (await response.json()) as { data: AdminUserRow }
  return data
}