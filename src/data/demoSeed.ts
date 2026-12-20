import type { Role } from '../lib/permissions'
import { fromIso, isoDay } from '../lib/dates'
import { DEFAULT_OPEN_DAYS, nextOpenDays } from '../lib/openDays'
import type { Attendance, Game, Group, GroupPost, PgnGame, Player, Profile, Round, Section, Slot, Tournament } from './types'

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
  pgnGames?: PgnGame[]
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
      u('u-daniele', 'Daniele', 'Pirozzini', ['admin', 'associato']),
      u('u-andrea', 'Andrea', 'Campolongo', ['associato', 'torneo']),
      u('u-giulia', 'Giulia', 'Bianchi', ['associato']),
      u('u-mario', 'Mario', 'Rossi', ['associato']),
      u('u-dayamy', 'Dayamy', '', ['associato', 'istruttore']),
      u('u-nico', 'Nico', '', ['associato', 'istruttore']),
      u('u-alastra', 'Alastra', '', ['associato', 'istruttore']),
      u('u-luca', 'Luca', 'Verdi', ['torneo']),
      u('u-chiara', 'Chiara', 'Neri', [], 'in_attesa'),
    ],
    groups: [
      // the club's three instructors and their folders on the association's Drive
      { id: 'gr-dayamy', slug: 'dayamy', nome: 'Didattica di Dayamy', link_materiali: 'https://drive.google.com/drive/folders/1VmYOHgC3q8H3L8gKw7UnKG50RR0UpWXx', attivo: true },
      { id: 'gr-nico', slug: 'nico', nome: 'Didattica di Nico', link_materiali: 'https://drive.google.com/drive/folders/15cJY9JkxPhKFoiFlxepva5kna4EkPO38', attivo: true },
      { id: 'gr-alastra', slug: 'alastra', nome: 'Didattica di Alastra', link_materiali: 'https://drive.google.com/drive/folders/1QucU4-Hx_WKFl3IaGfxpBf4jTZVAuEc0', attivo: true },
    ],
    members: [{ user_id: 'u-andrea', group_id: 'gr-dayamy' }, { user_id: 'u-giulia', group_id: 'gr-nico' }, { user_id: 'u-mario', group_id: 'gr-alastra' }],
    instructors: [{ user_id: 'u-dayamy', group_id: 'gr-dayamy' }, { user_id: 'u-nico', group_id: 'gr-nico' }, { user_id: 'u-alastra', group_id: 'gr-alastra' }],
    posts: [{ id: 'post1', group_id: 'gr-dayamy', author_id: 'u-dayamy', testo: 'Venerdì ripassiamo i finali di torre: portate la scacchiera!', created_at: '2026-12-10T18:00:00Z' }],
    slots: [
      { id: 'sl-pom', nome: 'Pomeriggio', ora_inizio: '15:00', ora_fine: '19:00', ordine: 0, attivo: true },
      { id: 'sl-sera', nome: 'Sera', ora_inizio: '21:00', ora_fine: '24:00', ordine: 1, attivo: true },
    ],
    attendances: [
      { id: 'a1', user_id: 'u-andrea', giorno: open, slot_id: 'sl-sera', nota: null },
      { id: 'a2', user_id: 'u-giulia', giorno: open, slot_id: 'sl-pom', nota: 'arrivo alle 16' },
      { id: 'a3', user_id: 'u-nico', giorno: open, slot_id: 'sl-pom', nota: null },
    ],
    tournaments: [
      { id: T, nome: 'Torneo Demo di Natale', luogo: 'Sede S.V.A.', data_inizio: '2026-12-19', data_fine: '2026-12-21', cadenza: "60'+30''", num_turni: 5, stato: 'in_corso', pubblico: true, iscrizione_aperta: false },
      // check-in open today: registrations imported from Vesus, rounds still to come from Vega
      { id: 't-rapid', nome: 'Rapid di fine anno', luogo: 'Sede S.V.A.', data_inizio: today, data_fine: today, cadenza: "15'+5''", num_turni: 6, stato: 'pubblicato', pubblico: true, iscrizione_aperta: false },
      { id: 't-sociale', nome: 'Campionato sociale (privato)', luogo: 'Sede S.V.A.', data_inizio: '2027-01-10', data_fine: null, cadenza: "90'+30''", num_turni: 7, stato: 'pubblicato', pubblico: false, iscrizione_aperta: false },
      { id: 't-bozza', nome: 'Semilampo di Carnevale (bozza)', luogo: null, data_inizio: '2027-02-14', data_fine: null, cadenza: "15'+5''", num_turni: 6, stato: 'bozza', pubblico: true, iscrizione_aperta: false },
    ],
    sections: [
      { id: S, tournament_id: T, nome: 'Open', ordine: 0 }, { id: 's-soc', tournament_id: 't-sociale', nome: 'Unico', ordine: 0 },
      { id: 's-ra', tournament_id: 't-rapid', nome: 'Open A ≥ 1800 ELO', ordine: 1 }, { id: 's-rb', tournament_id: 't-rapid', nome: 'Open B <1800 ELO', ordine: 2 },
    ],
    players: [
      ...names.map(([nome, user_id, elo], i) => ({ id: P(i + 1), tournament_id: T, section_id: S, user_id, nome, elo, id_fide: null, numero_partenza: i + 1 })),
      { id: 'p-soc-luca', tournament_id: 't-sociale', section_id: 's-soc', user_id: 'u-luca', nome: 'Verdi Luca', elo: 1720, id_fide: null, numero_partenza: 1 },
      { id: 'p-soc-andrea', tournament_id: 't-sociale', section_id: 's-soc', user_id: 'u-andrea', nome: 'Campolongo Andrea', elo: 1650, id_fide: null, numero_partenza: 2, presenza: 'attesa' },
      ...([
        ['Esterno Paolo', null, 1810, 's-ra', 'presente'], ['Rossi Mario', 'u-mario', 1850, 's-ra', 'presente'], ['Verdi Luca', 'u-luca', 1720, 's-rb', 'attesa'],
        ['Campolongo Andrea', 'u-andrea', 1650, 's-rb', 'attesa'], ['Bianchi Giulia', 'u-giulia', 1500, 's-rb', 'assente'], ['Blu Franco', null, 1450, 's-rb', 'attesa'],
      ] as const).map(([nome, user_id, elo, section_id, presenza], i): Player => ({
        id: `p-ra-${i + 1}`, tournament_id: 't-rapid', section_id, user_id, nome, elo, id_fide: null, numero_partenza: i + 1,
        stato_iscrizione: 'CONFIRMED', presenza,
        presenza_at: presenza === 'attesa' ? null : `${today}T09:${10 + i}:00`, presenza_da: presenza === 'attesa' ? null : i === 4 ? 'Admin Demo' : nome,
      })),
    ],
    rounds: [
      { id: 'r1', section_id: S, numero: 1, inizio: '2026-12-19T15:00:00Z', stato: 'concluso' },
      { id: 'r2', section_id: S, numero: 2, inizio: '2026-12-20T10:00:00Z', stato: 'concluso' },
      { id: 'r3', section_id: S, numero: 3, inizio: '2026-12-20T15:00:00Z', stato: 'pubblicato' },
    ],
    giorni_apertura: DEFAULT_OPEN_DAYS,
    pgnGames: DEMO_GAMES.map((pgn, i) => demoGame(`db${i + 1}`, pgn)),
    games: [
      g('r1', 1, 1, 5, '1-0'), g('r1', 2, 6, 2, '0-1'), g('r1', 3, 3, 7, '1/2-1/2'), g('r1', 4, 8, 4, '0-1'),
      g('r2', 1, 2, 1, '1/2-1/2'), g('r2', 2, 4, 3, '1-0', OPERA), g('r2', 3, 7, 6, '0-1'), g('r2', 4, 5, 8, '1-0'),
      g('r3', 1, 4, 1, '*'), g('r3', 2, 2, 6, '*'), g('r3', 3, 5, 3, '1-0'), g('r3', 4, 7, 8, '*'),
    ],
  }
}

// Sample games for the "Database" section (opponents are the demo players).
const pgnHeader = (n: string, v: string) => `[${n} "${v}"]`
const demoPgn = (ev: string, date: string, w: string, b: string, res: string, eco: string, moves: string) =>
  [pgnHeader('Event', ev), pgnHeader('Site', 'Tivoli'), pgnHeader('Date', date), pgnHeader('White', w), pgnHeader('Black', b), pgnHeader('Result', res), pgnHeader('ECO', eco), '', `${moves} ${res}`].join('\n')
export const DEMO_GAMES = [
  demoPgn('Sociale 2025', '2025.03.07', 'Verdi, Luca', 'Campolongo, Andrea', '1-0', 'C54',
    '1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. c3 Nf6 5. d4 exd4 6. cxd4 Bb4+ 7. Bd2 Bxd2+ 8. Nbxd2 d5 9. exd5 Nxd5 10. Qb3 Nce7 11. O-O O-O 12. Rfe1 c6 13. Ne4 Qb6 14. Qxb6 axb6 15. Nc5'),
  demoPgn('Rapid di primavera 2025', '2025.04.12', 'Neri, Sara', 'Verdi, Luca', '0-1', 'B92',
    '1. e4 c5 2. Nf3 d6 3. d4 cxd4 4. Nxd4 Nf6 5. Nc3 a6 6. Be2 e5 7. Nb3 Be7 8. O-O O-O 9. Be3 Be6 10. f4 Qc7 11. f5 Bc4 12. a4 Nbd7 13. Kh1 Rfc8'),
  demoPgn('Sociale 2025', '2025.05.09', 'Verdi, Luca', 'Bianchi, Giulia', '1/2-1/2', 'D63',
    '1. d4 d5 2. c4 e6 3. Nc3 Nf6 4. Bg5 Be7 5. e3 O-O 6. Nf3 Nbd7 7. Rc1 c6 8. Bd3 dxc4 9. Bxc4 Nd5 10. Bxe7 Qxe7 11. O-O Nxc3 12. Rxc3 e5'),
  demoPgn('Open di Tivoli 2025', '2025.09.20', 'Esterno, Paolo', 'Verdi, Luca', '1-0', 'B12',
    '1. e4 c6 2. d4 d5 3. e5 Bf5 4. Nf3 e6 5. Be2 c5 6. Be3 Qb6 7. Nc3 Nc6 8. O-O cxd4 9. Nxd4 Nxd4 10. Bxd4 Bc5 11. Bxc5 Qxc5 12. Bb5+ Ke7 13. Qd2'),
  demoPgn('Open di Tivoli 2025', '2025.09.21', 'Verdi, Luca', 'Rosa, Elena', '1-0', 'C92',
    '1. e4 e5 2. Nf3 Nc6 3. Bb5 a6 4. Ba4 Nf6 5. O-O Be7 6. Re1 b5 7. Bb3 d6 8. c3 O-O 9. h3 Na5 10. Bc2 c5 11. d4 Qc7 12. Nbd2 cxd4 13. cxd4 Nc6 14. Nb3 a5 15. Be3 a4 16. Nbd2 Bd7'),
  demoPgn('Sociale 2025', '2025.11.14', 'Gialli, Marco', 'Neri, Sara', '0-1', 'E97',
    '1. d4 Nf6 2. c4 g6 3. Nc3 Bg7 4. e4 d6 5. Nf3 O-O 6. Be2 e5 7. O-O Nc6 8. d5 Ne7 9. Ne1 Nd7 10. Nd3 f5 11. Bd2 Nf6 12. f3 f4'),
]
function demoGame(id: string, pgn: string): PgnGame {
  const h = (t: string) => pgn.match(new RegExp(`\\[${t} "([^"]*)"\\]`))?.[1] ?? null
  return { id, bianco: h('White')!, nero: h('Black')!, risultato: h('Result'), data: h('Date'), evento: h('Event'), sito: h('Site'), turno: null, eco: h('ECO'), elo_bianco: null, elo_nero: null, pgn, fonte: 'esempi demo' }
}
