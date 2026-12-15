import { useCallback, useEffect, useState, type ChangeEvent } from 'react'
import { api, type Scoresheet } from '../../data'
import { compressImage } from '../../lib/image'

const SIDES: { lato: Scoresheet['lato']; label: string }[] = [
  { lato: 'bianco', label: 'Formulario del Bianco' },
  { lato: 'nero', label: 'Formulario del Nero' },
]

/** Admin-only: photos of the two scoresheets of a game (white's and black's copy). */
export function ScoresheetPanel({ gameId }: { gameId: string }) {
  const [list, setList] = useState<Scoresheet[]>([])
  const [busy, setBusy] = useState<Scoresheet['lato'] | null>(null)
  const [msg, setMsg] = useState<string | null>(null)
  const load = useCallback(() => api.listScoresheets(gameId).then(setList), [gameId])
  useEffect(() => { load() }, [load])

  async function upload(lato: Scoresheet['lato'], e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]
    e.target.value = ''
    if (!f) return
    setBusy(lato); setMsg(null)
    try {
      const photo = await compressImage(f, api.mode === 'demo' ? 1200 : 2000, api.mode === 'demo' ? 0.7 : 0.85)
      setMsg(await api.uploadScoresheet(gameId, lato, photo))
    } catch {
      setMsg('Immagine non leggibile: riprova con una foto JPEG o PNG.')
    }
    setBusy(null)
    load()
  }

  async function remove(s: Scoresheet) {
    if (!confirm('Eliminare questa foto?')) return
    setMsg(await api.deleteScoresheet(s.id))
    load()
  }

  return (
    <section className="card space-y-3">
      <div>
        <h2 className="h2">Formulari</h2>
        <p className="text-xs text-stone-500">Foto delle due copie, visibili solo agli admin. Fotografa il foglio intero e steso, con buona luce.</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {SIDES.map(({ lato, label }) => {
          const s = list.find((x) => x.lato === lato)
          return (
            <div key={lato} className="space-y-2">
              <div className="text-sm font-medium">{label}</div>
              {s ? (
                <a href={s.url} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-lg ring-1 ring-sand">
                  <img src={s.url} alt={label} className="aspect-[3/4] w-full object-cover" />
                </a>
              ) : (
                <div className="grid aspect-[3/4] place-items-center rounded-lg border-2 border-dashed border-sand text-xs text-stone-400">
                  {busy === lato ? 'Caricamento…' : 'Nessuna foto'}
                </div>
              )}
              <label className={`${s ? 'btn-secondary' : 'btn-primary'} min-h-10 w-full cursor-pointer text-sm`}>
                {s ? 'Sostituisci' : 'Carica foto'}
                <input type="file" accept="image/*" capture="environment" className="hidden" disabled={!!busy} onChange={(e) => upload(lato, e)} />
              </label>
              {s && <button className="w-full text-xs text-red-700 underline" onClick={() => remove(s)}>Elimina</button>}
            </div>
          )
        })}
      </div>
      {msg && <p className="text-sm text-red-700">{msg}</p>}
    </section>
  )
}
