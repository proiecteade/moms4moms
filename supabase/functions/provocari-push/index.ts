// Trimite notificările din coada provocari.outbox. Chemată doar de baza de date (antetul x-hook).
import { createClient } from 'npm:@supabase/supabase-js@2.102.0'
import webpush from 'npm:web-push@3.6.7'

const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } })

Deno.serve(async (req) => {
  let { data: keys, error } = await db.rpc('prov_push_keys')
  if (error || !keys?.hook) return new Response('config', { status: 500 })
  if (req.headers.get('x-hook') !== keys.hook) return new Response('forbidden', { status: 403 })
  if (!keys.vapid_public) {
    const k = webpush.generateVAPIDKeys()
    ;({ data: keys } = await db.rpc('prov_push_keys', { p_public: k.publicKey, p_private: k.privateKey }))
  }
  const { data: jobs, error: claimError } = await db.rpc('prov_push_claim')
  if (claimError) return new Response('claim', { status: 500 })

  const gone: string[] = []
  let sent = 0, failed = 0
  await Promise.all((jobs || []).map(async (j: Record<string, string>) => {
    try {
      const r = webpush.generateRequestDetails(
        { endpoint: j.endpoint, keys: { p256dh: j.p256dh, auth: j.auth } },
        JSON.stringify({ title: j.title, body: j.body, url: j.url, tag: j.tag }),
        { TTL: 7200, urgency: 'high', contentEncoding: 'aes128gcm', vapidDetails: { subject: 'https://moms4moms.ro', publicKey: keys.vapid_public, privateKey: keys.vapid_private } },
      )
      const res = await fetch(r.endpoint, { method: 'POST', headers: r.headers as Record<string, string>, body: r.body, redirect: 'error', signal: AbortSignal.timeout(10000) })
      await res.body?.cancel()
      if (res.status === 404 || res.status === 410) gone.push(j.endpoint)
      if (res.ok) sent++
      else { failed++; console.error('push', new URL(j.endpoint).hostname, res.status) }
    } catch (e) { failed++; console.error('push', (e as Error).message) }
  }))
  if (gone.length) await db.rpc('prov_push_gone', { p_endpoints: gone })
  return Response.json({ sent, failed, gone: gone.length })
})
