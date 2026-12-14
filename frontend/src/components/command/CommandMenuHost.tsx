import { createSignal, onCleanup, onMount } from 'solid-js'
import { CommandMenu } from './CommandMenu'

export function CommandMenuHost() {
  const [open, setOpen] = createSignal(false)

  onMount(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== 'm') return
      const target = event.target
      if (
        target instanceof HTMLElement &&
        target.closest('input,textarea,select,[contenteditable]')
      ) {
        return
      }
      event.preventDefault()
      setOpen((value) => !value)
    }
    window.addEventListener('keydown', onKeyDown)
    onCleanup(() => window.removeEventListener('keydown', onKeyDown))
  })

  return <CommandMenu open={open()} onClose={() => setOpen(false)} />
}
