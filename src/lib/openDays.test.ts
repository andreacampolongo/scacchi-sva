import { describe, expect, it } from 'vitest'
import { isoDay } from './dates'
import { DEFAULT_OPEN_DAYS, isOpenDay, nextOpenDays, openDaysLabel } from './openDays'

describe('giorni di apertura', () => {
  it('venerdì e sabato aperto, martedì chiuso', () => {
    expect(isOpenDay(new Date('2026-12-18T12:00'), DEFAULT_OPEN_DAYS)).toBe(true)
    expect(isOpenDay(new Date('2026-12-19T12:00'), DEFAULT_OPEN_DAYS)).toBe(true)
    expect(isOpenDay(new Date('2026-12-15T12:00'), DEFAULT_OPEN_DAYS)).toBe(false)
  })
  it('da martedì i prossimi due giorni sono venerdì e sabato', () => {
    expect(nextOpenDays(new Date('2026-12-15T12:00'), DEFAULT_OPEN_DAYS, 2).map(isoDay)).toEqual(['2026-12-18', '2026-12-19'])
  })
  it('di sabato il giorno stesso è incluso', () => {
    expect(nextOpenDays(new Date('2026-12-19T12:00'), DEFAULT_OPEN_DAYS, 2).map(isoDay)).toEqual(['2026-12-19', '2026-12-25'])
  })
  it('etichetta leggibile', () => {
    expect(openDaysLabel([6, 5])).toBe('venerdì e sabato')
    expect(openDaysLabel([1, 3, 5])).toBe('lunedì, mercoledì e venerdì')
  })
})
