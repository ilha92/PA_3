import {
  createContext,
  createEffect,
  createSignal,
  onMount,
  useContext,
  type Accessor,
  type JSX,
} from 'solid-js'
import { setAmbiance } from './lib/ambiance'
import {
  currentUser,
  login as loginRequest,
  logout as logoutRequest,
  register as registerRequest,
  verifyRegistration as verifyRequest,
  type AuthProblem,
  type AuthUser,
} from './services/auth'

type AuthContext = {
  user: Accessor<AuthUser | null>
  ready: Accessor<boolean>
  login: (email: string, password: string) => Promise<AuthProblem | null>
  /** Crée le compte et envoie le code par e-mail : l'utilisateur n'est pas encore connecté. */
  register: (name: string, email: string, password: string) => Promise<AuthProblem | null>
  /** Confirme le compte avec le code reçu par e-mail, puis connecte l'utilisateur. */
  verifyRegistration: (email: string, code: string) => Promise<AuthProblem | null>
  logout: () => Promise<void>
  /** Relit l'utilisateur connecte (apres un changement de nom ou une suppression de compte). */
  refresh: () => Promise<void>
}

const Auth = createContext<AuthContext>()

function AmbianceSync(props: { ready: Accessor<boolean>; user: Accessor<AuthUser | null> }) {
  createEffect(() => {
    if (!props.ready()) return
    const id = props.user()?.ambiance ?? 'none'
    setAmbiance(id)
  })
  return null
}

function isAuthProblem(error: unknown): error is AuthProblem {
  return [
    'invalid',
    'taken',
    'mismatch',
    'throttle',
    'unavailable',
    'unverified',
    'badCode',
    'cooldown',
  ].includes(error as AuthProblem)
}

export function AuthProvider(props: { children: JSX.Element }) {
  const [user, setUser] = createSignal<AuthUser | null>(null)
  const [ready, setReady] = createSignal(false)

  onMount(() => {
    void currentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setReady(true))
  })

  async function login(email: string, password: string): Promise<AuthProblem | null> {
    try {
      await loginRequest(email, password)
      setUser(await currentUser())
      return null
    } catch (error) {
      return isAuthProblem(error) ? error : 'unavailable'
    }
  }

  async function register(
    name: string,
    email: string,
    password: string,
  ): Promise<AuthProblem | null> {
    try {
      await registerRequest(name, email, password)
      return null
    } catch (error) {
      return isAuthProblem(error) ? error : 'unavailable'
    }
  }

  async function verifyRegistration(email: string, code: string): Promise<AuthProblem | null> {
    try {
      await verifyRequest(email, code)
      setUser(await currentUser())
      return null
    } catch (error) {
      return isAuthProblem(error) ? error : 'unavailable'
    }
  }

  async function logout(): Promise<void> {
    await logoutRequest()
    setUser(null)
    setAmbiance('none')
  }

  async function refresh(): Promise<void> {
    setUser(await currentUser().catch(() => null))
  }

  return (
    <Auth.Provider value={{ user, ready, login, register, verifyRegistration, logout, refresh }}>
      <AmbianceSync ready={ready} user={user} />
      {props.children}
    </Auth.Provider>
  )
}

export function useAuth(): AuthContext {
  const context = useContext(Auth)
  if (!context) throw new Error("useAuth doit être utilisé à l'intérieur de <AuthProvider>")
  return context
}
