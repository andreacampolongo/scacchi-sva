import { useEffect, useState, type FormEvent } from 'react'
import { api, type Group, type UserRow } from '../../data'
import { isApproved } from '../../data/types'

/** Tag = short lowercase name, e.g. "daniele". */
const toTag = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const report = (e: string | null) => { if (e) alert(e) }

/**
 * Instructor tags: a tag (e.g. "daniele") links an instructor and their folder on the club Drive.
 * Users with the tag see that folder and the instructor's notices in Didattica (enforced by RLS).
 */
export function GroupsAdmin() {
  const [groups, setGroups] = useState<Group[]>([])
  const [people, setPeople] = useState<UserRow[]>([])
  const [tag, setTag] = useState('')
  const [nome, setNome] = useState('')

  const load = async () => {
    const [g, p] = await Promise.all([api.listGroups(), api.listUsers()])
    setGroups(g)
    setPeople(p.filter(isApproved))
  }
  useEffect(() => { load() }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    const t = toTag(tag)
    if (!t) return
    report(await api.createGroup(nome.trim() || `Didattica di ${tag.trim()}`, t))
    setTag(''); setNome('')
    load()
  }

  return (
    <>
      <p className="text-sm text-stone-600">
        Ogni tag collega un istruttore alla sua cartella sul Drive dell'associazione. Chi ha il tag (lo assegni in <b>Utenti e permessi</b>) vede in Didattica quella cartella e gli avvisi dell'istruttore.
      </p>
      <form onSubmit={create} className="card space-y-2">
        <h2 className="h2">Nuovo tag</h2>
        <input className="input" placeholder="Tag, es. daniele" required value={tag} onChange={(e) => setTag(e.target.value)} />
        {tag && <p className="text-xs text-stone-500">Il tag sarà: <b>{toTag(tag)}</b></p>}
        <input className="input" placeholder="Titolo in Didattica, es. Didattica di Daniele Pirozzini" value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className="btn-primary w-full">Crea tag</button>
      </form>
      <p className="rounded-lg border-l-4 border-accent bg-sand/50 p-3 text-xs">
        Su Drive condividi la cartella solo con le email degli iscritti al tag: chi possiede un link "chiunque abbia il link" può aprirla anche senza essere iscritto.
      </p>
      {groups.map((g) => {
        const members = people.filter((p) => p.groupIds.includes(g.id))
        return (
          <article key={g.id} className="card space-y-2">
            <h2 className="h2 flex items-center gap-2"><span className="chip bg-brand text-accent">tag {g.slug}</span>{g.nome}</h2>
            <label className="label" htmlFor={`ist-${g.id}`}>Istruttore</label>
            <select id={`ist-${g.id}`} className="input" value={g.instructorIds[0] ?? ''} onChange={async (e) => { report(await api.setInstructor(g.id, e.target.value || null)); load() }}>
              <option value="">— nessuno —</option>
              {people.map((p) => <option key={p.id} value={p.id}>{p.nome} {p.cognome}</option>)}
            </select>
            <label className="label" htmlFor={`drive-${g.id}`}>Cartella sul Drive dell'associazione</label>
            <input id={`drive-${g.id}`} className="input" defaultValue={g.link_materiali ?? ''} placeholder="https://drive.google.com/drive/folders/…"
              onBlur={async (e) => { if ((e.target.value || null) !== g.link_materiali) { report(await api.updateGroupLink(g.id, e.target.value.trim() || null)); load() } }} />
            <p className="text-xs text-stone-500">
              {members.length ? `Con questo tag (${members.length}): ${members.map((m) => `${m.nome} ${m.cognome}`).join(', ')}` : 'Nessun utente ha ancora questo tag.'}
            </p>
          </article>
        )
      })}
    </>
  )
}
