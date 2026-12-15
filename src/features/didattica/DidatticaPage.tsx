import { useEffect, useState } from 'react'
import { api, type Group, type GroupPost } from '../../data'

export function DidatticaPage() {
  const [groups, setGroups] = useState<Group[] | null>(null)
  const [posts, setPosts] = useState<GroupPost[]>([])

  useEffect(() => {
    api.myGroups().then(setGroups)
    api.groupPosts().then(setPosts)
  }, [])

  return (
    <>
      <h1 className="h1">Didattica</h1>
      {groups?.length === 0 && <p className="text-stone-500">Non sei ancora iscritto/a a un corso.</p>}
      {groups?.map((g) => (
        <section key={g.id} className="card space-y-3">
          <h2 className="h2">{g.nome}</h2>
          {g.link_materiali
            ? <a className="btn-primary w-full" href={g.link_materiali} target="_blank" rel="noreferrer">Apri i materiali del corso</a>
            : <p className="text-sm text-stone-500">Materiali non ancora disponibili.</p>}
          {posts.filter((p) => p.group_id === g.id).map((p) => (
            <p key={p.id} className="rounded-lg border-l-4 border-accent bg-cream p-3 text-sm">📣 {p.testo}</p>
          ))}
        </section>
      ))}
    </>
  )
}
