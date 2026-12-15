import { PRIVACY_TEXT, PRIVACY_VERSION } from './text'

export function PrivacyPage() {
  return (
    <div className="mx-auto max-w-xl space-y-3 p-6">
      <h1 className="h1">Informativa privacy</h1>
      {PRIVACY_TEXT.map((p) => <p key={p}>{p}</p>)}
      <p className="text-xs text-stone-400">Versione {PRIVACY_VERSION}</p>
      <a href="#/" className="btn-secondary">Indietro</a>
    </div>
  )
}
