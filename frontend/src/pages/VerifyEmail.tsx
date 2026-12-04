import { A, useNavigate, useSearchParams } from '@solidjs/router'
import { createEffect, createSignal, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { buttonClass, fieldClass, labelClass } from '../components/ui/authStyles'
import { useI18n } from '../i18n'
import { resendRegistrationCode, type AuthProblem } from '../services/auth'

export function VerifyEmail() {
  const { t } = useI18n()
  const auth = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [code, setCode] = createSignal('')
  const [problem, setProblem] = createSignal<AuthProblem | null>(null)
  const [resent, setResent] = createSignal(false)
  const [pending, setPending] = createSignal(false)

  // L'adresse vient de l'URL : /verify-email?email=...
  const email = () => (typeof params.email === 'string' ? params.email : '')

  createEffect(() => {
    document.title = t('auth.verifyMeta')
    if (auth.ready() && auth.user()) navigate('/', { replace: true })
  })

  function problemMessage(): string {
    if (problem() === 'badCode') return t('auth.codeInvalid')
    if (problem() === 'cooldown') return t('auth.cooldown')
    if (problem() === 'throttle') return t('auth.throttle')
    return t('auth.unavailable')
  }

  async function submit(event: SubmitEvent) {
    event.preventDefault()
    setProblem(null)
    setResent(false)

    if (!/^\d{6}$/.test(code())) {
      setProblem('badCode')
      return
    }

    setPending(true)
    const failure = await auth.verifyRegistration(email(), code())
    setPending(false)

    if (failure) {
      setProblem(failure)
      return
    }

    navigate('/', { replace: true })
  }

  async function resend() {
    setProblem(null)
    setResent(false)

    try {
      await resendRegistrationCode(email())
      setResent(true)
    } catch (error) {
      setProblem(error === 'cooldown' ? 'cooldown' : 'unavailable')
    }
  }

  return (
    <>
      <Navbar />
      <main class="shell flex min-h-svh items-center py-28">
        <div class="panel mx-auto w-full max-w-md px-8 py-10">
          <p class="eyebrow">{t('auth.signUpEyebrow')}</p>
          <h1 class="font-display text-heading mt-3 font-semibold">{t('auth.verifyTitle')}</h1>
          <p class="text-mist mt-3 text-sm/relaxed">{t('auth.verifyLead', { email: email() })}</p>

          <form class="mt-8 space-y-5" onSubmit={(event) => void submit(event)}>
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

            <Show when={problem()}>
              <p class="text-sun text-sm" role="alert">
                {problemMessage()}
              </p>
            </Show>
            <Show when={resent()}>
              <p class="text-aqua text-sm" role="status">
                {t('auth.codeResent')}
              </p>
            </Show>

            <button type="submit" class={buttonClass} disabled={pending()}>
              {t('auth.submitVerify')}
            </button>
          </form>

          <p class="text-mist mt-6 text-sm">
            {t('auth.noCode')}{' '}
            <button
              type="button"
              class="text-aqua hover:text-foam transition-colors"
              onClick={() => void resend()}
            >
              {t('auth.resendCode')}
            </button>
          </p>
          <p class="mt-3 text-sm">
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
