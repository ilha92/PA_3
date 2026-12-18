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

export type AdminUserInput = {
  name: string
  email: string
  password?: string
  password_confirmation?: string
  is_admin: boolean
}

async function readAdminUser(response: Response): Promise<AdminUserRow> {
  if (response.status === 403) throw new Error('forbidden')
  if (response.status === 422) throw new Error('validation')
  if (!response.ok) throw new Error('Admin request failed')

  const { data } = (await response.json()) as { data: AdminUserRow }
  return data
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

export async function createAdminUser(input: AdminUserInput): Promise<AdminUserRow> {
  const response = await sendWithSession(`${apiUrl}/admin/users`, 'POST', input)
  return readAdminUser(response)
}

export async function updateAdminUser(
  userId: number,
  input: Partial<AdminUserInput>,
): Promise<AdminUserRow> {
  const response = await sendWithSession(`${apiUrl}/admin/users/${userId}`, 'PUT', input)

  if (response.status === 422) {
    const body = (await response.json().catch(() => ({}))) as { errors?: Record<string, string[]> }
    if (body.errors?.is_admin) throw new Error('self_demote')
    throw new Error('validation')
  }
  if (response.status === 403) throw new Error('forbidden')
  if (!response.ok) throw new Error('Admin request failed')

  const { data } = (await response.json()) as { data: AdminUserRow }
  return data
}

export async function deleteAdminUser(userId: number): Promise<void> {
  const response = await sendWithSession(`${apiUrl}/admin/users/${userId}`, 'DELETE')

  if (response.status === 422) throw new Error('self_delete')
  if (response.status === 403) throw new Error('forbidden')
  if (!response.ok && response.status !== 204) throw new Error('Admin request failed')
}