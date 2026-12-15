import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { addDays } from 'date-fns'
import { useAuth } from '../../lib/auth'
import { visibleSections } from '../../lib/permissions'
import { fmtDay, isoDay } from '../../lib/dates'
import { cancelPresence, markPresent, myAttendances, type Attendance } from '../presenze/api'

export function HomePage() {
  const { session, profile, access } = useAuth()
  const sections = visibleSections(access)
  const uid = session!.user.id
  const today = new Date()
  const days = [today, addDays(today, 1)]
  const [mine, setMine] = useState<Attendance[]>([])

  const refresh = () => myAttendances(uid, isoDay(days[0]), isoDay(days[1])).then(setMine)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { if (sections.includes('presenze')) refresh() }, [uid])

  async function toggle(d: Date) {
    const existing = mine.find((a) => a.giorno === isoDay(d) && a.slot_id === null)
    if (existing) await cancelPresence(existing.id)
    else await markPresent(uid, isoDay(d), null)
    refresh()
  }

  return (
    <>
      <h1 className="h1">Ciao {profile?.nome || ''}!</h1>
      {sections.includes('presenze') && (
        <section className="card space-y-3">
          <h2 className="h2">Vieni al circolo?</h2>
          {days.map((d, i) => {
            const on = mine.some((a) => a.giorno === isoDay(d))
            return (
              <button key={i} className={on ? 'btn-primary w-full' : 'btn-secondary w-full'} onClick={() => toggle(d)}>
                {on ? '✓ ' : ''}{i === 0 ? 'Oggi' : 'Domani'} · {fmtDay(d)}
              </button>
            )
          })}
          <Link to="/presenze" className="block text-center text-sm text-brand underline">Scegli fascia oraria o altri giorni</Link>
        </section>
      )}
      {sections.includes('tornei') && (
        <Link to="/tornei" className="card block">
          <h2 className="h2">🏆 Tornei</h2>
          <p className="text-sm text-slate-500">Abbinamenti, risultati e la tua partita</p>
        </Link>
      )}
      {sections.includes('didattica') && (
        <Link to="/didattica" className="card block">
          <h2 className="h2">📚 Didattica</h2>
          <p className="text-sm text-slate-500">I materiali del tuo corso</p>
        </Link>
      )}
    </>
  )
}
