import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, Navigate, Route, Routes, useNavigate, useSearchParams } from 'react-router'
import { api, type PgnGame } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { parseMoves } from '../../lib/chess/pgn'
import { readText } from '../../lib/download'
import { BoardViewer } from '../tornei/BoardViewer'
import { IconSearch } from '../../components/Icons'
import { openingSummary, outcomeFor, readPgnFile, searchKey, type PgnImportResult } from './pgnDb'

export function DatabasePage() {
  return (
    <Routes>
      <Route index element={<Search />} />
      <Route path="importa" element={<ImportGames />} />
    </Routes>
  )
}

type MyColour = 'bianco' | 'nero' | 'tutti'
const OUTCOME: Record<'V' | 'P' | 'S', { label: string; cls: string }> = {
  V: { label: 'Vinta', cls: 'bg-green-100 text-green-800' },
  P: { label: 'Patta', cls: 'bg-sand text-stone-700' },
  S: { label: 'Persa', cls: 'bg-red-100 text-red-800' },
}

const sansCache = new Map<string, string[]>()
const sansOf = (g: PgnGame) => {
  let s = sansCache.get(g.id)
  if (!s) { s = parseMoves(g.pgn, 'en').sans; sansCache.set(g.id, s) }
  return s
}

/** Start page: opponent's surname + the colour I will play; then their games and a board. */
function Search() {
  const { access } = useAuth()
  const [params, setParams] = useSearchParams()
  const cognome = params.get('cognome') ?? ''
  const mine = (params.get('colore') as MyColour | null) ?? 'tutti'
  const selected = params.get('partita')
  const [draft, setDraft] = useState(cognome)
  const [draftColour, setDraftColour] = useState<MyColour>(mine)
  const [games, setGames] = useState<PgnGame[] | null>(null)
  const [total, setTotal] = useState<number | null>(null)

  // I play white -> the opponent had black, and vice versa
  const theirColour = mine === 'bianco' ? 'nero' : mine === 'nero' ? 'bianco' : null
  useEffect(() => { api.countGames().then(setTotal) }, [])
  useEffect(() => {
    if (!cognome) { setGames(null); return }
    let alive = true
    api.searchGames(cognome, theirColour).then((g) => { if (alive) setGames(g) })
    return () => { alive = false }
  }, [cognome, theirColour])

  const q = searchKey(cognome)
  const theyWhite = (g: PgnGame) => searchKey(g.bianco).startsWith(q)
  const summary = useMemo(() => {
    if (!games?.length) return null
    const c = { V: 0, P: 0, S: 0 }
    for (const g of games) { const o = outcomeFor(g, theyWhite(g)); if (o) c[o]++ }
    return { c, openings: openingSummary(games, theyWhite, sansOf).slice(0, 5) }
  }, [games]) // eslint-disable-line react-hooks/exhaustive-deps

  function submit(e: FormEvent) {
    e.preventDefault()
    if (draft.trim()) setParams({ cognome: draft.trim(), colore: draftColour })
  }
  const game = games?.find((g) => g.id === selected)
  if (game) return <GameView game={game} iPlayBlack={theyWhite(game)} onBack={() => { params.delete('partita'); setParams(params) }} />

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-2">
        <h1 className="h1">Database</h1>
        {isAdmin(access) && <Link to="importa" className="btn-secondary min-h-10">Importa PGN</Link>}
      </div>

      <form onSubmit={submit} className="card space-y-3 border-t-4 border-accent">
        <h2 className="h2">Preparati contro il tuo avversario</h2>
        <label className="block text-sm">
          Cognome dell'avversario
          <input className="input mt-1" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="es. Rossi" autoCapitalize="words" autoComplete="off" />
        </label>
        <fieldset className="space-y-1 text-sm">
          <legend>Con che colore giocherai?</legend>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-sand p-1">
            {([['bianco', 'Bianco'], ['nero', 'Nero'], ['tutti', 'Non so']] as [MyColour, string][]).map(([v, l]) => (
              <button type="button" key={v} onClick={() => setDraftColour(v)}
                className={`min-h-10 rounded-lg font-semibold ${draftColour === v ? 'bg-brand text-white shadow' : 'text-stone-600'}`}>{l}</button>
            ))}
          </div>
        </fieldset>
        <button className="btn-primary flex w-full items-center justify-center gap-2" disabled={!draft.trim()}><IconSearch />Cerca partite</button>
        {total !== null && <p className="text-center text-xs text-stone-500">{total} partite nel database</p>}
      </form>

      {cognome && games === null && <p className="text-stone-500">Ricerca…</p>}
      {games && (
        <>
          <p className="text-sm text-stone-600">
            {games.length === 0 ? 'Nessuna partita trovata' : <><b>{games.length}</b> partite</>} di <b>{cognome}</b>
            {theirColour && <> col <b>{theirColour}</b> (tu giocherai col {mine})</>}.
          </p>
          {summary && (
            <div className="card space-y-2 text-sm">
              <div className="flex gap-2">
                {(['V', 'P', 'S'] as const).map((k) => <span key={k} className={`chip ${OUTCOME[k].cls}`}>{summary.c[k]} {k === 'V' ? 'vinte' : k === 'P' ? 'patte' : 'perse'}</span>)}
              </div>
              <div className="text-xs font-semibold uppercase tracking-wide text-stone-500">Prime mosse più giocate</div>
              <ul className="space-y-1">
                {summary.openings.map((o) => (
                  <li key={o.line} className="flex justify-between gap-2">
                    <span className="font-mono text-xs">{o.line}</span>
                    <span className="text-xs text-stone-500">{o.n}× · +{o.v} ={o.p} −{o.s}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <ul className="space-y-2">
            {games.map((g) => {
              const o = outcomeFor(g, theyWhite(g))
              return (
                <li key={g.id}>
                  <button onClick={() => { params.set('partita', g.id); setParams(params) }} className="card block w-full p-3 text-left hover:ring-accent">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate font-semibold"><span className="text-stone-400">♔</span> {g.bianco}{g.elo_bianco ? ` (${g.elo_bianco})` : ''}</div>
                        <div className="truncate font-semibold"><span className="text-stone-400">♚</span> {g.nero}{g.elo_nero ? ` (${g.elo_nero})` : ''}</div>
                      </div>
                      <div className="shrink-0 text-right">
                        <div className="font-bold">{g.risultato === '1/2-1/2' ? '½-½' : g.risultato ?? '*'}</div>
                        {o && <span className={`chip ${OUTCOME[o].cls}`}>{OUTCOME[o].label}</span>}
                      </div>
                    </div>
                    <div className="mt-1 text-xs text-stone-500">{[g.evento, g.data?.replace(/\.\?\?/g, ''), g.eco].filter(Boolean).join(' · ')}</div>
                  </button>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </div>
  )
}

function GameView({ game, iPlayBlack, onBack }: { game: PgnGame; iPlayBlack: boolean; onBack: () => void }) {
  const parsed = useMemo(() => parseMoves(game.pgn, 'en'), [game.pgn])
  return (
    <div className="space-y-3">
      <button onClick={onBack} className="link text-sm">‹ Risultati</button>
      <header>
        <h1 className="h2">{game.bianco} – {game.nero} <span className="text-stone-500">{game.risultato === '1/2-1/2' ? '½-½' : game.risultato}</span></h1>
        <p className="text-sm text-stone-500">{[game.evento, game.sito, game.data?.replace(/\.\?\?/g, ''), game.turno && `turno ${game.turno}`, game.eco].filter(Boolean).join(' · ')}</p>
      </header>
      <BoardViewer fens={parsed.fens} sans={parsed.sans} startAtEnd={false} blackBottom={iPlayBlack} />
    </div>
  )
}

/** Admin: add games from .pgn files (several files and several games per file). */
function ImportGames() {
  const { access } = useAuth()
  const nav = useNavigate()
  const [result, setResult] = useState<PgnImportResult | null>(null)
  const [busy, setBusy] = useState(false)
  if (!isAdmin(access)) return <Navigate to="/database" replace />

  async function onFiles(e: ChangeEvent<HTMLInputElement>) {
    const all: PgnImportResult = { games: [], skipped: [] }
    for (const f of Array.from(e.target.files ?? [])) {
      const r = readPgnFile(await readText(f), f.name)
      all.games.push(...r.games)
      all.skipped.push(...r.skipped.map((s) => ({ ...s, reason: `${f.name}, partita ${s.index}: ${s.reason}` })))
    }
    setResult(all)
  }
  async function confirm() {
    if (!result) return
    setBusy(true)
    const r = await api.importGames(result.games)
    setBusy(false)
    if (r.error) alert(r.error)
    else nav('/database')
  }

  return (
    <div className="space-y-4">
      <Link to="/database" className="link text-sm">‹ Database</Link>
      <h1 className="h1">Importa partite</h1>
      <p className="card text-sm text-stone-600">Scegli uno o più file <b>.pgn</b> (per esempio l'export di ChessBase, Lichess o il PGN di un torneo). Ogni partita viene controllata mossa per mossa; quelle con mosse illegali o senza nomi vengono saltate.</p>
      <input type="file" multiple accept=".pgn,application/x-chess-pgn,text/plain" onChange={onFiles} className="block w-full text-sm" />
      {result && (
        <div className="card space-y-2 text-sm">
          <p><b>{result.games.length}</b> partite pronte da importare{result.skipped.length ? <>, <b>{result.skipped.length}</b> saltate</> : null}.</p>
          {result.skipped.length > 0 && (
            <ul className="max-h-40 list-disc overflow-y-auto pl-5 text-xs text-stone-500">{result.skipped.slice(0, 50).map((s, i) => <li key={i}>{s.reason}</li>)}</ul>
          )}
          <button className="btn-primary w-full" disabled={busy || !result.games.length} onClick={confirm}>{busy ? 'Importazione…' : 'Importa'}</button>
        </div>
      )}
    </div>
  )
}
