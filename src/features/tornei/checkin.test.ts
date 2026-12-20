import { describe, expect, it } from 'vitest'
import type { Player, TournamentBundle } from '../../data/types'
import { checkinCounts, checkinSheet, checkinState, parseRegistrations, planRegistrations } from './checkin'

const T = { id: 't', nome: 'Open', luogo: null, data_inizio: '2026-12-20', data_fine: null, cadenza: null, num_turni: 5, stato: 'pubblicato' as const, pubblico: true, iscrizione_aperta: false }
const pl = (id: string, nome: string, extra: Partial<Player> = {}): Player => ({ id, tournament_id: 't', section_id: 'sA', user_id: null, nome, elo: null, id_fide: null, numero_partenza: null, ...extra })
const bundle = (over: Partial<TournamentBundle> = {}): TournamentBundle => ({
  tournament: T, sections: [{ id: 'sA', tournament_id: 't', nome: 'Open A ≥ 1800 ELO', ordine: 1 }], players: [], rounds: [], games: [], ...over,
})

describe('apertura del check-in', () => {
  it('apre dal giorno di inizio del torneo', () => {
    expect(checkinState(bundle(), new Date('2026-12-19T22:00:00')).open).toBe(false)
    expect(checkinState(bundle(), new Date('2026-12-20T08:00:00')).open).toBe(true)
  })
  it("può aprire prima, all'orario scelto dall'admin", () => {
    const b = bundle({ tournament: { ...T, checkin_da: '2026-12-19T18:00:00' } })
    expect(checkinState(b, new Date('2026-12-19T19:00:00')).open).toBe(true)
  })
  it('si chiude con gli abbinamenti, a mano o se il torneo non è aperto', () => {
    const now = new Date('2026-12-20T10:00:00')
    const game = { id: 'g', round_id: 'r', scacchiera: 1, bianco_id: 'a', nero_id: 'b', risultato: '*' as const, pgn: null, pgn_status: 'assente' as const }
    expect(checkinState(bundle({ games: [game] }), now).open).toBe(false)
    expect(checkinState(bundle({ tournament: { ...T, checkin_chiuso: true } }), now).open).toBe(false)
    expect(checkinState(bundle({ tournament: { ...T, stato: 'bozza' } }), now).open).toBe(false)
  })
})

describe('foglio CHECK IN', () => {
  it('conta ed esporta nel formato del foglio del circolo', () => {
    const b = bundle({ players: [
      pl('1', 'Rossi Mario', { presenza: 'presente', presenza_at: '2026-12-20T09:05:00', presenza_da: 'Rossi Mario', stato_iscrizione: 'CONFIRMED' }),
      pl('2', 'Bianchi Giulia', { presenza: 'assente' }),
      pl('3', 'Verdi Luca'),
      pl('4', 'Neri Sara', { stato_iscrizione: 'CANCELLED' }),
    ] })
    expect(checkinCounts(b.players)).toEqual({ presente: 1, assente: 1, attesa: 1 })
    const rows = checkinSheet(b).split('\n').map((r) => r.split('\t'))
    expect(rows[0]).toEqual(['Nome', 'Tournament', 'Status', 'Presenza', 'Modificato il', 'Modificato da'])
    expect(rows[1]).toEqual(['Bianchi Giulia', 'Open A ≥ 1800 ELO', 'CONFIRMED', 'Assente', '', ''])
    expect(rows.find((r) => r[0] === 'Rossi Mario')).toEqual(['Rossi Mario', 'Open A ≥ 1800 ELO', 'CONFIRMED', 'Presente', '20/12/2026 09:05:00', 'Rossi Mario'])
    expect(rows.find((r) => r[0] === 'Verdi Luca')?.[3]).toBe('ATTESA')
  })
})

describe('iscritti dall\'export di Vesus', () => {
  // columns as in the club's VESUS sheet (copied from Google Sheets: tab-separated)
  const VESUS = [
    'Status\tFee\tCheck in\tRegistration date\tTournament\tName\tEmail\tPhone\tFederation\tGender\tBirth\tId\tTitle\tRating\tOrigin',
    'CONFIRMED\t\t\t2026-09-13 22:57\tOpen A ≥ 1800 ELO\tRossi Mario\tx@y.it\t333\tITA\tM\t1984\t1234567\t\t1886\tRM',
    'CONFIRMED\tPAID\t\t2026-09-18 21:22\tOpen B <1800 ELO\tCampolongo Andrea\tz@y.it\t333\tITA\tM\t1995\t7654321\t1N\t1504\tRM',
    'CANCELLED\t\t\t2026-09-18 21:22\tOpen B <1800 ELO\tNeri Sara\t\t\tITA\tF\t2001\t\t\t0\t',
  ].join('\n')

  it('legge le colonne del foglio VESUS', () => {
    const { rows, error } = parseRegistrations(VESUS)
    expect(error).toBeNull()
    expect(rows.map((r) => [r.nome, r.sezione, r.stato, r.idFide, r.elo])).toEqual([
      ['Rossi Mario', 'Open A ≥ 1800 ELO', 'CONFIRMED', '1234567', 1886],
      ['Campolongo Andrea', 'Open B <1800 ELO', 'CONFIRMED', '7654321', 1504],
      ['Neri Sara', 'Open B <1800 ELO', 'CANCELLED', null, null],
    ])
  })

  it('crea sezioni e giocatori, collega gli account, aggiorna chi c\'è già, salta i cancellati', () => {
    const b = bundle({ players: [pl('1', 'Rossi Mario', { elo: 1800 })] })
    const plan = planRegistrations(b, parseRegistrations(VESUS).rows, [{ id: 'u-andrea', nome: 'Andrea', cognome: 'Campolongo' }])
    expect(plan.newSections).toEqual(['Open B <1800 ELO'])
    expect(plan.create.map((c) => [c.nome, c.userId])).toEqual([['Campolongo Andrea', 'u-andrea']])
    expect(plan.update.map((u) => u.changes)).toEqual([{ stato_iscrizione: 'CONFIRMED', elo: 1886, id_fide: '1234567' }])
  })

  it('senza intestazione spiega cosa manca', () => {
    expect(parseRegistrations('Rossi Mario\tOpen A').error).toMatch(/Name/)
  })
})

describe('avviso prima dell\'apertura', () => {
  it('dice giorno e ora di apertura (le 00:00 del giorno di inizio)', () => {
    const s = checkinState(bundle(), new Date('2026-12-18T12:00:00'))
    expect(s.open).toBe(false)
    expect(s.reason).toContain('domenica 20 dicembre alle ore 00:00')
  })
})
