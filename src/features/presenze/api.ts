import { supabase } from '../../lib/supabase'

export interface Slot { id: string; nome: string; ora_inizio: string | null; ora_fine: string | null }
export interface Attendance { id: string; user_id: string; giorno: string; slot_id: string | null; nota: string | null }

export async function listSlots(): Promise<Slot[]> {
  const { data } = await supabase.from('time_slots').select('id,nome,ora_inizio,ora_fine').eq('attivo', true).order('ordine')
  return data ?? []
}

export async function myAttendances(userId: string, from: string, to: string): Promise<Attendance[]> {
  const { data } = await supabase
    .from('attendances').select('id,user_id,giorno,slot_id,nota')
    .eq('user_id', userId).gte('giorno', from).lte('giorno', to)
  return data ?? []
}

export async function markPresent(userId: string, giorno: string, slotId: string | null, nota?: string) {
  return supabase.from('attendances').insert({ user_id: userId, giorno, slot_id: slotId, nota: nota || null })
}

export async function cancelPresence(id: string) {
  return supabase.from('attendances').delete().eq('id', id)
}

export interface DayAttendance extends Attendance {
  profiles: { nome: string; cognome: string } | null
}

/** For admins/instructors: RLS returns only the people they are allowed to see. */
export async function attendancesForDay(giorno: string): Promise<DayAttendance[]> {
  const { data } = await supabase
    .from('attendances').select('id,user_id,giorno,slot_id,nota,profiles(nome,cognome)')
    .eq('giorno', giorno)
  return (data as unknown as DayAttendance[]) ?? []
}
