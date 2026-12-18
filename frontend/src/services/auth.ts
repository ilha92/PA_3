import { apiOrigin, apiUrl, sendWithSession } from './api'

export type AuthUser = {
  id: number
  name: string
  email: string
  ambiance?: string
  is_admin?: boolean
}

export type AuthProblem =
  | 'invalid'
  | 'taken'
  | 'mismatch'
  | 'throttle'
  | 'unavailable'
  // Le compte existe mais l'e-mail n'est pas encore confirmé.
  | 'unverified'
  // Le code saisi est faux ou expiré.
  | 'badCode'
  // Il faut attendre une minute avant de redemander un code.
  | 'cooldown'

type ErrorBody = {
  errors?: Record<string, string[]>
}

function classify(errors: Record<string, string[]>): AuthProblem {
  const email = errors.email?.[0] ?? ''
  const password = errors.password?.[0] ?? ''
  if (errors.code) return 'badCode'
  if (/email_not_verified/.test(email)) return 'unverified'
  if (/minute/i.test(email)) return 'cooldown'
  if (/taken|unique|déjà|deja/i.test(email)) return 'taken'
  if (/too many|trop/i.test(email)) return 'throttle'
  if (/credential|identifiant|records/i.test(email)) return 'invalid'
  if (/confirmation|match/i.test(password)) return 'mismatch'
  if (email) return 'invalid'
  return 'unavailable'
}

type AuthPath =
  | '/login'
  | '/register'
  | '/register/verify'
  | '/register/resend'
  | '/forgot-password'
  | '/reset-password'

async function submit(path: AuthPath, body: Record<string, string>): Promise<void> {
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

// Envoie le code reçu par e-mail pour confirmer le compte (connecte l'utilisateur si le code est bon).
export function verifyRegistration(email: string, code: string): Promise<void> {
  return submit('/register/verify', { email, code })
}

// Demande un nouveau code de confirmation.
export function resendRegistrationCode(email: string): Promise<void> {
  return submit('/register/resend', { email })
}

// Demande un code par e-mail pour changer de mot de passe.
export function forgotPassword(email: string): Promise<void> {
  return submit('/forgot-password', { email })
}

// Change le mot de passe avec le code reçu par e-mail.
export function resetPassword(email: string, code: string, password: string): Promise<void> {
  return submit('/reset-password', {
    email,
    code,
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
