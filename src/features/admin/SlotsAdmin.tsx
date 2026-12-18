import { useEffect, useState, type FormEvent } from 'react'
import { api, type Slot } from '../../data'
import { WEEKDAY_NAMES } from '../../lib/openDays'

export function SlotsAdmin() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [nome, setNome] = useState('')
  const [da, setDa] = useState('')
  const [a, setA] = useState('')

  const [openDays, setOpenDays] = useState<number[]>([])
  const load = () => api.listSlots(true).then(setSlots)
  useEffect(() => { load(); api.getOpenDays().then(setOpenDays) }, [])

  async function toggleDay(n: number) {
    const next = openDays.includes(n) ? openDays.filter((d) => d !== n) : [...openDays, n].sort()
    const e = await api.setOpenDays(next)
    if (e) alert(e)
    else setOpenDays(next)
  }

  async function add(e: FormEvent) {
    e.preventDefault()
    await api.addSlot({ nome, ora_inizio: da || null, ora_fine: a || null, ordine: slots.length })
    setNome(''); setDa(''); setA('')
    load()
  }

  return (
    <>
      <section className="card space-y-2">
        <h2 className="h2">Giorni di apertura</h2>
        <p className="text-xs text-stone-500">Le presenze si possono segnare solo in questi giorni.</p>
        <div className="flex flex-wrap gap-2">
          {WEEKDAY_NAMES.map((n, i) => (
            <button key={n} aria-pressed={openDays.includes(i + 1)} onClick={() => toggleDay(i + 1)}
              className={`min-h-11 rounded-xl px-3 text-sm capitalize ${openDays.includes(i + 1) ? 'bg-brand font-semibold text-accent' : 'bg-white ring-1 ring-sand'}`}>
              {n.slice(0, 3)}
            </button>
          ))}
        </div>
      </section>
      <h2 className="h2">Fasce orarie</h2>
      <form onSubmit={add} className="card space-y-2">
        <input className="input" placeholder="Nome fascia, es. Pomeriggio" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <div className="flex gap-2">
          <input className="input" type="time" value={da} onChange={(e) => setDa(e.target.value)} aria-label="Dalle" />
          <input className="input" type="time" value={a} onChange={(e) => setA(e.target.value)} aria-label="Alle" />
        </div>
        <button className="btn-primary w-full">Aggiungi fascia</button>
      </form>
      {slots.map((s) => (
        <div key={s.id} className="card flex items-center justify-between">
          <span>{s.nome} {s.ora_inizio && <span className="text-sm text-stone-500">{s.ora_inizio.slice(0, 5)}–{s.ora_fine?.slice(0, 5)}</span>}</span>
          <button className={s.attivo ? 'btn-secondary min-h-10' : 'btn-primary min-h-10'} onClick={async () => { await api.setSlotActive(s.id, !s.attivo); load() }}>{s.attivo ? 'Disattiva' : 'Attiva'}</button>
        </div>
      ))}
    </>
  )
}
