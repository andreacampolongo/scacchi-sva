import { describe, expect, it } from 'vitest'
import { demoSeed } from '../../data/demoSeed'
import { fmtPoints, standings } from './standings'

describe('classifica', () => {
  const d = demoSeed('2026-12-20')
  const rows = standings(d.players.filter((p) => p.tournament_id === 't-natale'), d.games)

  it('somma i punti dei risultati inseriti', () => {
    const andrea = rows.find((r) => r.player.nome === 'Campolongo Andrea')!
    expect(andrea.points).toBe(2)
    expect(andrea.played).toBe(2)
  })
  it('ordina per punti e assegna lo stesso posto ai pari merito', () => {
    // Andrea (2 pt, n.4) and Gialli (2 pt, n.5) share first place
    expect(rows.slice(0, 2).map((r) => [r.player.nome, r.rank])).toEqual([['Campolongo Andrea', 1], ['Gialli Marco', 1]])
    expect(rows[2].rank).toBe(3)
  })
  it('formatta i mezzi punti', () => {
    expect(fmtPoints(1.5)).toBe('1½')
    expect(fmtPoints(0.5)).toBe('½')
    expect(fmtPoints(2)).toBe('2')
  })
})
