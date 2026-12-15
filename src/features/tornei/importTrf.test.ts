import { describe, expect, it } from 'vitest'
import { demoSeed } from '../../data/demoSeed'
import type { TournamentBundle } from '../../data/types'
import { planImport } from './importCsv'
import { looksLikeTrf, parseTrf, trfPlayerInfo, trfToRows } from './importTrf'

/** Builds a TRF-16 player line with the official fixed columns. */
function p(n: number, name: string, elo: number, fide: string, rounds: [number, string, string][]) {
  let s = `001 ${String(n).padStart(4)}      ${name.padEnd(33)} ${String(elo).padStart(4)} ITA ${fide.padStart(11)} 1990/01/01  0.0 ${String(n).padStart(4)}`
  for (const [opp, col, res] of rounds) s += `  ${opp ? String(opp).padStart(4) : '0000'} ${col} ${res}`
  return s
}

// 5 players, round 1 and 2 played, round 3 paired (no results yet). Player 5 has byes.
const TRF = [
  '012 Torneo Demo di Natale',
  '022 Tivoli',
  'XXR 5',
  p(1, 'Rossi, Mario', 1850, '2345678', [[3, 'w', '1'], [2, 'b', '='], [4, 'w', ' ']]),
  p(2, 'Campolongo, Andrea', 1650, '', [[4, 'b', '1'], [1, 'w', '='], [5, 'b', ' ']]),
  p(3, 'Bianchi, Giulia', 1600, '', [[1, 'b', '0'], [5, 'w', '+'], [0, '-', 'U']]),
  p(4, 'Neri, Sara', 1700, '', [[2, 'w', '0'], [0, '-', 'H'], [1, 'b', ' ']]),
  p(5, 'Verdi, Luca', 1500, '', [[0, '-', 'F'], [3, 'b', '-'], [2, 'w', ' ']]),
].join('\r\n')

describe('lettura del file TRF di Vega', () => {
  const trf = parseTrf(TRF)

  it('riconosce il formato e legge intestazione e giocatori', () => {
    expect(looksLikeTrf(TRF)).toBe(true)
    expect(looksLikeTrf('turno;scacchiera;bianco;nero')).toBe(false)
    expect(trf.errors).toEqual([])
    expect(trf.info).toEqual({ nome: 'Torneo Demo di Natale', luogo: 'Tivoli', turni: 5 })
    expect(trf.players.map((x) => x.nome)).toEqual(['Rossi Mario', 'Campolongo Andrea', 'Bianchi Giulia', 'Neri Sara', 'Verdi Luca'])
    expect(trf.players[0]).toMatchObject({ numero: 1, elo: 1850, idFide: '2345678' })
    expect(trf.players[1].idFide).toBeNull()
  })

  it('ricostruisce scacchiere, colori e risultati turno per turno', () => {
    const { rows, errors } = trfToRows(trf)
    expect(errors).toEqual([])
    const show = (t: number) => rows.filter((r) => r.turno === t).map((r) => `${r.scacchiera}. ${r.bianco} - ${r.nero ?? 'BYE'} ${r.risultato}`)
    expect(show(1)).toEqual([
      '1. Rossi Mario - Bianchi Giulia 1-0',
      '2. Neri Sara - Campolongo Andrea 0-1',
      '3. Verdi Luca - BYE +/-',
    ])
    // after round 1: Rossi 1, Campolongo 1, Verdi 1 (bye), Bianchi 0, Neri 0
    expect(show(2)).toEqual([
      '1. Campolongo Andrea - Rossi Mario 1/2-1/2',
      '2. Bianchi Giulia - Verdi Luca +/-',
      '3. Neri Sara - BYE 1/2-1/2',
    ])
    // round 3 is paired but not played: Andrea plays black on a board against Luca
    expect(show(3)).toEqual([
      '1. Verdi Luca - Campolongo Andrea *',
      '2. Rossi Mario - Neri Sara *',
      '3. Bianchi Giulia - BYE +/-',
    ])
  })

  it('segnala un avversario che non corrisponde', () => {
    const bad = parseTrf([p(1, 'A, B', 1500, '', [[2, 'w', '1']]), p(2, 'C, D', 1500, '', [[3, 'b', '0']])].join('\n'))
    expect(trfToRows(bad).errors[0].message).toMatch(/non corrisponde/)
  })

  it('collega i giocatori agli account del circolo con lo stesso nome', () => {
    const seed = demoSeed('2026-12-15')
    const bundle: TournamentBundle = {
      tournament: seed.tournaments[0], sections: seed.sections.filter((s) => s.tournament_id === 't-natale'),
      players: [], rounds: [], games: [],
    }
    const users = seed.users.map((u) => ({ id: u.id, nome: u.nome, cognome: u.cognome }))
    const plan = planImport(bundle, 's-open', trfToRows(trf).rows, { info: trfPlayerInfo(trf), users })
    const andrea = plan.newPlayers.find((x) => x.nome === 'Campolongo Andrea')!
    expect(andrea).toMatchObject({ userId: 'u-andrea', numero: 2 })
    expect(plan.newPlayers.find((x) => x.nome === 'Rossi Mario')).toMatchObject({ userId: 'u-mario', idFide: '2345678' })
    expect(plan.newPlayers.find((x) => x.nome === 'Neri Sara')?.userId).toBeNull()
  })
})
