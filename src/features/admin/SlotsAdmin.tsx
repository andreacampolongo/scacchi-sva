import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

interface Slot { id: string; nome: string; ora_inizio: string | null; ora_fine: string | null; ordine: number; attivo: boolean }

export function SlotsAdmin() {
  const [slots, setSlots] = useState<Slot[]>([])
  const [nome, setNome] = useState('')
  const [da, setDa] = useState('')
  const [a, setA] = useState('')

  const load = () => supabase.from('time_slots').select('*').order('ordine').then(({ data }) => setSlots(data ?? []))
  useEffect(() => { load() }, [])

  async function add(e: FormEvent) {
    e.preventDefault()
    await supabase.from('time_slots').insert({ nome, ora_inizio: da || null, ora_fine: a || null, ordine: slots.length })
    setNome(''); setDa(''); setA('')
    load()
  }
  async function toggle(s: Slot) {
    await supabase.from('time_slots').update({ attivo: !s.attivo }).eq('id', s.id)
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
          <span>{s.nome} {s.ora_inizio && <span className="text-sm text-slate-500">{s.ora_inizio.slice(0, 5)}–{s.ora_fine?.slice(0, 5)}</span>}</span>
          <button className={s.attivo ? 'btn-secondary min-h-10' : 'btn-primary min-h-10'} onClick={() => toggle(s)}>{s.attivo ? 'Disattiva' : 'Attiva'}</button>
        </div>
      ))}
    </>
  )
}
