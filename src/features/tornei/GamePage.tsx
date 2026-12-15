import { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { parseMoves } from '../../lib/chess/pgn'
import { downloadText, fileSafe } from '../../lib/download'
import { BoardViewer } from './BoardViewer'
import { PgnEditor } from './PgnEditor'
import { gamePgn, playerById, resultLabel, roundOf } from './model'
import { useTournament } from './useTournament'

export function GamePage() {
  const { id, gameId } = useParams()
  const { bundle, reload } = useTournament(id)
  const { access } = useAuth()
  const admin = isAdmin(access)
  const [editing, setEditing] = useState(false)
  const game = bundle?.games.find((g) => g.id === gameId)
  const parsed = useMemo(() => (game?.pgn ? parseMoves(game.pgn) : null), [game?.pgn])

  if (bundle === undefined) return <p className="text-stone-500">Caricamento…</p>
  if (!bundle || !game) return <p>Partita non trovata. <Link to="/tornei" className="underline">Torna ai tornei</Link></p>

  const w = playerById(bundle, game.bianco_id)
  const b = playerById(bundle, game.nero_id)
  const round = roundOf(bundle, game)

  return (
    <>
      <Link to={`/tornei/${bundle.tournament.id}`} className="link text-sm">‹ {bundle.tournament.nome}</Link>
      <header className="card space-y-1">
        <div className="text-sm text-stone-500">Turno {round.numero} · Scacchiera {game.scacchiera}</div>
        <div className="text-lg">♔ <b>{w?.nome ?? '—'}</b> {w?.elo ? <span className="text-sm text-stone-500">{w.elo}</span> : null}</div>
        <div className="text-lg">♚ <b>{b?.nome ?? 'BYE'}</b> {b?.elo ? <span className="text-sm text-stone-500">{b.elo}</span> : null}</div>
        <div className="pt-1 text-xl font-bold">{game.risultato === '*' ? 'In corso' : resultLabel(game.risultato, !game.nero_id)}</div>
      </header>

      {parsed ? (
        <section className="card space-y-3">
          <BoardViewer fens={parsed.fens} sans={parsed.sans} startAtEnd={false} />
          <button className="btn-secondary w-full" onClick={() => downloadText(`${fileSafe(`${w?.nome}-${b?.nome}`)}.pgn`, gamePgn(bundle, game))}>⬇ Scarica PGN</button>
          {admin && game.pgn_status === 'bozza' && <p className="text-xs font-medium text-gold-dark">PGN in bozza: da verificare.</p>}
        </section>
      ) : (
        <p className="card text-stone-500">La partita non è ancora stata trascritta.</p>
      )}

      {admin && (editing || !game.pgn
        ? <PgnEditor bundle={bundle} game={game} onSaved={() => { setEditing(false); reload() }} />
        : <button className="btn-secondary w-full" onClick={() => setEditing(true)}>✏️ Modifica PGN</button>)}
      {admin && (
        <p className="rounded-lg bg-stone-100 p-3 text-xs text-stone-600">
          📷 Caricamento della foto del formulario con trascrizione automatica: in arrivo con la Fase 2 (richiede il backend).
        </p>
      )}
    </>
  )
}
