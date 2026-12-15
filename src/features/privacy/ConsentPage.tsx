import { useState } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../lib/auth'
import { PRIVACY_TEXT, PRIVACY_VERSION } from './text'

export function ConsentPage() {
  const { profile, reload, signOut } = useAuth()
  const [ok, setOk] = useState(false)
  const [busy, setBusy] = useState(false)

  async function accept() {
    if (!profile) return
    setBusy(true)
    await supabase.rpc('accept_privacy', { versione: PRIVACY_VERSION })
    await reload()
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 p-6">
      <h1 className="h1">Benvenuto/a!</h1>
      <div className="card space-y-2 text-sm">
        {PRIVACY_TEXT.map((p) => <p key={p}>{p}</p>)}
      </div>
      <label className="flex items-start gap-3 text-sm">
        <input type="checkbox" className="mt-1 size-5" checked={ok} onChange={(e) => setOk(e.target.checked)} />
        Ho letto l'informativa e acconsento al trattamento dei dati (se l'iscritto ha meno di 14 anni, dichiaro di essere il genitore o tutore).
      </label>
      <button className="btn-primary w-full" disabled={!ok || busy} onClick={accept}>Continua</button>
      <button className="w-full text-sm underline" onClick={signOut}>Esci</button>
    </div>
  )
}
