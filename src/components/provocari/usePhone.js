'use client'
import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Instalarea pe ecranul telefonului și notificările
let installEvent = null
const listeners = new Set()
if (typeof window !== 'undefined') {
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); installEvent = e; listeners.forEach(f => f()) })
  window.addEventListener('appinstalled', () => { installEvent = null; listeners.forEach(f => f()) })
}

const keyBytes = k => Uint8Array.from(atob((k + '='.repeat((4 - k.length % 4) % 4)).replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

async function saveSub(sub) {
  const j = sub.toJSON()
  const { error } = await createClient().rpc('prov_push_save', { p_endpoint: j.endpoint, p_p256dh: j.keys.p256dh, p_auth: j.keys.auth })
  if (error) throw error
}

// la deconectare, telefonul nu mai primește notificările contului
export async function forgetPhone() {
  try {
    const reg = await navigator.serviceWorker?.getRegistration('/provocari')
    const sub = await reg?.pushManager?.getSubscription()
    if (!sub) return
    await createClient().rpc('prov_push_delete', { p_endpoint: sub.endpoint })
    await sub.unsubscribe()
  } catch {}
}

export function usePhone(vapid, ready) {
  const [s, setS] = useState({ known: false })

  const refresh = useCallback(async () => {
    const ua = navigator.userAgent
    const ios = /iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true
    const inApp = /FBAN|FBAV|Instagram|TikTok|musical_ly/i.test(ua)
    const pushable = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window
    let subscribed = false
    if (pushable) {
      try {
        const reg = await navigator.serviceWorker.register('/provocari-sw.js', { scope: '/provocari' })
        subscribed = Notification.permission === 'granted' && !!(await reg.pushManager.getSubscription())
      } catch {}
    }
    setS({ known: true, ios, android: /Android/.test(ua), standalone, inApp, pushable, subscribed, permission: pushable ? Notification.permission : null, canInstall: !!installEvent })
  }, [])

  useEffect(() => { refresh(); listeners.add(refresh); return () => listeners.delete(refresh) }, [refresh])

  // abonamentul existent se leagă de contul curent
  useEffect(() => {
    if (!ready || !s.subscribed) return
    navigator.serviceWorker.getRegistration('/provocari').then(r => r?.pushManager.getSubscription()).then(sub => sub && saveSub(sub)).catch(() => {})
  }, [ready, s.subscribed])

  // trebuie chemată direct din apăsarea butonului (regula iPhone)
  async function enable() {
    const permission = await Notification.requestPermission()
    if (permission !== 'granted') { await refresh(); return permission }
    const reg = await navigator.serviceWorker.register('/provocari-sw.js', { scope: '/provocari' })
    if (!reg.active) await new Promise(res => {
      const w = reg.installing || reg.waiting
      if (!w) return res()
      w.addEventListener('statechange', () => w.state === 'activated' && res())
    })
    const sub = await reg.pushManager.getSubscription() || await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: keyBytes(vapid) })
    await saveSub(sub)
    await refresh()
    return 'granted'
  }
  async function disable() { await forgetPhone(); await refresh() }
  async function install() {
    if (!installEvent) return
    installEvent.prompt()
    await installEvent.userChoice
    installEvent = null
    refresh()
  }
  return { ...s, enable, disable, install }
}
