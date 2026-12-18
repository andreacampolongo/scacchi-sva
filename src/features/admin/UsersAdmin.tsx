import { useEffect, useState, type FormEvent } from 'react'
import { api, type Group, type UserRow } from '../../data'
import { isApproved } from '../../data/types'
import type { Role } from '../../lib/permissions'
import { fmtDate } from '../../lib/dates'

const ROLES: { role: Role; descr: string }[] = [
  { role: 'admin', descr: 'gestisce tutto, compresi utenti e tornei' },
  { role: 'associato', descr: 'presenze, tornei e didattica' },
  { role: 'torneo', descr: 'solo tornei (es. giocatori esterni)' },
  { role: 'istruttore', descr: 'vede le presenze dei suoi allievi' },
]
const report = (e: string | null) => { if (e) alert(e) }
const tog = <T,>(arr: T[], v: T) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v])

function Toggles<T extends string>({ items, on, label, onToggle }: { items: { value: T; text: string }[]; on: T[]; label: string; onToggle: (v: T) => void }) {
  return (
    <div className="space-y-1">
      <div className="label">{label}</div>
      <div className="flex flex-wrap gap-2">
        {items.map((i) => (
          <button type="button" key={i.value} aria-pressed={on.includes(i.value)} onClick={() => onToggle(i.value)}
            className={on.includes(i.value) ? 'btn-primary min-h-10' : 'btn-secondary min-h-10'}>{i.text}</button>
        ))}
      </div>
    </div>
  )
}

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

  const pending = rows.filter((r) => r.stato === 'in_attesa')
  const rejected = rows.filter((r) => r.stato === 'rifiutato')
  const active = rows.filter(isApproved).filter((r) => `${r.nome} ${r.cognome} ${r.email}`.toLowerCase().includes(q.toLowerCase()))
  const tagItems = groups.map((g) => ({ value: g.id, text: g.slug }))
  const roleItems = ROLES.map((r) => ({ value: r.role, text: r.role }))
  const slug = (id: string) => groups.find((g) => g.id === id)?.slug

  async function remove(r: UserRow) {
    if (!confirm(`Cancellare definitivamente ${r.nome} ${r.cognome} e tutti i suoi dati? L'operazione non si può annullare.`)) return
    report(await api.deleteUser(r.id))
    load()
  }

  return (
    <>
      <section className="space-y-3">
        <h2 className="h2">Richieste di iscrizione {pending.length > 0 && <span className="chip bg-accent">{pending.length}</span>}</h2>
        {pending.length === 0 && <p className="text-sm text-stone-500">Nessuna richiesta in attesa.</p>}
        {pending.map((r) => <RequestCard key={r.id} user={r} roleItems={roleItems} tagItems={tagItems} onDone={load} />)}
      </section>

      <details className="card text-sm">
        <summary className="cursor-pointer font-medium">Cosa permette ogni ruolo</summary>
        <ul className="mt-2 space-y-1">
          {ROLES.map((r) => <li key={r.role}><b>{r.role}</b>: {r.descr}</li>)}
          <li><b>tag</b> (es. daniele): vede in Didattica la cartella Drive e gli avvisi di quell'istruttore</li>
        </ul>
      </details>

      <section className="space-y-3">
        <h2 className="h2">Utenti attivi ({rows.filter(isApproved).length})</h2>
        <input className="input" placeholder="Cerca utente…" value={q} onChange={(e) => setQ(e.target.value)} />
        {active.map((r) => (
          <article key={r.id} className="card space-y-2">
            <button className="w-full text-left" onClick={() => setOpen(open === r.id ? null : r.id)} aria-expanded={open === r.id}>
              <div className="font-semibold">{r.nome} {r.cognome}</div>
              <div className="text-xs text-stone-500">{r.email}</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {r.roles.length === 0 && <span className="chip bg-red-50 text-red-800">nessun ruolo</span>}
                {r.roles.map((x) => <span key={x} className="chip">{x}</span>)}
                {r.groupIds.map((g) => <span key={g} className="chip bg-brand text-accent">tag {slug(g)}</span>)}
              </div>
            </button>
            {open === r.id && (
              <div className="space-y-3 border-t border-sand pt-3">
                <Toggles label="Ruoli" items={roleItems} on={r.roles} onToggle={async (role) => { report(await api.setRole(r.id, role, !r.roles.includes(role))); load() }} />
                <Toggles label="Tag istruttore" items={tagItems} on={r.groupIds} onToggle={async (g) => { report(await api.setGroupMember(r.id, g, !r.groupIds.includes(g))); load() }} />
                <button className="btn-danger w-full" onClick={() => remove(r)}>Cancella utente e dati</button>
              </div>
            )}
          </article>
        ))}
      </section>

      {rejected.length > 0 && (
        <details className="card space-y-2">
          <summary className="cursor-pointer font-medium">Richieste rifiutate ({rejected.length})</summary>
          {rejected.map((r) => (
            <div key={r.id} className="flex items-center justify-between gap-2 border-t border-sand pt-2">
              <span className="text-sm">{r.nome} {r.cognome} <span className="text-stone-500">{r.email}</span></span>
              <button className="btn-secondary min-h-10 text-sm" onClick={async () => { report(await api.setUserStatus(r.id, 'in_attesa')); load() }}>Riconsidera</button>
            </div>
          ))}
        </details>
      )}

      <InviteForm groups={groups} roleItems={roleItems} tagItems={tagItems} onDone={load} />
    </>
  )
}

function RequestCard({ user, roleItems, tagItems, onDone }: {
  user: UserRow; roleItems: { value: Role; text: string }[]; tagItems: { value: string; text: string }[]; onDone: () => void
}) {
  const [roles, setRoles] = useState<Role[]>(['associato'])
  const [tags, setTags] = useState<string[]>([])
  const [busy, setBusy] = useState(false)

  async function approve() {
    setBusy(true)
    for (const role of roles) { const e = await api.setRole(user.id, role, true); if (e) { setBusy(false); return report(e) } }
    for (const g of tags) { const e = await api.setGroupMember(user.id, g, true); if (e) { setBusy(false); return report(e) } }
    report(await api.setUserStatus(user.id, 'attivo'))
    setBusy(false)
    onDone()
  }
  async function reject() {
    if (!confirm(`Rifiutare la richiesta di ${user.nome} ${user.cognome}?`)) return
    report(await api.setUserStatus(user.id, 'rifiutato'))
    onDone()
  }

  return (
    <article className="card space-y-3 ring-accent">
      <div>
        <div className="font-semibold">{user.nome} {user.cognome}</div>
        <div className="text-xs text-stone-500">{user.email}{user.created_at ? ` · richiesta del ${fmtDate(new Date(user.created_at))}` : ''}</div>
      </div>
      <Toggles label="Ruoli da assegnare" items={roleItems} on={roles} onToggle={(r) => setRoles(tog(roles, r))} />
      {tagItems.length > 0 && <Toggles label="Tag istruttore" items={tagItems} on={tags} onToggle={(t) => setTags(tog(tags, t))} />}
      <div className="grid grid-cols-2 gap-2">
        <button className="btn-secondary" disabled={busy} onClick={reject}>Rifiuta</button>
        <button className="btn-primary" disabled={busy || roles.length === 0} onClick={approve}>Approva</button>
      </div>
    </article>
  )
}

function InviteForm({ roleItems, tagItems, onDone }: {
  groups: Group[]; roleItems: { value: Role; text: string }[]; tagItems: { value: string; text: string }[]; onDone: () => void
}) {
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

  return (
    <details className="card">
      <summary className="h2 cursor-pointer">Invita direttamente un utente</summary>
      <form onSubmit={submit} className="mt-3 space-y-3">
        <p className="text-xs text-stone-500">L'utente invitato è già approvato: riceve un'email con il link di accesso.</p>
        <input className="input" placeholder="Nome" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <input className="input" placeholder="Cognome" required value={cognome} onChange={(e) => setCognome(e.target.value)} />
        <input className="input" type="email" placeholder="Email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <Toggles label="Ruoli" items={roleItems} on={roles} onToggle={(r) => setRoles(tog(roles, r))} />
        {tagItems.length > 0 && <Toggles label="Tag istruttore" items={tagItems} on={groupIds} onToggle={(g) => setGroupIds(tog(groupIds, g))} />}
        <button className="btn-primary w-full">Invia invito</button>
        {msg && <p className="text-sm">{msg}</p>}
      </form>
    </details>
  )
}
