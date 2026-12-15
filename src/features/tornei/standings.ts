import type { Game, Player, Result } from '../../data/types'

/** Points for [white, black]. Byes are stored as a game without black, with result +/- (or 1/2-1/2 for a half-point bye). */
export const POINTS: Record<Result, [number, number]> = {
  '*': [0, 0], '1-0': [1, 0], '0-1': [0, 1], '1/2-1/2': [0.5, 0.5], '+/-': [1, 0], '-/+': [0, 1], '-/-': [0, 0],
}

export interface StandingRow { player: Player; points: number; played: number; rank: number }

/**
 * Points only. Official tie-breaks (Buchholz, Sonneborn-Berger…) come from the pairing software import (phase 3);
 * until then ties are ordered by starting number.
 */
export function standings(players: Player[], games: Game[]): StandingRow[] {
  const map = new Map(players.map((p) => [p.id, { player: p, points: 0, played: 0, rank: 0 }]))
  for (const g of games) {
    if (g.risultato === '*') continue
    const [w, b] = POINTS[g.risultato]
    const white = g.bianco_id ? map.get(g.bianco_id) : undefined
    const black = g.nero_id ? map.get(g.nero_id) : undefined
    if (white) { white.points += w; white.played++ }
    if (black) { black.points += b; black.played++ }
  }
  const rows = [...map.values()].sort(
    (a, b) => b.points - a.points || (a.player.numero_partenza ?? 999) - (b.player.numero_partenza ?? 999),
  )
  rows.forEach((r, i) => { r.rank = i > 0 && rows[i - 1].points === r.points ? rows[i - 1].rank : i + 1 })
  return rows
}

export const fmtPoints = (n: number) => (Number.isInteger(n) ? String(n) : `${Math.floor(n) || ''}½`)
