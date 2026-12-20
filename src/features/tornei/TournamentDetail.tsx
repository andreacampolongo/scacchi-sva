import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router'
import { api, type Game, type Result, type Round, type TournamentBundle } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { fmtDate, fromIso } from '../../lib/dates'
import { downloadText, fileSafe } from '../../lib/download'
import { currentRound, exportPgn, myGame, playerName, RESULTS, resultLabel, STATO_TORNEO, STATO_TURNO } from './model'
import { fmtPoints, isStandardScoring, scoringLabel, scoringOf, standings } from './standings'
import { useTournament } from './useTournament'
import { CheckinDesk, MyCheckin, PresenzaBadge } from './CheckinPanel'

type Tab = 'turni' | 'classifica' | 'giocatori' | 'check-in'
const report = (e: string | null) => { if (e) alert(e) }

export function TournamentDetail() {
  const { id } = useParams()
  const { bundle } = useTournament(id)
  const { profile, access } = useAuth()
  const admin = isAdmin(access)
  const [tab, setTab] = useState<Tab | null>(null)
  const [sectionId, setSectionId] = useState<string | null>(null)

  const section = bundle ? bundle.sections.find((s) => s.id === sectionId) ?? bundle.sections[0] : undefined
  useEffect(() => {
    // start on the section the user plays in
    if (bundle && !sectionId && profile) {
      const me = bundle.players.find((p) => p.user_id === profile.id)
      if (me?.section_id) setSectionId(me.section_id)
    }
  }, [bundle, sectionId, profile])

  if (bundle === undefined) return <p className="text-stone-500">Caricamento…</p>
  if (bundle === null) return <p>Torneo non trovato o non visibile. <Link to="/tornei" className="underline">Torna ai tornei</Link></p>

  const t = bundle.tournament
  const mine = profile ? myGame(bundle, profile.id) : null
  const myPlayer = profile ? bundle.players.find((p) => p.user_id === profile.id) : undefined
  const tabs: Tab[] = admin ? ['turni', 'classifica', 'giocatori', 'check-in'] : ['turni', 'classifica', 'giocatori']
  // before the first round the check-in desk is what admins need
  const shown: Tab = tab ?? (admin && bundle.games.length === 0 && bundle.players.length > 0 ? 'check-in' : 'turni')

  return (
    <>
      <Link to="/tornei" className="link text-sm">‹ Tornei</Link>
      <header className="space-y-1">
        <div className="flex items-start justify-between gap-2">
          <h1 className="h1">{t.nome}</h1>
          <span className="chip">{STATO_TORNEO[t.stato]}</span>
        </div>
        <p className="text-sm text-stone-500">
          {fmtDate(fromIso(t.data_inizio))}{t.data_fine && t.data_fine !== t.data_inizio ? ` – ${fmtDate(fromIso(t.data_fine))}` : ''}
          {t.luogo ? ` · ${t.luogo}` : ''}{t.cadenza ? ` · ${t.cadenza}` : ''}{t.num_turni ? ` · ${t.num_turni} turni` : ''}
        </p>
        {admin && (
          <div className="flex flex-wrap gap-2 pt-1">
            <Link to="modifica" className="btn-secondary min-h-10">Modifica</Link>
            <Link to="importa" className="btn-secondary min-h-10">Importa abbinamenti</Link>
            <button className="btn-secondary min-h-10" onClick={() => downloadText(`${fileSafe(t.nome)}.pgn`, exportPgn(bundle, bundle.games))}>⬇ PGN</button>
          </div>
        )}
      </header>

      {mine && (
        <Link to={`partita/${mine.game.id}`} className="card block border-l-4 border-accent bg-brand text-white ring-0">
          <b>La tua partita</b> · turno {mine.round.numero}, scacchiera {mine.game.scacchiera},{' '}
          {mine.color === 'white' ? 'col bianco' : 'col nero'} contro {playerName(bundle, mine.color === 'white' ? mine.game.nero_id : mine.game.bianco_id)} ›
        </Link>
      )}

      {bundle.sections.length > 1 && (
        <div className="flex gap-2 overflow-x-auto">
          {bundle.sections.map((s) => (
            <button key={s.id} onClick={() => setSectionId(s.id)} className={`chip min-h-10 px-4 ${section?.id === s.id ? 'bg-brand text-white' : ''}`}>{s.nome}</button>
          ))}
        </div>
      )}

      {myPlayer && !mine && <MyCheckin bundle={bundle} player={myPlayer} />}

      <nav className={`grid gap-1 rounded-xl bg-sand p-1 ${tabs.length === 4 ? 'grid-cols-4' : 'grid-cols-3'}`}>
        {tabs.map((x) => (
          <button key={x} onClick={() => setTab(x)} className={`min-h-10 rounded-lg text-sm font-semibold capitalize ${shown === x ? 'bg-white shadow' : 'text-stone-600'}`}>{x}</button>
        ))}
      </nav>

      {shown === 'check-in' && <CheckinDesk bundle={bundle} />}
      {!section && shown !== 'check-in' && <p className="text-stone-500">{admin ? 'Aggiungi una sezione da "Modifica torneo".' : 'Nessuna informazione disponibile.'}</p>}
      {section && shown === 'turni' && <Rounds bundle={bundle} sectionId={section.id} admin={admin} myPlayerId={bundle.players.find((p) => p.user_id === profile?.id)?.id} />}
      {section && shown === 'classifica' && <Standings bundle={bundle} sectionId={section.id} />}
      {section && shown === 'giocatori' && <Players bundle={bundle} sectionId={section.id} admin={admin} />}
    </>
  )
}

function Rounds({ bundle, sectionId, admin, myPlayerId }: { bundle: TournamentBundle; sectionId: string; admin: boolean; myPlayerId?: string }) {
  const rounds = bundle.rounds.filter((r) => r.section_id === sectionId)
  const [roundId, setRoundId] = useState<string | null>(null)
  const round = rounds.find((r) => r.id === roundId) ?? currentRound(bundle, sectionId)

  async function addRound() {
    const n = (rounds.at(-1)?.numero ?? 0) + 1
    report(await api.addRound(sectionId, n))
  }

  return (
    <>
      <div className="flex flex-wrap gap-2">
        {rounds.map((r) => (
          <button key={r.id} onClick={() => setRoundId(r.id)}
            className={`min-h-11 min-w-11 rounded-xl font-semibold ${round?.id === r.id ? 'bg-brand text-white' : 'bg-white ring-1 ring-stone-200'} ${r.stato === 'bozza' ? 'opacity-60' : ''}`}>
            {r.numero}
          </button>
        ))}
        {admin && <button className="btn-secondary min-h-11" onClick={addRound}>+ Turno</button>}
      </div>
      {!round && <p className="text-stone-500">Nessun turno pubblicato.</p>}
      {round && <RoundView bundle={bundle} round={round} admin={admin} myPlayerId={myPlayerId} />}
    </>
  )
}

function RoundView({ bundle, round, admin, myPlayerId }: { bundle: TournamentBundle; round: Round; admin: boolean; myPlayerId?: string }) {
  const games = bundle.games.filter((g) => g.round_id === round.id)
  const played = new Set(games.flatMap((g) => [g.bianco_id, g.nero_id]))
  const done = games.filter((g) => g.risultato !== '*').length

  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="h2">Turno {round.numero}</h2>
        <span className="text-sm text-stone-500">{done}/{games.length} risultati</span>
      </div>
      {admin && (
        <div className="card space-y-2">
          <div className="text-sm">Stato: <b>{STATO_TURNO[round.stato]}</b></div>
          <div className="flex flex-wrap gap-2">
            {round.stato !== 'pubblicato' && <button className="btn-primary min-h-10" onClick={async () => report(await api.setRoundStatus(round.id, 'pubblicato'))}>Pubblica abbinamenti</button>}
            {round.stato !== 'concluso' && <button className="btn-secondary min-h-10" onClick={async () => report(await api.setRoundStatus(round.id, 'concluso'))}>Chiudi turno</button>}
            {round.stato !== 'bozza' && <button className="btn-secondary min-h-10" onClick={async () => report(await api.setRoundStatus(round.id, 'bozza'))}>Torna in bozza</button>}
            <button className="btn-secondary min-h-10" onClick={() => downloadText(`${fileSafe(bundle.tournament.nome)}_turno${round.numero}.pgn`, exportPgn(bundle, games))}>⬇ PGN turno</button>
            {games.length === 0 && <button className="btn-danger min-h-10" onClick={async () => { if (confirm('Eliminare il turno?')) report(await api.deleteRound(round.id)) }}>Elimina turno</button>}
          </div>
        </div>
      )}
      <ul className="space-y-2">
        {games.map((g) => <GameRow key={g.id} bundle={bundle} game={g} admin={admin} mine={!!myPlayerId && (g.bianco_id === myPlayerId || g.nero_id === myPlayerId)} />)}
      </ul>
      {admin && <PairingForm bundle={bundle} round={round} nextBoard={(games.at(-1)?.scacchiera ?? 0) + 1} used={played} />}
    </section>
  )
}

function GameRow({ bundle, game, admin, mine }: { bundle: TournamentBundle; game: Game; admin: boolean; mine: boolean }) {
  return (
    <li className={`card flex items-center gap-3 p-3 ${mine ? 'ring-2 ring-accent' : ''}`}>
      <span className="w-6 text-center text-sm font-bold text-stone-400">{game.scacchiera}</span>
      <Link to={`partita/${game.id}`} className="min-w-0 flex-1">
        <div className="truncate">♔ {playerName(bundle, game.bianco_id)}</div>
        <div className="truncate">♚ {playerName(bundle, game.nero_id)}</div>
      </Link>
      {admin ? (
        <select className="input w-28 min-h-11 px-2 text-sm" value={game.risultato} aria-label="Risultato"
          onChange={async (e) => report(await api.saveGame({ ...game, risultato: e.target.value as Result }))}>
          {(game.nero_id ? RESULTS : RESULTS.filter((r) => ['+/-', '1/2-1/2', '-/-'].includes(r.value))).map((r) => (
            <option key={r.value} value={r.value}>{game.nero_id ? r.label : resultLabel(r.value, true)}</option>
          ))}
        </select>
      ) : (
        <span className="w-20 text-right font-semibold">{game.risultato === '*' ? '–' : resultLabel(game.risultato, !game.nero_id)}</span>
      )}
      {game.pgn && <span title="PGN disponibile" aria-label="PGN disponibile">📄</span>}
    </li>
  )
}

function PairingForm({ bundle, round, nextBoard, used }: { bundle: TournamentBundle; round: Round; nextBoard: number; used: Set<string | null> }) {
  const available = bundle.players.filter((p) => p.section_id === round.section_id && !used.has(p.id))
  const [board, setBoard] = useState(nextBoard)
  const [white, setWhite] = useState('')
  const [black, setBlack] = useState('')
  useEffect(() => setBoard(nextBoard), [nextBoard])

  async function submit(e: FormEvent) {
    e.preventDefault()
    const error = await api.saveGame({
      round_id: round.id, scacchiera: board, bianco_id: white, nero_id: black || null,
      risultato: black ? '*' : '+/-', pgn: null, pgn_status: 'assente',
    })
    report(error)
    if (!error) { setWhite(''); setBlack('') }
  }

  if (available.length === 0) return null
  return (
    <form onSubmit={submit} className="card space-y-2">
      <h3 className="font-semibold">Aggiungi abbinamento</h3>
      <div className="flex gap-2">
        <input className="input w-20" type="number" min={1} value={board} onChange={(e) => setBoard(Number(e.target.value))} aria-label="Scacchiera" />
        <select className="input" required value={white} onChange={(e) => setWhite(e.target.value)} aria-label="Bianco">
          <option value="">Bianco…</option>
          {available.filter((p) => p.id !== black).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
        </select>
      </div>
      <select className="input" value={black} onChange={(e) => setBlack(e.target.value)} aria-label="Nero">
        <option value="">Nero… (vuoto = BYE)</option>
        {available.filter((p) => p.id !== white).map((p) => <option key={p.id} value={p.id}>{p.nome}</option>)}
      </select>
      <button className="btn-primary w-full">Aggiungi</button>
    </form>
  )
}

function Standings({ bundle, sectionId }: { bundle: TournamentBundle; sectionId: string }) {
  const scoring = scoringOf(bundle.tournament)
  const rows = useMemo(() => {
    const rIds = new Set(bundle.rounds.filter((r) => r.section_id === sectionId).map((r) => r.id))
    return standings(bundle.players.filter((p) => p.section_id === sectionId), bundle.games.filter((g) => rIds.has(g.round_id)), scoringOf(bundle.tournament))
  }, [bundle, sectionId])
  const official = rows.some((r) => r.player.posizione)

  return (
    <div className="card overflow-hidden p-0">
      <table className="w-full text-sm">
        <thead className="bg-brand text-left text-xs uppercase tracking-wide text-accent">
          <tr><th className="p-2">#</th><th className="p-2">Giocatore</th><th className="p-2 text-right">Elo</th><th className="p-2 text-right">Pt</th><th className="p-2 text-right">G</th></tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.player.id} className="border-t border-stone-100">
              <td className="p-2 font-semibold">{r.rank}</td>
              <td className="p-2">{r.player.nome}</td>
              <td className="p-2 text-right text-stone-500">{r.player.elo ?? ''}</td>
              <td className="p-2 text-right font-bold">{fmtPoints(r.points)}</td>
              <td className="p-2 text-right text-stone-500">{r.played}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="p-2 text-xs text-stone-500">
        {isStandardScoring(scoring) ? '' : `Punteggio: ${scoringLabel(scoring)}. `}
        {official
          ? 'A parità di punti vale l\'ordine calcolato da Vega con gli spareggi (ultimo file importato).'
          : 'A parità di punti l\'ordine è provvisorio: gli spareggi arrivano importando il file di Vega.'}
      </p>
    </div>
  )
}

function Players({ bundle, sectionId, admin }: { bundle: TournamentBundle; sectionId: string; admin: boolean }) {
  const ps = bundle.players.filter((p) => p.section_id === sectionId)
  return (
    <ul className="card divide-y divide-stone-100 p-0 text-sm">
      {ps.map((p) => (
        <li key={p.id} className="flex justify-between p-3">
          <span><span className="mr-2 text-stone-400">{p.numero_partenza}</span>{p.nome}</span>
          <span className="flex items-center gap-2 text-stone-500">{p.elo ?? ''}{admin && bundle.games.length === 0 && <PresenzaBadge p={p} />}</span>
        </li>
      ))}
      {ps.length === 0 && <li className="p-3 text-stone-500">Nessun giocatore iscritto.</li>}
    </ul>
  )
}
