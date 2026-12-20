import { describe, expect, it } from 'vitest'
import { demoSeed } from '../../data/demoSeed'
import type { TournamentBundle } from '../../data/types'
import { CSV_TEMPLATE, nameKey, parseCsv, parseResult, planImport } from './importCsv'

function bundle(): TournamentBundle {
  const d = demoSeed('2026-12-20')
  const T = 't-natale'
  const sections = d.sections.filter((s) => s.tournament_id === T)
  const rounds = d.rounds.filter((r) => sections.some((s) => s.id === r.section_id))
  return {
    tournament: d.tournaments.find((t) => t.id === T)!,
    sections,
    players: d.players.filter((p) => p.tournament_id === T),
    rounds,
    games: d.games.filter((g) => rounds.some((r) => r.id === g.round_id)),
  }
}

describe('parseCsv', () => {
  it('legge il modello', () => {
    const { rows, errors } = parseCsv(CSV_TEMPLATE)
    expect(errors).toEqual([])
    expect(rows).toHaveLength(4)
    expect(rows[1]).toMatchObject({ turno: 1, scacchiera: 2, risultato: '1/2-1/2', eloBianco: 1690 })
    expect(rows[2]).toMatchObject({ nero: null, risultato: '+/-' }) // BYE
    expect(rows[3].risultato).toBe('*')
  })
  it('accetta virgole, tabulazioni, virgolette e nessuna intestazione', () => {
    expect(parseCsv('1,1,"Rossi, Mario",Bianchi Luca,1-0').rows[0].bianco).toBe('Rossi, Mario')
    expect(parseCsv('turno\tscacchiera\tbianco\tnero\n2\t3\tA B\tC D').rows[0]).toMatchObject({ turno: 2, scacchiera: 3, risultato: '*' })
  })
  it('segnala le righe sbagliate col numero di riga', () => {
    const { rows, errors } = parseCsv('turno;scacchiera;bianco;nero;risultato\nx;1;A;B;1-0\n1;1;A;B;vinto')
    expect(rows).toHaveLength(0)
    expect(errors.map((e) => e.line)).toEqual([2, 3])
  })
  it("segnala l'intestazione incompleta", () => {
    expect(parseCsv('turno;bianco;nero\n1;A;B').errors[0].message).toContain('scacchiera')
  })
})

describe('parseResult', () => {
  it('capisce i modi comuni di scrivere i risultati', () => {
    expect(parseResult('½-½', false)).toBe('1/2-1/2')
    expect(parseResult('0,5-0,5', false)).toBe('1/2-1/2')
    expect(parseResult('1F-0F', false)).toBe('+/-')
    expect(parseResult('0F-1F', false)).toBe('-/+')
    expect(parseResult('', true)).toBe('+/-')
    expect(parseResult('½', true)).toBe('1/2-1/2')
  })
})

describe('nameKey', () => {
  it('ignora maiuscole, accenti e ordine nome/cognome', () => {
    expect(nameKey('Campolongo Andrea')).toBe(nameKey('andrea CAMPOLONGO'))
    expect(nameKey("D'Antonio Nerì")).toBe(nameKey('neri d antonio'))
  })
})

describe('planImport', () => {
  const b = bundle()
  it('riconosce giocatori esistenti, crea quelli nuovi e i turni mancanti', () => {
    const csv = 'turno;scacchiera;bianco;nero;risultato\n4;1;andrea campolongo;Verdi Luca;\n4;2;Nuovo Giocatore;Neri Sara;0-1'
    const plan = planImport(b, 's-open', parseCsv(csv).rows)
    expect(plan.errors).toEqual([])
    expect(plan.newPlayers.map((p) => p.nome)).toEqual(['Nuovo Giocatore'])
    expect(plan.rounds).toMatchObject([{ numero: 4, exists: false }])
    expect(plan.rounds[0].games.map((g) => g.action)).toEqual(['nuova', 'nuova'])
  })
  it('distingue partite invariate e da aggiornare, e avvisa se si perde un PGN', () => {
    const csv = [
      'turno;scacchiera;bianco;nero;risultato',
      '2;1;Verdi Luca;Esterno Paolo;½-½', // same as demo
      '2;2;Neri Sara;Campolongo Andrea;0-1', // colours swapped: the stored PGN no longer matches
      '3;1;Campolongo Andrea;Esterno Paolo;1-0', // result entered
    ].join('\n')
    const plan = planImport(b, 's-open', parseCsv(csv).rows)
    const [r2, r3] = plan.rounds
    expect(r2.games.map((g) => [g.action, g.dropsPgn])).toEqual([['invariata', false], ['aggiorna', true]])
    expect(r3.games[0].action).toBe('aggiorna')
  })
  it('blocca scacchiere ripetute e giocatori doppi nello stesso turno', () => {
    const csv = 'turno;scacchiera;bianco;nero\n5;1;A A;B B\n5;1;C C;D D\n5;2;A A;E E'
    const plan = planImport(b, 's-open', parseCsv(csv).rows)
    expect(plan.errors.map((e) => e.line)).toEqual([3, 4])
  })
})
