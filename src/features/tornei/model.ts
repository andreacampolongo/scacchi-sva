import { format } from 'date-fns'
import { buildPgn, parseMoves, type Headers } from '../../lib/chess/pgn'
import { fromIso } from '../../lib/dates'
import type { Game, Player, Result, Round, TournamentBundle } from '../../data/types'

export const RESULTS: { value: Result; label: string }[] = [
  { value: '*', label: 'In corso' },
  { value: '1-0', label: '1-0' },
  { value: '1/2-1/2', label: '½-½' },
  { value: '0-1', label: '0-1' },
  { value: '+/-', label: '1-0 forfait' },
  { value: '-/+', label: '0-1 forfait' },
  { value: '-/-', label: '0-0 forfait' },
]
export const resultLabel = (r: Result, bye = false) => {
  if (bye) return r === '+/-' ? 'BYE · 1' : r === '1/2-1/2' ? 'BYE · ½' : r === '-/-' ? 'BYE · 0' : 'BYE'
  return RESULTS.find((x) => x.value === r)?.label ?? r
}

export const STATO_TORNEO: Record<string, string> = { bozza: 'Bozza', pubblicato: 'In programma', in_corso: 'In corso', concluso: 'Concluso' }
export const STATO_TURNO: Record<string, string> = { bozza: 'Bozza (non visibile)', pubblicato: 'Pubblicato', concluso: 'Concluso' }

export const playerById = (b: TournamentBundle, id: string | null): Player | undefined => b.players.find((p) => p.id === id)
export const playerName = (b: TournamentBundle, id: string | null) => (id ? playerById(b, id)?.nome ?? '—' : 'BYE')

export const roundOf = (b: TournamentBundle, g: Game) => b.rounds.find((r) => r.id === g.round_id)!

/** Latest round visible to players (admins: latest round overall if none is published yet). */
export function currentRound(b: TournamentBundle, sectionId: string): Round | undefined {
  const rs = b.rounds.filter((r) => r.section_id === sectionId).sort((a, c) => c.numero - a.numero)
  return rs.find((r) => r.stato !== 'bozza') ?? rs[0]
}

export function myGame(b: TournamentBundle, userId: string): { game: Game; round: Round; color: 'white' | 'black' } | null {
  const me = b.players.find((p) => p.user_id === userId)
  if (!me?.section_id) return null
  const round = currentRound(b, me.section_id)
  if (!round || round.stato === 'bozza') return null
  const game = b.games.find((g) => g.round_id === round.id && (g.bianco_id === me.id || g.nero_id === me.id))
  return game ? { game, round, color: game.bianco_id === me.id ? 'white' : 'black' } : null
}

/** PGN result token for a stored result. */
export const pgnResult = (r: Result) => (r === '+/-' ? '1-0' : r === '-/+' ? '0-1' : r === '-/-' ? '*' : r)

export function headersFor(b: TournamentBundle, g: Game): Headers {
  const t = b.tournament
  const round = roundOf(b, g)
  const w = playerById(b, g.bianco_id)
  const bl = playerById(b, g.nero_id)
  const sections = b.sections.length > 1 ? ` - ${b.sections.find((s) => s.id === round.section_id)?.nome}` : ''
  return {
    Event: t.nome + sections,
    Site: t.luogo,
    Date: format(round.inizio ? new Date(round.inizio) : fromIso(t.data_inizio), 'yyyy.MM.dd'),
    Round: `${round.numero}.${g.scacchiera}`,
    White: w?.nome ?? '?',
    Black: bl?.nome ?? '?',
    WhiteElo: w?.elo,
    BlackElo: bl?.elo,
    TimeControl: t.cadenza,
  }
}

/** Rebuilds a game's PGN with headers from tournament data (moves from the stored PGN, if any). */
export function gamePgn(b: TournamentBundle, g: Game): string {
  const sans = g.pgn ? parseMoves(g.pgn).sans : []
  return buildPgn(headersFor(b, g), sans, pgnResult(g.risultato))
}

export function exportPgn(b: TournamentBundle, games: Game[]): string {
  return games.filter((g) => g.pgn).map((g) => gamePgn(b, g)).join('\n')
}
