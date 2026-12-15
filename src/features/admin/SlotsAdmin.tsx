import { useEffect, useState, type FormEvent } from 'react'
import { api, type Slot } from '../../data'

export function SlotsAdmin() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [nome, setNome] = useState('')
  const [da, setDa] = useState('')
  const [a, setA] = useState('')

  const load = () => api.listSlots(true).then(setSlots)
  useEffect(() => { load() }, [])

  async function add(e: FormEvent) {
    e.preventDefault()
    await api.addSlot({ nome, ora_inizio: da || null, ora_fine: a || null, ordine: slots.length })
    setNome(''); setDa(''); setA('')
    load()
  }

  return (
    <>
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
