import { useEffect, useState, type FormEvent } from 'react'
import { isApproved } from '../../data/types'
import { Link, Navigate, useNavigate, useParams } from 'react-router'
import { api, type NewTournament, type Player, type TournamentBundle, type UserRow } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { isoDay } from '../../lib/dates'
import { STATO_TORNEO } from './model'
import { useTournament } from './useTournament'

const report = (e: string | null) => { if (e) alert(e) }
const blank = (): NewTournament => ({
  nome: '', luogo: 'Sede S.V.A.', data_inizio: isoDay(new Date()), data_fine: null, cadenza: "90'+30''",
  num_turni: 5, stato: 'bozza', pubblico: true, iscrizione_aperta: false,
})

export function TournamentForm() {
  const { id } = useParams()
  const { access } = useAuth()
  const { bundle, reload } = useTournament(id)
  if (!isAdmin(access)) return <Navigate to="/tornei" replace />
  if (id && bundle === undefined) return <p className="text-stone-500">Caricamento…</p>
  return (
    <>
      <Link to={id ? `/tornei/${id}` : '/tornei'} className="link text-sm">‹ Indietro</Link>
      <h1 className="h1">{id ? 'Modifica torneo' : 'Nuovo torneo'}</h1>
      <Details initial={bundle?.tournament ?? blank()} id={id} onSaved={reload} />
      {bundle && <Sections bundle={bundle} />}
      {bundle && <Players bundle={bundle} />}
      {bundle && <Danger id={bundle.tournament.id} />}
    </>
  )
}

function Details({ initial, id, onSaved }: { initial: NewTournament; id?: string; onSaved: () => void }) {
  const nav = useNavigate()
  const [t, setT] = useState<NewTournament>(initial)
  const [msg, setMsg] = useState<string | null>(null)
  const set = <K extends keyof NewTournament>(k: K, v: NewTournament[K]) => setT({ ...t, [k]: v })

  async function submit(e: FormEvent) {
    e.preventDefault()
    const res = await api.saveTournament({ ...t, id })
    if (res.error) return setMsg(res.error)
    if (!id && res.id) {
      await api.saveSection({ tournament_id: res.id, nome: 'Open', ordine: 0 })
      nav(`/tornei/${res.id}/modifica`, { replace: true })
    } else {
      setMsg('Salvato.')
      onSaved()
    }
  }

  return (
    <form onSubmit={submit} className="card space-y-3">
      <div><label className="label">Nome</label><input className="input" required value={t.nome} onChange={(e) => set('nome', e.target.value)} /></div>
      <div><label className="label">Luogo</label><input className="input" value={t.luogo ?? ''} onChange={(e) => set('luogo', e.target.value || null)} /></div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Dal</label><input className="input" type="date" required value={t.data_inizio} onChange={(e) => set('data_inizio', e.target.value)} /></div>
        <div><label className="label">Al</label><input className="input" type="date" value={t.data_fine ?? ''} onChange={(e) => set('data_fine', e.target.value || null)} /></div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div><label className="label">Cadenza</label><input className="input" value={t.cadenza ?? ''} onChange={(e) => set('cadenza', e.target.value || null)} /></div>
        <div><label className="label">Turni</label><input className="input" type="number" min={1} max={30} value={t.num_turni ?? ''} onChange={(e) => set('num_turni', e.target.value ? Number(e.target.value) : null)} /></div>
      </div>
      <div>
        <label className="label" htmlFor="punteggio">Punteggio</label>
        <select id="punteggio" className="input" value={(t.punti_vittoria ?? 1) === 3 ? '3' : '1'}
          onChange={(e) => setT({ ...t, ...(e.target.value === '3'
            ? { punti_vittoria: 3, punti_patta: 1, punti_bye: 3 }
            : { punti_vittoria: 1, punti_patta: 0.5, punti_bye: 1 }) })}>
          <option value="1">Classico: vittoria 1, patta ½</option>
          <option value="3">Vittoria 3, patta 1 (es. alcuni blitz)</option>
        </select>
      </div>
      <div>
        <label className="label">Stato</label>
        <select className="input" value={t.stato} onChange={(e) => set('stato', e.target.value as NewTournament['stato'])}>
          {Object.entries(STATO_TORNEO).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </div>
      <label className="flex items-center gap-3"><input type="checkbox" className="size-5" checked={t.pubblico} onChange={(e) => set('pubblico', e.target.checked)} />
        Visibile a tutti i soci (altrimenti solo agli iscritti)</label>
      <button className="btn-primary w-full">{id ? 'Salva' : 'Crea torneo'}</button>
      {msg && <p className="text-sm">{msg}</p>}
      <p className="text-xs text-stone-500">In stato "Bozza" il torneo è visibile solo agli admin.</p>
    </form>
  )
}

function Sections({ bundle }: { bundle: TournamentBundle }) {
  const [nome, setNome] = useState('')
  return (
    <section className="card space-y-2">
      <h2 className="h2">Sezioni</h2>
      {bundle.sections.map((s) => (
        <div key={s.id} className="flex gap-2">
          <input className="input" defaultValue={s.nome} onBlur={async (e) => report(await api.saveSection({ ...s, nome: e.target.value }))} aria-label="Nome sezione" />
          {bundle.sections.length > 1 && (
            <button className="btn-danger" aria-label="Elimina sezione"
              onClick={async () => { if (confirm(`Eliminare la sezione ${s.nome} con i suoi turni?`)) report(await api.deleteSection(s.id)) }}>✕</button>
          )}
        </div>
      ))}
      <form className="flex gap-2" onSubmit={async (e) => {
        e.preventDefault()
        report(await api.saveSection({ tournament_id: bundle.tournament.id, nome, ordine: bundle.sections.length }))
        setNome('')
      }}>
        <input className="input" placeholder="Nuova sezione, es. Open B" required value={nome} onChange={(e) => setNome(e.target.value)} />
        <button className="btn-secondary">Aggiungi</button>
      </form>
    </section>
  )
}

function Players({ bundle }: { bundle: TournamentBundle }) {
  const [users, setUsers] = useState<UserRow[]>([])
  useEffect(() => { api.listUsers().then((u) => setUsers(u.filter(isApproved))) }, [])
  const empty = (): Omit<Player, 'id'> => ({
    tournament_id: bundle.tournament.id, section_id: bundle.sections[0]?.id ?? null, user_id: null,
    nome: '', elo: null, id_fide: null, numero_partenza: bundle.players.length + 1,
  })
  const [p, setP] = useState(empty)
  const linked = new Set(bundle.players.map((x) => x.user_id))

  async function add(e: FormEvent) {
    e.preventDefault()
    const error = await api.savePlayer(p)
    report(error)
    if (!error) setP({ ...empty(), numero_partenza: p.numero_partenza! + 1, section_id: p.section_id })
  }
  function pickUser(uid: string) {
    const u = users.find((x) => x.id === uid)
    setP({ ...p, user_id: uid || null, nome: u ? `${u.cognome} ${u.nome}` : p.nome })
  }

  return (
    <section className="card space-y-3">
      <h2 className="h2">Giocatori ({bundle.players.length})</h2>
      <form onSubmit={add} className="space-y-2 rounded-xl bg-stone-50 p-3">
        <select className="input" value={p.user_id ?? ''} onChange={(e) => pickUser(e.target.value)}>
          <option value="">Giocatore senza account (esterno)</option>
          {users.filter((u) => !linked.has(u.id)).map((u) => <option key={u.id} value={u.id}>{u.cognome} {u.nome}</option>)}
        </select>
        <input className="input" placeholder="Cognome Nome (come nel tabellone)" required value={p.nome} onChange={(e) => setP({ ...p, nome: e.target.value })} />
        <div className="grid grid-cols-3 gap-2">
          <input className="input" type="number" placeholder="N." value={p.numero_partenza ?? ''} onChange={(e) => setP({ ...p, numero_partenza: e.target.value ? Number(e.target.value) : null })} aria-label="Numero di partenza" />
          <input className="input" type="number" placeholder="Elo" value={p.elo ?? ''} onChange={(e) => setP({ ...p, elo: e.target.value ? Number(e.target.value) : null })} aria-label="Elo" />
          <select className="input" value={p.section_id ?? ''} onChange={(e) => setP({ ...p, section_id: e.target.value || null })} aria-label="Sezione">
            {bundle.sections.map((s) => <option key={s.id} value={s.id}>{s.nome}</option>)}
          </select>
        </div>
        <button className="btn-primary w-full">Aggiungi giocatore</button>
      </form>
      <ul className="divide-y divide-stone-100 text-sm">
        {bundle.players.map((x) => (
          <li key={x.id} className="flex items-center justify-between gap-2 py-2">
            <span>
              <span className="mr-2 text-stone-400">{x.numero_partenza}</span>{x.nome}
              {x.elo ? <span className="ml-2 text-stone-500">{x.elo}</span> : null}
              {x.user_id && <span className="chip ml-2">account</span>}
              {bundle.sections.length > 1 && <span className="chip ml-2">{bundle.sections.find((s) => s.id === x.section_id)?.nome}</span>}
            </span>
            <button className="text-red-600" aria-label={`Rimuovi ${x.nome}`}
              onClick={async () => { if (confirm(`Rimuovere ${x.nome} dal torneo?`)) report(await api.deletePlayer(x.id)) }}>✕</button>
          </li>
        ))}
      </ul>
    </section>
  )
}

function Danger({ id }: { id: string }) {
  const nav = useNavigate()
  return (
    <button className="btn-danger w-full" onClick={async () => {
      if (!confirm('Eliminare definitivamente il torneo con turni, partite e PGN?')) return
      const e = await api.deleteTournament(id)
      if (e) alert(e)
      else nav('/tornei', { replace: true })
    }}>Elimina torneo</button>
  )
}
