import { Navigate, NavLink, Outlet } from 'react-router'
import { useAuth } from '../lib/auth'
import { isConfigured } from '../lib/supabase'
import { visibleSections, type Section } from '../lib/permissions'
import { ConsentPage } from '../features/privacy/ConsentPage'

const NAV: Record<Section, { label: string; icon: string; to: string }> = {
  home: { label: 'Home', icon: '♔', to: '/' },
  presenze: { label: 'Presenze', icon: '📅', to: '/presenze' },
  didattica: { label: 'Didattica', icon: '📚', to: '/didattica' },
  tornei: { label: 'Tornei', icon: '🏆', to: '/tornei' },
  admin: { label: 'Admin', icon: '⚙️', to: '/admin' },
}

export function Layout() {
  const { loading, session, profile, access, signOut } = useAuth()

  if (!isConfigured) return <NotConfigured />
  if (loading) return <div className="grid h-full place-items-center text-slate-500">Caricamento…</div>
  if (!session) return <Navigate to="/login" replace />
  if (profile && !profile.consenso_privacy_at) return <ConsentPage />

  const sections = visibleSections(access)
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <header className="sticky top-0 z-10 flex items-center justify-between bg-brand px-4 py-3 text-white">
        <span className="font-bold">S.V.A. Scacchi</span>
        <button className="text-sm underline" onClick={signOut}>Esci</button>
      </header>
      <main className="flex-1 space-y-4 p-4 pb-28">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-slate-200 bg-white pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto flex max-w-xl">
          {sections.map((s) => (
            <li key={s} className="flex-1">
              <NavLink
                to={NAV[s].to}
                end={s === 'home'}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center text-xs ${isActive ? 'font-bold text-brand' : 'text-slate-500'}`
                }
              >
                <span className="text-xl" aria-hidden>{NAV[s].icon}</span>
                {NAV[s].label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}

function NotConfigured() {
  return (
    <div className="mx-auto max-w-md space-y-3 p-6">
      <h1 className="h1">Configurazione mancante</h1>
      <p>
        Mancano <code>VITE_SUPABASE_URL</code> e <code>VITE_SUPABASE_ANON_KEY</code>. Copia <code>.env.example</code> in{' '}
        <code>.env.local</code> e segui <code>docs/SETUP.md</code>.
      </p>
    </div>
  )
}
