import { describe, expect, it } from 'vitest'
import { demoSeed } from '../../data/demoSeed'
import type { TournamentBundle } from '../../data/types'
import { planImport } from './importCsv'
import { looksLikeTrf, parseTrf, trfPlayerInfo, trfToRows } from './importTrf'
import { standings } from './standings'

/** Builds a TRF-16 player line with the official fixed columns. */
function p(n: number, name: string, elo: number, fide: string, rounds: [number, string, string][], punti = 0, rank = n) {
  let s = `001 ${String(n).padStart(4)}      ${name.padEnd(33)} ${String(elo).padStart(4)} ITA ${fide.padStart(11)} 1990/01/01 ${punti.toFixed(1).padStart(4)} ${String(rank).padStart(4)}`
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
    expect(trf.info).toMatchObject({ nome: 'Torneo Demo di Natale', luogo: 'Tivoli', turni: 5, scoring: null })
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

// Header of the TRF-2026 exported by Vega 12 (142 rounds, 162 scoring), 3-1-0 blitz.
// Players 1 and 2 both end on 6 points: Vega puts 2 ahead on tie-breaks.
const TRF26 = [
  '012 Blitz di prova',
  '022 Tivoli',
  '042 2026/12/01',
  '052 2026/12/01',
  '122 3 minutes + 2 seconds per move',
  '142 2',
  '162  W 3.0    D 1.0    L 0.0    P 3.0',
  '182 Vega 12.1.19',
  p(1, 'Uno, Primo', 1800, '', [[3, 'w', '1'], [2, 'b', '1']], 6, 2),
  p(2, 'Due, Secondo', 1700, '', [[4, 'b', '1'], [1, 'w', '0']], 3, 3),
  p(3, 'Tre, Terzo', 1600, '', [[1, 'b', '0'], [0, '-', 'U']], 3, 4),
  p(4, 'Quattro, Quarto', 1500, '', [[2, 'w', '0'], [5, 'b', '1']], 3, 5),
  p(5, 'Cinque, Quinto', 1400, '', [[0, '-', 'U'], [4, 'w', '0']], 3, 6),
  p(6, 'Sei, Sesto', 1300, '', [[0, '-', 'H'], [0, '-', 'F']], 4, 1),
].join('\n')

describe('TRF 2026 di Vega 12 (punteggio 3-1-0)', () => {
  const trf = parseTrf(TRF26)

  it('legge turni, cadenza, date, punteggio e programma', () => {
    expect(trf.info).toEqual({
      nome: 'Blitz di prova', luogo: 'Tivoli', turni: 2, cadenza: '3 minutes + 2 seconds per move',
      dataInizio: '2026-12-01', dataFine: '2026-12-01', scoring: { win: 3, draw: 1, bye: 3 }, programma: 'Vega 12.1.19',
    })
    expect(trf.players.map((x) => [x.punti, x.posizione])).toEqual([[6, 2], [3, 3], [3, 4], [3, 5], [3, 6], [4, 1]])
  })

  it('la classifica usa i punti 3-1-0 e, a parità, la posizione di Vega', () => {
    const { rows } = trfToRows(trf)
    const players = trf.players.map((x) => ({ id: x.nome, tournament_id: 't', section_id: 's', user_id: null, nome: x.nome, elo: x.elo, id_fide: null, numero_partenza: x.numero, posizione: x.posizione }))
    const games = rows.map((r, i) => ({ id: String(i), round_id: String(r.turno), scacchiera: r.scacchiera, bianco_id: r.bianco, nero_id: r.nero, risultato: r.risultato, pgn: null, pgn_status: 'assente' as const }))
    const st = standings(players, games, trf.info.scoring!)
    expect(st.map((s) => [s.player.nome, s.points, s.rank])).toEqual([
      ['Uno Primo', 6, 1], ['Sei Sesto', 4, 2], ['Due Secondo', 3, 3], ['Tre Terzo', 3, 4], ['Quattro Quarto', 3, 5], ['Cinque Quinto', 3, 6],
    ])
  })

  it("con il 3-1-0 l'ordine delle scacchiere segue i punti veri", () => {
    // after round 1: Uno 3, Due 3, Sei 1 (half bye): Uno-Due is board 1
    const r2 = trfToRows(trf).rows.filter((r) => r.turno === 2)
    expect(r2.map((r) => `${r.scacchiera}. ${r.bianco} - ${r.nero ?? 'BYE'}`)).toEqual(['1. Due Secondo - Uno Primo', '2. Cinque Quinto - Quattro Quarto', '3. Tre Terzo - BYE', '4. Sei Sesto - BYE'])
  })

  it("l'anteprima propone punteggio, turni, cadenza e posizioni", () => {
    const b = demoSeed('2026-12-18')
    const bundle: TournamentBundle = {
      tournament: { ...b.tournaments[0], cadenza: null, num_turni: null },
      sections: b.sections.filter((s) => s.tournament_id === b.tournaments[0].id),
      players: [], rounds: [], games: [],
    }
    const plan = planImport(bundle, bundle.sections[0].id, trfToRows(trf).rows, {
      info: trfPlayerInfo(trf),
      tournament: { num_turni: 2, cadenza: trf.info.cadenza ?? undefined, punti_vittoria: 3, punti_patta: 1, punti_bye: 3 },
    })
    expect(plan.errors).toEqual([])
    expect(plan.tournamentPatch).toEqual({ num_turni: 2, cadenza: '3 minutes + 2 seconds per move', punti_vittoria: 3, punti_patta: 1, punti_bye: 3 })
    expect(plan.positions[0]).toEqual({ nome: 'Sei Sesto', posizione: 1 })
    expect(plan.positions).toHaveLength(6)
  })
})
