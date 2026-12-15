import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'

interface Group { id: string; slug: string; nome: string; link_materiali: string | null; group_instructors: { user_id: string }[] }
interface Person { id: string; nome: string; cognome: string }

const slugify = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

export function GroupsAdmin() {
  const [groups, setGroups] = useState<Group[]>([])
  const [people, setPeople] = useState<Person[]>([])
  const [nome, setNome] = useState('')

  const load = async () => {
    const [g, p] = await Promise.all([
      supabase.from('course_groups').select('id,slug,nome,link_materiali,group_instructors(user_id)').order('nome'),
      supabase.from('profiles').select('id,nome,cognome').order('cognome'),
    ])
    setGroups((g.data as unknown as Group[]) ?? [])
    setPeople(p.data ?? [])
  }
  useEffect(() => { load() }, [])

  async function create(e: FormEvent) {
    e.preventDefault()
    await supabase.from('course_groups').insert({ nome, slug: slugify(nome) })
    setNome('')
    load()
  }
  async function saveLink(id: string, link: string) {
    await supabase.from('course_groups').update({ link_materiali: link || null }).eq('id', id)
    load()
  }
  async function setInstructor(gid: string, uid: string) {
    await supabase.from('group_instructors').delete().eq('group_id', gid)
    if (uid) await supabase.from('group_instructors').insert({ group_id: gid, user_id: uid })
    load()
  }

  return (
    <>
      <form onSubmit={create} className="card flex gap-2">
        <input className="input" placeholder="Nuovo corso, es. Daniele Pirozzini" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className="btn-primary">Crea</button>
      </form>
      <p className="rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
        Attenzione: chi possiede il link di una cartella OneDrive condivisa può aprirla, anche se non è iscritto al corso.
      </p>
      {groups.map((g) => (
        <article key={g.id} className="card space-y-2">
          <h2 className="h2">{g.nome} <span className="chip">corso:{g.slug}</span></h2>
          <label className="label">Istruttore</label>
          <select className="input" value={g.group_instructors[0]?.user_id ?? ''} onChange={(e) => setInstructor(g.id, e.target.value)}>
            <option value="">— nessuno —</option>
            {people.map((p) => <option key={p.id} value={p.id}>{p.nome} {p.cognome}</option>)}
          </select>
          <label className="label">Link materiali (OneDrive)</label>
          <input className="input" defaultValue={g.link_materiali ?? ''} onBlur={(e) => saveLink(g.id, e.target.value)} placeholder="https://1drv.ms/…" />
        </article>
      ))}
    </>
  )
}
