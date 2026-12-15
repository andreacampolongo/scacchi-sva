import { useMemo, useState, type ChangeEvent } from 'react'
import { api, type Game, type Result, type TournamentBundle } from '../../data'
import { buildPgn, parseMoves, type Notation } from '../../lib/chess/pgn'
import { BoardViewer } from './BoardViewer'
import { headersFor, pgnResult, playerName, RESULTS } from './model'

/** Instructions an admin can paste in their own Claude chat together with the scoresheet photo (free fallback). */
const CLAUDE_PROMPT = `Trascrivi le mosse di questo formulario di scacchi scritto a mano.
- Rispondi SOLO con le mosse in notazione algebrica inglese (K, Q, R, B, N), numerate, es: 1. e4 e5 2. Nf3 Nc6
- Se il formulario è in notazione italiana (R, D, T, A, C) convertila.
- Dove una mossa è illeggibile o dubbia scrivi comunque la più probabile e segnala il numero di mossa alla fine, in una riga che inizia con "Dubbi:".`

export function PgnEditor({ bundle, game, onSaved }: { bundle: TournamentBundle; game: Game; onSaved: () => void }) {
  const [text, setText] = useState(game.pgn ?? '')
  const [notation, setNotation] = useState<Notation>('auto')
  const [result, setResult] = useState<Result>(game.risultato)
  const [msg, setMsg] = useState<string | null>(null)
  const parsed = useMemo(() => parseMoves(text, notation), [text, notation])

  async function loadFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) setText(await f.text())
  }

  async function save(status: 'bozza' | 'verificato') {
    const pgn = buildPgn(headersFor(bundle, game), parsed.sans, pgnResult(result))
    const error = await api.saveGame({ ...game, pgn, pgn_status: status, risultato: result })
    setMsg(error ?? (status === 'verificato' ? 'PGN salvato e verificato.' : 'Bozza salvata.'))
    if (!error) onSaved()
  }

  return (
    <section className="card space-y-3">
      <h2 className="h2">Inserisci / correggi PGN</h2>
      <p className="text-xs text-stone-500">
        {playerName(bundle, game.bianco_id)} – {playerName(bundle, game.nero_id)}. Le intestazioni (evento, data, turno, giocatori, Elo) vengono compilate in automatico.
      </p>
      <textarea className="input min-h-40 py-2 font-mono text-sm" value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Incolla qui il PGN o le mosse, es: 1. e4 e5 2. Cf3 Cc6 …" spellCheck={false} />
      <div className="flex flex-wrap items-center gap-2">
        <label className="btn-secondary min-h-10 cursor-pointer">
          📂 Carica file .pgn<input type="file" accept=".pgn,.txt,text/plain" className="hidden" onChange={loadFile} />
        </label>
        <select className="input w-auto min-h-10" value={notation} onChange={(e) => setNotation(e.target.value as Notation)} aria-label="Notazione">
          <option value="auto">Notazione: automatica</option>
          <option value="it">Italiana (R D T A C)</option>
          <option value="en">Inglese (K Q R B N)</option>
        </select>
        <button type="button" className="btn-secondary min-h-10" onClick={() => navigator.clipboard.writeText(CLAUDE_PROMPT).then(() => setMsg('Istruzioni copiate: incollale in Claude insieme alla foto del formulario.'))}>
          📋 Istruzioni per Claude
        </button>
      </div>

      {text.trim() && (
        <div className={`rounded-lg p-3 text-sm ${parsed.error ? 'bg-red-50 text-red-800' : 'bg-green-50 text-green-800'}`}>
          {parsed.error
            ? <>✗ {parsed.error.message}. Correggi il testo: le mosse fino a quel punto sono valide ({parsed.sans.length} semimosse).</>
            : <>✓ {parsed.sans.length} semimosse valide (notazione {parsed.notation === 'it' ? 'italiana' : 'inglese'}).</>}
        </div>
      )}
      {parsed.sans.length > 0 && <BoardViewer fens={parsed.fens} sans={parsed.sans} errorToken={parsed.error?.token} />}

      <div>
        <label className="label" htmlFor="res">Risultato</label>
        <select id="res" className="input" value={result} onChange={(e) => setResult(e.target.value as Result)}>
          {RESULTS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-secondary" disabled={!!parsed.error || parsed.sans.length === 0} onClick={() => save('bozza')}>Salva bozza</button>
        <button className="btn-primary" disabled={!!parsed.error || parsed.sans.length === 0} onClick={() => save('verificato')}>Salva verificato</button>
      </div>
      {msg && <p className="text-sm">{msg}</p>}
    </section>
  )
}
