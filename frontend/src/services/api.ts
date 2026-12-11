/** Base de l'API Laravel (`.../api`) et origine du serveur, pour les routes hors `/api`. */
export const apiUrl = (import.meta.env.VITE_API_URL ?? 'http://localhost:8000/api').replace(
  /\/$/,
  '',
)
export const apiOrigin = apiUrl.replace(/\/api$/, '')

export async function getApiData<T>(path: string, signal?: AbortSignal): Promise<T> {
  const response = await fetch(`${apiUrl}${path}`, {
    headers: { Accept: 'application/json' },
    signal,
  })

  if (!response.ok) throw new Error(`API request failed (${response.status})`)

  return response.json() as Promise<T>
}

function xsrfToken(): string {
  const cookie = document.cookie.split('; ').find((part) => part.startsWith('XSRF-TOKEN='))
  return cookie ? decodeURIComponent(cookie.slice('XSRF-TOKEN='.length)) : ''
}

/**
 * Requete qui modifie des donnees avec la session Sanctum : recupere d'abord le cookie CSRF,
 * puis renvoie son jeton dans l'en-tete `X-XSRF-TOKEN`.
 */
export async function sendWithSession(
  url: string,
  method: 'POST' | 'PUT' | 'DELETE',
  body?: unknown,
): Promise<Response> {
  const csrf = await fetch(`${apiOrigin}/sanctum/csrf-cookie`, { credentials: 'include' })
  if (!csrf.ok) throw new Error('Impossible de récupérer le cookie CSRF')

  // Un FormData (envoi de fichier) fixe lui-même son Content-Type multipart.
  const isJson = body !== undefined && !(body instanceof FormData)

  return fetch(url, {
    method,
    credentials: 'include',
    headers: {
      Accept: 'application/json',
      'X-XSRF-TOKEN': xsrfToken(),
      ...(isJson ? { 'Content-Type': 'application/json' } : {}),
    },
    body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
  })
}
