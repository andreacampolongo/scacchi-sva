// Demo stand-in for the instructors' Drive folders (the real ones are read by the "drive"
// Edge Function with the club's service account). Names are examples, not the real files.
import type { DriveItem } from './types'

interface Node { name: string; mime?: string; size?: number; children?: Node[] }
const PDF = 'application/pdf', PGN = 'application/x-chess-pgn', DOC = 'application/vnd.google-apps.document'

const COMMON: Node[] = [
  { name: '01 - Aperture', children: [
    { name: 'Partita italiana.pdf', mime: PDF, size: 845_000 },
    { name: 'Difesa siciliana - schemi.pdf', mime: PDF, size: 1_240_000 },
    { name: 'Repertorio col bianco.pgn', mime: PGN, size: 48_000 },
  ] },
  { name: '02 - Tattica', children: [
    { name: 'Inchiodatura e infilata.pdf', mime: PDF, size: 610_000 },
    { name: 'Esercizi', children: [
      { name: 'Scheda 1 - matti in due.pdf', mime: PDF, size: 220_000 },
      { name: 'Scheda 2 - doppi attacchi.pdf', mime: PDF, size: 240_000 },
    ] },
  ] },
  { name: '03 - Finali', children: [
    { name: 'Finali di torre.pdf', mime: PDF, size: 930_000 },
    { name: 'Opposizione e case critiche', mime: DOC },
  ] },
  { name: 'Calendario lezioni', mime: DOC },
]

const TREES: Record<string, Node[]> = { dayamy: COMMON, nico: COMMON.slice(1), alastra: [COMMON[0], COMMON[2]] }

/** Ids are "<slug>:<path>", so a folder id says where it is. */
export function demoDriveList(slug: string, folderId?: string): DriveItem[] | null {
  let nodes = TREES[slug] ?? []
  const path = folderId ? folderId.split(':').slice(1).join(':').split('/').filter(Boolean) : []
  for (const part of path) {
    const next = nodes.find((n) => n.name === part && n.children)
    if (!next) return null
    nodes = next.children!
  }
  return nodes.map((n) => ({
    id: `${slug}:${[...path, n.name].join('/')}`,
    name: n.name,
    mimeType: n.children ? 'application/vnd.google-apps.folder' : n.mime!,
    isFolder: !!n.children,
    size: n.size ?? null,
    modifiedTime: '2026-12-01T10:00:00Z',
  }))
}
