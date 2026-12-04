import { createEffect, createSignal, Show, untrack } from 'solid-js'
import { useI18n } from '../../i18n'
import { deleteAccount, saveProfile, type Profile } from '../../services/profile'

type ProfileEditorProps = {
  open: boolean
  profile: Profile
  onSaved: (profile: Profile) => void
  onDeleted: () => void
  onClose: () => void
}

const BIO_MAX = 300

const fieldClass =
  'bg-glass border-edge focus:border-aqua mt-2 w-full rounded-md border px-3 py-2.5 text-sm outline-none'

export function ProfileEditor(props: ProfileEditorProps) {
  const { t } = useI18n()
  const [name, setName] = createSignal('')
  const [bio, setBio] = createSignal('')
  const [password, setPassword] = createSignal('')
  const [deleting, setDeleting] = createSignal(false)
  const [busy, setBusy] = createSignal(false)
  const [error, setError] = createSignal('')
  let dialog!: HTMLDialogElement

  // A chaque ouverture, le formulaire repart des valeurs actuelles du profil.
  createEffect(() => {
    if (!props.open) return dialog.close()
    untrack(() => {
      setName(props.profile.name)
      setBio(props.profile.bio ?? '')
      setPassword('')
      setDeleting(false)
      setError('')
    })
    dialog.showModal()
  })

  async function save(event: SubmitEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      props.onSaved(await saveProfile(name().trim(), bio()))
      dialog.close()
    } catch {
      setError(t('profile.error'))
    } finally {
      setBusy(false)
    }
  }

  async function remove(event: SubmitEvent) {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      if (await deleteAccount(password())) return props.onDeleted()
      setError(t('profile.wrongPassword'))
    } catch {
      setError(t('profile.error'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={() => props.onClose()}
      aria-labelledby="profile-editor-title"
      class="bg-night border-edge text-foam rounded-panel backdrop:bg-deep/80 m-auto w-[min(32rem,calc(100%-2rem))] border p-6 backdrop:backdrop-blur-sm md:p-8"
    >
      <div class="flex items-center justify-between gap-4">
        <h2 id="profile-editor-title" class="font-display text-xl font-semibold">
          {t('profile.editTitle')}
        </h2>
        <button
          type="button"
          class="text-mist hover:text-aqua cursor-pointer text-sm underline transition-colors"
          onClick={() => dialog.close()}
        >
          {t('profile.close')}
        </button>
      </div>

      <form class="mt-6 space-y-5" onSubmit={save}>
        <label class="block text-sm">
          {t('profile.nameLabel')}
          <input
            type="text"
            required
            maxLength={255}
            autocomplete="nickname"
            value={name()}
            onInput={(event) => setName(event.currentTarget.value)}
            class={fieldClass}
          />
        </label>
        <label class="block text-sm">
          <span class="flex justify-between">
            {t('profile.bioLabel')}
            <span class="text-mist/50 text-xs">
              {bio().length}/{BIO_MAX}
            </span>
          </span>
          <textarea
            rows={4}
            maxLength={BIO_MAX}
            value={bio()}
            onInput={(event) => setBio(event.currentTarget.value)}
            placeholder={t('profile.bioEmpty')}
            class={`${fieldClass} leading-relaxed`}
          />
        </label>
        <div class="flex justify-end gap-4">
          <button
            type="button"
            class="text-mist cursor-pointer text-sm underline"
            onClick={() => dialog.close()}
          >
            {t('profile.cancel')}
          </button>
          <button
            type="submit"
            disabled={busy()}
            class="bg-aqua text-deep cursor-pointer rounded-md px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            {t('profile.save')}
          </button>
        </div>
      </form>

      <Show when={error()}>
        <p role="alert" class="text-sun mt-4 text-sm">
          {error()}
        </p>
      </Show>

      <div class="border-edge mt-8 border-t pt-6">
        <Show
          when={deleting()}
          fallback={
            <button
              type="button"
              class="text-mist hover:text-sun cursor-pointer text-sm transition-colors"
              onClick={() => setDeleting(true)}
            >
              {t('profile.deleteAccount')}
            </button>
          }
        >
          <form onSubmit={remove}>
            <h3 class="text-sun text-sm font-semibold">{t('profile.deleteAccount')}</h3>
            <p class="text-mist mt-2 text-sm">{t('profile.deleteWarning')}</p>
            <label class="mt-4 block text-sm">
              {t('profile.passwordLabel')}
              <input
                type="password"
                required
                autocomplete="current-password"
                value={password()}
                onInput={(event) => setPassword(event.currentTarget.value)}
                class={fieldClass}
              />
            </label>
            <div class="mt-4 flex justify-end gap-4">
              <button
                type="button"
                class="text-mist cursor-pointer text-sm underline"
                onClick={() => setDeleting(false)}
              >
                {t('profile.cancel')}
              </button>
              <button
                type="submit"
                disabled={busy()}
                class="border-sun text-sun hover:bg-sun hover:text-deep cursor-pointer rounded-md border px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60"
              >
                {t('profile.deleteConfirm')}
              </button>
            </div>
          </form>
        </Show>
      </div>
    </dialog>
  )
}
