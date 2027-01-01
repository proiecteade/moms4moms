import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Copiază poza de profil Google/Facebook la noi (linkurile lor expiră). O singură dată, la prima intrare.
const HOSTS = /^(lh\d\.googleusercontent\.com|platform-lookaside\.fbsbx\.com|graph\.facebook\.com|([a-z0-9-]+\.)+fbcdn\.net)$/
const EXT = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }

export async function POST() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Neautorizat.' }, { status: 401 })

  const candidates = [user.user_metadata, ...(user.identities || []).map(i => i.identity_data)]
    .flatMap(d => [d?.avatar_url, d?.picture]).filter(u => typeof u === 'string')

  for (const raw of new Set(candidates)) {
    try {
      let url = new URL(raw.replace(/=s\d+-c$/, '=s256-c'))
      let res
      for (let hop = 0; hop < 4; hop++) {              // verific gazda la fiecare redirect
        if (url.protocol !== 'https:' || url.port || !HOSTS.test(url.hostname)) throw new Error('host')
        res = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(6000) })
        const to = res.status >= 300 && res.status < 400 && res.headers.get('location')
        if (!to) break
        url = new URL(to, url)
      }
      const type = (res.headers.get('content-type') || '').split(';')[0]
      if (!res.ok || !EXT[type] || Number(res.headers.get('content-length') || 0) > 2e6) continue
      const body = await res.arrayBuffer()
      if (body.byteLength > 2e6) continue
      const path = `${user.id}/${crypto.randomUUID()}.${EXT[type]}`
      const { error } = await supabase.storage.from('provocari-poze').upload(path, body, { contentType: type, cacheControl: '31536000' })
      if (!error) return NextResponse.json({ path })
    } catch {}
  }
  return NextResponse.json({ path: null })
}
