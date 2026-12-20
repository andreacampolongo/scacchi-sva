import { Link } from 'react-router'
import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { api } from '../../data'
import { useAuth } from '../../lib/auth'
import { Logo, Wordmark } from '../../components/Logo'

const redirectTo = () => window.location.href.split('#')[0]

export function LoginPage() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (profile) return <Navigate to="/" replace />

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="flex flex-col items-center text-center">
        <Logo size={120} />
        <h1 className="sr-only">Scacchi Valle dell'Aniene</h1>
        <div className="mt-4"><Wordmark width={280} /></div>
        <p className="mt-2 text-xs uppercase tracking-[0.2em] text-gold-dark">Associazione Sportiva Dilettantistica</p>
      </div>
      {api.mode === 'demo' ? <DemoLogin /> : <RealLogin />}
      <SignupForm />
      <a href="#/privacy" className="text-center text-sm text-stone-500 underline">Informativa privacy</a>
    </div>
  )
}

function DemoLogin() {
  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-accent bg-sand/60 p-3 text-sm">
        <b>Modalità demo.</b> I dati sono di esempio e restano solo su questo dispositivo. Scegli con chi entrare:
      </p>
      {api.demoAccounts!().map((a) => (
        <button key={a.id} className="card block w-full text-left transition hover:ring-accent" onClick={() => api.demoSignIn!(a.id)}>
          <div className="font-semibold">{a.label}</div>
          <div className="text-xs text-stone-500">{a.descr}</div>
        </button>
      ))}
      <Link to="/ruoli" className="btn-secondary w-full">Vedi tutti i ruoli affiancati</Link>
      <button
        className="w-full text-sm text-stone-500 underline"
        onClick={() => { if (confirm('Ripristinare i dati demo iniziali?')) api.demoReset!() }}
      >
        Ripristina dati demo
      </button>
    </div>
  )
}

function RealLogin() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'link' | 'password'>('link')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const error = mode === 'link' ? await api.signInWithLink(email, redirectTo()) : await api.signInWithPassword(email, password)
    setMsg(error ?? (mode === 'link' ? 'Ti abbiamo inviato un link: aprilo da questo telefono.' : null))
    setBusy(false)
  }

  return (
    <form onSubmit={submit} className="card space-y-4">
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" className="input" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {mode === 'password' && (
        <div>
          <label className="label" htmlFor="pw">Password</label>
          <input id="pw" className="input" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </div>
      )}
      <button className="btn-primary w-full" disabled={busy}>{mode === 'link' ? 'Inviami il link di accesso' : 'Accedi'}</button>
      <button type="button" className="link w-full text-sm underline" onClick={() => setMode(mode === 'link' ? 'password' : 'link')}>
        {mode === 'link' ? 'Preferisco usare la password' : 'Preferisco ricevere un link via email'}
      </button>
      {msg && <p className="rounded-lg bg-stone-100 p-3 text-sm">{msg}</p>}
    </form>
  )
}

/** Sign-up with email and name. The account then waits for an admin's approval. */
function SignupForm() {
  const [nome, setNome] = useState('')
  const [cognome, setCognome] = useState('')
  const [email, setEmail] = useState('')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    const error = await api.requestSignup({ nome: nome.trim(), cognome: cognome.trim(), email: email.trim(), redirectTo: redirectTo() })
    setBusy(false)
    setMsg(error ?? 'Richiesta inviata. Apri il link che ti abbiamo mandato via email per confermare l\'indirizzo: poi un organizzatore approverà l\'iscrizione.')
  }

  return (
    <details className="card">
      <summary className="h2 cursor-pointer">Non sei iscritto? Richiedi l'accesso</summary>
      <form onSubmit={submit} className="mt-3 space-y-3">
        {api.mode === 'demo' && <p className="text-xs text-stone-500">In demo non parte nessuna email: entri subito come nuovo utente in attesa di approvazione.</p>}
        <div className="grid grid-cols-2 gap-2">
          <input className="input" placeholder="Nome" autoComplete="given-name" required value={nome} onChange={(e) => setNome(e.target.value)} />
          <input className="input" placeholder="Cognome" autoComplete="family-name" required value={cognome} onChange={(e) => setCognome(e.target.value)} />
        </div>
        <input className="input" type="email" placeholder="Email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        <button className="btn-gold w-full" disabled={busy}>Richiedi l'iscrizione</button>
        {msg && <p className="rounded-lg bg-stone-100 p-3 text-sm">{msg}</p>}
      </form>
    </details>
  )
}
