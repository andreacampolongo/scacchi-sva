import { useEffect, useState } from 'react'
import { Chessboard } from 'react-chessboard'
import { moveLabel } from '../../lib/chess/pgn'
import { IconFirst, IconFlip, IconLast, IconNext, IconPrev } from '../../components/Icons'

/** Read-only board with move navigation. `errorPly` marks where an illegal move was found. */
export function BoardViewer({ fens, sans, errorToken, startAtEnd = true, blackBottom = false }: { fens: string[]; sans: string[]; errorToken?: string; startAtEnd?: boolean; blackBottom?: boolean }) {
  const [ply, setPly] = useState(startAtEnd ? sans.length : 0)
  const [flip, setFlip] = useState(blackBottom)
  useEffect(() => setPly(startAtEnd ? sans.length : 0), [sans.length, startAtEnd])
  const go = (p: number) => setPly(Math.max(0, Math.min(sans.length, p)))

  return (
    <div className="space-y-2">
      <div className="mx-auto w-full max-w-[min(100%,28rem)]">
        <Chessboard options={{
          id: 'viewer', position: fens[ply], boardOrientation: flip ? 'black' : 'white', allowDragging: false, showAnimations: true,
          lightSquareStyle: { backgroundColor: '#f3e8d4' }, darkSquareStyle: { backgroundColor: '#b88d55' },
          boardStyle: { borderRadius: 8, overflow: 'hidden', boxShadow: '0 0 0 3px #2c2e35' },
        }} />
      </div>
      <div className="grid grid-cols-5 gap-1">
        <button className="btn-secondary" onClick={() => go(0)} aria-label="Inizio"><IconFirst /></button>
        <button className="btn-secondary" onClick={() => go(ply - 1)} aria-label="Indietro"><IconPrev /></button>
        <button className="btn-secondary" onClick={() => go(ply + 1)} aria-label="Avanti"><IconNext /></button>
        <button className="btn-secondary" onClick={() => go(sans.length)} aria-label="Fine"><IconLast /></button>
        <button className="btn-secondary" onClick={() => setFlip(!flip)} aria-label="Ruota scacchiera"><IconFlip /></button>
      </div>
      <div className="flex flex-wrap gap-x-1 gap-y-1 text-sm">
        {sans.map((s, i) => (
          <button key={i} onClick={() => go(i + 1)} className={`rounded px-1 ${ply === i + 1 ? 'bg-brand text-white' : ''}`}>
            {i % 2 === 0 && <span className="text-stone-400">{moveLabel(i)} </span>}{s}
          </button>
        ))}
        {errorToken && <span className="rounded bg-red-100 px-1 font-semibold text-red-700">{moveLabel(sans.length)} {errorToken} ✗</span>}
      </div>
    </div>
  )
}
