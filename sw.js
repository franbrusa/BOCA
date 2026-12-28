// La página (index.html, que cambia todos los días) se pide primero a internet y se espera 1,5 segundos; si no llega, sale la guardada.
// Todo lo demás sale al instante de lo guardado: su versión va en la dirección (?v=..., la pone herramientas/version.js), así que nunca queda viejo ni mezclado.
// Al instalarse guarda la app entera, así abre sin conexión desde la primera vez. Solo las copas que giran (img/copas/*-giro.webp)
// se guardan recién al verlas, porque pesan. Si se agrega un archivo, sumarlo en APP: herramientas/probar.js avisa si falta alguno.
const V = "d78490c2"; // la pone herramientas/version.js
const C = "boca-app-" + V, FOTOS = "boca-fotos-1";
const SECCIONES = ["inicio", "fixture", "noticias", "plantel", "club", "clubhoy", "bombonera", "juego", "buscar"];
const APP = ["./", "manifest.webmanifest", "favicon-32.png", "apple-touch-icon.png", "icon-192.png", "fuentes/archivo.woff2", "img/escudo.webp", "img/iconos.svg", "img/bombonera.webp",
  ...["", "-chica", "-luz"].map(x => `img/camiseta${x}.webp`), ...["lib", "inter", "sud", "recopa", "liga", "nac"].map(x => `img/copas/${x}.webp`),
  ...["rayas", "diagonal", "franja", "marino", "dos-azules"].map(x => `img/historicas/${x}.webp`),
  "js/camiseta.js", "js/camisetas-svg.js", "js/copas3d.js", "js/lib/three.min.js",
  ...["base", "vivo", ...SECCIONES].flatMap(s => [`css/${s}.css`, `js/${s}.js`]),
  ...["partidos", "temporada", "titulos", "idolos", "records", "historia", "utiles"].map(d => `datos/${d}.js`)];
const conVersion = u => /^(css|js|datos)\//.test(u) ? `${u}?v=${V}` : u;

self.addEventListener("install", e => e.waitUntil(caches.open(C).then(async c => {
  await c.add(new Request("./", {cache: "reload"}));
  // Lo demás, de a uno: si falta un archivo no se cae la instalación
  await Promise.all(APP.slice(1).map(u => c.add(new Request(conVersion(u), {cache: "no-cache"})).catch(() => console.warn("sw: falta " + u))));
}).then(() => self.skipWaiting())));

// Solo lo viejo de esta app: en franbrusa.github.io puede haber otras
self.addEventListener("activate", e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("boca-") && k !== C && k !== FOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim())));

// Una página que pide otra versión del diseño se guarda recién cuando ya están guardados sus archivos: sin señal nunca se arma con mitad y mitad
async function guardarPagina(c, res){
  const t = await res.clone().text(), pide = [...t.matchAll(/(?:src|href)="((?:css|js|datos)\/[^"]+\?v=[^"]+)"/g)].map(m => m[1]);
  if (!pide.length) return; // no es la app (un aviso del wifi, por ejemplo)
  await Promise.all(pide.map(async u => await c.match(u) || c.add(u)));
  await c.put("./", res);
}
// Le pregunta siempre al servidor. A los 30 segundos se rinde: un pedido colgado no deja entrar a la versión nueva
const pedir = url => fetch(url, {cache: "no-cache", credentials: "same-origin", ...(AbortSignal.timeout ? {signal: AbortSignal.timeout(3e4)} : {})});
async function pagina(e, r){
  const c = await caches.open(C), hay = await c.match("./");
  const red = pedir(r.url).then(res => { if (res.ok && res.type === "basic") e.waitUntil(guardarPagina(c, res.clone()).catch(() => {})); return res; });
  e.waitUntil(red.catch(() => {})); // aunque conteste tarde, queda guardada para la próxima
  if (!hay) return red;
  try { const res = await Promise.race([red, new Promise(ok => setTimeout(ok, 1500, null))]); return res && res.ok ? res : hay; } catch(err){ return hay; }
}
async function archivo(e, r){
  const c = await caches.open(C), hay = await c.match(r.url); if (hay) return hay;
  const viejo = await c.match(r.url, {ignoreSearch: true}); // el mismo archivo de otra versión: solo si no llega el que corresponde
  const red = pedir(r.url).then(async res => { if (res.ok && res.type === "basic") await c.put(r.url, res.clone()); return res; });
  if (!viejo) return red;
  e.waitUntil(red.catch(() => {}));
  try { const res = await Promise.race([red, new Promise(ok => setTimeout(ok, 10000, null))]); return res && res.ok ? res : viejo; } catch(err){ return viejo; }
}
// Fotos de jugadores y escudos: la guardada enseguida y se renueva por atrás
async function foto(e, r){
  const c = await caches.open(FOTOS), hay = await c.match(r.url);
  const red = fetch(r).then(async res => { if (res.ok || res.type === "opaque") await c.put(r.url, res.clone()).catch(() => {}); return res; });
  if (hay){ e.waitUntil(red.catch(() => {})); return hay; }
  return red;
}
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET") return;
  const u = new URL(r.url);
  if (u.origin === location.origin){
    if (r.mode === "navigate"){ if (/\/(index\.html)?$/.test(u.pathname)) e.respondWith(pagina(e, r)); }
    else if (/\/(css|js|datos|img|fuentes)\/|\.(png|webmanifest)$/.test(u.pathname)) e.respondWith(archivo(e, r));
  } else if (r.destination === "image" && /^(media\.api-sports\.io|a\.espncdn\.com)$/.test(u.hostname)) e.respondWith(foto(e, r));
});
