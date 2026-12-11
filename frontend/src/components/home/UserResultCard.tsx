import { A } from '@solidjs/router'
import { createSignal, Show } from 'solid-js'
import type { UserSearchResult } from '../../services/users'

export function UserResultCard(props: { user: UserSearchResult }) {
  const [unavailable, setUnavailable] = createSignal(false)

  return (
    <A
      href={`/users/${props.user.id}`}
      class="bg-glass border-edge text-foam hover:border-aqua focus-visible:outline-aqua flex h-full items-center gap-3 rounded-md border p-3 no-underline transition-colors focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span
        class="bg-deep text-aqua grid size-12 shrink-0 place-items-center overflow-hidden rounded-full font-semibold"
        aria-hidden="true"
      >
        <Show
          when={!unavailable() && props.user.avatarUrl}
          fallback={Array.from(props.user.name.trim())[0]?.toLocaleUpperCase()}
        >
          {(src) => (
            <img
              src={src()}
              alt=""
              loading="lazy"
              class="size-full object-cover"
              onError={() => setUnavailable(true)}
            />
          )}
        </Show>
      </span>
      <span class="min-w-0 font-medium break-words">{props.user.name}</span>
    </A>
  )
}
