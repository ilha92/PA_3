import { useNavigate } from '@solidjs/router'
import { createEffect, createResource, createSignal, For, Show } from 'solid-js'
import { useAuth } from '../auth'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { useI18n } from '../i18n'
import { getAdminUsers, setUserAdmin, type AdminUsersPage } from '../services/admin'

export function Admin() {
  const { t } = useI18n()
  const { user, ready } = useAuth()
  const navigate = useNavigate()
  const [page, setPage] = createSignal(1)
  const [busyId, setBusyId] = createSignal<number | null>(null)
  const [error, setError] = createSignal('')

  const [listing, { refetch }] = createResource(page, getAdminUsers)

  createEffect(() => {
    if (!ready()) return
    if (!user()?.is_admin) navigate('/', { replace: true })
  })

  createEffect(() => {
    document.title = t('admin.meta')
  })

  async function toggleAdmin(row: AdminUsersPage['users'][number], checked: boolean) {
    setBusyId(row.id)
    setError('')
    try {
      await setUserAdmin(row.id, checked)
      await refetch()
    } catch (err) {
      setError(t(err instanceof Error && err.message === 'self_demote' ? 'admin.selfDemote' : 'admin.error'))
      await refetch()
    } finally {
      setBusyId(null)
    }
  }

  return (
    <>
      <Navbar />
      <main class="shell text-mist pt-24 pb-20">
        <header class="max-w-5xl">
          <p class="text-aqua text-[0.68rem] font-medium tracking-[0.22em] uppercase">
            {t('admin.eyebrow')}
          </p>
          <h1 class="font-display text-foam mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            {t('admin.title')}
          </h1>
          <p class="text-mist/80 mt-4 max-w-2xl text-sm leading-relaxed">{t('admin.lead')}</p>
        </header>

        <Show when={listing.loading}>
          <p class="mt-12 text-sm" role="status">
            {t('admin.loading')}
          </p>
        </Show>

        <Show when={listing.error}>
          <p class="text-sun mt-12 text-sm" role="alert">
            {t('admin.error')}
          </p>
        </Show>

        <Show when={error()}>
          <p class="text-sun mt-6 text-sm" role="alert">
            {error()}
          </p>
        </Show>

        <Show when={listing()}>
          {(data) => (
            <div class="mt-12 max-w-5xl">
              <p class="text-mist/70 mb-4 text-sm">
                {t('admin.total', { count: data().total })}
              </p>
              <div class="border-edge overflow-x-auto rounded-lg border">
                <table class="w-full min-w-[36rem] text-left text-sm">
                  <thead class="bg-deep/60 text-mist/70 text-[0.65rem] tracking-[0.14em] uppercase">
                    <tr>
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.name')}
                      </th>
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.email')}
                      </th>
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.verified')}
                      </th>
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.since')}
                      </th>
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.admin')}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="divide-edge divide-y">
                    <For each={data().users}>
                      {(row) => (
                        <tr class="hover:bg-deep/30">
                          <td class="text-foam px-4 py-3 font-medium">{row.name}</td>
                          <td class="px-4 py-3">{row.email}</td>
                          <td class="px-4 py-3">
                            {row.email_verified ? t('admin.yes') : t('admin.no')}
                          </td>
                          <td class="text-mist/80 px-4 py-3">{row.member_since}</td>
                          <td class="px-4 py-3">
                            <label class="inline-flex cursor-pointer items-center gap-2">
                              <input
                                type="checkbox"
                                class="accent-aqua size-4"
                                checked={row.is_admin}
                                disabled={busyId() === row.id}
                                onChange={(event) => {
                                  void toggleAdmin(row, event.currentTarget.checked)
                                }}
                              />
                              <span class="sr-only">{t('admin.columns.admin')}</span>
                            </label>
                          </td>
                        </tr>
                      )}
                    </For>
                  </tbody>
                </table>
              </div>

              <Show when={data().lastPage > 1}>
                <nav
                  class="mt-6 flex items-center justify-between gap-4 text-sm"
                  aria-label={t('admin.pagination')}
                >
                  <button
                    type="button"
                    class="text-aqua disabled:text-mist/40 hover:underline disabled:cursor-not-allowed"
                    disabled={data().currentPage <= 1 || listing.loading}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                  >
                    {t('admin.prev')}
                  </button>
                  <p role="status">
                    {t('admin.pageStatus', {
                      current: data().currentPage,
                      last: data().lastPage,
                    })}
                  </p>
                  <button
                    type="button"
                    class="text-aqua disabled:text-mist/40 hover:underline disabled:cursor-not-allowed"
                    disabled={data().currentPage >= data().lastPage || listing.loading}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    {t('admin.next')}
                  </button>
                </nav>
              </Show>
            </div>
          )}
        </Show>
      </main>
      <Footer />
    </>
  )
}