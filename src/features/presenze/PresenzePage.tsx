import { useEffect, useMemo, useState } from 'react'
import { addWeeks } from 'date-fns'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { fmtDay, fmtShort, isoDay, weekDays } from '../../lib/dates'
import {
  attendancesForDay, cancelPresence, listSlots, markPresent, myAttendances,
  type Attendance, type DayAttendance, type Slot,
} from './api'

export function PresenzePage() {
  const { session, access } = useAuth()
  const uid = session!.user.id
  const canSeeOthers = isAdmin(access) || access.teaches.length > 0
  const [week, setWeek] = useState(0)
  const days = useMemo(() => weekDays(addWeeks(new Date(), week)), [week])
  const [slots, setSlots] = useState<Slot[]>([])
  const [mine, setMine] = useState<Attendance[]>([])
  const [selected, setSelected] = useState(isoDay(new Date()))
  const [nota, setNota] = useState('')
  const [others, setOthers] = useState<DayAttendance[]>([])

  useEffect(() => { listSlots().then(setSlots) }, [])
  const refresh = () => myAttendances(uid, isoDay(days[0]), isoDay(days[6])).then(setMine)
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { refresh() }, [days])
  useEffect(() => { if (canSeeOthers) attendancesForDay(selected).then(setOthers) }, [selected, canSeeOthers, mine])

  const options: (Slot | null)[] = slots.length ? slots : [null]
  async function toggle(slot: Slot | null) {
    const ex = mine.find((a) => a.giorno === selected && a.slot_id === (slot?.id ?? null))
    if (ex) await cancelPresence(ex.id)
    else await markPresent(uid, selected, slot?.id ?? null, nota)
    setNota('')
    refresh()
  }

  return (
    <>
      <h1 className="h1">Presenze</h1>
      <div className="flex items-center justify-between">
        <button className="btn-secondary" onClick={() => setWeek(week - 1)} aria-label="Settimana precedente">‹</button>
        <span className="font-medium">{fmtShort(days[0])} – {fmtShort(days[6])}</span>
        <button className="btn-secondary" onClick={() => setWeek(week + 1)} aria-label="Settimana successiva">›</button>
      </div>
      <div className="grid grid-cols-7 gap-1">
        {days.map((d) => {
          const key = isoDay(d)
          const on = mine.some((a) => a.giorno === key)
          return (
            <button key={key} onClick={() => setSelected(key)}
              className={`min-h-14 rounded-xl text-xs ${selected === key ? 'bg-brand text-white' : 'bg-white ring-1 ring-slate-200'}`}>
              {fmtShort(d).split(' ')[0]}<br /><b>{d.getDate()}</b>{on && <div>●</div>}
            </button>
          )
        })}
      </div>
      <section className="card space-y-3">
        <h2 className="h2 capitalize">{fmtDay(new Date(selected + 'T00:00:00'))}</h2>
        <input className="input" placeholder="Nota (facoltativa), es. arrivo tardi" value={nota} onChange={(e) => setNota(e.target.value)} />
        {options.map((s) => {
          const on = mine.some((a) => a.giorno === selected && a.slot_id === (s?.id ?? null))
          return (
            <button key={s?.id ?? 'all'} className={on ? 'btn-primary w-full' : 'btn-secondary w-full'} onClick={() => toggle(s)}>
              {on ? '✓ Ci sarò' : 'Ci sarò'} {s ? `· ${s.nome}` : ''}
            </button>
          )
        })}
      </section>
      {canSeeOthers && (
        <section className="card space-y-2">
          <h2 className="h2">Presenti: {others.length}</h2>
          <ul className="divide-y divide-slate-100 text-sm">
            {others.map((a) => (
              <li key={a.id} className="py-2">
                {a.profiles ? `${a.profiles.nome} ${a.profiles.cognome}` : '—'}
                {a.slot_id && <span className="chip ml-2">{slots.find((s) => s.id === a.slot_id)?.nome}</span>}
                {a.nota && <div className="text-slate-500">{a.nota}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
