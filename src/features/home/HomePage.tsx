import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, type Attendance } from '../../data'
import { useAuth } from '../../lib/auth'
import { visibleSections } from '../../lib/permissions'
import { fmtDay, isoDay } from '../../lib/dates'
import { nextOpenDays, openDaysLabel } from '../../lib/openDays'
import { useOpenDays } from '../../lib/useOpenDays'
import { MyGameCard } from '../tornei/MyGameCard'
import { IconBook, IconTrophy } from '../../components/Icons'

export function HomePage() {
  const { profile, access } = useAuth()
  const sections = visibleSections(access)
  const [mine, setMine] = useState<Attendance[]>([])
  const openDays = useOpenDays()
  const days = nextOpenDays(new Date(), openDays, 2)
  const from = isoDay(days[0])
  const to = isoDay(days[days.length - 1])
  const today = isoDay(new Date())

  const refresh = useCallback(() => api.myAttendances(from, to).then(setMine), [from, to])
  useEffect(() => { if (sections.includes('presenze')) refresh() }, [refresh, sections.length]) // eslint-disable-line react-hooks/exhaustive-deps

  async function toggle(d: Date) {
    const day = mine.filter((a) => a.giorno === isoDay(d))
    if (day.length) for (const a of day) await api.cancelPresence(a.id)
    else { const e = await api.markPresent(isoDay(d), null); if (e) alert(e) }
    refresh()
  }

  return (
    <>
      <h1 className="h1">Ciao {profile?.nome}!</h1>
      {sections.includes('tornei') && <MyGameCard />}
      {sections.includes('presenze') && (
        <section className="card space-y-3">
          <div>
            <h2 className="h2">Vieni al circolo?</h2>
            <p className="text-xs text-stone-500">Siamo aperti il {openDaysLabel(openDays)}.</p>
          </div>
          {days.map((d, i) => {
            const on = mine.some((a) => a.giorno === isoDay(d))
            return (
              <button key={i} className={on ? 'btn-primary w-full' : 'btn-secondary w-full'} onClick={() => toggle(d)}>
                {on ? '✓ ' : ''}<span className="capitalize">{isoDay(d) === today ? 'Oggi · ' : ''}{fmtDay(d)}</span>
              </button>
            )
          })}
          <Link to="/presenze" className="link block text-center text-sm underline">Scegli la fascia oraria o un'altra settimana</Link>
        </section>
      )}
      {sections.includes('tornei') && (
        <Link to="/tornei" className="card block">
          <h2 className="h2 flex items-center gap-2"><span className="text-gold-dark"><IconTrophy /></span>Tornei</h2>
          <p className="text-sm text-stone-500">Abbinamenti, risultati e classifiche</p>
        </Link>
      )}
      {sections.includes('didattica') && (
        <Link to="/didattica" className="card block">
          <h2 className="h2 flex items-center gap-2"><span className="text-gold-dark"><IconBook /></span>Didattica</h2>
          <p className="text-sm text-stone-500">I materiali del tuo corso</p>
        </Link>
      )}
    </>
  )
}
