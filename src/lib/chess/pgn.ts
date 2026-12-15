import { Chess } from 'chess.js'

export type Notation = 'auto' | 'en' | 'it'

export interface ParseResult {
  /** legal moves in English SAN, up to the first error */
  sans: string[]
  /** FEN after each ply; fens[0] is the start position */
  fens: string[]
  error: null | { ply: number; token: string; message: string }
  notation: 'en' | 'it'
}

// Italian piece letters: R=Re(K) D=Donna(Q) T=Torre(R) A=Alfiere(B) C=Cavallo(N)
const IT_TO_EN: Record<string, string> = { R: 'K', D: 'Q', T: 'R', A: 'B', C: 'N' }

/** Splits PGN/movetext into move tokens: drops headers, comments, variations, move numbers, NAGs and results. */
export function tokenize(text: string): string[] {
  const body = text
    .replace(/^\s*\[[^\]]*\]\s*$/gm, ' ') // headers
    .replace(/\{[^}]*\}/g, ' ') // comments
    .replace(/;[^\n]*/g, ' ')
  let noVariations = ''
  let depth = 0
  for (const ch of body) {
    if (ch === '(') depth++
    else if (ch === ')') depth = Math.max(0, depth - 1)
    else if (depth === 0) noVariations += ch
  }
  return noVariations
    .replace(/\d+\s*\.(\.\.)?/g, ' ') // "12." and "12..."
    .split(/\s+/)
    .map((t) => t.replace(/[!?]+$/, '').replace(/e\.?p\.?$/i, '').trim())
    .filter((t) => t && !/^\$\d+$/.test(t) && !['1-0', '0-1', '1/2-1/2', '½-½', '*'].includes(t))
}

export function detectNotation(tokens: string[]): 'en' | 'it' {
  const it = tokens.filter((t) => /^[DTAC]/.test(t) || /=?[DTAC][+#]?$/.test(t)).length
  const en = tokens.filter((t) => /^[NBQK]/.test(t) || /=?[NBQ][+#]?$/.test(t)).length
  return it > en ? 'it' : 'en'
}

/** Converts one token to English SAN (castling with zeros, Italian piece letters, promotion without "="). */
export function toEnglishSan(token: string, notation: 'en' | 'it'): string {
  let t = token.replace(/^0-0-0/, 'O-O-O').replace(/^0-0/, 'O-O').replace(/:/g, 'x')
  if (notation === 'it') {
    t = t.replace(/^[RDTAC]/, (c) => IT_TO_EN[c])
    t = t.replace(/=?([DTAC])([+#]?)$/, (_m, p: string, s: string) => `=${IT_TO_EN[p]}${s}`)
  }
  t = t.replace(/^([a-h][18])([NBRQ])([+#]?)$/, '$1=$2$3') // e8Q -> e8=Q
  return t
}

export function parseMoves(text: string, notation: Notation = 'auto'): ParseResult {
  const tokens = tokenize(text)
  const n = notation === 'auto' ? detectNotation(tokens) : notation
  const chess = new Chess()
  const res: ParseResult = { sans: [], fens: [chess.fen()], error: null, notation: n }
  for (let i = 0; i < tokens.length; i++) {
    const san = toEnglishSan(tokens[i], n)
    try {
      const mv = chess.move(san)
      res.sans.push(mv.san)
      res.fens.push(chess.fen())
    } catch {
      res.error = { ply: i, token: tokens[i], message: `${moveLabel(i)} "${tokens[i]}" non è una mossa legale` }
      break
    }
  }
  return res
}

/** "12." for white's ply, "12…" for black's (ply is 0-based). */
export const moveLabel = (ply: number) => `${Math.floor(ply / 2) + 1}${ply % 2 === 0 ? '.' : '…'}`

export type Headers = Record<string, string | number | null | undefined>

export function buildPgn(headers: Headers, sans: string[], result: string): string {
  const head = Object.entries({ ...headers, Result: result })
    .filter(([, v]) => v !== null && v !== undefined && v !== '')
    .map(([k, v]) => `[${k} "${String(v).replace(/"/g, "'")}"]`)
    .join('\n')
  const parts: string[] = []
  sans.forEach((s, i) => parts.push(i % 2 === 0 ? `${i / 2 + 1}. ${s}` : s))
  parts.push(result)
  // wrap movetext at ~80 chars
  const lines: string[] = []
  let line = ''
  for (const p of parts) {
    if ((line + ' ' + p).trim().length > 80) { lines.push(line.trim()); line = '' }
    line += ' ' + p
  }
  if (line.trim()) lines.push(line.trim())
  return `${head}\n\n${lines.join('\n')}\n`
}
