import { describe, expect, it } from 'vitest'
import { visibleGroups, visibleSections, type Access } from './permissions'

const groups = ['daniele-pirozzini', 'mario-rossi']

describe('caso di test Andrea Campolongo', () => {
  const andrea: Access = { roles: ['associato', 'torneo'], memberOf: ['daniele-pirozzini'], teaches: [] }

  it('vede Presenze, Didattica e Tornei ma non Admin', () => {
    expect(visibleSections(andrea)).toEqual(['home', 'presenze', 'didattica', 'tornei', 'database'])
  })
  it('in Didattica vede solo il corso di Daniele Pirozzini', () => {
    expect(visibleGroups(andrea, groups)).toEqual(['daniele-pirozzini'])
  })
})

describe('altri profili', () => {
  it('solo torneo vede solo Tornei', () => {
    expect(visibleSections({ roles: ['torneo'], memberOf: [], teaches: [] })).toEqual(['home', 'tornei'])
    expect(visibleSections({ roles: ['istruttore'], memberOf: [], teaches: ['dayamy'] })).not.toContain('database')
  })
  it('istruttore vede presenze e didattica del proprio gruppo', () => {
    const d: Access = { roles: ['istruttore'], memberOf: [], teaches: ['daniele-pirozzini'] }
    expect(visibleSections(d)).toContain('presenze')
    expect(visibleGroups(d, groups)).toEqual(['daniele-pirozzini'])
  })
  it('admin vede tutto', () => {
    const a: Access = { roles: ['admin'], memberOf: [], teaches: [] }
    expect(visibleSections(a)).toContain('admin')
    expect(visibleGroups(a, groups)).toEqual(groups)
  })
})
