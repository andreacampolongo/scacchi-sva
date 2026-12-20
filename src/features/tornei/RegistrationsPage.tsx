import { useEffect, useMemo, useState, type ChangeEvent } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { api } from '../../data'
import { isApproved, type UserRow } from '../../data/types'
import { useAuth } from '../../lib/auth'
import { readText } from '../../lib/download'
import { isAdmin } from '../../lib/permissions'
import { applyRegistrations, parseRegistrations, planRegistrations } from './checkin'
import { useTournament } from './useTournament'

/** Admin: load the registrations exported from Vesus (the "VESUS" sheet), before the tournament. */
export function RegistrationsPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { access } = useAuth()
  const { bundle } = useTournament(id)
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [users, setUsers] = useState<UserRow[]>([])
  useEffect(() => { api.listUsers().then((u) => setUsers(u.filter(isApproved))) }, [])

  const parsed = useMemo(() => (text.trim() ? parseRegistrations(text) : null), [text])
  const plan = useMemo(() => (bundle && parsed && !parsed.error ? planRegistrations(bundle, parsed.rows, users) : null), [bundle, parsed, users])

  if (!isAdmin(access)) return <Navigate to={`/tornei/${id}`} replace />
  if (!bundle) return <p className="text-stone-500">Caricamento…</p>

  async function onFile(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    if (f) setText(await readText(f))
  }
  async function confirm() {
    if (!bundle || !plan) return
    setBusy(true)
    const e = await applyRegistrations(api, bundle, plan)
    setBusy(false)
    if (e) alert(e)
    else nav(`/tornei/${bundle.tournament.id}`)
  }
  const userName = (uid: string | null) => { const u = users.find((x) => x.id === uid); return u ? `${u.nome} ${u.cognome}` : null }

  return (
    <div className="space-y-4">
      <Link to={`/tornei/${bundle.tournament.id}`} className="link text-sm">‹ {bundle.tournament.nome}</Link>
      <h1 className="h1">Importa iscritti</h1>
      <div className="card space-y-2 text-sm text-stone-600">
        <p>Carica l'elenco degli iscritti esportato da Vesus, oppure copia dal foglio <b>VESUS</b> tutte le righe, intestazione compresa, e incollale qui sotto.</p>
        <p>Servono le colonne <b>Name</b> e, se ci sono, <b>Tournament</b> (diventa la sezione), <b>Status</b>, <b>Id</b> (FIDE) e <b>Rating</b>. Email e telefoni non vengono salvati.</p>
        <p>Puoi ricaricare l'elenco aggiornato quante volte vuoi: chi c'è già viene aggiornato, il check-in non si perde.</p>
      </div>
      <input type="file" accept=".csv,.tsv,.txt,text/csv,text/plain" onChange={onFile} className="block w-full text-sm" />
      <textarea className="input min-h-32 font-mono text-xs" placeholder="Status	Fee	Check in	Registration date	Tournament	Name	…" value={text} onChange={(e) => setText(e.target.value)} />

      {parsed?.error && <p className="card border-l-4 border-red-500 text-sm text-red-700">{parsed.error}</p>}
      {plan && (
        <div className="card space-y-3 text-sm">
          <h2 className="h2">Anteprima</h2>
          <ul className="space-y-1">
            <li><b>{plan.create.length}</b> iscritti nuovi</li>
            <li><b>{plan.update.length}</b> da aggiornare, <b>{plan.unchanged}</b> invariati</li>
            {plan.newSections.length > 0 && <li>Sezioni nuove: <b>{plan.newSections.join(', ')}</b></li>}
            {(parsed?.rows.filter((r) => r.stato === 'CANCELLED').length ?? 0) > 0 && <li className="text-stone-500">Le iscrizioni cancellate non vengono aggiunte; chi era già in elenco resta, segnato come cancellato.</li>}
          </ul>
          {plan.create.length > 0 && (
            <ul className="max-h-64 divide-y divide-stone-100 overflow-y-auto rounded-lg ring-1 ring-stone-200">
              {plan.create.map((c) => (
                <li key={c.line} className="flex justify-between gap-2 p-2">
                  <span>{c.nome}{userName(c.userId) && <span className="ml-1 text-xs text-gold-dark">· account collegato</span>}</span>
                  <span className="text-stone-500">{[c.sezione, c.elo].filter(Boolean).join(' · ')}</span>
                </li>
              ))}
            </ul>
          )}
          <button className="btn-primary w-full" disabled={busy || (!plan.create.length && !plan.update.length && !plan.newSections.length)} onClick={confirm}>
            {busy ? 'Importazione…' : 'Conferma importazione'}
          </button>
        </div>
      )}
    </div>
  )
}
