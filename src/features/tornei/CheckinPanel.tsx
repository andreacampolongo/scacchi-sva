import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { api, type Player, type Presenza, type TournamentBundle } from '../../data'
import { downloadText, fileSafe } from '../../lib/download'
import { checkinCounts, checkinOpensAt, checkinSheet, checkinState, PRESENZA_LABEL, presenzaOf } from './checkin'

const report = (e: string | null) => { if (e) alert(e) }
const BADGE: Record<Presenza, string> = {
  presente: 'bg-green-100 text-green-800',
  assente: 'bg-red-100 text-red-800',
  attesa: 'bg-sand text-stone-600',
}
export function PresenzaBadge({ p }: { p: Player }) {
  const v = presenzaOf(p)
  return <span className={`chip ${BADGE[v]}`}>{PRESENZA_LABEL[v]}</span>
}

/** The registered player's own check-in card (tournament page and home). */
export function MyCheckin({ bundle, player, onChange }: { bundle: TournamentBundle; player: Player; onChange?: () => void }) {
  const set = async (v: Presenza) => { report(await api.setPresenza(player.id, v)); onChange?.() }
  const state = checkinState(bundle)
  const v = presenzaOf(player)
  if (!state.open && v === 'attesa' && bundle.games.length > 0) return null
  return (
    <div className="card space-y-2 border-l-4 border-accent">
      <div className="flex items-center justify-between gap-2">
        <b>Check-in</b>
        <PresenzaBadge p={player} />
      </div>
      <p className="text-sm text-stone-600">{state.reason}</p>
      {state.open && (
        <div className="grid grid-cols-2 gap-2">
          <button className={v === 'presente' ? 'btn-primary' : 'btn-secondary'} onClick={() => set('presente')}>Ci sarò</button>
          <button className={v === 'assente' ? 'btn-primary' : 'btn-secondary'} onClick={() => set('assente')}>Non ci sarò</button>
        </div>
      )}
    </div>
  )
}

type Filter = 'tutti' | Presenza

/** Admin desk: who is here, mark people, open/close, export for the CHECK IN sheet. */
export function CheckinDesk({ bundle }: { bundle: TournamentBundle }) {
  const t = bundle.tournament
  const [filter, setFilter] = useState<Filter>('tutti')
  const [q, setQ] = useState('')
  const [copied, setCopied] = useState(false)
  const state = checkinState(bundle)
  const counts = checkinCounts(bundle.players)
  const section = (id: string | null) => bundle.sections.find((s) => s.id === id)?.nome ?? ''
  const rows = useMemo(() => bundle.players
    .filter((p) => p.stato_iscrizione !== 'CANCELLED')
    .filter((p) => filter === 'tutti' || presenzaOf(p) === filter)
    .filter((p) => !q.trim() || p.nome.toLowerCase().includes(q.trim().toLowerCase()))
    .sort((a, b) => a.nome.localeCompare(b.nome, 'it')), [bundle.players, filter, q])
  const opens = checkinOpensAt(t)
  const toLocal = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)

  async function copy() {
    await navigator.clipboard.writeText(checkinSheet(bundle, false))
    setCopied(true)
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <section className="space-y-3">
      <div className="card space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="h2">Check-in</h2>
          <span className={`chip ${state.open ? 'bg-green-100 text-green-800' : ''}`}>{state.open ? 'Aperto' : 'Chiuso'}</span>
        </div>
        <p className="text-sm text-stone-600">{state.open ? 'I giocatori con un account possono confermare dall\'app.' : state.reason}</p>
        <div className="grid grid-cols-3 gap-2 text-center">
          {(['presente', 'assente', 'attesa'] as Presenza[]).map((k) => (
            <button key={k} onClick={() => setFilter(filter === k ? 'tutti' : k)} className={`rounded-xl p-2 ring-1 ${filter === k ? 'bg-brand text-white ring-brand' : 'bg-white ring-stone-200'}`}>
              <div className="font-display text-2xl font-semibold">{counts[k]}</div>
              <div className="text-xs">{k === 'attesa' ? 'In attesa' : k === 'presente' ? 'Presenti' : 'Assenti'}</div>
            </button>
          ))}
        </div>
        <label className="block text-sm">
          Apertura del check-in
          <input type="datetime-local" className="input mt-1" value={toLocal(opens)}
            onChange={async (e) => report((await api.saveTournament({ ...t, checkin_da: e.target.value ? new Date(e.target.value).toISOString() : null })).error)} />
          <span className="text-xs text-stone-500">Di norma dalle 00:00 del giorno di inizio. Si chiude da solo con gli abbinamenti del primo turno.</span>
        </label>
        <div className="flex flex-wrap gap-2">
          <button className="btn-secondary min-h-10" onClick={async () => report((await api.saveTournament({ ...t, checkin_chiuso: !t.checkin_chiuso })).error)}>
            {t.checkin_chiuso ? 'Riapri check-in' : 'Chiudi check-in'}
          </button>
          <Link to="iscritti" className="btn-secondary min-h-10">Importa iscritti (Vesus)</Link>
          <button className="btn-secondary min-h-10" onClick={copy}>{copied ? 'Copiato ✓' : 'Copia per il foglio CHECK IN'}</button>
          <button className="btn-secondary min-h-10" onClick={() => downloadText(`${fileSafe(t.nome)}_checkin.tsv`, checkinSheet(bundle), 'text/tab-separated-values')}>⬇ File</button>
        </div>
      </div>

      <input className="input" placeholder="Cerca giocatore" value={q} onChange={(e) => setQ(e.target.value)} />
      <ul className="card divide-y divide-stone-100 p-0 text-sm">
        {rows.map((p) => {
          const v = presenzaOf(p)
          return (
            <li key={p.id} className="space-y-2 p-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="font-semibold">{p.nome}</div>
                  <div className="text-xs text-stone-500">
                    {[section(p.section_id), p.elo, p.stato_iscrizione && p.stato_iscrizione !== 'CONFIRMED' ? p.stato_iscrizione : null].filter(Boolean).join(' · ')}
                    {p.presenza_da && <> · {p.presenza_da}{p.presenza_at ? `, ${new Date(p.presenza_at).toLocaleTimeString('it-IT', { hour: '2-digit', minute: '2-digit' })}` : ''}</>}
                  </div>
                </div>
                <PresenzaBadge p={p} />
              </div>
              <div className="grid grid-cols-3 gap-1">
                {(['presente', 'assente', 'attesa'] as Presenza[]).map((k) => (
                  <button key={k} onClick={async () => report(await api.setPresenza(p.id, k))}
                    className={`min-h-10 rounded-lg text-xs font-semibold ring-1 ${v === k ? 'bg-brand text-white ring-brand' : 'bg-white text-stone-700 ring-stone-200'}`}>
                    {PRESENZA_LABEL[k]}
                  </button>
                ))}
              </div>
            </li>
          )
        })}
        {rows.length === 0 && <li className="p-3 text-stone-500">{bundle.players.length ? 'Nessun giocatore con questo filtro.' : 'Nessun iscritto: importa l\'elenco da Vesus.'}</li>}
      </ul>
    </section>
  )
}
