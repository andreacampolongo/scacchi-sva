import type { Role } from '../lib/permissions'
import { fromIso, isoDay } from '../lib/dates'
import { DEFAULT_OPEN_DAYS, nextOpenDays } from '../lib/openDays'
import type { Attendance, Game, Group, GroupPost, Player, Profile, Round, Section, Slot, Tournament } from './types'

export interface DemoUser extends Profile { roles: Role[] }
export interface DemoDb {
  users: DemoUser[]
  groups: Omit<Group, 'instructorIds'>[]
  members: { user_id: string; group_id: string }[]
  instructors: { user_id: string; group_id: string }[]
  posts: GroupPost[]
  slots: Slot[]
  attendances: Attendance[]
  tournaments: Tournament[]
  sections: Section[]
  players: Player[]
  rounds: Round[]
  games: Game[]
  giorni_apertura?: number[]
}

const u = (id: string, nome: string, cognome: string, roles: Role[], stato: DemoUser['stato'] = 'attivo'): DemoUser => ({
  id, email: `${nome.toLowerCase()}.demo@example.com`, nome, cognome, roles, stato, created_at: '2026-12-01T00:00:00Z',
  consenso_privacy_at: stato === 'attivo' ? '2026-12-01T00:00:00Z' : null,
})

const OPERA = `[Event "Torneo Demo di Natale"]
[Site "Sede S.V.A."]
[Date "2026.12.20"]
[Round "2"]
[White "Campolongo Andrea"]
[Black "Neri Sara"]
[Result "1-0"]

1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7
8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7
14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0`

export function demoSeed(today: string): DemoDb {
  const open = isoDay(nextOpenDays(fromIso(today), DEFAULT_OPEN_DAYS, 1)[0]) // next club evening
  const T = 't-natale'
  const S = 's-open'
  const P = (n: number) => `p${n}`
  const names: [string, string | null, number][] = [
    ['Esterno Paolo', null, 1810], ['Verdi Luca', 'u-luca', 1720], ['Neri Sara', null, 1700], ['Campolongo Andrea', 'u-andrea', 1650],
    ['Gialli Marco', null, 1600], ['Bianchi Giulia', 'u-giulia', 1500], ['Blu Franco', null, 1450], ['Rosa Elena', null, 1400],
  ]
  const g = (round: string, board: number, w: number, b: number, r: Game['risultato'], pgn: string | null = null): Game => ({
    id: `g-${round}-${board}`, round_id: round, scacchiera: board, bianco_id: P(w), nero_id: P(b), risultato: r, pgn, pgn_status: pgn ? 'verificato' : 'assente',
  })

  return {
    users: [
      u('u-admin', 'Admin', 'Demo', ['admin']),
      u('u-daniele', 'Daniele', 'Pirozzini', ['admin', 'associato', 'istruttore']),
      u('u-andrea', 'Andrea', 'Campolongo', ['associato', 'torneo']),
      u('u-giulia', 'Giulia', 'Bianchi', ['associato']),
      u('u-mario', 'Mario', 'Rossi', ['associato', 'istruttore']),
      u('u-luca', 'Luca', 'Verdi', ['torneo']),
      u('u-chiara', 'Chiara', 'Neri', [], 'in_attesa'),
    ],
    groups: [
      { id: 'gr-daniele', slug: 'daniele', nome: 'Didattica di Daniele Pirozzini', link_materiali: 'https://drive.google.com/drive/folders/esempio-daniele', attivo: true },
      { id: 'gr-mario', slug: 'mario', nome: 'Didattica di Mario Rossi', link_materiali: null, attivo: true },
    ],
    members: [{ user_id: 'u-andrea', group_id: 'gr-daniele' }, { user_id: 'u-giulia', group_id: 'gr-mario' }],
    instructors: [{ user_id: 'u-daniele', group_id: 'gr-daniele' }, { user_id: 'u-mario', group_id: 'gr-mario' }],
    posts: [{ id: 'post1', group_id: 'gr-daniele', author_id: 'u-daniele', testo: 'Venerdì ripassiamo i finali di torre: portate la scacchiera!', created_at: '2026-12-10T18:00:00Z' }],
    slots: [
      { id: 'sl-pom', nome: 'Pomeriggio', ora_inizio: '15:00', ora_fine: '19:00', ordine: 0, attivo: true },
      { id: 'sl-sera', nome: 'Sera', ora_inizio: '21:00', ora_fine: '24:00', ordine: 1, attivo: true },
    ],
    attendances: [
      { id: 'a1', user_id: 'u-andrea', giorno: open, slot_id: 'sl-sera', nota: null },
      { id: 'a2', user_id: 'u-giulia', giorno: open, slot_id: 'sl-pom', nota: 'arrivo alle 16' },
      { id: 'a3', user_id: 'u-mario', giorno: open, slot_id: 'sl-pom', nota: null },
    ],
    tournaments: [
      { id: T, nome: 'Torneo Demo di Natale', luogo: 'Sede S.V.A.', data_inizio: '2026-12-19', data_fine: '2026-12-21', cadenza: "60'+30''", num_turni: 5, stato: 'in_corso', pubblico: true, iscrizione_aperta: false },
      { id: 't-sociale', nome: 'Campionato sociale (privato)', luogo: 'Sede S.V.A.', data_inizio: '2027-01-10', data_fine: null, cadenza: "90'+30''", num_turni: 7, stato: 'pubblicato', pubblico: false, iscrizione_aperta: false },
      { id: 't-bozza', nome: 'Semilampo di Carnevale (bozza)', luogo: null, data_inizio: '2027-02-14', data_fine: null, cadenza: "15'+5''", num_turni: 6, stato: 'bozza', pubblico: true, iscrizione_aperta: false },
    ],
    sections: [{ id: S, tournament_id: T, nome: 'Open', ordine: 0 }, { id: 's-soc', tournament_id: 't-sociale', nome: 'Unico', ordine: 0 }],
    players: [
      ...names.map(([nome, user_id, elo], i) => ({ id: P(i + 1), tournament_id: T, section_id: S, user_id, nome, elo, id_fide: null, numero_partenza: i + 1 })),
      { id: 'p-soc-luca', tournament_id: 't-sociale', section_id: 's-soc', user_id: 'u-luca', nome: 'Verdi Luca', elo: 1720, id_fide: null, numero_partenza: 1 },
    ],
    rounds: [
      { id: 'r1', section_id: S, numero: 1, inizio: '2026-12-19T15:00:00Z', stato: 'concluso' },
      { id: 'r2', section_id: S, numero: 2, inizio: '2026-12-20T10:00:00Z', stato: 'concluso' },
      { id: 'r3', section_id: S, numero: 3, inizio: '2026-12-20T15:00:00Z', stato: 'pubblicato' },
    ],
    giorni_apertura: DEFAULT_OPEN_DAYS,
    games: [
      g('r1', 1, 1, 5, '1-0'), g('r1', 2, 6, 2, '0-1'), g('r1', 3, 3, 7, '1/2-1/2'), g('r1', 4, 8, 4, '0-1'),
      g('r2', 1, 2, 1, '1/2-1/2'), g('r2', 2, 4, 3, '1-0', OPERA), g('r2', 3, 7, 6, '0-1'), g('r2', 4, 5, 8, '1-0'),
      g('r3', 1, 4, 1, '*'), g('r3', 2, 2, 6, '*'), g('r3', 3, 5, 3, '1-0'), g('r3', 4, 7, 8, '*'),
    ],
  }
}
