import { useEffect, useState, type FormEvent } from 'react'
import { supabase } from '../../lib/supabase'
import type { Role } from '../../lib/permissions'

const ROLES: Role[] = ['admin', 'associato', 'torneo', 'istruttore']

interface Row {
  id: string; nome: string; cognome: string; email: string | null
  user_roles: { role: Role }[]
  group_members: { group_id: string }[]
}
interface Group { id: string; slug: string; nome: string }

export function UsersAdmin() {
  const [rows, setRows] = useState<Row[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const load = async () => {
    const [u, g] = await Promise.all([
      supabase.from('profiles').select('id,nome,cognome,email,user_roles(role),group_members(group_id)').order('cognome'),
      supabase.from('course_groups').select('id,slug,nome').order('nome'),
    ])
    setRows((u.data as unknown as Row[]) ?? [])
    setGroups(g.data ?? [])
  }
  useEffect(() => { load() }, [])

  async function toggleRole(uid: string, role: Role, on: boolean) {
    if (on) await supabase.from('user_roles').delete().match({ user_id: uid, role })
    else await supabase.from('user_roles').insert({ user_id: uid, role })
    load()
  }
  async function toggleGroup(uid: string, gid: string, on: boolean) {
    if (on) await supabase.from('group_members').delete().match({ user_id: uid, group_id: gid })
    else await supabase.from('group_members').insert({ user_id: uid, group_id: gid })
    load()
  }
  async function remove(r: Row) {
    if (!confirm(`Cancellare definitivamente ${r.nome} ${r.cognome} e tutti i suoi dati? L'operazione non si può annullare.`)) return
    const { error } = await supabase.functions.invoke('delete-user', { body: { user_id: r.id } })
    if (error) alert('Errore nella cancellazione')
    load()
  }

  const filtered = rows.filter((r) => `${r.nome} ${r.cognome} ${r.email}`.toLowerCase().includes(q.toLowerCase()))
  const gName = (id: string) => groups.find((g) => g.id === id)?.slug

  return (
    <>
      <InviteForm groups={groups} onDone={load} />
      <input className="input" placeholder="Cerca utente…" value={q} onChange={(e) => setQ(e.target.value)} />
      {filtered.map((r) => {
        const roles = r.user_roles.map((x) => x.role)
        const gids = r.group_members.map((x) => x.group_id)
        return (
          <article key={r.id} className="card space-y-2">
            <button className="w-full text-left" onClick={() => setOpen(open === r.id ? null : r.id)}>
              <div className="font-semibold">{r.nome} {r.cognome}</div>
              <div className="text-xs text-slate-500">{r.email}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {roles.map((x) => <span key={x} className="chip">{x}</span>)}
                {gids.map((g) => <span key={g} className="chip bg-amber-100">corso:{gName(g)}</span>)}
              </div>
            </button>
            {open === r.id && (
              <div className="space-y-3 border-t pt-3">
                <div className="flex flex-wrap gap-2">
                  {ROLES.map((role) => {
                    const on = roles.includes(role)
                    return <button key={role} className={on ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={() => toggleRole(r.id, role, on)}>{role}</button>
                  })}
                </div>
                <div className="flex flex-wrap gap-2">
                  {groups.map((g) => {
                    const on = gids.includes(g.id)
                    return <button key={g.id} className={on ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={() => toggleGroup(r.id, g.id, on)}>corso:{g.slug}</button>
                  })}
                </div>
                <button className="btn-danger w-full" onClick={() => remove(r)}>Cancella utente e dati</button>
              </div>
            )}
          </article>
        )
      })}
    </>
  )
}

function InviteForm({ groups, onDone }: { groups: Group[]; onDone: () => void }) {
  const [email, setEmail] = useState('')
  const [nome, setNome] = useState('')
  const [cognome, setCognome] = useState('')
  const [roles, setRoles] = useState<Role[]>(['associato'])
  const [groupIds, setGroupIds] = useState<string[]>([])
  const [msg, setMsg] = useState<string | null>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.functions.invoke('invite-user', {
      body: { email, nome, cognome, roles, group_ids: groupIds, redirect_to: window.location.href.split('#')[0] },
    })
    setMsg(error ? 'Invito non riuscito.' : `Invito inviato a ${email}.`)
    if (!error) { setEmail(''); setNome(''); setCognome(''); onDone() }
  }
  const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

  return (
    <details className="card">
      <summary className="h2 cursor-pointer">+ Invita un nuovo utente</summary>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <input className="input" placeholder="Nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <input className="input" placeholder="Cognome" required value={cognome} onChange={(e) => setCognome(e.target.value)} />
        <input className="input" type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <div className="flex flex-wrap gap-2">
          {ROLES.map((r) => (
            <button type="button" key={r} className={roles.includes(r) ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={() => setRoles(tog(roles, r))}>{r}</button>
          ))}
          {groups.map((g) => (
            <button type="button" key={g.id} className={groupIds.includes(g.id) ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={() => setGroupIds(tog(groupIds, g.id))}>corso:{g.slug}</button>
          ))}
        </div>
        <button className="btn-primary w-full">Invia invito</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </details>
  )
}
