import { apiOrigin, getApiData } from './api'

export type UserSearchResult = {
  id: string
  name: string
  avatarUrl: string | null
}

export type UserSearchPage = {
  users: UserSearchResult[]
  currentPage: number
  lastPage: number
  perPage: number
  total: number
}

export async function searchUsersFromApi(
  query: string,
  page = 1,
  signal?: AbortSignal,
): Promise<UserSearchPage> {
  const params = new URLSearchParams({ q: query, page: String(page) })
  const { data, meta } = await getApiData<{
    data: UserSearchResult[]
    meta: { current_page: number; last_page: number; per_page: number; total: number }
  }>(`/users/search?${params}`, signal)

  return {
    users: data.map((user) => ({
      ...user,
      avatarUrl: user.avatarUrl && `${apiOrigin}${user.avatarUrl}`,
    })),
    currentPage: meta.current_page,
    lastPage: meta.last_page,
    perPage: meta.per_page,
    total: meta.total,
  }
}
