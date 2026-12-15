import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { api } from '../../data'
import { useAuth } from '../../lib/auth'

const redirectTo = () => window.location.href.split('#')[0]

export function LoginPage() {
  const { profile, loading } = useAuth()
  if (loading) return null
  if (profile) return <Navigate to="/" replace />

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-6xl">♞</div>
        <h1 className="h1 mt-2">Scacchi Valle dell'Aniene</h1>
      </div>
      {api.mode === 'demo' ? <DemoLogin /> : <RealLogin />}
      <a href="#/privacy" className="text-center text-sm text-slate-500 underline">Informativa privacy</a>
    </div>
  )
}

function DemoLogin() {
  return (
    <div className="space-y-3">
      <p className="rounded-xl bg-amber-100 p-3 text-sm text-amber-900">
        <b>Modalità demo.</b> I dati sono di esempio e restano solo su questo dispositivo. Scegli con chi entrare:
      </p>
      {api.demoAccounts!().map((a) => (
        <button key={a.id} className="card block w-full text-left" onClick={() => api.demoSignIn!(a.id)}>
          <div className="font-semibold">{a.label}</div>
          <div className="text-xs text-slate-500">{a.descr}</div>
        </button>
      ))}
      <button
        className="w-full text-sm text-slate-500 underline"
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
      <button type="button" className="w-full text-sm text-brand underline" onClick={() => setMode(mode === 'link' ? 'password' : 'link')}>
        {mode === 'link' ? 'Preferisco usare la password' : 'Preferisco ricevere un link via email'}
      </button>
      {msg && <p className="rounded-lg bg-slate-100 p-3 text-sm">{msg}</p>}
    </form>
  )
}
