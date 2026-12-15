import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { api } from '../data'
import type { Profile } from '../data/types'
import type { Access } from './permissions'

interface AuthState {
  loading: boolean
  profile: Profile | null
  access: Access
  reload: () => Promise<void>
  signOut: () => Promise<void>
}

const empty: Access = { roles: [], memberOf: [], teaches: [] }
const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [access, setAccess] = useState<Access>(empty)

  const load = useCallback(async () => {
    const me = await api.current()
    setProfile(me?.profile ?? null)
    setAccess(me?.access ?? empty)
    setLoading(false)
  }, [])

  useEffect(() => {
    load()
    return api.onAuthChange(load)
  }, [load])

  return (
    <Ctx.Provider value={{ loading, profile, access, reload: load, signOut: () => api.signOut() }}>
      {children}
    </Ctx.Provider>
  )
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}
