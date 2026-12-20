import { useEffect, useState } from 'react'
import { Link, Route, Routes, useLocation, useNavigate, useParams, useSearchParams } from 'react-router'
import { api, type DriveItem, type Group, type GroupPost } from '../../data'
import { IconBook, IconBoard, IconFile, IconFolder } from '../../components/Icons'

export function DidatticaPage() {
  return (
    <Routes>
      <Route index element={<Groups />} />
      <Route path=":groupId" element={<Explorer />} />
    </Routes>
  )
}

function Groups() {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [posts, setPosts] = useState<GroupPost[]>([])
  useEffect(() => {
    api.myGroups().then(setGroups)
    api.groupPosts().then(setPosts)
  }, [])

  return (
    <>
      <h1 className="h1">Didattica</h1>
      {groups === null && <p className="text-stone-500">Caricamento…</p>}
      {groups?.length === 0 && <p className="text-stone-500">Non hai ancora un tag istruttore: chiedi a un organizzatore di assegnartelo.</p>}
      {groups?.map((g) => (
        <section key={g.id} className="card space-y-3">
          <h2 className="h2 flex items-center gap-2"><span className="text-gold-dark"><IconBook /></span>{g.nome}</h2>
          {g.link_materiali
            ? <Link className="btn-primary w-full" to={g.id}>Apri i materiali</Link>
            : <p className="text-sm text-stone-500">Materiali non ancora disponibili.</p>}
          {posts.filter((p) => p.group_id === g.id).map((p) => (
            <p key={p.id} className="rounded-lg border-l-4 border-accent bg-cream p-3 text-sm">{p.testo}</p>
          ))}
        </section>
      ))}
    </>
  )
}

type Crumb = { id: string; name: string }

const fmtSize = (n: number | null) => (n == null ? '' : n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`)
function kind(i: DriveItem) {
  if (i.isFolder) return 'Cartella'
  if (i.mimeType === 'application/pdf') return 'PDF'
  if (i.mimeType.includes('chess-pgn') || i.name.toLowerCase().endsWith('.pgn')) return 'PGN'
  if (i.mimeType.startsWith('application/vnd.google-apps.')) return 'Documento Google'
  if (i.mimeType.startsWith('image/')) return 'Immagine'
  if (i.mimeType.startsWith('video/')) return 'Video'
  return 'File'
}

/** Browses an instructor's Drive folder through the server: no Google sign-in for students. */
function Explorer() {
  const { groupId = '' } = useParams()
  const [params] = useSearchParams()
  const nav = useNavigate()
  const location = useLocation()
  const trail = ((location.state as { trail?: Crumb[] } | null)?.trail ?? []) as Crumb[]
  const folderId = params.get('cartella') ?? undefined
  const [group, setGroup] = useState<Group | null>(null)
  const [items, setItems] = useState<DriveItem[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [opening, setOpening] = useState<string | null>(null)

  useEffect(() => { api.myGroups().then((gs) => setGroup(gs.find((g) => g.id === groupId) ?? null)) }, [groupId])
  useEffect(() => {
    let alive = true
    setItems(null)
    setError(null)
    api.listDrive(groupId, folderId).then((r) => { if (alive) { setItems(r.items); setError(r.error) } })
    return () => { alive = false }
  }, [groupId, folderId])

  const openFolder = (i: DriveItem) => nav(`?cartella=${encodeURIComponent(i.id)}`, { state: { trail: [...trail, { id: i.id, name: i.name }] } })
  const goTo = (n: number) => {
    const t = trail.slice(0, n)
    nav(n === 0 ? '.' : `?cartella=${encodeURIComponent(t[n - 1].id)}`, { state: { trail: t } })
  }
  async function openFile(i: DriveItem) {
    setOpening(i.id)
    const e = await api.openDriveFile(groupId, i)
    setOpening(null)
    if (e) alert(e)
  }

  return (
    <div className="space-y-4">
      <Link to="/didattica" className="link text-sm">‹ Didattica</Link>
      <h1 className="h1">{group?.nome ?? 'Materiali'}</h1>

      <nav aria-label="Percorso" className="flex flex-wrap items-center gap-1 text-sm">
        <button onClick={() => goTo(0)} className={`rounded-lg px-2 py-1 font-semibold ${trail.length ? 'text-gold-dark underline' : 'bg-brand text-white'}`}>Cartella principale</button>
        {trail.map((c, n) => (
          <span key={c.id} className="flex items-center gap-1">
            <span className="text-stone-400">›</span>
            <button onClick={() => goTo(n + 1)} className={`rounded-lg px-2 py-1 font-semibold ${n === trail.length - 1 ? 'bg-brand text-white' : 'text-gold-dark underline'}`}>{c.name}</button>
          </span>
        ))}
      </nav>

      {error && <p className="card border-l-4 border-red-500 text-sm text-red-700">{error}</p>}
      {!error && items === null && <p className="text-stone-500">Caricamento…</p>}
      {items && !error && (
        <ul className="card divide-y divide-stone-100 p-0">
          {items.map((i) => (
            <li key={i.id}>
              <button onClick={() => (i.isFolder ? openFolder(i) : openFile(i))} disabled={opening === i.id}
                className="flex w-full items-center gap-3 p-3 text-left hover:bg-cream disabled:opacity-60">
                <span className={i.isFolder ? 'text-accent' : 'text-brand-light'}>{i.isFolder ? <IconFolder /> : kind(i) === 'PGN' ? <IconBoard /> : <IconFile />}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{i.name}</span>
                  <span className="block text-xs text-stone-500">{[kind(i), fmtSize(i.size), opening === i.id ? 'apertura…' : null].filter(Boolean).join(' · ')}</span>
                </span>
                {i.isFolder && <span className="text-stone-400">›</span>}
              </button>
            </li>
          ))}
          {items.length === 0 && <li className="p-3 text-sm text-stone-500">Cartella vuota.</li>}
        </ul>
      )}
    </div>
  )
}
