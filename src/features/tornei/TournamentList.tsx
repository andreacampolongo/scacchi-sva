import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api, type Tournament } from '../../data'
import { useAuth } from '../../lib/auth'
import { isAdmin } from '../../lib/permissions'
import { fmtDate, fromIso } from '../../lib/dates'
import { STATO_TORNEO } from './model'
import { MyGameCard } from './MyGameCard'

export function TournamentList() {
  const { access } = useAuth()
  const [items, setItems] = useState<Tournament[] | null>(null)
  useEffect(() => { api.listTournaments().then(setItems) }, [])

  return (
    <>
      <div className="flex items-center justify-between">
        <h1 className="h1">Tornei</h1>
        {isAdmin(access) && <Link to="nuovo" className="btn-primary min-h-10">+ Nuovo</Link>}
      </div>
      <MyGameCard />
      {items === null && <p className="text-slate-500">Caricamento…</p>}
      {items?.length === 0 && <p className="text-slate-500">Nessun torneo disponibile.</p>}
      {items?.map((t) => (
        <Link key={t.id} to={t.id} className="card block">
          <div className="flex items-start justify-between gap-2">
            <h2 className="h2">{t.nome}</h2>
            <span className={`chip ${t.stato === 'in_corso' ? 'bg-green-100 text-green-800' : ''}`}>{STATO_TORNEO[t.stato]}</span>
          </div>
          <p className="text-sm text-slate-500">
            {fmtDate(fromIso(t.data_inizio))}{t.data_fine && t.data_fine !== t.data_inizio ? ` – ${fmtDate(fromIso(t.data_fine))}` : ''}
            {t.luogo ? ` · ${t.luogo}` : ''}{t.cadenza ? ` · ${t.cadenza}` : ''}
          </p>
          {isAdmin(access) && !t.pubblico && <span className="chip mt-2">solo iscritti</span>}
        </Link>
      ))}
    </>
  )
}
