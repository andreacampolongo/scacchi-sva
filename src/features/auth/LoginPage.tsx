import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'

export function LoginPage() {
  const { session } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [mode, setMode] = useState<'link' | 'password'>('link')
  const [msg, setMsg] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  if (session) return <Navigate to="/" replace />

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setMsg(null)
    if (mode === 'link') {
      const { error } = await supabase.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: false, emailRedirectTo: window.location.href.split('#')[0] },
      })
      setMsg(error ? 'Email non riconosciuta. Chiedi a un organizzatore di invitarti.' : 'Ti abbiamo inviato un link: aprilo da questo telefono.')
    } else {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error) setMsg('Email o password non corretti.')
    }
    setBusy(false)
  }

  return (
    <div className="mx-auto flex min-h-full max-w-md flex-col justify-center gap-6 p-6">
      <div className="text-center">
        <div className="text-6xl">♞</div>
        <h1 className="h1 mt-2">Scacchi Valle dell'Aniene</h1>
        <p className="text-slate-500">Accedi con la tua email</p>
      </div>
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
        <button className="btn-primary w-full" disabled={busy}>
          {mode === 'link' ? 'Inviami il link di accesso' : 'Accedi'}
        </button>
        <button type="button" className="w-full text-sm text-brand underline" onClick={() => setMode(mode === 'link' ? 'password' : 'link')}>
          {mode === 'link' ? 'Preferisco usare la password' : 'Preferisco ricevere un link via email'}
        </button>
        {msg && <p className="rounded-lg bg-slate-100 p-3 text-sm">{msg}</p>}
      </form>
      <a href="#/privacy" className="text-center text-sm text-slate-500 underline">Informativa privacy</a>
    </div>
  )
}
