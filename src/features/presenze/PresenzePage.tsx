import { useCallback, useEffect, useMemo, useState } from 'react'
import { addWeeks } from 'date-fns'
import { api, type Attendance, type AttendanceWithName, type Slot } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { fmtDay, fmtShort, fromIso, isoDay, weekDays } from '../../lib/dates'

export function PresenzePage() {
  const { access } = useAuth()
  const canSeeOthers = isAdmin(access) || access.teaches.length > 0
  const [week, setWeek] = useState(0)
  const days = useMemo(() => weekDays(addWeeks(new Date(), week)), [week])
  const [slots, setSlots] = useState<Slot[]>([])
  const [mine, setMine] = useState<Attendance[]>([])
  const [selected, setSelected] = useState(isoDay(new Date()))
  const [nota, setNota] = useState('')
  const [others, setOthers] = useState<AttendanceWithName[]>([])

  useEffect(() => { api.listSlots().then(setSlots) }, [])
  const refresh = useCallback(() => api.myAttendances(isoDay(days[0]), isoDay(days[6])).then(setMine), [days])
  useEffect(() => { refresh() }, [refresh])
  useEffect(() => { if (canSeeOthers) api.attendancesForDay(selected).then(setOthers) }, [selected, canSeeOthers, mine])

  const options: (Slot | null)[] = slots.length ? slots : [null]
  async function toggle(slot: Slot | null) {
    const ex = mine.find((a) => a.giorno === selected && a.slot_id === (slot?.id ?? null))
    const error = ex ? await api.cancelPresence(ex.id) : await api.markPresent(selected, slot?.id ?? null, nota)
    if (error) alert(error)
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
              className={`min-h-14 rounded-xl text-xs ${selected === key ? 'bg-brand text-white' : 'bg-white ring-1 ring-stone-200'}`}>
              {fmtShort(d).split(' ')[0]}<br /><b>{d.getDate()}</b>{on && <div>●</div>}
            </button>
          )
        })}
      </div>
      <section className="card space-y-3">
        <h2 className="h2 capitalize">{fmtDay(fromIso(selected))}</h2>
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
          <h2 className="h2">Presenti: {new Set(others.map((a) => a.user_id)).size}</h2>
          {slots.map((s) => (
            <p key={s.id} className="text-sm text-stone-600">{s.nome}: <b>{others.filter((a) => a.slot_id === s.id).length}</b></p>
          ))}
          <ul className="divide-y divide-stone-100 text-sm">
            {others.map((a) => (
              <li key={a.id} className="py-2">
                {a.nome} {a.cognome}
                {a.slot_id && <span className="chip ml-2">{slots.find((s) => s.id === a.slot_id)?.nome}</span>}
                {a.nota && <div className="text-stone-500">{a.nota}</div>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  )
}
