// Guarda el juego en el móvil: con internet se abre la última versión; sin internet, la última que se abrió.
const CAJA = 'geoda-__HUELLA__', TODO = ['./', 'app.webmanifest', 'icono-180.png', 'icono-192.png', 'icono-512.png'];
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CAJA).then((c) => c.addAll(TODO.map((u) => new Request(u, { cache: 'reload' })))).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => { e.waitUntil(caches.keys().then((l) => Promise.all(l.filter((k) => k.startsWith('geoda-') && k !== CAJA).map((k) => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin) return;
  if (e.request.mode !== 'navigate') { e.respondWith(caches.match(e.request).then((r) => r ?? fetch(e.request))); return; }
  // Con mala cobertura no se espera: a los 3 segundos sale la copia guardada.
  const guardada = () => caches.match('./', { ignoreSearch: true });
  const red = fetch('./', { cache: 'no-cache' }).then((r) => { if (!r.ok) throw new Error(String(r.status)); const copia = r.clone(); e.waitUntil(caches.open(CAJA).then((c) => c.put('./', copia))); return r; });
  const lenta = new Promise((si) => { setTimeout(si, 3000); }).then(async () => (await guardada()) ?? red);
  e.respondWith(Promise.race([red, lenta]).catch(async () => (await guardada()) ?? Response.error()));
  e.waitUntil(red.catch(() => undefined));
});
