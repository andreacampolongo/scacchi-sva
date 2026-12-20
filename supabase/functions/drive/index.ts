// Lists and serves files from the instructors' folders on the association's Google Drive,
// so students see the tree in the app without signing in to Google.
//
// Access: the caller's own login decides. The group is read with the caller's JWT, so RLS
// (admin, member of the tag, or its instructor) applies; every folder/file requested must sit
// inside that group's root folder (link_materiali). Google is called with a service account
// that has Viewer access to the folders: GOOGLE_SERVICE_ACCOUNT_JSON (secret, never in the app).
import { createClient } from 'npm:@supabase/supabase-js@2'
import { cors, json } from '../_shared/admin.ts'

const FOLDER = 'application/vnd.google-apps.folder'
const EXPORT_PDF: Record<string, string> = {
  'application/vnd.google-apps.document': 'application/pdf',
  'application/vnd.google-apps.presentation': 'application/pdf',
  'application/vnd.google-apps.spreadsheet': 'application/pdf',
  'application/vnd.google-apps.drawing': 'application/pdf',
}

const folderIdOf = (link: string | null) => link?.match(/folders\/([A-Za-z0-9_-]{10,})/)?.[1] ?? null

// --- service-account access token (JWT RS256 signed with WebCrypto), cached per instance
let token: { value: string; exp: number } | null = null
const b64url = (b: ArrayBuffer | Uint8Array | string) =>
  btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_')

async function accessToken(): Promise<string> {
  if (token && token.exp > Date.now() + 60_000) return token.value
  const sa = JSON.parse(Deno.env.get('GOOGLE_SERVICE_ACCOUNT_JSON') ?? '{}') as { client_email?: string; private_key?: string }
  if (!sa.client_email || !sa.private_key) throw new Error('Account di servizio Google non configurato.')
  const now = Math.floor(Date.now() / 1000)
  const unsigned = `${b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }))}.${b64url(JSON.stringify({
    iss: sa.client_email, scope: 'https://www.googleapis.com/auth/drive.readonly',
    aud: 'https://oauth2.googleapis.com/token', iat: now, exp: now + 3600,
  }))}`
  const der = Uint8Array.from(atob(sa.private_key.replace(/-----[^-]+-----|\s/g, '')), (c) => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', key, new TextEncoder().encode(unsigned))
  const res = await fetch('https://oauth2.googleapis.com/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: `${unsigned}.${b64url(sig)}` }),
  })
  if (!res.ok) throw new Error('Accesso a Google non riuscito.')
  const j = await res.json() as { access_token: string; expires_in: number }
  token = { value: j.access_token, exp: Date.now() + j.expires_in * 1000 }
  return token.value
}

async function drive(path: string, params: Record<string, string> = {}): Promise<Response> {
  const url = new URL(`https://www.googleapis.com/drive/v3/${path}`)
  for (const [k, v] of Object.entries({ supportsAllDrives: 'true', ...params })) url.searchParams.set(k, v)
  return fetch(url, { headers: { Authorization: `Bearer ${await accessToken()}` } })
}

/** True if `id` is the root folder or lies somewhere below it (walks up the parents). */
async function isInside(id: string, root: string): Promise<boolean> {
  let current = id
  for (let depth = 0; depth < 25; depth++) {
    if (current === root) return true
    const r = await drive(`files/${encodeURIComponent(current)}`, { fields: 'parents' })
    if (!r.ok) return false
    const parents = ((await r.json()) as { parents?: string[] }).parents ?? []
    if (!parents.length) return false
    current = parents[0]
  }
  return false
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  const auth = req.headers.get('Authorization')
  if (!auth) return json({ error: 'non autenticato' }, 401)
  const { group_id, folder_id, file_id } = await req.json() as { group_id?: string; folder_id?: string; file_id?: string }
  if (!group_id) return json({ error: 'gruppo mancante' }, 400)

  // RLS decides: a user without the tag gets no row.
  const asUser = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_ANON_KEY')!, { global: { headers: { Authorization: auth } } })
  const { data: group } = await asUser.from('course_groups').select('id, link_materiali').eq('id', group_id).maybeSingle()
  const root = folderIdOf(group?.link_materiali ?? null)
  if (!group) return json({ error: 'non autorizzato' }, 403)
  if (!root) return json({ error: 'cartella non impostata per questo tag' }, 404)

  try {
    if (file_id) {
      if (!(await isInside(file_id, root))) return json({ error: 'file non trovato' }, 404)
      const meta = await drive(`files/${encodeURIComponent(file_id)}`, { fields: 'name, mimeType' })
      if (!meta.ok) return json({ error: 'file non trovato' }, 404)
      const { name, mimeType } = await meta.json() as { name: string; mimeType: string }
      if (mimeType === FOLDER) return json({ error: 'è una cartella' }, 400)
      const exportAs = EXPORT_PDF[mimeType]
      const r = exportAs
        ? await drive(`files/${encodeURIComponent(file_id)}/export`, { mimeType: exportAs })
        : await drive(`files/${encodeURIComponent(file_id)}`, { alt: 'media' })
      if (!r.ok || !r.body) return json({ error: 'impossibile scaricare il file' }, 502)
      return new Response(r.body, { headers: {
        ...cors,
        'Content-Type': exportAs ?? mimeType,
        'Content-Disposition': `inline; filename*=UTF-8''${encodeURIComponent(exportAs ? `${name}.pdf` : name)}`,
        'Cache-Control': 'private, max-age=300',
      } })
    }

    const folder = folder_id ?? root
    if (folder !== root && !(await isInside(folder, root))) return json({ error: 'cartella non trovata' }, 404)
    const items: unknown[] = []
    let pageToken: string | undefined
    do {
      const r = await drive('files', {
        q: `'${folder.replace(/'/g, '')}' in parents and trashed = false`,
        fields: 'nextPageToken, files(id, name, mimeType, size, modifiedTime)',
        orderBy: 'folder, name', pageSize: '200', includeItemsFromAllDrives: 'true',
        ...(pageToken ? { pageToken } : {}),
      })
      if (!r.ok) return json({ error: 'impossibile leggere la cartella' }, 502)
      const j = await r.json() as { nextPageToken?: string; files: { id: string; name: string; mimeType: string; size?: string; modifiedTime?: string }[] }
      for (const f of j.files) items.push({
        id: f.id, name: f.name, mimeType: f.mimeType, isFolder: f.mimeType === FOLDER,
        size: f.size ? Number(f.size) : null, modifiedTime: f.modifiedTime ?? null,
      })
      pageToken = j.nextPageToken
    } while (pageToken)
    return json({ items })
  } catch (e) {
    return json({ error: (e as Error).message }, 500)
  }
})
