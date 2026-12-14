import { COMMAND_MENU } from '../config/commandMenu'

const audio = new Audio()
audio.loop = true

let selected = 'none'

function audioSrc(id: string): string | undefined {
  for (const section of COMMAND_MENU) {
    const item = section.items.find((entry) => entry.id === id)
    if (item?.audioSrc) return item.audioSrc
  }
}

export function getAmbiance(): string {
  return selected
}

export function setAmbiance(id: string): void {
  selected = id
  const src = id === 'none' ? undefined : audioSrc(id)
  if (!src) {
    audio.pause()
    audio.removeAttribute('src')
    return
  }
  audio.src = src
  void audio.play().catch(() => {})
}