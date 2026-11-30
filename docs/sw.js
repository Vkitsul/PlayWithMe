/* Offline support: network first so updates show up at once, cache as the fallback. */
const VERSION = 'pwm-v2'
const SHELL = ['./', 'index.html', 'style.css', 'manifest.webmanifest', 'js/main.js', 'js/engine.js', 'js/physics.js',
  'js/draw.js', 'js/rules.js', 'js/games/soccer.js', 'js/games/basketball.js', 'js/games/bowling.js', 'js/games/pool.js',
  'js/games/board.js', 'js/games/chess.js', 'js/games/checkers.js', 'js/games/colorrush.js', 'js/games/fivedice.js', 'js/games/minigolf.js',
  'js/rules/chess.js', 'js/rules/checkers.js', 'js/rules/cards.js', 'js/rules/dice.js',
  'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png']

self.addEventListener('install', event => {
  event.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => self.skipWaiting()))
})

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    for (const k of await caches.keys()) if (k !== VERSION) await caches.delete(k)
    await self.clients.claim()
  })())
})

self.addEventListener('fetch', event => {
  const req = event.request
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return
  event.respondWith(fetch(req).then(res => {
    if (res.ok) {
      const copy = res.clone()
      caches.open(VERSION).then(c => c.put(req, copy))
    }
    return res
  }).catch(() => caches.match(req)))
})
