/* Team Peaches Hub — Service Worker
 * - La "cáscara" de la app (index.html, manifest, iconos) queda guardada: la app abre aunque no haya internet.
 * - Imágenes y librerías externas (logos, fotos, xlsx, globe.gl, mapa) se guardan al usarse por primera vez.
 * - Las llamadas al servidor (Apps Script, Google login, GitHub API) NUNCA pasan por acá: los datos
 *   se guardan desde index.html (localStorage + IndexedDB), no desde el service worker.
 * Para forzar que todos reciban una versión nueva, sube el número de VERSION. */
const VERSION = "v7.32"; // súbelo en CADA despliegue (dispara el aviso opcional «Hay una versión nueva»)
const SHELL_CACHE = "tph-shell-" + VERSION;
const ASSET_CACHE = "tph-assets-v1";      // no se borra al cambiar VERSION (fotos/librerías)
const MAX_ASSETS = 400;
const SHELL = ["./app/img/corona.webp", "./app/js/login.js?v=2", "./app/styles/login.css?v=2", "./media/marca/Logos/PeachesLogoRosa.webp", "./", "./404.html", "./app/js/pendientes.js?v=7", "./app/styles/pendientes.css?v=4", "./index.html", "./app/js/base.js?v=4", "./app/js/datos.js?v=10", "./app/js/torneo-card.js?v=7", "./app/styles/torneo-card.css?v=6", "./app/fonts/torneo-cinzel.woff2", "./app/img/torneo/r1.svg", "./app/img/torneo/r2.svg", "./app/img/torneo/r3.svg", "./app/img/torneo/r4.svg", "./app/img/torneo/r5.svg", "./app/img/torneo/llave.svg", "./app/img/torneo/final.svg", "./app/js/actividades.js?v=2", "./app/js/miembros.js?v=6", "./app/js/asignar.js?v=3", "./app/js/rankings.js?v=3", "./app/js/mundo.js?v=2", "./app/js/ventanas.js?v=5", "./app/js/minecraft.js?v=1", "./app/js/formularios.js?v=6", "./app/js/navegacion.js?v=16", "./app/js/contadores.js?v=4", "./app/js/inicio.js?v=3", "./app/js/pwa.js?v=1", "./app/styles/principal.css?v=12", "./app/styles/componentes.css?v=6", "./app/js/anuario.js?v=6.82", "./app/js/anuario-wrapped.js?v=12", "./app/styles/anuario-wrapped.css?v=11", "./app/js/anuario-assets.js?v=1", "./app/styles/anuario.css?v=5.71", "./app/styles/anuario-fonts.css?v=1", "./app/styles/ui-consistency.css?v=9", "./app/js/rango-piano.js?v=15", "./app/js/compartir-faltas.js?v=2", "./app/js/reproducir-todo.js?v=21", "./app/js/visor-archivos.js?v=17", "./app/js/resaltar-lineas.js?v=31", "./app/styles/rango-piano.css?v=14", "./app/js/dock.js?v=5", "./app/styles/dock.css?v=5", "./manifest.json", "./icons/icon-192.png", "./icons/icon-512.png", "./icons/icon-maskable-512.png", "./icons/apple-touch-icon.png", "./modulos/competencia/competencia.html", "./modulos/competencia/modulo.json", "./modulos/competencia/animaciones.js", "./modulos/competencia/disenos.js?v=694", "./modulos/competencia/mejoras.js?v=730", "./modulos/competencia/actividad-fases.js?v=729", "./modulos/competencia/ensayo.js?v=718", "./modulos/competencia/llave.js?v=730", "./modulos/competencia/linea.js?v=718", "./modulos/competencia/semi.js?v=702", "./modulos/competencia/cuartos.js?v=719", "./modulos/competencia/despecho.js?v=719", "./modulos/competencia/portada.js?v=731", "./modulos/competencia/ajustes.js?v=729", "./modulos/competencia/final.js?v=719", "./modulos/competencia/ronda1.js?v=731", "./modulos/competencia/retoques.js?v=726", "./modulos/competencia/barajas.js?v=719", "./modulos/competencia/final/escena.css?v=732", "./modulos/competencia/final/revelar.css?v=732", "./modulos/competencia/final/sello.css?v=732", "./modulos/competencia/final/carta.css?v=732", "./modulos/competencia/final/notas.css?v=732", "./modulos/competencia/final/escena.js?v=732", "./modulos/competencia/final/sobre.js?v=732", "./modulos/competencia/final/revelar.js?v=732", "./modulos/competencia/final/sello.js?v=732", "./modulos/competencia/final/carta.js?v=732", "./modulos/competencia/final/notas.js?v=732", "./modulos/competencia/final/integracion.js?v=732", "./modulos/competencia/final/carta-dorso.webp", "./modulos/competencia/final/carta-marco.webp", "./modulos/competencia/final/carta-sobre.webp", "./modulos/competencia/final/sello-0.webp", "./modulos/competencia/final/sello-1.webp", "./modulos/competencia/final/sello-2.webp", "./modulos/competencia/final/sello-3.webp", "./modulos/competencia/final/sello-4.webp", "./modulos/competencia/final/sobre-cerrado.webp", "./modulos/competencia/final/sobre-fondo.webp", "./modulos/competencia/final/sobre-frente.webp", "./modulos/competencia/final/tapa-dentro.webp", "./modulos/competencia/final/tapa-fuera.webp"];

// Hosts que jamás se cachean (datos vivos / autenticación / escritura)
const NO_CACHE_HOSTS = ["script.google.com", "script.googleusercontent.com", "accounts.google.com", "api.github.com", "oauth2.googleapis.com", "apis.google.com"];

// URL con un parámetro propio de esta versión: así ni el caché del navegador ni el CDN de GitHub Pages pueden devolver
// una copia vieja de un archivo recién subido (era la causa más probable de tener que hacer «hard refresh»).
function fresca_(u, extra) {
  const a = new URL(u, self.location.href);
  a.searchParams.set("_sw", extra || VERSION);
  return a.href;
}

self.addEventListener("install", e => {
  e.waitUntil(caches.open(SHELL_CACHE).then(c => Promise.all(SHELL.map(async u => {
    try {
      const r = await fetch(fresca_(u), { cache: "reload" });
      if (r && r.ok) await c.put(u, r);   // se guarda con la URL normal, para que las páginas la encuentren igual
    } catch (err) {}
  }))));
});

// La página pregunta su versión para saber si está desactualizada
self.addEventListener("message", e => {
  // La versión nueva espera hasta que la persona toca "Actualizar ahora" en la ventana (ver index.html).
  if (e.data && e.data.type === "SKIP_WAITING") { self.skipWaiting(); return; }
  if (e.data && e.data.type === "VERSION" && e.ports && e.ports[0]) e.ports[0].postMessage({ version: parseInt(VERSION.replace(/\D/g, ""), 10), label: VERSION });
});

self.addEventListener("activate", e => {
  e.waitUntil((async () => {
    const keys = await caches.keys();
    await Promise.all(keys.filter(k => k.startsWith("tph-shell-") && k !== SHELL_CACHE).map(k => caches.delete(k)));
    await self.clients.claim();
  })());
});

async function recortarCache_(cache) {
  const keys = await cache.keys();
  if (keys.length > MAX_ASSETS) await Promise.all(keys.slice(0, keys.length - MAX_ASSETS).map(k => cache.delete(k)));
}

// Páginas: red primero (para recibir actualizaciones), con tope de 4s; si falla, copia guardada.
async function navegacion_(req) {
  const cache = await caches.open(SHELL_CACHE);
  // Solo la página principal se guarda como "./index.html". Los iframes (módulos, diagnóstico) también son
  // navegaciones: antes pisaban index.html en el caché y, sin internet, la app abría el módulo en vez del Hub.
  const path = new URL(req.url).pathname;
  const raiz = new URL("./", self.location.href).pathname;
  const esShell = path === raiz || path === raiz + "index.html";
  const clave = esShell ? "./index.html" : req;
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const destino = esShell ? fresca_(req.url, VERSION + "-" + Date.now()) : req;   // la página principal siempre llega fresca (sin caché HTTP ni de CDN)
    const res = await fetch(destino, { signal: ctrl.signal, cache: esShell ? "reload" : "no-cache" });
    clearTimeout(t);
    if (res && res.ok) cache.put(clave, res.clone());
    return res;
  } catch (err) {
    return (await cache.match(clave)) || (esShell ? await cache.match("./") : null) || (await sinConexion_(cache)) || Response.error();
  }
}

// Sin internet y sin copia guardada: el juego del durazno con aviso de conexión (no el 404).
async function sinConexion_(cache) {
  const r = await cache.match("./404.html");
  return r ? new Response((await r.text()).replace("<body>", '<body data-sin="1">'), { headers: { "Content-Type": "text/html; charset=utf-8" } }) : null;
}

// Recursos mismo-origen (iconos, manifest): caché primero, se refresca por detrás.
async function mismoOrigen_(req) {
  const cache = await caches.open(SHELL_CACHE);
  // Manifest: red primero (si no, el navegador seguía instalando con el manifest viejo guardado).
  if (/manifest\.json$/.test(new URL(req.url).pathname)) {
    try { const r = await fetch(req, { cache: "reload" }); if (r && r.ok) { cache.put(req, r.clone()); return r; } } catch (e) {}
    return (await cache.match(req)) || Response.error();
  }
  // Scripts y estilos de la app: red primero (con tope de 5 s). Antes eran «caché primero», y tras subir cambios la página nueva
  // podía mezclarse con un script viejo guardado hasta que se activara la versión nueva del service worker.
  if (/\.(js|css)$|\/competencia\/cartas\//.test(new URL(req.url).pathname)) {   // los dorsos también: al reemplazar uno se ve de inmediato
    try {
      const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 5000);
      const r = await fetch(req.url, { cache: "no-cache", signal: ctrl.signal }); clearTimeout(t);
      if (r && r.ok) { cache.put(req, r.clone()); return r; }
    } catch (e) {}
    return (await cache.match(req)) || Response.error();
  }
  const guardado = await cache.match(req);
  const red = fetch(req).then(res => { if (res && res.ok) cache.put(req, res.clone()); return res; }).catch(() => null);
  return guardado || (await red) || Response.error();
}

// Externos (imágenes, CDNs): caché primero + refresco por detrás. Se pide con CORS para que la
// copia guardada sea liviana (las respuestas "opacas" pesan ~7 MB c/u en cuota); si el sitio no
// permite CORS, se sirve normal sin guardarla.
async function externo_(req) {
  const cache = await caches.open(ASSET_CACHE);
  const guardado = await cache.match(req.url);
  const refrescar = fetch(req.url, { mode: "cors", credentials: "omit" })
    .then(res => { if (res && res.ok) { cache.put(req.url, res.clone()); recortarCache_(cache); } return res; })
    .catch(() => null);
  if (guardado) { refrescar.catch(() => {}); return guardado; }
  const res = await refrescar;
  if (res) return res;
  try { return await fetch(req); } catch (e) { return Response.error(); }
}

self.addEventListener("fetch", e => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.protocol !== "https:" && url.protocol !== "http:") return;
  if (NO_CACHE_HOSTS.indexOf(url.hostname) !== -1) return;
  if (url.origin === self.location.origin && /\/sw\.js$/.test(url.pathname)) return;   // la página lo consulta sin caché para detectar versiones nuevas

  if (req.mode === "navigate") { e.respondWith(navegacion_(req)); return; }
  if (url.origin === self.location.origin) { e.respondWith(mismoOrigen_(req)); return; }
  const dest = req.destination;
  if (dest === "image" || dest === "script" || dest === "style" || dest === "font" || dest === "") {
    // dest "" cubre fetch() de la app (ej. geojson del mapa); solo CDNs/imágenes, no APIs
    if (dest === "" && !/cdn\.jsdelivr\.net|unpkg\.com|cdnjs\.cloudflare\.com/.test(url.hostname)) return;
    e.respondWith(externo_(req));
  }
});
