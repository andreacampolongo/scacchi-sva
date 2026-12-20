import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, type TournamentBundle } from '../../data'
import { useAuth } from '../../lib/auth'
import { myGame, playerName, resultLabel } from './model'
import { checkinState } from './checkin'
import { MyCheckin } from './CheckinPanel'

/** "Your game": the user's board in the current round of every running tournament they play in;
 *  before the first round, the check-in of tournaments they are registered for. */
export function MyGameCard() {
  const { profile } = useAuth()
  const [bundles, setBundles] = useState<TournamentBundle[]>([])
  const [tick, setTick] = useState(0)

  const load = useCallback(async () => {
    const ts = (await api.listTournaments()).filter((t) => t.stato === 'in_corso' || t.stato === 'pubblicato')
    return (await Promise.all(ts.map((t) => api.getTournament(t.id)))).filter((b): b is TournamentBundle => !!b)
  }, [])
  useEffect(() => {
    let alive = true
    const refresh = () => load().then((bs) => { if (alive) setBundles(bs) })
    refresh()
    window.addEventListener('sva-demo-change', refresh)
    return () => { alive = false; window.removeEventListener('sva-demo-change', refresh) }
  }, [load, tick])

  if (!profile) return null
  const mine = bundles.map((b) => ({ b, m: myGame(b, profile.id) })).filter((x) => x.m)
  const checkins = bundles
    .map((b) => ({ b, p: b.players.find((x) => x.user_id === profile.id) }))
    .filter((x) => x.p && !myGame(x.b, profile.id) && checkinState(x.b).open)
  return (
    <>
      {checkins.map(({ b, p }) => (
        <div key={`c-${b.tournament.id}`} className="space-y-1">
          <Link to={`/tornei/${b.tournament.id}`} className="text-xs font-semibold uppercase tracking-wide text-gold-dark">{b.tournament.nome} ›</Link>
          <MyCheckin bundle={b} player={p!} onChange={() => setTick((n) => n + 1)} />
        </div>
      ))}
      {mine.map(({ b, m }) => {
        const opp = m!.color === 'white' ? m!.game.nero_id : m!.game.bianco_id
        return (
          <Link key={b.tournament.id} to={`/tornei/${b.tournament.id}/partita/${m!.game.id}`} className="card block border-l-4 border-accent bg-brand text-white ring-0">
            <div className="text-xs font-semibold uppercase tracking-wide text-accent">La tua partita · {b.tournament.nome}</div>
            <div className="mt-1 text-lg font-bold">Turno {m!.round.numero} · Scacchiera {m!.game.scacchiera}</div>
            <div>
              {m!.color === 'white' ? '♔ Bianco' : '♚ Nero'} contro <b>{playerName(b, opp)}</b>
              {m!.game.risultato !== '*' && <> · {resultLabel(m!.game.risultato, !m!.game.nero_id)}</>}
            </div>
          </Link>
        )
      })}
    </>
  )
}
