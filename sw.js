// Vektra · service worker. Al publicar código nuevo, sube VERSION.
const VERSION = '1.1.0', PREFIJO = 'vektra-', CACHE = PREFIJO + VERSION;
const PRECACHE = ['./', './index.html', './legal.html', './css/app.css', './manifest.webmanifest',
  './js/app.js', './js/splash.js', './js/legal.js', './js/cifrado.js', './js/almacen.js', './js/widgets.js', './js/config.js', './js/util.js', './js/ui.js', './js/estado.js', './js/modos.js', './js/onboarding.js', './js/demo.js',
  './js/pantallas/hoy.js', './js/pantallas/dieta.js', './js/pantallas/entreno.js', './js/pantallas/calendario.js', './js/pantallas/progreso.js', './js/pantallas/ajustes.js', './js/pantallas/enviar.js',
  './js/motor/nutricion.js', './js/motor/menu.js', './js/motor/compra.js', './js/motor/entreno.js', './js/motor/plan.js', './js/datos/alimentos.js', './js/datos/recetas.js', './js/datos/ejercicios.js',
  './icon.svg', './icon-180.png', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './favicon-32.png',
  './fonts/archivo.woff2', './fonts/OFL.txt'];
const NUESTROS = new Set(PRECACHE.map(u => new URL(u, location.href).pathname));
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(PRECACHE.map(u => new Request(u, {cache:'reload'}))))));
// Otras apps pueden compartir dominio: solo se borran las cachés propias.
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith(PREFIJO) && k !== CACHE) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'SKIP_WAITING') self.skipWaiting(); });
// Primero la copia guardada; si falta (otra app del mismo dominio puede haberla borrado), red y se vuelve a guardar.
async function responde(req, clave){
  const c = await caches.open(CACHE), hit = await c.match(clave, {ignoreSearch:true}); if (hit) return hit;
  let res; try{ res = await fetch(req); }catch(e){ const casa = req.mode === 'navigate' && await c.match('./index.html'); if (casa) return casa; throw e; }
  // Solo se guardan archivos de la app, enteros y de este mismo sitio.
  if (res.ok && res.type === 'basic' && NUESTROS.has(new URL(req.url).pathname)) c.put(clave, res.clone()).catch(() => {});
  if (clave === './index.html') caches.open(CACHE).then(x => x.addAll(PRECACHE)).catch(() => {});
  return res;
}
const BASE = new URL('./', location.href).pathname;
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !u.pathname.startsWith(BASE)) return;
  // El aviso de seguridad siempre se pide a la red: guardado no serviría de nada.
  if (u.pathname === BASE + 'aviso.json'){ e.respondWith(fetch(e.request, {cache:'no-store'}).catch(() => new Response('{}', {headers:{'Content-Type':'application/json'}}))); return; }
  e.respondWith(responde(e.request, e.request.mode === 'navigate' && (u.pathname === BASE || u.pathname === BASE + 'index.html') ? './index.html' : e.request));
});
