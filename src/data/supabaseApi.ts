import { supabase } from '../lib/supabase'
import type { Role } from '../lib/permissions'
import type { DataApi } from './api'
import type { Attendance, Group, Me, Profile, UserRow } from './types'
import { DEFAULT_OPEN_DAYS } from '../lib/openDays'

const err = (e: { message: string } | null) => (e ? 'Operazione non riuscita: ' + e.message : null)
const uid = async () => (await supabase.auth.getSession()).data.session?.user.id ?? null

type GroupRaw = Omit<Group, 'instructorIds'> & { group_instructors: { user_id: string }[] }
const toGroup = (g: GroupRaw): Group => ({ ...g, instructorIds: g.group_instructors.map((x) => x.user_id) })
const GROUP_COLS = 'id,slug,nome,link_materiali,attivo,group_instructors(user_id)'

export const supabaseApi: DataApi = {
  mode: 'supabase',

  async current(): Promise<Me | null> {
    const id = await uid()
    if (!id) return null
    const [p, r, m, t] = await Promise.all([
      supabase.from('profiles').select('id,email,nome,cognome,consenso_privacy_at').eq('id', id).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', id),
      supabase.from('group_members').select('course_groups(slug)').eq('user_id', id),
      supabase.from('group_instructors').select('course_groups(slug)').eq('user_id', id),
    ])
    if (!p.data) return null
    const slugs = (rows: unknown) =>
      ((rows as { course_groups: { slug: string } | null }[] | null) ?? []).map((x) => x.course_groups?.slug).filter((x): x is string => !!x)
    return {
      profile: p.data as Profile,
      access: { roles: ((r.data ?? []) as { role: Role }[]).map((x) => x.role), memberOf: slugs(m.data), teaches: slugs(t.data) },
    }
  },
  onAuthChange(cb) {
    // defer: never await Supabase calls inside the auth callback
    const { data } = supabase.auth.onAuthStateChange(() => setTimeout(cb, 0))
    return () => data.subscription.unsubscribe()
  },
  async signInWithLink(email, redirectTo) {
    const { error } = await supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false, emailRedirectTo: redirectTo } })
    return error ? 'Email non riconosciuta. Chiedi a un organizzatore di invitarti.' : null
  },
  async signInWithPassword(email, password) {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error ? 'Email o password non corretti.' : null
  },
  async signOut() { await supabase.auth.signOut() },
  async acceptPrivacy(versione) { await supabase.rpc('accept_privacy', { versione }) },

  // presenze
  async listSlots(includeInactive) {
    let q = supabase.from('time_slots').select('*').order('ordine')
    if (!includeInactive) q = q.eq('attivo', true)
    return (await q).data ?? []
  },
  async myAttendances(from, to) {
    const id = await uid()
    const { data } = await supabase.from('attendances').select('id,user_id,giorno,slot_id,nota').eq('user_id', id!).gte('giorno', from).lte('giorno', to)
    return data ?? []
  },
  async markPresent(giorno, slot_id, nota) {
    return err((await supabase.from('attendances').insert({ user_id: await uid(), giorno, slot_id, nota: nota || null })).error)
  },
  async getOpenDays() {
    const { data } = await supabase.from('settings').select('giorni_apertura').eq('id', 1).maybeSingle()
    return (data?.giorni_apertura as number[] | undefined) ?? DEFAULT_OPEN_DAYS
  },
  async setOpenDays(days) {
    return err((await supabase.from('settings').update({ giorni_apertura: days }).eq('id', 1)).error)
  },
  async listScoresheets(gameId) {
    const { data } = await supabase.from('scoresheets').select('id,game_id,lato,storage_path,created_at').eq('game_id', gameId)
    const rows = (data ?? []) as { id: string; game_id: string; lato: 'bianco' | 'nero'; storage_path: string; created_at: string }[]
    return Promise.all(rows.map(async (r) => {
      const { data: s } = await supabase.storage.from('formulari').createSignedUrl(r.storage_path, 3600)
      return { id: r.id, game_id: r.game_id, lato: r.lato, created_at: r.created_at, url: s?.signedUrl ?? '' }
    }))
  },
  async uploadScoresheet(gameId, lato, photo) {
    const path = `${gameId}/${lato}-${Date.now()}.jpg`
    const up = await supabase.storage.from('formulari').upload(path, photo, { contentType: 'image/jpeg' })
    if (up.error) return err(up.error)
    const { data: old } = await supabase.from('scoresheets').select('storage_path').eq('game_id', gameId).eq('lato', lato).maybeSingle()
    const e = (await supabase.from('scoresheets')
      .upsert({ game_id: gameId, lato, storage_path: path, uploaded_by: await uid(), stato: 'caricato' }, { onConflict: 'game_id,lato' })).error
    if (e) { await supabase.storage.from('formulari').remove([path]); return err(e) }
    if (old?.storage_path) await supabase.storage.from('formulari').remove([old.storage_path])
    return null
  },
  async deleteScoresheet(id) {
    const { data } = await supabase.from('scoresheets').select('storage_path').eq('id', id).maybeSingle()
    const e = (await supabase.from('scoresheets').delete().eq('id', id)).error
    if (!e && data?.storage_path) await supabase.storage.from('formulari').remove([data.storage_path])
    return err(e)
  },
  async cancelPresence(id) { return err((await supabase.from('attendances').delete().eq('id', id)).error) },
  async attendancesForDay(giorno) {
    const { data } = await supabase.from('attendances').select('id,user_id,giorno,slot_id,nota,profiles(nome,cognome)').eq('giorno', giorno)
    return ((data ?? []) as unknown as (Record<string, unknown> & { profiles: { nome: string; cognome: string } | null })[]).map((a) => ({
      ...(a as unknown as Attendance), nome: a.profiles?.nome ?? '', cognome: a.profiles?.cognome ?? '',
    }))
  },

  // didattica
  async myGroups() {
    const { data } = await supabase.from('course_groups').select(GROUP_COLS).eq('attivo', true).order('nome')
    return ((data ?? []) as unknown as GroupRaw[]).map(toGroup)
  },
  async groupPosts() {
    return (await supabase.from('group_posts').select('*').order('created_at', { ascending: false }).limit(50)).data ?? []
  },

  // admin
  async listUsers(): Promise<UserRow[]> {
    const { data } = await supabase.from('profiles').select('id,email,nome,cognome,consenso_privacy_at,user_roles(role),group_members(group_id)').order('cognome')
    return ((data ?? []) as unknown as (Profile & { user_roles: { role: Role }[]; group_members: { group_id: string }[] })[]).map((u) => ({
      id: u.id, email: u.email, nome: u.nome, cognome: u.cognome, consenso_privacy_at: u.consenso_privacy_at,
      roles: u.user_roles.map((x) => x.role), groupIds: u.group_members.map((x) => x.group_id),
    }))
  },
  async setRole(user_id, role, on) {
    return err((on ? await supabase.from('user_roles').insert({ user_id, role }) : await supabase.from('user_roles').delete().match({ user_id, role })).error)
  },
  async setGroupMember(user_id, group_id, on) {
    return err((on ? await supabase.from('group_members').insert({ user_id, group_id }) : await supabase.from('group_members').delete().match({ user_id, group_id })).error)
  },
  async inviteUser({ email, nome, cognome, roles, groupIds, redirectTo }) {
    const { error } = await supabase.functions.invoke('invite-user', { body: { email, nome, cognome, roles, group_ids: groupIds, redirect_to: redirectTo } })
    return error ? 'Invito non riuscito.' : null
  },
  async deleteUser(user_id) {
    const { error } = await supabase.functions.invoke('delete-user', { body: { user_id } })
    return error ? 'Cancellazione non riuscita.' : null
  },
  async listGroups() {
    const { data } = await supabase.from('course_groups').select(GROUP_COLS).order('nome')
    return ((data ?? []) as unknown as GroupRaw[]).map(toGroup)
  },
  async createGroup(nome, slug) { return err((await supabase.from('course_groups').insert({ nome, slug })).error) },
  async updateGroupLink(id, link) { return err((await supabase.from('course_groups').update({ link_materiali: link }).eq('id', id)).error) },
  async setInstructor(group_id, user_id) {
    const d = await supabase.from('group_instructors').delete().eq('group_id', group_id)
    if (d.error || !user_id) return err(d.error)
    return err((await supabase.from('group_instructors').insert({ group_id, user_id })).error)
  },
  async addSlot(s) { return err((await supabase.from('time_slots').insert(s)).error) },
  async setSlotActive(id, attivo) { return err((await supabase.from('time_slots').update({ attivo }).eq('id', id)).error) },

  // tornei
  async listTournaments() {
    return (await supabase.from('tournaments').select('*').order('data_inizio', { ascending: false })).data ?? []
  },
  async getTournament(id) {
    const { data: tournament } = await supabase.from('tournaments').select('*').eq('id', id).maybeSingle()
    if (!tournament) return null
    const [s, p] = await Promise.all([
      supabase.from('tournament_sections').select('*').eq('tournament_id', id).order('ordine'),
      supabase.from('tournament_players').select('*').eq('tournament_id', id).order('numero_partenza'),
    ])
    const sections = s.data ?? []
    const { data: rounds } = await supabase.from('rounds').select('*').in('section_id', sections.map((x) => x.id)).order('numero')
    const { data: games } = await supabase.from('games').select('*').in('round_id', (rounds ?? []).map((x) => x.id)).order('scacchiera')
    return { tournament, sections, players: p.data ?? [], rounds: rounds ?? [], games: games ?? [] }
  },
  async saveTournament(t) {
    const { id, ...rest } = t
    const q = id ? supabase.from('tournaments').update(rest).eq('id', id).select('id') : supabase.from('tournaments').insert(rest).select('id')
    const { data, error } = await q
    return { id: data?.[0]?.id, error: err(error) }
  },
  async deleteTournament(id) { return err((await supabase.from('tournaments').delete().eq('id', id)).error) },
  async saveSection({ id, ...s }) {
    return err((id ? await supabase.from('tournament_sections').update(s).eq('id', id) : await supabase.from('tournament_sections').insert(s)).error)
  },
  async deleteSection(id) { return err((await supabase.from('tournament_sections').delete().eq('id', id)).error) },
  async savePlayer({ id, ...p }) {
    return err((id ? await supabase.from('tournament_players').update(p).eq('id', id) : await supabase.from('tournament_players').insert(p)).error)
  },
  async deletePlayer(id) { return err((await supabase.from('tournament_players').delete().eq('id', id)).error) },
  async addRound(section_id, numero) { return err((await supabase.from('rounds').insert({ section_id, numero })).error) },
  async setRoundStatus(id, stato) { return err((await supabase.from('rounds').update({ stato }).eq('id', id)).error) },
  async deleteRound(id) { return err((await supabase.from('rounds').delete().eq('id', id)).error) },
  async saveGame({ id, ...g }) {
    const row = { ...g, updated_at: new Date().toISOString() }
    return err((id ? await supabase.from('games').update(row).eq('id', id) : await supabase.from('games').insert(row)).error)
  },
  async deleteGame(id) { return err((await supabase.from('games').delete().eq('id', id)).error) },
  watchTournament(id, cb) {
    // RLS also applies to Realtime: users only receive rows they can read.
    const ch = supabase.channel(`t-${id}`).on('postgres_changes', { event: '*', schema: 'public', table: 'games' }, cb).subscribe()
    return () => { supabase.removeChannel(ch) }
  },
}
