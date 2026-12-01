import { apiOrigin, apiUrl, sendWithSession } from './api'

export type AuthUser = {
  id: number
  name: string
  email: string
}

export type AuthProblem = 'invalid' | 'taken' | 'mismatch' | 'throttle' | 'unavailable'

type ErrorBody = {
  errors?: Record<string, string[]>
}

function classify(errors: Record<string, string[]>): AuthProblem {
  const email = errors.email?.[0] ?? ''
  const password = errors.password?.[0] ?? ''
  if (/taken|unique|déjà|deja/i.test(email)) return 'taken'
  if (/too many|trop/i.test(email)) return 'throttle'
  if (/credential|identifiant|records/i.test(email)) return 'invalid'
  if (/confirmation|match/i.test(password)) return 'mismatch'
  if (email) return 'invalid'
  return 'unavailable'
}

async function submit(path: '/login' | '/register', body: Record<string, string>): Promise<void> {
  const response = await sendWithSession(`${apiOrigin}${path}`, 'POST', body)
  if (response.ok) return

  const payload = (await response.json().catch(() => ({}))) as ErrorBody
  throw classify(payload.errors ?? {})
}

export function login(email: string, password: string): Promise<void> {
  return submit('/login', { email, password })
}

export function register(name: string, email: string, password: string): Promise<void> {
  return submit('/register', {
    name,
    email,
    password,
    password_confirmation: password,
  })
}

export async function logout(): Promise<void> {
  await sendWithSession(`${apiOrigin}/logout`, 'POST')
}

export async function currentUser(): Promise<AuthUser | null> {
  const response = await fetch(`${apiUrl}/user`, {
    headers: { Accept: 'application/json' },
    credentials: 'include',
  })
  if (response.status === 401 || response.status === 419) return null
  if (!response.ok) throw new Error('Auth request failed')
  return (await response.json()) as AuthUser
}
