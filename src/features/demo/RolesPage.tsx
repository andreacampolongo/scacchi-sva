import { Link } from 'react-router'
import { api } from '../../data'
import { Logo } from '../../components/Logo'

/** Demo only: the app as seen by each demo user, side by side like phones. Data is shared, so
 * a change made in one frame (e.g. a result entered by the admin) shows up in the others. */
export function RolesPage() {
  if (api.mode !== 'demo' || !api.demoAccounts) {
    return <p className="p-6">Il confronto dei ruoli è disponibile solo in modalità demo.</p>
  }
  const base = location.pathname
  return (
    <div className="space-y-4 p-4">
      <header className="flex items-center gap-3">
        <Logo size={44} />
        <div className="flex-1">
          <h1 className="h1">Confronto dei ruoli</h1>
          <p className="text-sm text-stone-600">Ogni riquadro è l'app vista da un utente demo. I dati sono gli stessi: quello che fai in un riquadro (es. un risultato inserito dall'admin) compare anche negli altri.</p>
        </div>
        <Link to="/login" className="link text-sm">‹ Torna all'accesso</Link>
      </header>
      <div className="flex gap-4 overflow-x-auto pb-4">
        {api.demoAccounts().map((a) => (
          <figure key={a.id} className="shrink-0 space-y-2">
            <figcaption className="w-[375px]">
              <div className="font-semibold">{a.label}</div>
              <div className="text-xs text-gold-dark">{a.descr}</div>
            </figcaption>
            <iframe
              title={`App vista da ${a.label}`}
              src={`${base}?demo_user=${encodeURIComponent(a.id)}#/`}
              className="h-[740px] w-[375px] rounded-[28px] border-[6px] border-brand bg-cream shadow-lg"
            />
          </figure>
        ))}
      </div>
    </div>
  )
}
