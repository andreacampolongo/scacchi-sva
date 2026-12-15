import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase } from './supabase'
import type { Access, Role } from './permissions'

export interface Profile {
  id: string
  nome: string
  cognome: string
  consenso_privacy_at: string | null
}

interface AuthState {
  loading: boolean
  session: Session | null
  profile: Profile | null
  access: Access
  reload: () => Promise<void>
  signOut: () => Promise<void>
}

const empty: Access = { roles: [], memberOf: [], teaches: [] }
const Ctx = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [session, setSession] = useState<Session | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [access, setAccess] = useState<Access>(empty)

  const load = useCallback(async (s: Session | null) => {
    setSession(s)
    if (!s) {
      setProfile(null)
      setAccess(empty)
      setLoading(false)
      return
    }
    const uid = s.user.id
    const [p, r, m, t] = await Promise.all([
      supabase.from('profiles').select('id,nome,cognome,consenso_privacy_at').eq('id', uid).maybeSingle(),
      supabase.from('user_roles').select('role').eq('user_id', uid),
      supabase.from('group_members').select('course_groups(slug)').eq('user_id', uid),
      supabase.from('group_instructors').select('course_groups(slug)').eq('user_id', uid),
    ])
    const slugs = (rows: unknown) =>
      ((rows as { course_groups: { slug: string } | null }[] | null) ?? [])
        .map((x) => x.course_groups?.slug)
        .filter((x): x is string => Boolean(x))
    setProfile((p.data as Profile | null) ?? null)
    setAccess({
      roles: ((r.data ?? []) as { role: Role }[]).map((x) => x.role),
      memberOf: slugs(m.data),
      teaches: slugs(t.data),
    })
    setLoading(false)
  }, [])

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => load(data.session))
    const { data } = supabase.auth.onAuthStateChange((_e, s) => {
      // defer: never await Supabase calls inside the auth callback
      setTimeout(() => load(s), 0)
    })
    return () => data.subscription.unsubscribe()
  }, [load])

  const value: AuthState = {
    loading,
    session,
    profile,
    access,
    reload: () => load(session),
    signOut: async () => {
      await supabase.auth.signOut()
    },
  }
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}

export function useAuth() {
  const v = useContext(Ctx)
  if (!v) throw new Error('useAuth outside AuthProvider')
  return v
}
