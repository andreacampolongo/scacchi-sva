import { describe, expect, it } from 'vitest'
import type { PgnGame } from '../../data/types'
import { matchGames, outcomeFor, readPgnFile, splitPgn } from './pgnDb'

const FILE = `[Event "Sociale 2025"]
[Site "Tivoli"]
[Date "2025.03.07"]
[Round "1"]
[White "Rossi, Mario"]
[Black "Verdi, Luca"]
[Result "1-0"]
[WhiteElo "1850"]
[BlackElo "?"]
[ECO "C50"]

1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 {Giuoco piano} 4. c3 Nf6 1-0

[Event "Sociale 2025"]
[White "Verdi, Luca"]
[Black "Bianchi, Giulia"]
[Result "1/2-1/2"]

1. d4 d5 2. c4 e6 (2... c6) 3. Nc3 Nf6 1/2-1/2

[Event "Errore"]
[White "Neri, Sara"]
[Black "Gialli, Marco"]
[Result "*"]

1. e4 e5 2. Ke3 *

[Event "Senza nomi"]
[Result "*"]

1. e4 *
`

describe('lettura di un file PGN con più partite', () => {
  it('divide le partite', () => expect(splitPgn(FILE)).toHaveLength(4))

  it('legge intestazioni e mosse, scarta le partite non valide', () => {
    const r = readPgnFile(FILE, 'sociale.pgn')
    expect(r.games.map((g) => [g.bianco, g.nero, g.risultato])).toEqual([['Rossi, Mario', 'Verdi, Luca', '1-0'], ['Verdi, Luca', 'Bianchi, Giulia', '1/2-1/2']])
    expect(r.games[0]).toMatchObject({ data: '2025.03.07', eco: 'C50', elo_bianco: 1850, elo_nero: null, fonte: 'sociale.pgn' })
    expect(r.skipped.map((s) => s.index)).toEqual([3, 4])
  })
})

describe('ricerca per cognome', () => {
  const games = readPgnFile(FILE, null).games.map((g, i) => ({ ...g, id: String(i) })) as PgnGame[]
  it("trova l'avversario col colore che giocherà", () => {
    expect(matchGames(games, 'verdi', 'nero').map((g) => g.id)).toEqual(['0'])
    expect(matchGames(games, 'Verdi', 'bianco').map((g) => g.id)).toEqual(['1'])
    expect(matchGames(games, 'verdi', null)).toHaveLength(2)
  })
  it('ignora maiuscole e accenti, non trova nomi che contengono il cognome a metà', () => {
    expect(matchGames(games, 'BIÀNCHI', null)).toHaveLength(1)
    expect(matchGames(games, 'ssi', null)).toHaveLength(0)
  })
  it('risultato dal punto di vista del giocatore cercato', () => {
    expect(outcomeFor({ risultato: '1-0' }, false)).toBe('S')
    expect(outcomeFor({ risultato: '0-1' }, false)).toBe('V')
    expect(outcomeFor({ risultato: '1/2-1/2' }, true)).toBe('P')
  })
})
