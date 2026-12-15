import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'
import { fmtDate, fromIso } from '../../lib/dates'

interface Tournament { id: string; nome: string; luogo: string | null; data_inizio: string; data_fine: string | null; stato: string }

const STATO: Record<string, string> = { bozza: 'Bozza', pubblicato: 'In programma', in_corso: 'In corso', concluso: 'Concluso' }

// Phase 1 replaces this list with the full tournament area (rounds, pairings, standings, my game).
export function TorneiPage() {
  const [items, setItems] = useState<Tournament[] | null>(null)
  useEffect(() => {
    supabase.from('tournaments').select('id,nome,luogo,data_inizio,data_fine,stato').order('data_inizio', { ascending: false })
      .then(({ data }) => setItems(data ?? []))
  }, [])

  return (
    <>
      <h1 className="h1">Tornei</h1>
      {items === null && <p className="text-slate-500">Caricamento…</p>}
      {items?.length === 0 && <p className="text-slate-500">Nessun torneo disponibile.</p>}
      {items?.map((t) => (
        <article key={t.id} className="card">
          <div className="flex items-start justify-between gap-2">
            <h2 className="h2">{t.nome}</h2>
            <span className="chip">{STATO[t.stato] ?? t.stato}</span>
          </div>
          <p className="text-sm text-slate-500">
            {fmtDate(fromIso(t.data_inizio))}{t.data_fine && t.data_fine !== t.data_inizio ? ` – ${fmtDate(fromIso(t.data_fine))}` : ''}
            {t.luogo ? ` · ${t.luogo}` : ''}
          </p>
        </article>
      ))}
    </>
  )
}
