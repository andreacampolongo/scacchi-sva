import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { isApproved } from '../../data/types'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { api } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { downloadText } from '../../lib/download'
import { applyImport, CSV_TEMPLATE, parseCsv, planImport, type GameAction } from './importCsv'
import { looksLikeTrf, parseTrf, trfPlayerInfo, trfToRows } from './importTrf'
import type { UserRow } from '../../data/types'
import { isStandardScoring, scoringLabel, scoringOf } from './standings'

/** Reads a text file as UTF-8, falling back to Windows-1252 (older Vega exports on Windows). */
async function readText(f: File) {
  const buf = await f.arrayBuffer()
  try { return new TextDecoder('utf-8', { fatal: true }).decode(buf) } catch { return new TextDecoder('windows-1252').decode(buf) }
}
import { resultLabel } from './model'
import { useTournament } from './useTournament'

const ACTION: Record<GameAction, { label: string; cls: string }> = {
  nuova: { label: 'nuova', cls: 'bg-green-100 text-green-800' },
  aggiorna: { label: 'aggiorna', cls: 'bg-amber-100 text-amber-800' },
  invariata: { label: 'invariata', cls: 'bg-stone-100 text-stone-500' },
}

export function ImportPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { access } = useAuth()
  const { bundle } = useTournament(id)
  const [text, setText] = useState('')
  const [sectionId, setSectionId] = useState<string>('')
  const [publish, setPublish] = useState(true)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<string | null>(null)
  const [users, setUsers] = useState<UserRow[]>([])
  useEffect(() => { api.listUsers().then((u) => setUsers(u.filter(isApproved))) }, [])

  const section = bundle?.sections.find((s) => s.id === sectionId) ?? bundle?.sections[0]
  const trf = useMemo(() => (looksLikeTrf(text) ? parseTrf(text) : null), [text])
  const parsed = useMemo(() => {
    if (!text.trim()) return null
    if (!trf) return parseCsv(text)
    const r = trfToRows(trf)
    return { rows: r.rows, errors: [...trf.errors, ...r.errors] }
  }, [text, trf])
  const plan = useMemo(
    () => (bundle && section && parsed ? planImport(bundle, section.id, parsed.rows, {
      info: trf ? trfPlayerInfo(trf) : undefined,
      users,
      tournament: trf ? {
        num_turni: trf.info.turni ?? undefined,
        cadenza: bundle.tournament.cadenza ? undefined : trf.info.cadenza ?? undefined,
        ...(trf.info.scoring ? { punti_vittoria: trf.info.scoring.win, punti_patta: trf.info.scoring.draw, punti_bye: trf.info.scoring.bye } : {}),
      } : undefined,
    }) : null),
    [bundle, section, parsed, trf, users],
  )
  const userName = (id: string | null) => { const u = users.find((x) => x.id === id); return u ? `${u.nome} ${u.cognome}` : '' }

  if (!isAdmin(access)) return <Navigate to="/tornei" replace />
  if (bundle === undefined) return <p className="text-stone-500">Caricamento…</p>
  if (!bundle || !section) return <p>Torneo non trovato o senza sezioni.</p>

  const errors = [...(parsed?.errors ?? []), ...(plan?.errors ?? [])].sort((a, b) => a.line - b.line)
  const changes = plan
    ? plan.rounds.flatMap((r) => r.games).filter((g) => g.action !== 'invariata').length + plan.links.length
      + plan.positions.length + Object.keys(plan.tournamentPatch).length
    : 0
  const patch = plan?.tournamentPatch ?? {}
  const newScoring = 'punti_vittoria' in patch || 'punti_patta' in patch || 'punti_bye' in patch
    ? scoringOf({ ...bundle?.tournament, ...patch })
    : null
  const lostPgn = plan ? plan.rounds.flatMap((r) => r.games).filter((g) => g.dropsPgn).length : 0

  async function loadFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) setText(await readText(f))
  }

  async function confirm() {
    if (!plan || !bundle) return
    setBusy(true)
    const error = await applyImport(api, bundle, plan, publish)
    setBusy(false)
    if (error) setMsg(error)
    else nav(`/tornei/${bundle.tournament.id}`)
  }

  return (
    <>
      <Link to={`/tornei/${bundle.tournament.id}`} className="link text-sm">‹ {bundle.tournament.nome}</Link>
      <h1 className="h1">Importa abbinamenti</h1>

      <section className="card space-y-3 text-sm">
        <p><b>File di Vega (consigliato):</b> dall'arbitro, esportazione <b>TRF</b> (report FIDE) dopo la pubblicazione degli abbinamenti. L'app ricostruisce turni, scacchiere, colori e risultati, e collega i giocatori agli account del circolo con lo stesso nome.</p>
        <p className="text-stone-600">Il TRF non contiene i numeri di scacchiera: li calcoliamo con la regola usuale (punteggio più alto della coppia, poi somma dei punti, poi numero di partenza). Confrontali col tabellone esposto.</p>
        <details className="text-stone-600">
          <summary className="cursor-pointer font-medium text-brand">In alternativa: file CSV / Excel</summary>
          <div className="mt-2 space-y-2">
            <code className="block rounded bg-stone-100 p-2 text-xs">turno;scacchiera;bianco;nero;risultato;elo_bianco;elo_nero</code>
            <ul className="list-disc space-y-1 pl-5">
              <li>Per il <b>BYE</b> lascia vuoto il nero o scrivi BYE.</li>
              <li>Risultato vuoto = partita in corso. Valgono 1-0, 0-1, ½-½, 1/2-1/2, 1F-0F, 0F-1F…</li>
            </ul>
            <button className="btn-secondary min-h-10" onClick={() => downloadText('modello-abbinamenti.csv', '\uFEFF' + CSV_TEMPLATE, 'text/csv')}>Scarica il modello CSV</button>
          </div>
        </details>
        <p className="text-stone-600">I giocatori sono riconosciuti per nome (anche con nome e cognome invertiti) o per ID FIDE. Le scacchiere già presenti e non incluse nel file restano invariate.</p>
      </section>

      <section className="card space-y-3">
        {bundle.sections.length > 1 && (
          <div>
            <label className="label" htmlFor="sez">Sezione</label>
            <select id="sez" className="input" value={section.id} onChange={(e) => setSectionId(e.target.value)}>
              {bundle.sections.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
            </select>
          </div>
        )}
        <label className="btn-primary w-full cursor-pointer">
          Scegli il file (TRF o CSV)<input type="file" accept=".trf,.txt,.csv,text/csv,text/plain" className="hidden" onChange={loadFile} />
        </label>
        <textarea className="input min-h-32 py-2 font-mono text-xs" value={text} onChange={(e) => setText(e.target.value)}
          placeholder="…oppure incolla qui il contenuto" spellCheck={false} />
      </section>

      {errors.length > 0 && (
        <section className="card space-y-1 bg-red-50 text-sm text-red-800 ring-red-200">
          <h2 className="font-semibold">Da correggere ({errors.length})</h2>
          {errors.map((e, i) => <p key={i}>{e.line ? `Riga ${e.line}: ` : ''}{e.message}</p>)}
        </section>
      )}

      {plan && errors.length === 0 && plan.rounds.length > 0 && (
        <>
          <section className="card space-y-2 text-sm">
            <h2 className="h2">Anteprima</h2>
            {trf && <p className="text-stone-600">File {trf.info.programma ?? 'Vega'}{trf.info.nome ? `: ${trf.info.nome}` : ''} · {trf.players.length} giocatori{trf.info.turni ? ` · ${trf.info.turni} turni` : ''}</p>}
            {newScoring && (
              <p className="rounded-lg border-l-4 border-accent bg-sand/50 p-2">
                Punteggio del torneo: <b>{scoringLabel(newScoring)}</b>{isStandardScoring(newScoring) ? '' : ' (diverso dal solito 1 / ½ / 0)'}. La classifica dell'app userà questi punti.
              </p>
            )}
            {patch.num_turni && <p>Numero di turni del torneo: {patch.num_turni}.</p>}
            {patch.cadenza && <p>Cadenza: {patch.cadenza}.</p>}
            {plan.positions.length > 0 && <p>Posizioni in classifica calcolate da Vega (con gli spareggi) per {plan.positions.length} giocatori.</p>}
            <p>{plan.rounds.flatMap((r) => r.games).filter((g) => g.action !== 'invariata').length} partite da creare o aggiornare in {plan.rounds.length} turni.</p>
            {plan.newPlayers.length > 0 && (
              <p>Nuovi giocatori ({plan.newPlayers.length}): {plan.newPlayers.map((p) => p.nome).join(', ')}</p>
            )}
            {[...plan.newPlayers.filter((p) => p.userId).map((p) => p.userId), ...plan.links.map((l) => l.userId)].length > 0 && (
              <p>Collegati al proprio account (vedranno "La tua partita"): {[...plan.newPlayers.filter((p) => p.userId).map((p) => userName(p.userId)), ...plan.links.map((l) => userName(l.userId))].join(', ')}</p>
            )}
            {lostPgn > 0 && <p className="text-amber-700">⚠ {lostPgn} partite cambiano giocatori: il PGN già salvato verrà rimosso.</p>}
          </section>
          {plan.rounds.map((r) => (
            <section key={r.numero} className="card space-y-2 p-3">
              <h3 className="font-semibold">Turno {r.numero} {!r.exists && <span className="chip bg-green-100 text-green-800">nuovo turno</span>}</h3>
              <ul className="space-y-1 text-sm">
                {r.games.map((g) => (
                  <li key={g.scacchiera} className="flex items-center gap-2">
                    <span className="w-5 text-stone-400">{g.scacchiera}</span>
                    <span className="min-w-0 flex-1 truncate">{g.bianco} – {g.nero ?? 'BYE'}</span>
                    <span className="font-semibold">{g.risultato === '*' ? '–' : resultLabel(g.risultato, !g.nero)}</span>
                    <span className={`chip ${ACTION[g.action].cls}`}>{ACTION[g.action].label}</span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" className="size-5" checked={publish} onChange={(e) => setPublish(e.target.checked)} />
            Pubblica subito i turni importati (altrimenti restano in bozza)
          </label>
          <button className="btn-primary w-full" disabled={busy || changes + plan.newPlayers.length === 0} onClick={confirm}>
            {busy ? 'Importazione…' : 'Conferma importazione'}
          </button>
        </>
      )}
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </>
  )
}
