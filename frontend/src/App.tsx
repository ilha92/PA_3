import { A, Navigate, Route, Router } from '@solidjs/router'
import { CommandMenuHost } from './components/command/CommandMenuHost'
import { AuthProvider } from './auth'
import { I18nProvider, useI18n } from './i18n'
import { Login, Register } from './pages/Auth'
import { ForgotPassword } from './pages/ForgotPassword'
import { GameCatalog } from './pages/GameCatalog'
import { Home } from './pages/Home'
import { JeuxDetail } from './pages/jeuxDetail'
import { Admin } from './pages/Admin'
import { Profile } from './pages/Profile'
import { PublicProfilePage } from './pages/PublicProfile'
import { VerifyEmail } from './pages/VerifyEmail'

function NotFound() {
  const { t } = useI18n()

  return (
    <main class="text-mist mx-auto max-w-5xl px-6 py-24">
      <h1 class="font-display text-3xl font-bold">{t('common.notFound')}</h1>
      <A href="/" class="text-aqua mt-6 inline-block underline">
        {t('common.backHome')}
      </A>
    </main>
  )
}

export default function App() {
  return (
    <I18nProvider>
      <AuthProvider>
        <CommandMenuHost />
        <Router>
          <Route path="/" component={Home} />
          <Route path="/games" component={GameCatalog} />
          <Route path="/games/:slug" component={JeuxDetail} />
          <Route path="/login" component={Login} />
          <Route path="/register" component={Register} />
          <Route path="/verify-email" component={VerifyEmail} />
          <Route path="/forgot-password" component={ForgotPassword} />
          <Route path="/profile" component={Profile} />
          <Route path="/admin" component={Admin} />
          <Route path="/users/:id" component={PublicProfilePage} />
          <Route path="/library" component={() => <Navigate href="/profile" />} />
          <Route path="*" component={NotFound} />
        </Router>
      </AuthProvider>
    </I18nProvider>
  )
}
