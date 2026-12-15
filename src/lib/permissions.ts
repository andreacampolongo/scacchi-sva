// Pure permission helpers used by the UI. They only decide what to SHOW:
// the real enforcement is in the RLS policies (supabase/migrations).

export type Role = 'admin' | 'associato' | 'torneo' | 'istruttore'
export type Section = 'home' | 'presenze' | 'didattica' | 'tornei' | 'admin'

export interface Access {
  roles: Role[]
  /** slugs of the course groups the user studies in (tag `corso:<slug>`) */
  memberOf: string[]
  /** slugs of the course groups the user teaches */
  teaches: string[]
}

export const hasRole = (a: Access, r: Role) => a.roles.includes(r)
export const isAdmin = (a: Access) => hasRole(a, 'admin')

export function visibleSections(a: Access): Section[] {
  const s: Section[] = ['home']
  const admin = isAdmin(a)
  const instructor = a.teaches.length > 0
  if (admin || hasRole(a, 'associato') || instructor) s.push('presenze')
  if (admin || hasRole(a, 'associato') || instructor) s.push('didattica')
  if (admin || hasRole(a, 'associato') || hasRole(a, 'torneo')) s.push('tornei')
  if (admin) s.push('admin')
  return s
}

/** Course groups whose materials the user may see in Didattica. */
export function visibleGroups(a: Access, allGroupSlugs: string[]): string[] {
  if (isAdmin(a)) return allGroupSlugs
  const mine = new Set([...a.memberOf, ...a.teaches])
  return allGroupSlugs.filter((g) => mine.has(g))
}

/** Uploading scoresheets / editing PGNs is reserved to admins (club decision, Dec 2026). */
export const canUploadScoresheet = (a: Access) => isAdmin(a)

/** Tags as shown in the admin UI, e.g. ["associato", "torneo", "corso:daniele-pirozzini"]. */
export function tagsOf(a: Access): string[] {
  return [
    ...a.roles,
    ...a.memberOf.map((g) => `corso:${g}`),
    ...a.teaches.map((g) => `insegna:${g}`),
  ]
}
