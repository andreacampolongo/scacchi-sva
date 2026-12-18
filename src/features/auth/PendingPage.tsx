import type { Profile } from '../../data'
import { useAuth } from '../../lib/auth'
import { Logo } from '../../components/Logo'

/** Shown to accounts that signed up but are not (or no longer) approved by an admin. */
export function PendingPage({ profile }: { profile: Profile }) {
  const { signOut } = useAuth()
  const rejected = profile.stato === 'rifiutato'
  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-5 p-6 text-center">
      <div className="flex justify-center"><Logo size={88} /></div>
      <h1 className="h1">{rejected ? 'Iscrizione non accettata' : 'Iscrizione ricevuta'}</h1>
      <p className="card text-sm">
        {rejected
          ? 'La tua richiesta non è stata accettata. Per informazioni contatta gli organizzatori del circolo.'
          : <>Ciao {profile.nome}, la tua richiesta è in attesa di approvazione. Un organizzatore del circolo la controllerà e ti assegnerà l'accesso alle sezioni (presenze, tornei, didattica).</>}
      </p>
      <button className="link text-sm underline" onClick={signOut}>Esci</button>
    </div>
  )
}
