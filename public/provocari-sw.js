// Notificările pentru /provocari. Nu ține pagini în memorie, deci site-ul e mereu cel nou.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()))
self.addEventListener('push', e => {
  let d = {}
  try { d = e.data.json() } catch {}
  e.waitUntil(self.registration.showNotification(d.title || 'Provocări', {
    body: d.body || '', tag: d.tag, icon: '/provocari/icon-192.png', badge: '/provocari/badge-96.png', lang: 'ro', data: { url: d.url || '/provocari' },
  }))
})
self.addEventListener('notificationclick', e => {
  e.notification.close()
  const url = new URL(e.notification.data?.url || '/provocari', self.location.origin)
  if (url.origin !== self.location.origin) return
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => new URL(c.url).pathname.startsWith('/provocari'))
    if (!open) return self.clients.openWindow(url.href)
    open.postMessage({ url: url.pathname + url.search })
    return open.focus()
  }))
})
