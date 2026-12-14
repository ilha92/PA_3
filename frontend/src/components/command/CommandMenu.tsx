import { createEffect, createSignal, For } from 'solid-js'
import { COMMAND_MENU } from '../../config/commandMenu'
import { useI18n } from '../../i18n'
import { useAuth } from '../../auth'
import { getAmbiance, setAmbiance } from '../../lib/ambiance'
import { saveAmbiance } from '../../services/profile'

type CommandMenuProps = {
  open: boolean
  onClose: () => void
}

export function CommandMenu(props: CommandMenuProps) {
  const { t } = useI18n()
  const auth = useAuth()
  const [active, setActive] = createSignal(getAmbiance())
  let dialog!: HTMLDialogElement

  createEffect(() => {
    if (props.open) {
      setActive(getAmbiance())
      dialog.showModal()
      return
    }
    dialog.close()
  })

  function pick(id: string) {
    setAmbiance(id)
    setActive(id)
    if (auth.user()) void saveAmbiance(id)
    dialog.close()
  }

  return (
    <dialog
      ref={dialog}
      onClose={() => props.onClose()}
      aria-labelledby="command-menu-title"
      class="bg-night border-edge text-foam rounded-panel backdrop:bg-deep/80 m-auto w-full max-w-xl border p-6"
    >
      <div class="flex justify-between gap-4">
        <h2 id="command-menu-title" class="font-display text-xl font-semibold">
          {t('commandMenu.themes.title')}
        </h2>
        <button type="button" class="text-mist text-sm underline" onClick={() => dialog.close()}>
          {t('profile.close')}
        </button>
      </div>

      <For each={COMMAND_MENU}>
        {(section) => (
          <ul class="mt-6 flex flex-wrap justify-center gap-3">
            <For each={section.items}>
              {(item) => (
                <li>
                  <button
                    type="button"
                    onClick={() => pick(item.id)}
                    class="group text-foam rounded-card relative size-28 overflow-hidden border text-xs font-medium"
                    classList={{
                      'border-aqua ring-aqua/40 ring-2': active() === item.id,
                      'border-edge hover:border-aqua/60': active() !== item.id,
                    }}
                  >
                    {item.imageSrc ? (
                      <>
                        <img
                          src={item.imageSrc}
                          alt=""
                          class="absolute inset-0 size-full object-cover transition duration-300 group-hover:brightness-110"
                        />
                        <span
                          aria-hidden="true"
                          class="bg-deep/65 group-hover:bg-deep/50 absolute inset-0 transition duration-300"
                        />
                      </>
                    ) : (
                      <span aria-hidden="true" class="bg-glass absolute inset-0" />
                    )}
                    <span class="relative z-10 flex size-full items-center justify-center px-2 text-center leading-tight">
                      {t(item.labelKey)}
                    </span>
                  </button>
                </li>
              )}
            </For>
          </ul>
        )}
      </For>
    </dialog>
  )
}
