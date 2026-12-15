// Admin-only GDPR erasure: deletes the auth user; profile, roles, attendance cascade.
// Tournament rows keep the player's name (needed for standings) but lose the account link.
import { cors, json, requireAdmin, serviceClient } from '../_shared/admin.ts'

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const caller = await requireAdmin(req)
  if (!caller) return json({ error: 'forbidden' }, 403)

  const { user_id } = await req.json()
  if (!user_id || user_id === caller) return json({ error: 'utente non valido' }, 400)

  const { error } = await serviceClient().auth.admin.deleteUser(user_id)
  return error ? json({ error: error.message }, 400) : json({ ok: true })
})
