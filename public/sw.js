// Service worker mínimo de Xōgun (Plan 2.1): só fai a app instalable e que abra sen rede.
// - Navegacións (páxinas): primeiro a rede; sen rede, o index.html gardado.
// - /assets/* (ficheiros de Vite con hash, nunca cambian): primeiro a caché.
// - Iconas e bandeiras: caché, actualizadas en segundo plano.
// - NUNCA se garda nada de /api nin doutros dominios (Supabase, Google Fonts, YouTube…): pasan directos.
const CACHE = 'xogun-shell-v1'
const SHELL = ['/', '/manifest.webmanifest', '/favicon.svg', '/icons/icon-192.png']

// Ao instalar gárdase o shell e os /assets/ que cita o index.html (JS e CSS da versión actual),
// así a app abre sen rede desde a primeira visita.
self.addEventListener('install', event => {
  event.waitUntil((async () => {
    const c = await caches.open(CACHE)
    await c.addAll(SHELL)
    try {
      const html = await (await c.match('/')).text()
      const assets = [...new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])]
      await c.addAll(assets)
    } catch {}
    await self.skipWaiting()
  })())
})

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k.startsWith('xogun-') && k !== CACHE).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  )
})

// Garda o index.html novo. Se é doutra versión (cita outros /assets/), borra da caché os ficheiros
// da versión vella; os anacos que se cargan ao entrar nunha páxina (lazy) gárdanse de novo ao usalos.
const assetsIn = html => new Set(html.match(/\/assets\/[^"'\s)]+/g) || [])
async function refreshShell(res) {
  const c = await caches.open(CACHE)
  const old = await c.match('/')
  const oldHtml = old ? await old.text() : ''
  const html = await res.clone().text()
  await c.put('/', res)
  const keep = assetsIn(html)
  if (!keep.size || [...keep].every(x => assetsIn(oldHtml).has(x))) return   // mesma versión
  for (const req of await c.keys()) {
    const path = new URL(req.url).pathname
    if (path.startsWith('/assets/') && !keep.has(path)) await c.delete(req)
  }
}

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET') return
  const url = new URL(req.url)
  if (url.origin !== self.location.origin) return        // Supabase, fontes, vídeos…: sen tocar
  if (url.pathname.startsWith('/api/')) return           // funcións: sempre á rede

  if (req.mode === 'navigate') {
    event.respondWith(
      fetch(req)
        .then(res => {
          if (res.ok) { const copy = res.clone(); event.waitUntil(refreshShell(copy)) }
          return res
        })
        .catch(() => caches.match('/'))
    )
    return
  }

  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(req).then(hit => hit || fetch(req).then(res => {
        if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
        return res
      }))
    )
    return
  }

  if (/^\/(icons|flags|brand)\/|^\/favicon\.svg$|^\/manifest\.webmanifest$/.test(url.pathname)) {
    event.respondWith(
      caches.match(req).then(hit => {
        const net = fetch(req).then(res => {
          if (res.ok) { const copy = res.clone(); caches.open(CACHE).then(c => c.put(req, copy)) }
          return res
        }).catch(() => hit)
        return hit || net
      })
    )
  }
})
