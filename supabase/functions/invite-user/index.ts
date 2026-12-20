// Admin-only: invite a user by email and assign roles / course groups.
import { cors, json, requireAdmin, serviceClient } from '../_shared/admin.ts'

const ROLES = ['admin', 'associato', 'torneo', 'istruttore']

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (!(await requireAdmin(req))) return json({ error: 'forbidden' }, 403)

  const { email, nome, cognome, roles = [], group_ids = [], redirect_to } = await req.json()
  if (typeof email !== 'string' || !email.includes('@')) return json({ error: 'email non valida' }, 400)

  const admin = serviceClient()
  const { data, error } = await admin.auth.admin.inviteUserByEmail(email, {
    data: { nome, cognome },
    redirectTo: redirect_to,
  })
  if (error || !data.user) return json({ error: error?.message ?? 'invite failed' }, 400)

  const uid = data.user.id
  // invited by an admin: approved straight away
  await admin.from('profiles').update({ stato: 'attivo', stato_at: new Date().toISOString() }).eq('id', uid)
  const r = (roles as string[]).filter((x) => ROLES.includes(x)).map((role) => ({ user_id: uid, role }))
  if (r.length) await admin.from('user_roles').upsert(r)
  const g = (group_ids as string[]).map((group_id) => ({ user_id: uid, group_id }))
  if (g.length) await admin.from('group_members').upsert(g)

  return json({ user_id: uid })
})
