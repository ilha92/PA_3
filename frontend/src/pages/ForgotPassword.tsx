import { A } from '@solidjs/router'
import { createEffect, createSignal, Show } from 'solid-js'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { buttonClass, fieldClass, labelClass } from '../components/ui/authStyles'
import { useI18n } from '../i18n'
import { forgotPassword, resetPassword, type AuthProblem } from '../services/auth'

// Deux étapes : 1) on saisit l'e-mail, 2) on saisit le code reçu et le nouveau mot de passe.
type Step = 'email' | 'code' | 'done'

export function ForgotPassword() {
  const { t } = useI18n()
  const [step, setStep] = createSignal<Step>('email')
  const [email, setEmail] = createSignal('')
  const [code, setCode] = createSignal('')
  const [password, setPassword] = createSignal('')
  const [confirmation, setConfirmation] = createSignal('')
  const [problem, setProblem] = createSignal<AuthProblem | 'email' | 'password' | null>(null)
  const [pending, setPending] = createSignal(false)

  createEffect(() => {
    document.title = t('auth.forgotMeta')
  })

  function problemMessage(): string {
    switch (problem()) {
      case 'email':
        return t('auth.emailRequired')
      case 'password':
        return t('auth.passwordRequired')
      case 'mismatch':
        return t('auth.passwordMismatch')
      case 'badCode':
        return t('auth.codeInvalid')
      case 'throttle':
        return t('auth.throttle')
      default:
        return t('auth.unavailable')
    }
  }

  async function sendCode(event: SubmitEvent) {
    event.preventDefault()
    setProblem(null)

    if (!email().includes('@')) {
      setProblem('email')
      return
    }

    setPending(true)
    try {
      await forgotPassword(email().trim())
      setStep('code')
    } catch (error) {
      setProblem(error === 'throttle' ? 'throttle' : 'unavailable')
    }
    setPending(false)
  }

  async function changePassword(event: SubmitEvent) {
    event.preventDefault()
    setProblem(null)

    if (!/^\d{6}$/.test(code())) {
      setProblem('badCode')
      return
    }
    if (password().length < 8) {
      setProblem('password')
      return
    }
    if (password() !== confirmation()) {
      setProblem('mismatch')
      return
    }

    setPending(true)
    try {
      await resetPassword(email().trim(), code(), password())
      setStep('done')
    } catch (error) {
      setProblem(typeof error === 'string' ? (error as AuthProblem) : 'unavailable')
    }
    setPending(false)
  }

  return (
    <>
      <Navbar />
      <main class="shell flex min-h-svh items-center py-28">
        <div class="panel mx-auto w-full max-w-md px-8 py-10">
          <p class="eyebrow">{t('auth.signInEyebrow')}</p>
          <h1 class="font-display text-heading mt-3 font-semibold">{t('auth.forgotTitle')}</h1>

          <Show when={step() === 'email'}>
            <p class="text-mist mt-3 text-sm/relaxed">{t('auth.forgotLead')}</p>
            <form class="mt-8 space-y-5" onSubmit={(event) => void sendCode(event)}>
              <label class="block">
                <span class={labelClass}>{t('auth.email')}</span>
                <input
                  class={fieldClass}
                  type="email"
                  name="email"
                  autocomplete="email"
                  placeholder={t('auth.emailPlaceholder')}
                  required
                  value={email()}
                  onInput={(event) => setEmail(event.currentTarget.value)}
                />
              </label>

              <Show when={problem()}>
                <p class="text-sun text-sm" role="alert">
                  {problemMessage()}
                </p>
              </Show>

              <button type="submit" class={buttonClass} disabled={pending()}>
                {t('auth.sendCode')}
              </button>
            </form>
          </Show>

          <Show when={step() === 'code'}>
            <p class="text-mist mt-3 text-sm/relaxed">{t('auth.resetLead', { email: email() })}</p>
            <form class="mt-8 space-y-5" onSubmit={(event) => void changePassword(event)}>
              <label class="block">
                <span class={labelClass}>{t('auth.code')}</span>
                <input
                  class={fieldClass}
                  type="text"
                  name="code"
                  inputmode="numeric"
                  autocomplete="one-time-code"
                  maxLength={6}
                  placeholder={t('auth.codePlaceholder')}
                  required
                  value={code()}
                  onInput={(event) => setCode(event.currentTarget.value.trim())}
                />
              </label>

              <label class="block">
                <span class={labelClass}>{t('auth.newPassword')}</span>
                <input
                  class={fieldClass}
                  type="password"
                  name="password"
                  autocomplete="new-password"
                  placeholder={t('auth.passwordPlaceholder')}
                  required
                  minLength={8}
                  value={password()}
                  onInput={(event) => setPassword(event.currentTarget.value)}
                />
              </label>

              <label class="block">
                <span class={labelClass}>{t('auth.passwordConfirmation')}</span>
                <input
                  class={fieldClass}
                  type="password"
                  name="password_confirmation"
                  autocomplete="new-password"
                  placeholder={t('auth.passwordConfirmationPlaceholder')}
                  required
                  minLength={8}
                  value={confirmation()}
                  onInput={(event) => setConfirmation(event.currentTarget.value)}
                />
              </label>

              <Show when={problem()}>
                <p class="text-sun text-sm" role="alert">
                  {problemMessage()}
                </p>
              </Show>

              <button type="submit" class={buttonClass} disabled={pending()}>
                {t('auth.submitReset')}
              </button>
            </form>
          </Show>

          <Show when={step() === 'done'}>
            <p class="text-aqua mt-3 text-sm/relaxed" role="status">
              {t('auth.resetDone')}
            </p>
          </Show>

          <p class="mt-6 text-sm">
            <A href="/login" class="text-aqua hover:text-foam transition-colors">
              {t('auth.backToSignIn')}
            </A>
          </p>
        </div>
      </main>
      <Footer />
    </>
  )
}
