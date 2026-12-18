import { useNavigate } from '@solidjs/router'
import { createEffect, createResource, createSignal, For, onMount, Show } from 'solid-js'
import { useAuth } from '../auth'
import { AdminUserForm } from '../components/admin/AdminUserForm'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { useI18n } from '../i18n'
import {
  createAdminUser,
  deleteAdminUser,
  getAdminUsers,
  updateAdminUser,
  type AdminUserInput,
  type AdminUserRow,
} from '../services/admin'

export function Admin() {
  const { t } = useI18n()
  const { user, ready, refresh } = useAuth()
  const navigate = useNavigate()
  const canManage = () => Boolean(ready() && user()?.is_admin)
  const [page, setPage] = createSignal(1)
  const [busy, setBusy] = createSignal(false)
  const [editing, setEditing] = createSignal<AdminUserRow | null>(null)
  const [createKey, setCreateKey] = createSignal(0)
  const [error, setError] = createSignal('')

  const [listing, { refetch }] = createResource(
    () => (canManage() ? page() : null),
    (currentPage) => getAdminUsers(currentPage ?? 1),
  )

  onMount(() => {
    void refresh()
  })

  createEffect(() => {
    if (!ready()) return
    const current = user()
    if (!current) {
      navigate('/login', { replace: true })
      return
    }
    if (!current.is_admin) navigate('/', { replace: true })
  })

  createEffect(() => {
    document.title = t('admin.meta')
  })

  function problemKey(err: unknown): string {
    if (!(err instanceof Error)) return 'admin.error'
    if (err.message === 'self_demote') return 'admin.selfDemote'
    if (err.message === 'self_delete') return 'admin.selfDelete'
    if (err.message === 'validation') return 'admin.validation'
    return 'admin.error'
  }

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError('')
    try {
      await action()
      await refetch()
    } catch (err) {
      setError(t(problemKey(err)))
      await refetch()
    } finally {
      setBusy(false)
    }
  }

  async function toggleAdmin(row: AdminUserRow, checked: boolean) {
    await run(async () => {
      await updateAdminUser(row.id, { is_admin: checked })
    })
  }

  async function createUser(input: AdminUserInput) {
    await run(async () => {
      await createAdminUser(input)
      setCreateKey((key) => key + 1)
    })
  }

  async function saveUser(input: AdminUserInput) {
    const row = editing()
    if (!row) return
    await run(async () => {
      await updateAdminUser(row.id, input)
      setEditing(null)
    })
  }

  async function removeUser(row: AdminUserRow) {
    if (!window.confirm(t('admin.deleteConfirm', { name: row.name }))) return
    const editingId = editing()?.id
    await run(async () => {
      await deleteAdminUser(row.id)
      if (editingId === row.id) setEditing(null)
    })
  }

  return (
    <>
      <Navbar />
      <main class="shell text-mist pt-24 pb-20">
        <Show
          when={canManage()}
          fallback={
            <p class="text-mist/80 mt-12 text-sm" role="status">
              {t('admin.loading')}
            </p>
          }
        >
        <header class="max-w-5xl">
          <p class="text-aqua text-[0.68rem] font-medium tracking-[0.22em] uppercase">
            {t('admin.eyebrow')}
          </p>
          <h1 class="font-display text-foam mt-3 text-3xl font-bold tracking-tight md:text-4xl">
            {t('admin.title')}
          </h1>
          <p class="text-mist/80 mt-4 max-w-2xl text-sm leading-relaxed">{t('admin.lead')}</p>
        </header>

        <Show when={!editing()}>
          <AdminUserForm
            mode="create"
            resetToken={createKey()}
            busy={busy()}
            onSubmit={createUser}
          />
        </Show>

        <Show when={editing()}>
          {(row) => (
            <AdminUserForm
              mode="edit"
              initial={row()}
              busy={busy()}
              onCancel={() => setEditing(null)}
              onSubmit={saveUser}
            />
          )}
        </Show>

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
                <table class="w-full min-w-[42rem] text-left text-sm">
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
                      <th scope="col" class="px-4 py-3 font-medium">
                        {t('admin.columns.actions')}
                      </th>
                    </tr>
                  </thead>
                  <tbody class="divide-edge divide-y">
                    <For each={data().users}>
                      {(row) => (
                        <tr class="hover:bg-deep/30" classList={{ 'bg-deep/20': editing()?.id === row.id }}>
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
                                disabled={busy()}
                                onChange={(event) => {
                                  void toggleAdmin(row, event.currentTarget.checked)
                                }}
                              />
                              <span class="sr-only">{t('admin.columns.admin')}</span>
                            </label>
                          </td>
                          <td class="px-4 py-3">
                            <div class="flex flex-wrap gap-2">
                              <button
                                type="button"
                                class="text-aqua hover:underline"
                                disabled={busy()}
                                onClick={() => setEditing(row)}
                              >
                                {t('admin.actions.edit')}
                              </button>
                              <button
                                type="button"
                                class="text-sun hover:underline disabled:opacity-40"
                                disabled={busy() || user()?.id === row.id}
                                onClick={() => {
                                  void removeUser(row)
                                }}
                              >
                                {t('admin.actions.delete')}
                              </button>
                            </div>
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
        </Show>
      </main>
      <Footer />
    </>
  )
}