import { describe, expect, it } from 'vitest'
import { buildPgn, detectNotation, parseMoves, tokenize, toEnglishSan } from './pgn'
import { demoSeed } from '../../data/demoSeed'

describe('tokenize', () => {
  it('ignora intestazioni, numeri, commenti, varianti e risultato', () => {
    expect(tokenize('[Event "x"]\n1. e4 {buona} e5 (1... c5) 2.Nf3 $1 Nc6!? 1-0')).toEqual(['e4', 'e5', 'Nf3', 'Nc6'])
  })
})

describe('notazione italiana', () => {
  it('converte i pezzi', () => {
    expect(toEnglishSan('Cf3', 'it')).toBe('Nf3')
    expect(toEnglishSan('Axc4', 'it')).toBe('Bxc4')
    expect(toEnglishSan('Td1', 'it')).toBe('Rd1')
    expect(toEnglishSan('Dh5+', 'it')).toBe('Qh5+')
    expect(toEnglishSan('Re2', 'it')).toBe('Ke2')
    expect(toEnglishSan('e8D', 'it')).toBe('e8=Q')
    expect(toEnglishSan('0-0-0', 'it')).toBe('O-O-O')
  })
  it('riconosce la notazione automaticamente', () => {
    expect(detectNotation(['e4', 'e5', 'Cf3', 'Cc6', 'Ab5'])).toBe('it')
    expect(detectNotation(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5'])).toBe('en')
  })
  it('legge una partita scritta in italiano', () => {
    const r = parseMoves('1. e4 e5 2. Cf3 Cc6 3. Ab5 a6 4. Axc6 dxc6 5. 0-0 Ag4')
    expect(r.error).toBeNull()
    expect(r.notation).toBe('it')
    expect(r.sans).toEqual(['e4', 'e5', 'Nf3', 'Nc6', 'Bb5', 'a6', 'Bxc6', 'dxc6', 'O-O', 'Bg4'])
  })
})

describe('validazione', () => {
  it('si ferma alla prima mossa illegale e dice quale', () => {
    const r = parseMoves('1. e4 e5 2. Nf3 Nc6 3. Bb5 Ke6 4. Qxf7')
    expect(r.sans).toHaveLength(5)
    expect(r.error?.token).toBe('Ke6')
    expect(r.error?.message).toContain('3…')
  })
  it('la partita demo è legale', () => {
    const game = demoSeed('2026-12-20').games.find((g) => g.pgn)!
    const r = parseMoves(game.pgn!)
    expect(r.error).toBeNull()
    expect(r.sans.at(-1)).toBe('Rd8#')
  })
})

describe('buildPgn', () => {
  it('scrive intestazioni e mosse rileggibili', () => {
    const pgn = buildPgn({ Event: 'Test', White: 'A', Black: 'B', Elo: null }, ['e4', 'e5', 'Nf3'], '*')
    expect(pgn).toContain('[Event "Test"]')
    expect(pgn).not.toContain('Elo')
    expect(pgn).toContain('1. e4 e5 2. Nf3 *')
    expect(parseMoves(pgn).sans).toEqual(['e4', 'e5', 'Nf3'])
  })
})
