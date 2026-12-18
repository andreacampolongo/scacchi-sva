import type { Access, Role } from '../lib/permissions'

export interface Profile {
  id: string
  email: string | null
  nome: string
  cognome: string
  consenso_privacy_at: string | null
  /** Sign-up state: new accounts wait for an admin's approval. Missing = 'attivo' (older demo data). */
  stato?: AccountState
  created_at?: string
}
export type AccountState = 'in_attesa' | 'attivo' | 'rifiutato'
export const isApproved = (p: Pick<Profile, 'stato'>) => (p.stato ?? 'attivo') === 'attivo'

export interface Me { profile: Profile; access: Access }

export interface UserRow extends Profile { roles: Role[]; groupIds: string[] }

export interface Group { id: string; slug: string; nome: string; link_materiali: string | null; attivo: boolean; instructorIds: string[] }
export interface GroupPost { id: string; group_id: string; author_id: string | null; testo: string; created_at: string }

export interface Slot { id: string; nome: string; ora_inizio: string | null; ora_fine: string | null; ordine: number; attivo: boolean }
export interface Attendance { id: string; user_id: string; giorno: string; slot_id: string | null; nota: string | null }
export interface AttendanceWithName extends Attendance { nome: string; cognome: string }

export type TournamentStatus = 'bozza' | 'pubblicato' | 'in_corso' | 'concluso'
export type RoundStatus = 'bozza' | 'pubblicato' | 'concluso'
export type Result = '*' | '1-0' | '0-1' | '1/2-1/2' | '+/-' | '-/+' | '-/-'
export type PgnStatus = 'assente' | 'bozza' | 'verificato'

export interface Tournament {
  id: string
  nome: string
  luogo: string | null
  data_inizio: string
  data_fine: string | null
  cadenza: string | null
  num_turni: number | null
  /** Scoring system (default 1 / 0.5 / 1; some blitz events use 3 / 1 / 3). Missing in older demo data. */
  punti_vittoria?: number
  punti_patta?: number
  punti_bye?: number
  stato: TournamentStatus
  pubblico: boolean
  iscrizione_aperta: boolean
}
export interface Section { id: string; tournament_id: string; nome: string; ordine: number }
export interface Player {
  id: string
  tournament_id: string
  section_id: string | null
  user_id: string | null
  nome: string
  elo: number | null
  id_fide: string | null
  numero_partenza: number | null
  /** Official position from the pairing program (tie-breaks included), imported from the TRF. */
  posizione?: number | null
}
export interface Round { id: string; section_id: string; numero: number; inizio: string | null; stato: RoundStatus }
export interface Game {
  id: string
  round_id: string
  scacchiera: number
  bianco_id: string | null
  nero_id: string | null
  risultato: Result
  pgn: string | null
  pgn_status: PgnStatus
}

export interface TournamentBundle {
  tournament: Tournament
  sections: Section[]
  players: Player[]
  rounds: Round[]
  games: Game[]
}

export type NewTournament = Omit<Tournament, 'id'>

