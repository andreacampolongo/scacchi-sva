import { addDays, getISODay } from 'date-fns'

/** ISO weekdays (1 = Monday ... 7 = Sunday). The club is open on Friday and Saturday. */
export const DEFAULT_OPEN_DAYS = [5, 6]
export const WEEKDAY_NAMES = ['lunedì', 'martedì', 'mercoledì', 'giovedì', 'venerdì', 'sabato', 'domenica']

export const isOpenDay = (d: Date, days: number[]) => days.includes(getISODay(d))

/** The next `n` opening days starting from `from` (included). */
export function nextOpenDays(from: Date, days: number[], n: number): Date[] {
  const out: Date[] = []
  for (let i = 0; out.length < n && i < 7 * n + 7; i++) {
    const d = addDays(from, i)
    if (isOpenDay(d, days)) out.push(d)
  }
  return out
}

export const openDaysLabel = (days: number[]) =>
  [...days].sort().map((d) => WEEKDAY_NAMES[d - 1]).join(' e ').replace(/ e (?=.* e )/g, ', ')
