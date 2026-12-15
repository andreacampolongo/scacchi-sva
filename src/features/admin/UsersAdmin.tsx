import { useEffect, useState, type FormEvent } from 'react'
import { api, type Group, type UserRow } from '../../data'
import type { Role } from '../../lib/permissions'

const ROLES: Role[] = ['admin', 'associato', 'torneo', 'istruttore']
const report = (e: string | null) => { if (e) alert(e) }

export function UsersAdmin() {
  const [rows, setRows] = useState<UserRow[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)

  const load = async () => {
    const [u, g] = await Promise.all([api.listUsers(), api.listGroups()])
    setRows(u)
    setGroups(g)
  }
  useEffect(() => { load() }, [])

  async function remove(r: UserRow) {
    if (!confirm(`Cancellare definitivamente ${r.nome} ${r.cognome} e tutti i suoi dati? L'operazione non si può annullare.`)) return
    report(await api.deleteUser(r.id))
    load()
  }

  const filtered = rows.filter((r) => `${r.nome} ${r.cognome} ${r.email}`.toLowerCase().includes(q.toLowerCase()))
  const slug = (id: string) => groups.find((g) => g.id === id)?.slug

  return (
    <>
      <InviteForm groups={groups} onDone={load} />
      <input className="input" placeholder="Cerca utente…" value={q} onChange={(e) => setQ(e.target.value)} />
      {filtered.map((r) => (
        <article key={r.id} className="card space-y-2">
          <button className="w-full text-left" onClick={() => setOpen(open === r.id ? null : r.id)}>
            <div className="font-semibold">{r.nome} {r.cognome}</div>
            <div className="text-xs text-stone-500">{r.email}</div>
            <div className="mt-1 flex flex-wrap gap-1">
              {r.roles.map((x) => <span key={x} className="chip">{x}</span>)}
              {r.groupIds.map((g) => <span key={g} className="chip bg-brand text-accent">corso:{slug(g)}</span>)}
            </div>
          </button>
          {open === r.id && (
            <div className="space-y-3 border-t pt-3">
              <div className="flex flex-wrap gap-2">
                {ROLES.map((role) => {
                  const on = r.roles.includes(role)
                  return <button key={role} className={on ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={async () => { report(await api.setRole(r.id, role, !on)); load() }}>{role}</button>
                })}
              </div>
              <div className="flex flex-wrap gap-2">
                {groups.map((g) => {
                  const on = r.groupIds.includes(g.id)
                  return <button key={g.id} className={on ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'} onClick={async () => { report(await api.setGroupMember(r.id, g.id, !on)); load() }}>corso:{g.slug}</button>
                })}
              </div>
              <button className="btn-danger w-full" onClick={() => remove(r)}>Cancella utente e dati</button>
            </div>
          )}
        </article>
      ))}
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
    const error = await api.inviteUser({ email, nome, cognome, roles, groupIds, redirectTo: window.location.href.split('#')[0] })
    setMsg(error ?? `Invito inviato a ${email}.`)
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
