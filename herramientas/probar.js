// Recorre toda la app como un usuario y dice OK o qué falla. Uso: node herramientas/probar.js [datos|rapido] [fotos=/carpeta]
//   datos: solo revisa lo escrito en index.html, en un segundo y sin Playwright. rapido: eso y la app en celu claro y compu oscuro,
//   con el reloj en ACTUALIZADO. fotos: además guarda una captura de cada pantalla.
// parte=1/3: hace solo ese tercio de los pasos, para correr tres a la vez y tardar menos (hay que correr las tres).
// Necesita Playwright con Chromium en la máquina (no es parte de la app). ESPN, titulares, fotos y escudos van simulados: no toca internet.
const fs = require("fs"), path = require("path"), http = require("http"), zlib = require("zlib"), raiz = path.join(__dirname, "..");
const args = process.argv.slice(2), rapido = args.includes("rapido"), fotos = (args.find(a => a.startsWith("fotos=")) || "").slice(6);
const [parte, partes] = (args.find(a => a.startsWith("parte=")) || "parte=1/1").slice(6).split("/").map(Number); let nPaso = 0;
const fallas = [], ok = (bien, que, detalle) => { if (!bien) fallas.push(que + (detalle ? ": " + detalle : "")); return bien; };
const espera = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Los datos de index.html: si falta una coma dice el renglón; si un dato está mal escrito, cuál ---------- */
const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
function leerDatos(){
  const ini = html.indexOf("/* ===================== DATOS"), abre = html.lastIndexOf("<script>", ini) + 8, cod = html.slice(abre, html.indexOf("</script>", ini)), vm = require("vm");
  try { return new vm.Script(cod + ";({ACTUALIZADO,FIXTURE,CLASICOS,JUGADOS,NOTAS,MF,MERCADO,P,FOTO,PLANTEL_INFO,CLUB_HOY})", {filename: "index.html", lineOffset: html.slice(0, abre).split("\n").length - 1}).runInNewContext({}, {timeout: 2000}); }
  catch(e){ const n = +(/index\.html:(\d+)/.exec(e.stack || "") || [])[1], l = html.split("\n"); console.log(`MAL  index.html, renglón ${n || "?"}: ${e.message}. Casi siempre falta una coma, una comilla o una llave ahí o al final del renglón de arriba.\n${n ? [n - 1, n].map(i => `       ${i}: ${(l[i - 1] || "").slice(0, 150)}`).join("\n") : ""}`); process.exit(1); }
}
const DATOS = leerDatos(), {FIXTURE} = DATOS;
const esDia = d => /^\d{4}-\d\d-\d\d$/.test(d || "") && !isNaN(Date.parse(d)) && new Date(d + "T00:00:00Z").toISOString().slice(0, 10) === d;
const diaAR = t => isNaN(Date.parse(t)) ? "" : new Date(Date.parse(t) - 3 * 36e5).toISOString().slice(0, 10), esWeb = u => /^https?:\/\/[^\s"]+$/.test(u || "");
const listaTitulos = () => { const w = {}; new Function("window", fs.readFileSync(path.join(raiz, "datos/titulos.js"), "utf8"))(w); return w.DATOS_TITULOS.titulos; };
function revisarDatos(){
  const {ACTUALIZADO, JUGADOS, NOTAS, MF, MERCADO, P, FOTO} = DATOS, TORNEOS = ["Apertura", "Clausura", "Copa Argentina", "Copa Libertadores", "Copa Sudamericana", "Recopa Sudamericana", "Supercopa Argentina", "Supercopa Internacional", "Recopa de Campeones"], mal = (d, x) => ok(false, d, x);
  if (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d-03:00$/.test(ACTUALIZADO) || !esDia(ACTUALIZADO.slice(0, 10)) || isNaN(Date.parse(ACTUALIZADO))) mal("ACTUALIZADO", `"${ACTUALIZADO}" tiene que ser como "2026-12-27T08:37:00-03:00"`);
  const orden = (l, n, sube) => l.forEach((x, i) => { if (i && (sube ? l[i - 1].d > x.d : l[i - 1].d < x.d)) mal(`${n}, ${x.d}`, "está fuera de orden"); if (l.findIndex(y => y.d === x.d) !== i) mal(`${n}, ${x.d}`, "hay dos partidos el mismo día"); });
  FIXTURE.forEach(p => { const q = `FIXTURE, ${p.d} ${p.r}`;
    if (!esDia(p.d)) mal(q, `d: "${p.d}" no es una fecha que exista`); if (!p.r || !p.n || !TORNEOS.includes(p.c)) mal(q, `falta r o n, o el torneo "${p.c}" no es uno de ${TORNEOS.join(", ")}`); if (!/^[LVN]$/.test(p.l)) mal(q, "l tiene que ser L, V o N");
    if (p.utc !== undefined && (!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\dZ$/.test(p.utc) || isNaN(Date.parse(p.utc)))) mal(q, `utc: "${p.utc}" tiene que ser como "2027-01-21T00:15:00Z", con Z`); else if (p.utc && diaAR(p.utc) !== p.d) mal(q, `utc cae el ${diaAR(p.utc)} en la Argentina y d dice ${p.d}`);
    if (p.tv !== undefined && !(Array.isArray(p.tv) && p.tv[0] && esWeb(p.tv[1]))) mal(q, 'tv tiene que ser ["canal", "https://la-fuente"]'); });
  orden(FIXTURE, "FIXTURE", true); orden(JUGADOS, "JUGADOS", false);
  JUGADOS.forEach(j => { const q = `JUGADOS, ${j.d} ${j.local} y ${j.visitante}`, deL = /^boca/i.test(j.local || "");
    if (!esDia(j.d)) mal(q, `d: "${j.d}" no es una fecha que exista`); else if (diaAR(ACTUALIZADO) && j.d > diaAR(ACTUALIZADO)) mal(q, "es posterior a ACTUALIZADO"); if (!j.torneo || !j.local || !j.visitante || !(deL || /^boca/i.test(j.visitante || ""))) mal(q, "falta torneo, local o visitante, o ninguno es Boca");
    if (![j.gl, j.gv].every(Number.isInteger)) mal(q, "gl y gv tienen que ser números sin comillas"); else { const [f, c] = deL ? [j.gl, j.gv] : [j.gv, j.gl], res = f > c ? "g" : f < c ? "p" : "e"; if (j.res && j.res !== res) mal(q, `res: "${j.res}", pero con ${j.gl}-${j.gv} es "${res}" (los penales no cuentan)`); if (j.pen && (f !== c || !/^\d+-\d+$/.test(j.pen))) mal(q, 'pen va como "4-3", primero Boca, y solo si empataron'); }
    if (!(j.fuente || []).length || !j.fuente.every(x => x[0] && esWeb(x[1]))) mal(q, "falta la fuente o su link"); });
  NOTAS.forEach(n => { const q = `NOTAS, «${String(n.t).slice(0, 45)}»`, [d, m] = String(n.f).split("/").map(Number);
    if (!/^\d{1,2}\/\d{1,2}$/.test(n.f) || !esDia(`2028-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`)) mal(q, `f: "${n.f}" no existe`); if (!["mercado", "club", "politica", "polemica", "equipo"].includes(n.cat)) mal(q, `cat: "${n.cat}" no existe`);
    if (!["si", "casi", "no", ""].includes(n.tono)) mal(q, `tono: "${n.tono}" no existe`); if (n.fir !== undefined && ![0, 1, 2, 3, 4].includes(n.fir)) mal(q, "fir va de 1 a 4"); if (!n.t || !n.x || !n.est) mal(q, "falta t, x o est"); if (!(n.s || []).length || !n.s.every(x => x[0] && esWeb(x[1]))) mal(q, "falta la fuente o su link"); });
  Object.entries(MF).forEach(([k, v]) => { if (!v[0] || !esWeb(v[1])) mal(`MF, ${k}`, "tiene que ser [nombre, link]"); });
  [...MERCADO.llegan, ...MERCADO.salen].forEach(m => { const q = `MERCADO, ${m.j}`; if (!MF[m.s]) mal(q, `s: "${m.s}" no está en MF`); if (!["si", "casi", "no", ""].includes(m.tono)) mal(q, `tono: "${m.tono}" no existe`); if (!m.j || !m.de || !m.est || !m.x) mal(q, "falta j, de, est o x"); if (m.camiseta !== undefined && !P.some(p => p && p[0] === m.camiseta && p[1] === m.j)) mal(q, `camiseta ${m.camiseta} no es de ${m.j} en P: si ya se fue, borrarle camiseta`); });
  Object.entries(MERCADO.fechas || {}).forEach(([k, v]) => { if (k === "s" ? !MF[v] : !esDia(v)) mal("MERCADO, fechas", `${k}: "${v}"`); });
  P.forEach((p, i) => { if (!Array.isArray(p) || p.length !== 6) return mal(`P, renglón ${i + 1} (${p && p[1] || "vacío"})`, "tiene que ser [número, nombre, puesto, edad, país, dato]; fijate si falta una coma"); if (!Number.isInteger(p[0]) || !p[1] || !["ARQ", "DEF", "MED", "DEL"].includes(p[2]) || !(p[3] === null || Number.isInteger(p[3]))) mal(`P, ${p[1]}`, "número, puesto (ARQ, DEF, MED, DEL) o edad mal"); const o = P.findIndex(x => x && x[0] === p[0]); if (o !== i) mal(`P, ${p[1]}`, `tiene la ${p[0]}, igual que ${P[o][1]}`); });
  const LISTA = listaTitulos(); JUGADOS.filter(j => j.titulo).forEach(j => { if (!LISTA.some(t => t.fecha_consagracion === j.d)) mal(`JUGADOS, ${j.d}, ${j.titulo}`, 'falta el título en datos/fuente/titulos.json (con esa fecha_consagracion) y correr "node herramientas/armar-datos.js"'); });
  Object.keys(FOTO).forEach(n => { if (!P.some(p => p && p[1] === n)) mal(`FOTO, ${n}`, "no hay nadie con ese nombre en P"); });
}
const revisarCodigo = () => {
  fs.readdirSync(path.join(raiz, "js")).filter(x => x.endsWith(".js")).forEach(x => { const t = fs.readFileSync(path.join(raiz, "js", x), "utf8"); if (/\(\?<[=!]/.test(t)) ok(false, "js/" + x, "usa (?<= o (?<!, que en un iPhone con iOS 16.3 o anterior rompe el archivo entero"); });
  const {calcular, puestas} = require("./version"), v = calcular(), h = puestas(html); ok(h.length === 1 && h[0] === v, "Cambió css/, js/, datos/ o img/", "correr node herramientas/version.js");
};
{ const t = (que, f) => { const n = fallas.length; f(); console.log(`${fallas.length === n ? "OK   " : "MAL  "}${que}`); fallas.slice(n).forEach(x => console.log("       " + x)); };
  t("Datos de index.html: fechas, resultados, claves y fuentes", revisarDatos); if (!args.includes("datos")) t("Código: iPhone viejos y versión al día", revisarCodigo);
  if (args.includes("datos")){ console.log(fallas.length ? `\nHay ${fallas.length} cosas para arreglar.` : "\nOK: los datos están bien."); process.exit(fallas.length ? 1 : 0); } }
let chromium; try { ({chromium} = require("playwright")); } catch(e){ console.error("Falta Playwright: npm i -g playwright && npx playwright install chromium"); process.exit(2); }

/* ---------- Servidor del repo, comprimido como GitHub Pages ---------- */
const TIPOS = {html: "text/html;charset=utf-8", js: "text/javascript;charset=utf-8", css: "text/css", json: "application/json", webmanifest: "application/manifest+json", svg: "image/svg+xml", png: "image/png", webp: "image/webp", woff2: "font/woff2", ics: "text/calendar"};
const servir = () => new Promise(listo => { const s = http.createServer((q, r) => {
  let u = decodeURIComponent(q.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; const f = path.join(raiz, u), ext = path.extname(f).slice(1);
  if (!f.startsWith(raiz) || !fs.existsSync(f)){ r.writeHead(404); return r.end(); }
  const gz = /^(html|js|css|json|svg|webmanifest|ics)$/.test(ext); r.writeHead(200, {"content-type": TIPOS[ext] || "application/octet-stream", ...(gz ? {"content-encoding": "gzip"} : {})}); r.end(gz ? zlib.gzipSync(fs.readFileSync(f)) : fs.readFileSync(f));
}).listen(0, () => listo({url: `http://localhost:${s.address().port}/`, cerrar: () => s.close()})); });

/* ---------- Internet simulada ---------- */
const LIGA = {"Copa Argentina": "arg.copa", Apertura: "arg.1", Clausura: "arg.1", "Recopa Sudamericana": "conmebol.recopa", "Copa Libertadores": "conmebol.libertadores"};
const dibujo = foto => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">${foto ? '<rect width="100" height="100" fill="#cfd8ea"/><circle cx="50" cy="40" r="20" fill="#8a6a52"/><path d="M14 100c2-26 16-36 36-36s34 10 36 36z" fill="#002a7a"/>' : '<path d="M14 10h72v44c0 22-18 32-36 40-18-8-36-18-36-40z" fill="#b8323a"/><path d="M38 10h24v82l-12 5-12-5z" fill="#fff"/>'}</svg>`;
function eventos(liga, ahora, hoyEs){ // los partidos del fixture: los que ya pasaron, con un resultado inventado; el de hoy, según hoyEs
  const hoy = new Date(ahora - 3 * 36e5).toISOString().slice(0, 10);
  return FIXTURE.filter(p => LIGA[p.c] === liga && p.d.startsWith("2027")).map(p => {
    const i = FIXTURE.indexOf(p), fecha = p.utc || p.d + "T23:30:00Z", estado = p.d < hoy ? "post" : p.d === hoy ? hoyEs : "pre", g = i ? [i * 7 % 4, i * 5 % 3] : [2, 1], conGol = estado !== "pre";
    const eq = (id, n, lado, s) => ({homeAway: lado, team: {id, displayName: n, logos: [{href: `https://a.espncdn.com/i/teamlogos/soccer/500/${id}.png`}]}, ...(conGol ? {score: {value: s, displayValue: String(s)}} : {})});
    const status = {type: {state: estado === "susp" ? "post" : estado, completed: estado === "post", detail: estado === "post" ? "FT" : "", shortDetail: estado === "post" ? "FT" : "67'", name: estado === "susp" ? "STATUS_POSTPONED" : ""}, displayClock: "67'"};
    const boca = eq("5", "Boca Juniors", p.l === "V" ? "away" : "home", g[0]), riv = eq(String(100 + i), p.r, p.l === "V" ? "home" : "away", g[1]);
    return {id: String(900 + i), date: fecha, status, competitions: [{status, timeValid: true, neutralSite: p.l === "N", venue: {fullName: p.l === "L" ? "La Bombonera" : "Estadio de " + p.r}, competitors: [boca, riv]}]};
  });
}
const PLANTEL = DATOS.P;
function planilla(){
  const de = pu => PLANTEL.filter(p => p[2] === pu), once = [...de("ARQ").slice(0, 1).map(p => [p, "G"]), ...de("DEF").slice(0, 4).map((p, i) => [p, ["RB", "CD-R", "CD-L", "LB"][i]]), ...de("MED").slice(0, 3).map((p, i) => [p, ["CM-R", "DM", "CM-L"][i]]), ...de("DEL").slice(0, 3).map((p, i) => [p, ["RF", "F", "LF"][i]])];
  const j = ([p, pos], x = {}) => ({jersey: String(p[0]), athlete: {displayName: p[1]}, position: {abbreviation: pos}, starter: true, plays: [], ...x});
  return {rosters: [{team: {id: "5", displayName: "Boca Juniors"}, formation: "4-3-3", roster: [...once.map((x, i) => j(x, i === 9 ? {plays: [{didScore: true, clock: {displayValue: "12'"}}, {didScore: true, clock: {displayValue: "51'"}}]} : {})), j([de("DEL")[3], "F"], {starter: false, subbedIn: true, plays: [{substitution: true, clock: {displayValue: "60'"}}]})]},
    {team: {id: "100", displayName: "El rival"}, formation: "4-4-2", roster: [{jersey: "9", athlete: {displayName: "Nueve Inventado"}, position: {abbreviation: "F"}, starter: true, plays: [{didScore: true, clock: {displayValue: "30'"}}]}]}]};
}
const EQUIPOS = [...new Set(FIXTURE.map(p => p.r).filter(r => !/Atenas|Palmeiras/.test(r)))].concat("Boca Juniors");
const TITULARES = [["mercado", "Merentiel: Boca rechazó otra oferta de México"], ["mercado", "El pedido de Boca por Merentiel"], ["equipo", "Arruabarrena prepara la pretemporada"], ["politica", "Riquelme habló de las elecciones en Boca"], ["club", "Boca presentó el balance y las obras de la Bombonera"], ["polemica", "Cruce picante antes del superclásico"]];
async function internet(ctx, {ahora, red, hoyEs = "pre"}){
  await ctx.route(u => u.hostname !== "localhost", r => {
    const u = r.request().url(), da = o => r.fulfill({json: o, headers: {"access-control-allow-origin": "*"}}), t = +new Date(ahora);
    if (red === false) return r.abort();
    if (r.request().resourceType() === "image") return r.fulfill({body: dibujo(/players/.test(u)), contentType: "image/svg+xml"});
    if (/noticias\.json/.test(u)) return da({t: new Date(t - 36e5).toISOString(), n: TITULARES.map(([cat, x], i) => ({cat, t: x, m: ["Olé", "TyC Sports", "La Nación"][i % 3], u: "https://ejemplo.com/" + i, f: new Date(t - (i + 1) * 5e6).toISOString()})), e: {}});
    const liga = (/soccer\/([a-z.0-9]+)\//.exec(u) || [])[1];
    if (/schedule\?season=2027/.test(u)) return da({events: eventos(liga, t, hoyEs)});
    const dia = (/dates=(\d{8})/.exec(u) || [])[1]; if (dia) return da({events: eventos(liga, t, hoyEs).filter(e => new Date(new Date(e.date) - 3 * 36e5).toISOString().slice(0, 10).replace(/-/g, "") === dia)});
    if (/standings/.test(u)){ const vale = t > Date.parse("2027-01-26"); return da({children: ["Group A", "Group B"].map((name, k) => ({name, standings: {season: 2027, entries: EQUIPOS.filter((_, i) => i % 2 === k).map((n, i) => ({team: {displayName: n, logos: [{href: `https://a.espncdn.com/i/teamlogos/soccer/500/${i}.png`}]}, stats: Object.entries({gamesPlayed: vale ? 4 : 0, wins: vale ? 1 + i % 3 : 0, ties: 0, losses: vale ? 3 - i % 3 : 0, pointsFor: 4, pointsAgainst: 3, pointDifferential: 1, points: vale ? 3 + i % 3 * 3 : 0, rank: i + 1}).map(([name, value]) => ({name, value}))}))}}))}); }
    if (/roster/.test(u)) return da({athletes: PLANTEL.map((p, i) => ({jersey: String(p[0]), displayName: p[1], age: p[3], statistics: {splits: {categories: [{stats: [{name: "appearances", value: 1}, {name: "totalGoals", value: i % 9 ? 0 : 1}, {name: "goalAssists", value: 0}, {name: "yellowCards", value: 0}, {name: "redCards", value: 0}]}]}}}))});
    if (/summary/.test(u)) return da(planilla());
    return r.abort();
  });
}

/* ---------- Qué se mira en cada pantalla ---------- */
const RUTAS = ["inicio", "fixture/viene", "fixture/jugados", "fixture/numeros", "fixture/tablas", "noticias", "plantel/jugadores", "plantel/once", "plantel/goles", "club", "club/titulos", "club/idolos", "club/historia", "club/camisetas", "club/river", "club/bombonera", "club/cancha", "club/hoy", "club/mas", "juego"];
const VIEJAS = {hoy: "inicio/", calendario: "fixture/viene", historial: "fixture/jugados", titulos: "club/titulos", bombonera: "club/bombonera", river: "club/river", juego: "juego/", inicio: "inicio/", "cualquier-cosa": "inicio/", "%": "inicio/"};
const revisar = (celu) => { // corre adentro de la página
  const l = [], capa = [...document.querySelectorAll(".velo")].pop() || document.querySelector(".vista:not([hidden])"), ve = e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && getComputedStyle(e).visibility !== "hidden" && !e.closest(".oculto,[inert]"); };
  const seña = e => `${e.tagName.toLowerCase()}.${String(e.className.baseVal ?? e.className).split(" ")[0]} «${(e.textContent || e.getAttribute("aria-label") || "").trim().slice(0, 30)}»`;
  if (document.documentElement.scrollWidth > innerWidth + 1) l.push(`scroll horizontal (${document.documentElement.scrollWidth})`);
  const t = capa.innerText, malo = /undefined|\bNaN\b|\[object|\bnull\b|\]\(http|\*\*/.exec(t); if (malo) l.push("texto roto: " + t.slice(Math.max(0, malo.index - 25), malo.index + 25).replace(/\n/g, " "));
  if (t.trim().length < 40) l.push("pantalla vacía");
  if (/No se pudo mostrar esta parte/.test(t)) l.push("la sección falló al dibujarse");
  const w = document.createTreeWalker(capa, NodeFilter.SHOW_TEXT), chicas = new Set(); while (w.nextNode()){ const p = w.currentNode.parentElement; if (!w.currentNode.data.trim() || p.closest("svg") || !ve(p)) continue; if (parseFloat(getComputedStyle(p).fontSize) < 12.95) chicas.add(seña(p)); } if (chicas.size) l.push("letra de menos de 13px: " + [...chicas].slice(0, 3).join(", "));
  if (celu){ const ch = [...capa.querySelectorAll("button,select,input,a.boton,.segmentos a,summary")].filter(e => { if (!ve(e) || e.type === "file") return false; const b = e.getBoundingClientRect(); if (b.width < 2) return false; return b.height < 43.5 || b.width < 23.5; }); if (ch.length) l.push("botones de menos de 44px: " + [...new Set(ch.map(e => seña(e) + " " + Math.round(e.getBoundingClientRect().height)))].slice(0, 3).join(", ")); }
  const sinNombre = [...capa.querySelectorAll("button,a[href]")].filter(e => ve(e) && !e.closest("[aria-hidden=true]") && !e.textContent.trim() && !e.getAttribute("aria-label") && !e.querySelector("[aria-label],img[alt]:not([alt=''])")); if (sinNombre.length) l.push("botón sin nombre: " + seña(sinNombre[0]) + sinNombre[0].outerHTML.slice(0, 90));
  const rotas = [...document.images].filter(i => i.complete && !i.naturalWidth && i.src.startsWith(location.origin)); if (rotas.length) l.push("imagen rota: " + rotas[0].src);
  const h1 = [...capa.querySelectorAll("h1")].filter(ve).length; if (!capa.classList.contains("velo") && h1 > 1) l.push(h1 + " títulos h1");
  return l;
};

(async () => {
  const S = await servir(), B = await chromium.launch({args: ["--use-gl=swiftshader", "--enable-unsafe-swiftshader"]});
  if (fotos) fs.mkdirSync(fotos, {recursive: true});
  async function abrir({ancho = 390, alto = ancho < 860 ? 844 : 800, tema = "claro", ahora = "2026-12-27T10:00:00-03:00", red = true, hoyEs, hash = "", sw = false, extra = ""}){
    const celu = ancho < 860, c = await B.newContext({viewport: {width: ancho, height: alto}, isMobile: celu, hasTouch: celu, deviceScaleFactor: fotos ? 2 : 1, colorScheme: tema === "oscuro" ? "dark" : "light", locale: "es-AR", timezoneId: "America/Argentina/Cordoba", serviceWorkers: sw ? "allow" : "block", acceptDownloads: true});
    if (!sw) await internet(c, {ahora, red, hoyEs});
    const p = await c.newPage(); p.errores = []; p.on("pageerror", e => p.errores.push(String(e.stack || e).split("\n").slice(0, 2).join(" "))); p.on("console", m => { if (m.type() === "error" && !/Failed to load resource|ERR_|CORS policy/.test(m.text())) p.errores.push(m.text().slice(0, 200)); });
    await p.goto(`${S.url}?ahora=${encodeURIComponent(ahora)}${extra}${hash && "#" + hash}`); await espera(500); return p;
  }
  const ir = async (p, r) => { await p.evaluate(h => { location.hash = "#" + h; }, r); await espera(r === "club/bombonera" ? 2500 : 450); await p.waitForFunction(() => !document.querySelector(".vista:not([hidden]) > .subvista:not([hidden]) .esqueleto,.vista:not([hidden]) > :not(.subvista) .esqueleto"), null, {timeout: 6000}).catch(() => ok(false, "#" + r, "quedó cargando")); };
  const donde = p => p.evaluate(() => { const a = Boca.actual(); return a.vista + "/" + a.sub; }), hojas = p => p.evaluate(() => document.querySelectorAll(".velo").length);
  const mirar = async (p, que, celu) => { (await p.evaluate(revisar, celu)).forEach(f => ok(false, que, f)); if (p.errores.length) ok(false, que, "error de JS: " + p.errores.splice(0).join(" / ")); };
  const paso = async (t, f) => { if (nPaso++ % partes !== parte - 1) return; const n = fallas.length, t0 = Date.now(); try { await f(); } catch(e){ ok(false, t, "se cortó: " + String(e.message || e).split("\n")[0]); } console.log(`${fallas.length === n ? "OK   " : "MAL  "}${t} (${Math.round((Date.now() - t0) / 1e3)} s)`); fallas.slice(n).forEach(x => console.log("       " + x)); };

  await paso("Archivos: sw.js nombra todo lo que hay", async () => {
    const sw = fs.readFileSync(path.join(raiz, "sw.js"), "utf8"), APP = new Function(sw.slice(sw.indexOf("const V ="), sw.indexOf("const conVersion")) + "return APP;")();
    const lee = d => fs.readdirSync(path.join(raiz, d), {withFileTypes: true}).flatMap(x => x.isDirectory() ? lee(d + "/" + x.name) : d + "/" + x.name), hay = ["css", "js", "img", "fuentes"].flatMap(lee).concat(fs.readdirSync(path.join(raiz, "datos")).filter(x => x.endsWith(".js")).map(x => "datos/" + x)).filter(x => !/-giro\.webp$|OFL\.txt$/.test(x));
    hay.forEach(x => ok(APP.includes(x), "falta en sw.js", x)); APP.slice(1).forEach(x => ok(fs.existsSync(path.join(raiz, x)), "sw.js nombra algo que no existe", x));
    const enlaces = [...html.matchAll(/(?:src|href)="((?:css|js|datos|img|fuentes)\/[^"?]+)[^"]*"/g)].map(m => m[1]); enlaces.forEach(x => ok(fs.existsSync(path.join(raiz, x)), "index.html pide algo que no existe", x));
  });
  await paso("Calendario: boca.ics tiene los mismos partidos que FIXTURE", async () => { const ics = fs.readFileSync(path.join(raiz, "boca.ics"), "utf8"); const l = FIXTURE.filter(p => !p.post); ok(ics.split("BEGIN:VEVENT").length - 1 === l.length, "cantidad de partidos", "correr node herramientas/calendario.js"); l.forEach(p => ok(ics.includes(p.utc ? "DTSTART:" + p.utc.replace(/[-:]/g, "") : "DTSTART;VALUE=DATE:" + p.d.replace(/-/g, "")), "correr node herramientas/calendario.js, falta", p.d + " " + p.r)); });
  await paso("Peso: Inicio baja menos de 450 KB", async () => {
    const c = await B.newContext({viewport: {width: 390, height: 844}, isMobile: true, hasTouch: true, deviceScaleFactor: 3, serviceWorkers: "block"}); await internet(c, {ahora: "2026-12-27T10:00:00-03:00", red: false}); const p = await c.newPage(), cdp = await c.newCDPSession(p), tam = {}, url = {}; await cdp.send("Network.enable");
    cdp.on("Network.responseReceived", e => { url[e.requestId] = e.response.url; }); cdp.on("Network.loadingFinished", e => { tam[e.requestId] = e.encodedDataLength; });
    await p.goto(S.url); await espera(2000); const l = Object.keys(tam).filter(k => (url[k] || "").startsWith(S.url)), kb = Math.round(l.reduce((s, k) => s + tam[k], 0) / 1024); console.log(`       Inicio: ${kb} KB en ${l.length} archivos`); if (args.includes("pesos")) l.sort((a, b) => tam[b] - tam[a]).forEach(k => console.log("       " + Math.round(tam[k] / 1024), url[k].slice(S.url.length))); ok(kb < 450, "Inicio pesa", kb + " KB"); await c.close();
  });

  const RELOJES = [[DATOS.ACTUALIZADO, "el día de ACTUALIZADO", {}], ["2026-12-27T10:00:00-03:00", "27-12", {}], ["2026-12-27T10:00:00-03:00", "27-12 sin internet", {red: false}], ["2027-01-20T19:00:00-03:00", "20-1 previa", {hoyEs: "pre"}], ["2027-01-20T21:40:00-03:00", "20-1 en vivo", {hoyEs: "in"}], ["2027-01-20T23:30:00-03:00", "20-1 terminado", {hoyEs: "post"}], ["2027-01-20T21:20:00-03:00", "20-1 postergado", {hoyEs: "susp"}], ["2027-01-25T10:00:00-03:00", "25-1", {}], ["2027-12-28T10:00:00-03:00", "28-12-2027 sin fixture", {}]];
  const PANTALLAS = [[390, "claro"], [390, "oscuro"], [1280, "claro"], [1280, "oscuro"]];
  for (const [ahora, nombre, o] of rapido ? RELOJES.slice(0, 1) : RELOJES) for (const [ancho, tema] of rapido ? [PANTALLAS[0], PANTALLAS[3]] : PANTALLAS) await paso(`Todas las pantallas, ${nombre}, ${ancho} ${tema}`, async () => {
    const p = await abrir({ancho, tema, ahora, ...o});
    for (const r of RUTAS){ await ir(p, r); await mirar(p, `#${r}`, ancho < 860);
      if (r === "inicio" && ancho >= 860) ok(await p.evaluate(() => { const m = document.querySelector(".ini-marco"), h = document.querySelector(".ini-rival"), f = getComputedStyle(m, "::before"), a = m.getBoundingClientRect().top + parseFloat(f.top), b = h.getBoundingClientRect(); return f.display === "none" || Math.abs(a + parseFloat(f.height) / 2 - (b.top + b.height / 2)) < 6; }), "#inicio", "el nombre del rival no cae sobre la franja de oro");
      if (fotos){ const base = path.join(fotos, `${nombre === "27-12" ? "" : nombre.replace(/ /g, "-") + "_"}${r.replace("/", "-")}-${ancho}-${tema}`); await p.screenshot({path: base + ".png"}); if (nombre === "27-12"){ const alto = await p.evaluate(() => document.documentElement.scrollHeight); await p.setViewportSize({width: ancho, height: Math.min(alto, 7000)}); await espera(500); await p.screenshot({path: base + "-entera.png"}); await p.setViewportSize({width: ancho, height: ancho < 860 ? 844 : 800}); await espera(150); } } }
    await p.context().close();
  });
  for (const ancho of rapido ? [] : [320, 375, 768, 1920]) await paso(`Todas las pantallas a ${ancho} de ancho`, async () => { const p = await abrir({ancho, alto: ancho === 320 ? 568 : ancho === 375 ? 667 : 1000}); for (const r of RUTAS){ await ir(p, r); (await p.evaluate(revisar, false)).forEach(f => ok(false, `#${r}`, f)); } await p.context().close(); });

  for (const ancho of [390, 1280]) await paso(`Tocar todo a ${ancho}: hojas, filtros, desplegables y atrás`, async () => {
    const p = await abrir({ancho}), celu = ancho < 860, vistas = new Set();
    for (const r of RUTAS){
      await ir(p, r); if (r === "club/bombonera") continue;
      // Todas las hojas que se pueden abrir desde acá (hasta 4 de cada tipo); atrás tiene que cerrarlas
      const ab = await p.evaluate(() => { const por = {}; document.querySelectorAll(".vista:not([hidden]) [data-abrir]").forEach(b => { if (!b.offsetParent) return; const k = b.dataset.abrir.split(":")[0], l = por[k] = por[k] || []; if (!l.includes(b.dataset.abrir)) l.push(b.dataset.abrir); }); return Object.values(por).flatMap(l => l.filter((_, i) => i < 3 || i === l.length - 1)); });
      for (const a of ab){
        await p.evaluate(x => [...document.querySelectorAll(".vista:not([hidden]) [data-abrir]")].find(b => b.dataset.abrir === x && b.offsetParent).click(), a); await espera(350);
        if (!ok(await hojas(p) === 1, `#${r}`, `${a} no abrió una hoja`)) continue;
        await mirar(p, `#${r}, hoja ${a}`, celu); const tipo = a.split(":")[0]; if (fotos && !vistas.has(tipo + ancho)){ vistas.add(tipo + ancho); await p.screenshot({path: path.join(fotos, `hoja-${tipo}-${ancho}-claro.png`)}); } await p.goBack(); await espera(160); ok(await hojas(p) === 0 && await donde(p) === (r.includes("/") ? r : r + "/"), `#${r}`, `atrás no cerró ${a}`);
      }
      const n = await p.evaluate(() => { const c = [...document.querySelectorAll(".vista:not([hidden]) :is(.chip,.segmentos button)")].filter(b => b.offsetParent); c.forEach((b, i) => { b.dataset.prueba = i; }); return c.length; });
      for (let i = 0; i < n; i++){ const hubo = await p.evaluate(k => { const b = document.querySelector(`.vista:not([hidden]) [data-prueba="${k}"]`); if (!b || !b.offsetParent) return ""; b.click(); return b.innerText; }, i); if (hubo){ await espera(90); await mirar(p, `#${r}, filtro ${hubo}`, celu); if (await hojas(p)){ await p.goBack(); await espera(150); } } }
      await p.evaluate(() => document.querySelectorAll(".vista:not([hidden]) details").forEach(d => { d.open = true; })); await espera(120); await mirar(p, `#${r}, desplegado`, celu);
    }
    await p.context().close();
  });
  await paso("Direcciones viejas, pestañas, atrás, tema y teclado", async () => {
    const p = await abrir({});
    for (const [h, va] of Object.entries(VIEJAS)){ await ir(p, h); ok(await donde(p) === va, "#" + h, "fue a " + await donde(p)); }
    await ir(p, "inicio"); for (const v of ["fixture", "noticias", "plantel", "club"]){ await p.tap(`.pestanas [data-v=${v}]`); await espera(250); ok((await donde(p)).startsWith(v), "pestaña " + v); }
    await p.goBack(); await espera(250); ok((await donde(p)).startsWith("plantel"), "atrás entre pestañas", await donde(p));
    await p.tap("#tema"); ok(await p.evaluate(() => document.documentElement.dataset.tema) === "oscuro", "cambiar el tema"); await p.reload(); await espera(400); ok(await p.evaluate(() => document.documentElement.dataset.tema) === "oscuro", "el tema se recuerda");
    await p.tap("#lupa"); await espera(300); ok(await hojas(p) === 1, "la lupa abre la búsqueda"); await p.keyboard.press("Escape"); await espera(200); ok(await hojas(p) === 0, "Escape cierra"); await mirar(p, "navegar", true); await p.context().close();
  });
  await paso("Buscador", async () => {
    const p = await abrir({ancho: 1280});
    // lo que cambia todos los días se busca con los datos cargados; lo fijo es solo historia y secciones
    const del = await p.evaluate(() => { const m = MERCADO.llegan[0] || MERCADO.salen[0], j = Boca.jugadores()[0], f = Boca.proximo(); return [j && [j.nombre, j.nombre], m && [m.j, m.j], f && [`${+f.d.slice(8)}/${+f.d.slice(5, 7)}`, f.r]].filter(Boolean); });
    for (const [q, hay] of [...del, ["river", "River"], ["2000", "2000"], ["palermo", "Palermo"], ["tablas", "Tablas"], ["trivia", "Trivia"], ["xyzw", "No encontré"]]){
      await p.keyboard.press("Control+k"); await espera(200); await p.fill("#bus-q", q); await espera(350); ok((await p.innerText("#bus-lista")).includes(hay), `buscar «${q}»`, "no aparece " + hay); await mirar(p, `buscar «${q}»`, false);
      if (hay !== "No encontré"){ await p.keyboard.press("Enter"); await espera(700); ok(!p.errores.length && !(await p.$("#bus-q") && await p.evaluate(() => [...document.querySelectorAll(".velo")].pop().querySelector("#bus-q"))), `Enter en «${q}»`, "no llevó a ningún lado"); }
      for (let i = 0; i < 4 && await hojas(p); i++){ await p.keyboard.press("Escape"); await espera(200); }
    }
    await p.context().close();
  });
  await paso("Juegos", async () => {
    const p = await abrir({hash: "juego"}); await espera(500);
    for (let i = 0; i < 9; i++){ const b = await p.$(".jue-dia [data-paso]"); if (!b || !await b.isVisible()) break; await b.click(); await espera(350); } await mirar(p, "jugador del día", true); ok(await p.$(".jue-dia.listo"), "el jugador del día", "no terminó al gastar las pistas");
    for (const [que, op] of [["trivia", ".jue-ops button"], ["quien:cara", ".jue-ops button"], ["quien:numero", ".jue-ops button"]]){ await p.evaluate(x => Boca.abrir("juego", x), que); await espera(500); ok(await hojas(p) === 1, que, "no abrió");
      for (let i = 0; i < 30; i++){ const x = await p.evaluate(() => { const v = [...document.querySelectorAll(".velo")].pop(); const b = [...v.querySelectorAll(".hoja-cuerpo button:not([disabled])")].filter(b => b.offsetParent && !b.dataset.abrir && !b.classList.contains("chip")); const sig = b.find(y => /siguiente|cómo te fue|resultado|empezar|jugar\b/i.test(y.innerText)); if (/De nuevo|Otra ronda|Jugar de nuevo|Otra vez/.test(v.innerText)) return "fin"; (sig || b[0] || {click(){}}).click(); return ""; }); await espera(120); if (x) break; }
      await mirar(p, que, true); await p.goBack(); await espera(250); }
    await p.evaluate(() => { document.querySelectorAll(".jue-pro button[data-gol]").forEach(b => b.click()); const g = document.querySelector("[data-guarda]"); if (g) g.click(); }); await espera(200); ok(await p.evaluate(() => Object.keys(localStorage).some(k => /pron/.test(k))), "pronóstico", "no se guardó"); await mirar(p, "pronóstico", true); await p.context().close();
  });
  await paso("Sin conexión: abre todo desde lo guardado", async () => {
    const p = await abrir({sw: true, extra: "&sw=1"}); for (let i = 0; i < 40; i++){ if (await p.evaluate(async () => !!navigator.serviceWorker.controller)) break; await espera(250); }
    await p.context().setOffline(true); S.cerrar(); await p.reload(); await espera(900); ok(await p.evaluate(() => !document.querySelector("#sin-red").hidden), "no avisa que está sin conexión");
    for (const r of RUTAS){ await ir(p, r); await mirar(p, `sin conexión #${r}`, true); if (r === "club/bombonera") ok(await p.$(".bom-lista"), "sin conexión", "la Bombonera 3D no abrió"); } await p.context().close();
  });
  await B.close(); S.cerrar();
  console.log(fallas.length ? `\nHay ${fallas.length} cosas para arreglar.` : "\nOK: todo anda."); process.exit(fallas.length ? 1 : 0);
})();
