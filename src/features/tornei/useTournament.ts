import { useCallback, useEffect, useState } from 'react'
import { api, type TournamentBundle } from '../../data'

/** Loads a tournament and keeps it live (results and PGNs update without reloading). */
export function useTournament(id: string | undefined) {
  const [bundle, setBundle] = useState<TournamentBundle | null | undefined>(undefined)
  const reload = useCallback(async () => {
    if (id) setBundle(await api.getTournament(id))
  }, [id])
  useEffect(() => {
    reload()
    return id ? api.watchTournament(id, reload) : undefined
  }, [id, reload])
  return { bundle, reload }
}
