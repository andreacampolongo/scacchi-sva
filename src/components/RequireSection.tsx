import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { useAuth } from '../lib/auth'
import { visibleSections, type Section } from '../lib/permissions'

export function RequireSection({ section, children }: { section: Section; children: ReactNode }) {
  const { access } = useAuth()
  if (!visibleSections(access).includes(section)) return <Navigate to="/" replace />
  return <>{children}</>
}
