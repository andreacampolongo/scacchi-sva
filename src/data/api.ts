import type { Role } from '../lib/permissions'
import type {
  AccountState, Attendance, DriveItem, NewPgnGame, PgnGame, Presenza, AttendanceWithName, Game, Group, GroupPost, Me, NewTournament, Player, RoundStatus,
  Section, Slot, Tournament, TournamentBundle, UserRow,
} from './types'

/**
 * Everything the UI needs from the backend. Two implementations:
 * - supabaseApi: the real one (permissions enforced by RLS in Postgres)
 * - demoApi: runs entirely in the browser (localStorage), for demos and development
 * Mutating calls resolve to an Italian error message, or null on success.
 */
export interface DataApi {
  mode: 'supabase' | 'demo'

  // auth
  current(): Promise<Me | null>
  onAuthChange(cb: () => void): () => void
  signInWithLink(email: string, redirectTo: string): Promise<string | null>
  signInWithPassword(email: string, password: string): Promise<string | null>
  signOut(): Promise<void>
  /** Sign-up with email and name: the account waits for an admin's approval. */
  requestSignup(input: { nome: string; cognome: string; email: string; redirectTo: string }): Promise<string | null>
  acceptPrivacy(version: string): Promise<void>
  demoAccounts?(): { id: string; label: string; descr: string }[]
  demoSignIn?(id: string): Promise<void>
  demoReset?(): void

  // presenze
  listSlots(includeInactive?: boolean): Promise<Slot[]>
  myAttendances(from: string, to: string): Promise<Attendance[]>
  markPresent(giorno: string, slotId: string | null, nota?: string): Promise<string | null>
  cancelPresence(id: string): Promise<string | null>
  attendancesForDay(giorno: string): Promise<AttendanceWithName[]>
  /** Opening days as ISO weekdays (1 = Monday ... 7 = Sunday). */
  getOpenDays(): Promise<number[]>
  setOpenDays(days: number[]): Promise<string | null>

  // didattica
  myGroups(): Promise<Group[]>
  groupPosts(): Promise<GroupPost[]>

  // admin
  listUsers(): Promise<UserRow[]>
  setRole(userId: string, role: Role, on: boolean): Promise<string | null>
  /** Admin: approve ('attivo'), reject ('rifiutato') or put back on hold a sign-up. */
  setUserStatus(userId: string, stato: AccountState): Promise<string | null>
  setGroupMember(userId: string, groupId: string, on: boolean): Promise<string | null>
  inviteUser(input: { email: string; nome: string; cognome: string; roles: Role[]; groupIds: string[]; redirectTo: string }): Promise<string | null>
  deleteUser(userId: string): Promise<string | null>
  listGroups(): Promise<Group[]>
  createGroup(nome: string, slug: string): Promise<string | null>
  updateGroupLink(id: string, link: string | null): Promise<string | null>
  setInstructor(groupId: string, userId: string | null): Promise<string | null>
  addSlot(s: Omit<Slot, 'id' | 'attivo'>): Promise<string | null>
  setSlotActive(id: string, attivo: boolean): Promise<string | null>

  // tornei
  listTournaments(): Promise<Tournament[]>
  getTournament(id: string): Promise<TournamentBundle | null>
  saveTournament(t: NewTournament & { id?: string }): Promise<{ id?: string; error: string | null }>
  deleteTournament(id: string): Promise<string | null>
  saveSection(s: Omit<Section, 'id'> & { id?: string }): Promise<string | null>
  deleteSection(id: string): Promise<string | null>
  savePlayer(p: Omit<Player, 'id'> & { id?: string }): Promise<string | null>
  deletePlayer(id: string): Promise<string | null>
  addRound(sectionId: string, numero: number): Promise<string | null>
  setRoundStatus(id: string, stato: RoundStatus): Promise<string | null>
  deleteRound(id: string): Promise<string | null>
  saveGame(g: Omit<Game, 'id'> & { id?: string }): Promise<string | null>
  deleteGame(id: string): Promise<string | null>
  /** Check-in: a player sets their own presence while check-in is open; admins anyone, any time. */
  setPresenza(playerId: string, stato: Presenza): Promise<string | null>

  // database (associati + admin)
  /** Games where `cognome` is the player; colore = the colour THEY play (null = both). */
  searchGames(cognome: string, colore: 'bianco' | 'nero' | null): Promise<PgnGame[]>
  countGames(): Promise<number>
  importGames(games: NewPgnGame[]): Promise<{ count: number; error: string | null }>

  // didattica: instructors' Drive folders, read through the server (no Google login for users)
  listDrive(groupId: string, folderId?: string): Promise<{ items: DriveItem[]; error: string | null }>
  /** Opens (or downloads) a file of the folder. */
  openDriveFile(groupId: string, item: DriveItem): Promise<string | null>
  /** Live updates for a tournament's games (results, PGNs). Returns an unsubscribe function. */
  watchTournament(id: string, cb: () => void): () => void
}
