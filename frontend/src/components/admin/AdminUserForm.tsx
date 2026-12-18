import { createEffect, createSignal, on, Show } from 'solid-js'
import { useI18n } from '../../i18n'
import type { AdminUserInput, AdminUserRow } from '../../services/admin'

type Props = {
  mode: 'create' | 'edit'
  initial?: AdminUserRow
  resetToken?: number
  busy: boolean
  onCancel?: () => void
  onSubmit: (input: AdminUserInput) => Promise<void>
}

const empty = (): AdminUserInput => ({
  name: '',
  email: '',
  password: '',
  password_confirmation: '',
  is_admin: false,
})

export function AdminUserForm(props: Props) {
  const { t } = useI18n()
  const [form, setForm] = createSignal<AdminUserInput>(empty())

  createEffect(
    on(
      () => [props.mode, props.resetToken, props.initial?.id] as const,
      () => {
        if (props.mode === 'create') {
          setForm(empty())
          return
        }
        const row = props.initial
        if (!row) return
        setForm({
          name: row.name,
          email: row.email,
          password: '',
          password_confirmation: '',
          is_admin: row.is_admin,
        })
      },
    ),
  )

  function patch<K extends keyof AdminUserInput>(key: K, value: AdminUserInput[K]) {
    setForm((current) => ({ ...current, [key]: value }))
  }

  async function submit(event: Event) {
    event.preventDefault()
    const input = form()
    await props.onSubmit({
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      is_admin: input.is_admin,
      ...(input.password
        ? { password: input.password, password_confirmation: input.password_confirmation }
        : {}),
    })
  }

  return (
    <form
      class="border-edge mt-8 max-w-xl rounded-lg border p-6"
      onSubmit={(event) => {
        void submit(event)
      }}
    >
      <h2 class="font-display text-foam text-lg font-semibold">
        {props.mode === 'create' ? t('admin.form.createTitle') : t('admin.form.editTitle')}
      </h2>

      <div class="mt-4 space-y-4">
        <label class="block">
          <span class="text-mist/80 text-xs tracking-wide uppercase">{t('admin.columns.name')}</span>
          <input
            required
            type="text"
            class="border-edge bg-deep/40 text-foam mt-1 w-full rounded border px-3 py-2 text-sm"
            value={form().name}
            onInput={(e) => patch('name', e.currentTarget.value)}
          />
        </label>

        <label class="block">
          <span class="text-mist/80 text-xs tracking-wide uppercase">{t('admin.columns.email')}</span>
          <input
            required
            type="email"
            autocomplete="off"
            class="border-edge bg-deep/40 text-foam mt-1 w-full rounded border px-3 py-2 text-sm"
            value={form().email}
            onInput={(e) => patch('email', e.currentTarget.value)}
          />
        </label>

        <label class="block">
          <span class="text-mist/80 text-xs tracking-wide uppercase">
            {props.mode === 'create' ? t('admin.form.password') : t('admin.form.passwordOptional')}
          </span>
          <input
            type="password"
            autocomplete="new-password"
            required={props.mode === 'create'}
            minLength={8}
            class="border-edge bg-deep/40 text-foam mt-1 w-full rounded border px-3 py-2 text-sm"
            value={form().password}
            onInput={(e) => patch('password', e.currentTarget.value)}
          />
        </label>

        <label class="block">
          <span class="text-mist/80 text-xs tracking-wide uppercase">
            {t('admin.form.passwordConfirm')}
          </span>
          <input
            type="password"
            autocomplete="new-password"
            required={props.mode === 'create' || Boolean(form().password)}
            minLength={8}
            class="border-edge bg-deep/40 text-foam mt-1 w-full rounded border px-3 py-2 text-sm"
            value={form().password_confirmation}
            onInput={(e) => patch('password_confirmation', e.currentTarget.value)}
          />
        </label>

        <label class="inline-flex cursor-pointer items-center gap-2">
          <input
            type="checkbox"
            class="accent-aqua size-4"
            checked={form().is_admin}
            onChange={(e) => patch('is_admin', e.currentTarget.checked)}
          />
          <span class="text-sm">{t('admin.columns.admin')}</span>
        </label>
      </div>

      <div class="mt-6 flex flex-wrap gap-3">
        <button
          type="submit"
          disabled={props.busy}
          class="bg-aqua text-deep hover:bg-foam disabled:opacity-50 rounded px-4 py-2 text-sm font-medium transition-colors"
        >
          {props.mode === 'create' ? t('admin.form.create') : t('admin.form.save')}
        </button>
        <Show when={props.mode === 'edit' && props.onCancel}>
          <button
            type="button"
            class="border-edge text-mist hover:text-foam rounded border px-4 py-2 text-sm"
            onClick={() => props.onCancel?.()}
          >
            {t('admin.form.cancel')}
          </button>
        </Show>
      </div>
    </form>
  )
}