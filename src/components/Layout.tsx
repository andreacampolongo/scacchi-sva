import { Navigate, NavLink, Outlet } from 'react-router'
import { api } from '../data'
import { useAuth } from '../lib/auth'
import { visibleSections, type Section } from '../lib/permissions'
import { ConsentPage } from '../features/privacy/ConsentPage'
import { PendingPage } from '../features/auth/PendingPage'
import { isApproved } from '../data/types'
import { Logo, Wordmark } from './Logo'
import { PINNED_USER } from '../data/demoApi'
import { IconBoard, IconBook, IconCalendar, IconGear, IconHome, IconTrophy } from './Icons'
import type { ReactNode } from 'react'

const NAV: Record<Section, { label: string; icon: ReactNode; to: string }> = {
  home: { label: 'Home', icon: <IconHome />, to: '/' },
  presenze: { label: 'Presenze', icon: <IconCalendar />, to: '/presenze' },
  didattica: { label: 'Didattica', icon: <IconBook />, to: '/didattica' },
  tornei: { label: 'Tornei', icon: <IconTrophy />, to: '/tornei' },
  database: { label: 'Database', icon: <IconBoard />, to: '/database' },
  admin: { label: 'Admin', icon: <IconGear />, to: '/admin' },
}

export function Layout() {
  const { loading, profile, access, signOut } = useAuth()

  if (loading) return <div className="grid h-full place-items-center"><Logo size={72} /></div>
  if (!profile) return <Navigate to="/login" replace />
  if (!isApproved(profile)) return <PendingPage profile={profile} />
  if (!profile.consenso_privacy_at) return <ConsentPage />

  const sections = visibleSections(access)
  return (
    <div className="mx-auto flex min-h-full max-w-xl flex-col">
      <header className="sticky top-0 z-10 bg-brand text-white shadow-md">
        {api.mode === 'demo' && (
          <div className="bg-accent px-4 py-1 text-center text-xs font-semibold tracking-wide text-brand">
            MODALITÀ DEMO · {profile.nome} {profile.cognome}
          </div>
        )}
        <div className="flex items-center gap-3 px-4 py-2.5">
          <Logo size={42} onDark />
          <div className="min-w-0 flex-1 leading-tight">
            <div className="text-[10px] uppercase tracking-[0.2em] text-accent">A.S.D.</div>
            <Wordmark width={190} light />
          </div>
          {!PINNED_USER && <button className="min-h-11 shrink-0 text-xs text-white/80 underline-offset-2 hover:underline" onClick={signOut}>
            {api.mode === 'demo' ? 'Cambia utente' : 'Esci'}
          </button>}
        </div>
        <div className="h-1 bg-accent" />
      </header>
      <main className="flex-1 space-y-4 p-4 pb-28">
        <Outlet />
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-10 bg-brand pb-[env(safe-area-inset-bottom)] shadow-[0_-2px_8px_rgba(0,0,0,.15)]">
        <ul className="mx-auto flex max-w-xl">
          {sections.map((s) => (
            <li key={s} className="flex-1">
              <NavLink
                to={NAV[s].to}
                end={s === 'home'}
                className={({ isActive }) =>
                  `flex min-h-16 flex-col items-center justify-center gap-0.5 border-t-4 text-[11px] sm:text-xs ${
                    isActive ? 'border-accent font-bold text-accent' : 'border-transparent text-white/70'
                  }`
                }
              >
                {NAV[s].icon}
                {NAV[s].label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
