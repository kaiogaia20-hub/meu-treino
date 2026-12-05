/* Service worker: guarda o app no aparelho para abrir sem internet.
   Ao publicar uma nova versão do app, aumente o número em VERSION. */
const VERSION = 'treino-v12';
const FILES = ['./', './index.html', './manifest.json', './icon-kg-180.png', './icon-kg-192.png', './icon-kg-512.png'];

/* Busca sempre uma cópia fresca (ignora o cache HTTP e os caches de borda do servidor). */
const fresh = url => {
  const u = new URL(url, self.location);
  u.searchParams.set('_v', VERSION);
  return fetch(u.toString(), { cache: 'reload' });
};

self.addEventListener('install', e => {
  e.waitUntil(
    caches.open(VERSION)
      .then(c => Promise.all(FILES.map(f => fresh(f).then(r => { if (!r.ok) throw new Error(f); return c.put(f, r); }))))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(keys => Promise.all(keys.filter(k => k !== VERSION).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Cache primeiro (abre instantâneo e offline); atualiza em segundo plano quando há internet. */
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const sameOrigin = new URL(e.request.url).origin === location.origin;
  e.respondWith(
    caches.match(e.request, { ignoreSearch: true }).then(hit => {
      const net = (sameOrigin ? fresh(e.request.url) : fetch(e.request)).then(res => {
        if (res && res.ok && sameOrigin) {
          const copy = res.clone();
          caches.open(VERSION).then(c => c.put(e.request, copy));
        }
        return res;
      }).catch(() => hit || caches.match('./index.html'));
      return hit || net;
    })
  );
});
