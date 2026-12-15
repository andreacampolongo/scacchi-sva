import { useEffect, useState, type FormEvent } from 'react'
import { api, type Group, type UserRow } from '../../data'

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')
const report = (e: string | null) => { if (e) alert(e) }

export function GroupsAdmin() {
  const [groups, setGroups] = useState<Group[]>([])
  const [people, setPeople] = useState<UserRow[]>([])
  const [nome, setNome] = useState('')

  const load = async () => {
    const [g, p] = await Promise.all([api.listGroups(), api.listUsers()])
    setGroups(g)
    setPeople(p)
  }
  useEffect(() => { load() }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    report(await api.createGroup(nome, slugify(nome)))
    setNome('')
    load()
  }

  return (
    <>
      <form onSubmit={create} className="card flex gap-2">
        <input className="input" placeholder="Nuovo corso, es. Daniele Pirozzini" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className="btn-primary">Crea</button>
      </form>
      <p className="rounded-lg border-l-4 border-accent bg-sand/50 p-3 text-xs">
        Attenzione: chi possiede il link di una cartella OneDrive condivisa può aprirla, anche se non è iscritto al corso.
      </p>
      {groups.map((g) => (
        <article key={g.id} className="card space-y-2">
          <h2 className="h2">{g.nome} <span className="chip">corso:{g.slug}</span></h2>
          <label className="label">Istruttore</label>
          <select className="input" value={g.instructorIds[0] ?? ''} onChange={async (e) => { report(await api.setInstructor(g.id, e.target.value || null)); load() }}>
            <option value="">— nessuno —</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.nome} {p.cognome}</option>)}
          </select>
          <label className="label">Link materiali (OneDrive)</label>
          <input className="input" defaultValue={g.link_materiali ?? ''} placeholder="https://1drv.ms/…"
            onBlur={async (e) => { report(await api.updateGroupLink(g.id, e.target.value || null)); load() }} />
        </article>
      ))}
    </>
  )
}
