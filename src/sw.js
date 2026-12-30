// Modèle du service worker : version et liste sont remplies à la construction (vite.config.ts).
const CACHE = 'dzhome-__VERSION__', LIBRE = { ignoreSearch: true, ignoreVary: true }, FICHIERS = [/* __FICHIERS__ */];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then(async (c) => {
    // Un fichier au nom daté déjà présent dans l'ancienne version n'est pas retéléchargé.
    await Promise.all(FICHIERS.map(async (f) => {
      const deja = f.startsWith('assets/') && (await caches.match(f, LIBRE));
      await (deja ? c.put(f, deja) : c.add(new Request(f, { cache: 'no-cache' })));
    }));
    await self.skipWaiting();
  }));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('dzhome-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode === 'navigate') {
    // La page vient du réseau pour être à jour, du cache si le réseau manque ou traîne.
    e.respondWith((async () => {
      const garde = await caches.match('./', LIBRE), reseau = fetch(e.request);
      if (!garde) return reseau;
      reseau.catch(() => {});
      return Promise.race([reseau.catch(() => garde), new Promise((r) => setTimeout(() => r(garde), 3000))]);
    })());
    return;
  }
  if (u.pathname.includes('/matieres/')) {
    // Photos du mode réaliste : gardées après la première visite, dans une réserve qui survit aux mises à jour.
    e.respondWith(caches.open('matieres-1').then(async (c) => (await c.match(e.request)) ?? fetch(e.request).then((r) => { if (r.ok) void c.put(e.request, r.clone()); return r; })));
    return;
  }
  e.respondWith(caches.match(e.request, LIBRE).then((r) => r ?? fetch(e.request)));
});
