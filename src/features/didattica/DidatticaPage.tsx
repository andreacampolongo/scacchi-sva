import { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabase'

interface Group { id: string; slug: string; nome: string; link_materiali: string | null }
interface Post { id: string; group_id: string; testo: string; created_at: string }

export function DidatticaPage() {
  const [groups, setGroups] = useState<Group[]>([])
  const [posts, setPosts] = useState<Post[]>([])

  useEffect(() => {
    // RLS returns only the groups the user belongs to / teaches (all of them for admins).
    supabase.from('course_groups').select('id,slug,nome,link_materiali').eq('attivo', true).order('nome')
      .then(({ data }) => setGroups(data ?? []))
    supabase.from('group_posts').select('id,group_id,testo,created_at').order('created_at', { ascending: false }).limit(20)
      .then(({ data }) => setPosts(data ?? []))
  }, [])

  return (
    <>
      <h1 className="h1">Didattica</h1>
      {groups.length === 0 && <p className="text-slate-500">Non sei ancora iscritto/a a un corso.</p>}
      {groups.map((g) => (
        <section key={g.id} className="card space-y-3">
          <h2 className="h2">{g.nome}</h2>
          {g.link_materiali
            ? <a className="btn-primary w-full" href={g.link_materiali} target="_blank" rel="noreferrer">Apri i materiali del corso</a>
            : <p className="text-sm text-slate-500">Materiali non ancora disponibili.</p>}
          {posts.filter((p) => p.group_id === g.id).map((p) => (
            <p key={p.id} className="rounded-lg bg-amber-50 p-3 text-sm">{p.testo}</p>
          ))}
        </section>
      ))}
    </>
  )
}
