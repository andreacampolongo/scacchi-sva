import { addDays, format, startOfWeek } from 'date-fns'
import { it } from 'date-fns/locale'

/** ISO date (yyyy-MM-dd) in local time, as stored in Postgres `date` columns. */
export const isoDay = (d: Date) => format(d, 'yyyy-MM-dd')
export const fromIso = (s: string) => new Date(`${s}T00:00:00`)

export const fmtDay = (d: Date) => format(d, 'EEEE d MMMM', { locale: it })
export const fmtShort = (d: Date) => format(d, 'EEE d/M', { locale: it })
export const fmtDate = (d: Date) => format(d, 'dd/MM/yyyy', { locale: it })

export function weekDays(ref: Date): Date[] {
  const start = startOfWeek(ref, { weekStartsOn: 1 })
  return Array.from({ length: 7 }, (_, i) => addDays(start, i))
}
