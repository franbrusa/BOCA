// Noticias: lo importante elegido a mano (NOTAS), el mercado (MERCADO) y los titulares automáticos, agrupados por historia.
// Fechas del mercado: si en index.html se agrega  fechas:{abre:"AAAA-MM-DD", cierra:"AAAA-MM-DD", s:"clave de MF"}  adentro de MERCADO,
// aparece sola la cuenta de los días que quedan. Sin eso no se muestra ninguna fecha.
(function(){
"use strict";
const {esc, link, icono} = Boca, CAT = Boca.CATEGORIAS;
let raiz = null, tema = "todo", lado = "llegan", todasNotas = false, todosMov = false, cuantos = 6;
const $ = s => raiz && raiz.querySelector(s);
const notas = () => typeof NOTAS === "undefined" ? [] : NOTAS;
const merc = () => typeof MERCADO === "undefined" ? {llegan: [], salen: []} : MERCADO;

/* ---------- Leídas y guardadas: quedan en el teléfono ---------- */
const clave = t => { let h = 5381; for (const c of Boca.sinTilde(t)) h = (h * 33 ^ c.charCodeAt(0)) >>> 0; return h.toString(36); };
const leidas = () => Boca.leer("noticias-leidas", []);
const leida = t => leidas().includes(clave(t));
function leer(t){
  const k = clave(t), l = leidas(); if (!l.includes(k)) Boca.guardar("noticias-leidas", [k, ...l].slice(0, 600));
  if (raiz) raiz.querySelectorAll(`[data-k="${k}"]`).forEach(x => { x.classList.add("not-leida"); const v = x.querySelector(".not-visto"); if (v) v.hidden = false; });
  pintarEstado();
}
const guardadas = () => Boca.leer("noticias-guardadas", []);
const guardada = t => guardadas().some(x => x.t === t);
function guardar(n){
  const l = guardadas(), esta = l.some(x => x.t === n.t);
  Boca.guardar("noticias-guardadas", esta ? l.filter(x => x.t !== n.t) : [n, ...l].slice(0, 80));
  document.querySelectorAll(`[data-guardar="${clave(n.t)}"]`).forEach(b => ponerGuardar(b, !esta));
  Boca.cartel(esta ? "Sacada de guardadas" : "Guardada para después"); pintarEstado();
}
const SENAL = Boca.icono("guardar");
const porClave = {}; // lo que se puede guardar desde un botón
const anotar = n => { porClave[clave(n.t)] = n; return clave(n.t); };
const botonGuardar = (n, conTexto) => { const si = guardada(n.t); return `<button type="button" class="${conTexto ? "boton linea" : "boton-icono"} not-guardar" data-guardar="${anotar(n)}" aria-pressed="${si}"${conTexto ? "" : ` aria-label="Guardar para después: ${esc(n.t)}"`}>${SENAL}${conTexto ? `<span>${si ? "Guardada" : "Guardar"}</span>` : ""}</button>`; };
const ponerGuardar = (b, si) => { b.setAttribute("aria-pressed", si); const s = b.querySelector("span"); if (s) s.textContent = si ? "Guardada" : "Guardar"; };
document.addEventListener("click", e => { const b = e.target.closest("[data-guardar]"); if (b && porClave[b.dataset.guardar]) guardar(porClave[b.dataset.guardar]); });

/* ---------- Fechas y nombres ---------- */
// "26/12" al día completo: si cae más de una semana adelante, es del año pasado
function dia(f){ const [d, m] = String(f).split("/").map(Number); if (!d || !m) return ""; const a = Boca.anio(), r = x => `${x}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`; return r(a) > Boca.sumarDias(Boca.hoy(), 7) ? r(a - 1) : r(a); }
const cuando = f => { const d = dia(f); if (!d) return esc(f); const n = Boca.dias(d, Boca.hoy()); return n === 0 ? "hoy" : n === 1 ? "ayer" : Boca.fecha(d, "media"); };
const reg = t => t.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// ¿El texto habla de esta persona? El apellido solo vale si no lo antecede otro nombre ("Tobías Ramírez" no es Juan Ramírez)
function nombra(texto, nombre){
  if (texto.includes(nombre)) return true;
  const ap = Boca.apellido(nombre), m = new RegExp(`(^|[^\\p{L}])${reg(ap)}(?![\\p{L}])`, "u").exec(texto); if (!m) return false;
  const quienes = new Set([...merc().llegan, ...merc().salen].map(x => x.j).concat(Boca.jugadores().map(j => j.nombre)).filter(x => Boca.apellido(x) === ap)); if (quienes.size > 1) return false;
  const antes = texto.slice(0, m.index + m[1].length).match(/(\p{L}+)\s$/u);
  return !antes || !/^\p{Lu}/u.test(antes[1]) || nombre.split(" ").includes(antes[1]);
}
const delPlantel = t => Boca.jugadores().filter(j => nombra(t, j.nombre)).sort((a, b) => t.indexOf(a.apellido) - t.indexOf(b.apellido))[0] || null;

/* ---------- Titulares: mismas historias juntas ---------- */
const COMUNES = new Set("boca juniors riquelme xeneize futbol futbolista futbolistas jugador jugadores para por con sin que los las del una uno unos sus como cual cuales cuanto cuando quien quienes tras ante entre sobre desde hasta esta este esto pero mas muy fue ser hay son dos tres hoy ayer club equipo hincha hinchas argentina argentino".split(" "));
const raices = t => [...new Set((Boca.sinTilde(t).match(/[a-z0-9]{3,}/g) || []).filter(w => !COMUNES.has(w)).map(w => w.slice(0, 5)))];
const medio = m => String(m || "").replace(/^[»\s]+/, "").replace(/^https?:\/\/(www\.)?/, "").replace(/\/+$/, "").replace(/\s*\|.*$/, "").trim();
let historias = [];
function agrupar(){
  const vistos = new Set(), l = Boca.titulares().notas.map(n => ({...n, m: medio(n.m), k: raices(n.t)}))
    .filter(n => /[a-záéíóú]/i.test(n.m) && !vistos.has(n.t + n.m) && vistos.add(n.t + n.m));
  const veces = {}; l.forEach(n => n.k.forEach(k => { veces[k] = (veces[k] || 0) + 1; }));
  const peso = a => a.reduce((s, k) => s + Math.log(1 + l.length / veces[k]), 0);
  const parecido = (a, b) => { const c = a.k.filter(k => b.k.includes(k)); return c.length < 2 ? 0 : peso(c) / Math.min(peso(a.k), peso(b.k)); };
  const gente = [...merc().llegan, ...merc().salen].map(x => x.j), todos = [...new Set(gente.concat(Boca.jugadores().map(j => j.nombre)))], g = [];
  l.forEach(n => {
    const de = todos.filter(j => nombra(n.t, j)), quien = de.length === 1 && gente.includes(de[0]) && !/^boca hoy/i.test(n.t) ? de[0] : "";
    let mejor = null, max = 0;
    if (quien) mejor = g.find(h => h.quien === quien);
    else g.forEach(h => { if (h.quien) return; const v = h.notas.reduce((s, x) => s + parecido(n, x), 0) / h.notas.length; if (v > max){ max = v; mejor = h; } });
    if (mejor && (quien || max >= .35)) mejor.notas.push(n); else g.push({quien, notas: [n]});
  });
  historias = g.map(h => {
    const medios = [...new Set(h.notas.map(n => n.m))], c = {}; h.notas.forEach(n => { c[n.cat] = (c[n.cat] || 0) + 1; });
    // el título que mejor resume a todos los del grupo
    const guia = h.notas.length < 3 ? h.notas[0] : h.notas.map(n => [h.notas.reduce((s, x) => s + parecido(n, x), 0), n]).sort((a, b) => b[0] - a[0])[0][1];
    return {...h, guia, medios, cat: Object.keys(c).sort((a, b) => c[b] - c[a])[0], f: h.notas[0].f};
  });
}
// Lo que más se repite, contando solo lo del último día y medio
const fuerza = h => new Set(h.notas.filter(n => Boca.ahora() - new Date(n.f) < 36 * 36e5).map(n => n.m)).size;

/* ---------- Piezas ---------- */
const visto = si => `<span class="not-visto"${si ? "" : " hidden"}> Leída.</span>`;
const datos = n => `${esc(CAT[n.cat] || "Boca")}, ${cuando(n.f)}.`;
const deNota = n => ({t: n.t, cat: n.cat, f: n.f, est: n.est, tono: n.tono, ...(n.fir === undefined ? {} : {fir: n.fir}), x: n.x, s: n.s});
const minutos = l => Math.max(1, Math.round(l.reduce((s, n) => s + (n.t + " " + n.x).split(/\s+/).length, 0) / 200));

function tapa(n, i, resto){
  const j = delPlantel(n.t), faltan = resto.filter(x => !leida(x.t)), l = faltan.length ? faltan : resto;
  return `<article class="not-tapa${j ? "" : " sola"}">
    ${j ? `<button type="button" class="not-tapa-cami" data-abrir="nota:${i}" tabindex="-1" aria-hidden="true">${Boca.camiseta(j.apellido, j.n, {alt: ""})}</button>` : ""}
    <div class="not-tapa-txt"><h2><button type="button" data-abrir="nota:${i}">${esc(n.t)}</button></h2>
    <p class="not-tapa-x">${Boca.texto(n.x)}</p>
    <div class="not-pie">${Boca.firmeza(n)}<span>${datos(n)}</span></div>
    ${resto.length > 1 ? `<div class="botones"><button type="button" class="boton" data-abrir="nota:${notas().indexOf(l[0])}">${faltan.length === resto.length || !faltan.length ? `Leer las ${resto.length} en ${Boca.plural(minutos(l), "minuto", "minutos")}` : faltan.length === 1 ? "Leer la que me falta" : `Seguir con las ${faltan.length} que faltan`}</button></div>` : ""}</div></article>`;
}
const media = (n, i) => `<li data-k="${clave(n.t)}" class="not-media${leida(n.t) ? " not-leida" : ""}"><button type="button" data-abrir="nota:${i}"><strong>${esc(n.t)}</strong><span class="not-x">${esc(n.x)}</span></button><div class="not-pie">${Boca.firmeza(n)}<span>${datos(n)}${visto(leida(n.t))}</span></div></li>`;
const chica = (n, i) => `<li data-k="${clave(n.t)}" class="${leida(n.t) ? "not-leida" : ""}"><button type="button" class="not-chica" data-abrir="nota:${i}"><strong>${esc(n.t)}</strong><span class="not-pie">${Boca.firmeza(n)}<span>${datos(n)}${visto(leida(n.t))}</span></span></button></li>`;

// La camiseta chica: con número si está en el plantel; si viene de otro club, lisa y con el escudo de donde está hoy
const clubDe = m => { const p = String(m.de).split(", "); return p.length > 1 && !/queda libre/.test(m.de) ? p[p.length - 1] : ""; };
const cami = (m, llega) => `<span class="not-cami" aria-hidden="true"><img src="img/camiseta-chica.webp" alt="" width="372" height="360" loading="lazy">${m.camiseta ? `<b>${esc(m.camiseta)}</b>` : ""}${llega && clubDe(m) ? Boca.escudo(clubDe(m)) : ""}</span>`;
const movimiento = (m, k, i) => `<li><button type="button" class="not-mov" data-abrir="mercado:${k}-${i}">${cami(m, k === "llegan")}<span class="not-mov-txt"><strong>${esc(m.j)}</strong><span>${esc(m.de)}</span>${Boca.firmeza(m)}</span>${icono("adelante", "chico")}</button></li>`;

// Pase cerrado: ya llegó o ya se fue
const cerrado = m => Boca.nivelFirmeza(m) === 4 || /^confirmado/i.test(m.est);

/* ---------- La plata: sale del texto de cada movimiento, solo si dice US$ y un número pegado a un verbo claro ---------- */
function plata(){
  const out = [];
  ["llegan", "salen"].forEach(k => merc()[k].forEach((m, i) => {
    let sujeto = "", hubo = false;
    m.x.split(/[.;]\s|,\s| y (?=pide|ofrece)/).forEach(c => {
      const r = /^((?:|.*?[^\p{L}])(ofrece|pide|rechazó|cláusula)(?!\p{L}).*?)\s*(US\$\s*)?(\d+(?:,\d+)?)(\s*millones)?/u.exec(c); if (!r) return;
      if (!(r[3] && r[5]) && !hubo) return; hubo = true;
      const antes = r[1].split(r[2])[0].trim(); if (antes && r[2] !== "cláusula") sujeto = antes;
      out.push({m, k, i, tipo: r[2], quien: sujeto, v: +r[4].replace(",", ".")});
    });
  }));
  return out;
}
const frase = p => p.tipo === "cláusula" ? "la cláusula" : `${p.quien} ${p.tipo}`.trim();
function bloquePlata(){
  const l = plata(); if (!l.length) return "";
  const max = l.filter(p => p.tipo === "pide").sort((a, b) => b.v - a.v)[0];
  const t = max ? `${max.quien} pide US$ ${Boca.numero(max.v, 1)} millones por ${Boca.apellido(max.m.j)}` : "La plata en juego";
  return `<details class="desplegable not-plata"${innerWidth >= 860 ? " open" : ""}><summary><h3>${esc(t)}</h3></summary><div>${Boca.graf.barras(l.sort((a, b) => b.v - a.v).map(p => ({t: `${p.m.j}: ${frase(p)}`, v: p.v, texto: `US$ ${Boca.numero(p.v, 1)} M`, destaca: p.tipo === "pide"})))}
    <p class="fuente">Millones de dólares, según las notas de cada movimiento. Tocá el jugador en la lista para ver la fuente.</p></div></details>`;
}

/* ---------- Cuándo abre y cierra ---------- */
function bloqueFechas(){
  const f = merc().fechas, hoy = Boca.hoy(), p = Boca.proximo();
  const debut = p ? (d => d > 0 ? `${d === 1 ? "Falta 1 día" : `Faltan ${d} días`} para el próximo partido.` : "")(Boca.dias(hoy, p.d)) : "";
  if (f && f.cierra){
    const q = Boca.dias(hoy, f.cierra), a = f.abre ? Boca.dias(hoy, f.abre) : 0, s = f.s && MF[f.s];
    const t = q < 0 ? "El mercado está cerrado" : a > 0 ? `El mercado abre en ${Boca.plural(a, "día", "días")}` : q === 0 ? "Hoy cierra el mercado" : `${q === 1 ? "Queda" : "Quedan"} ${Boca.plural(q, "día", "días")} de mercado`;
    const pct = f.abre ? Math.max(0, Math.min(100, Boca.dias(f.abre, hoy) / Math.max(1, Boca.dias(f.abre, f.cierra)) * 100)) : 0;
    return `<div class="not-fechas"><strong>${t}</strong>${f.abre ? `<i class="not-regla" aria-hidden="true"><b style="width:${pct.toFixed(1)}%"></b></i>` : ""}<p class="not-puntas">${f.abre ? `<span>${a > 0 ? "Abre" : "Abrió"} el ${Boca.fecha(f.abre, "media")}</span>` : ""}<span>${q < 0 ? "Cerró" : "Cierra"} el ${Boca.fecha(f.cierra, "media")}</span></p>${s ? Boca.fuente([s]) : ""}</div>`;
  }
  // Mientras no haya fecha oficial se dice eso, con su fuente. Vence solo el 5 de enero para que no quede viejo.
  const sin = hoy < "2027-01-05" ? ` La Liga todavía no confirmó cuándo cierra el libro de pases (${link("El Economista", "https://eleconomista.com.ar/deportes/mercado-pases-2027-altas-bajas-30-equipos-primera-division-futbol-argentino-n100485")}, visto el 27/12).` : "";
  return debut || sin ? `<p class="not-debut sub">${debut}${sin}</p>` : "";
}

/* ---------- Partes de la pantalla ---------- */
const filtradas = () => notas().map((n, i) => [n, i]).filter(([n]) => tema === "todo" || n.cat === tema);
function pintarEstado(){
  const e = $("#not-estado"); if (!e) return;
  const falta = notas().filter(n => !leida(n.t)).length, g = guardadas().length;
  e.innerHTML = `<p>${falta ? `${falta === notas().length ? `${falta} cosas importantes para leer` : `Te ${falta === 1 ? "falta" : "faltan"} ${falta} por leer`}` : "Estás al día con todo"}.</p>${g ? `<button type="button" class="not-guardadas" data-abrir="guardadas:">${SENAL}<span>Guardadas</span><b>${g}</b></button>` : ""}`;
}
function pintarNotas(){
  const l = filtradas(), solas = l.map(x => x[0]);
  $("#not-tapa").innerHTML = l.length ? `<div class="cont">${tapa(l[0][0], l[0][1], solas)}</div>` : "";
  const m = l.slice(1, 3), c = l.slice(3), ver = todasNotas ? c : c.slice(0, 4), falta = c.length - ver.length;
  $("#not-notas").innerHTML = m.length ? `<div class="cont"><section class="seccion"><h2 class="oculto">Más noticias importantes</h2><div class="not-rejilla"><ul class="not-medias">${m.map(x => media(...x)).join("")}</ul>${c.length ? `<div><ul class="not-lista">${ver.map(x => chica(...x)).join("")}</ul>${falta ? `<button type="button" class="boton linea ancho not-mas" id="not-mas-notas">Ver ${falta === 1 ? "la que queda" : `las otras ${falta}`}</button>` : ""}</div>` : ""}</div></section></div>` : l.length ? "" : `<div class="cont">${Boca.vacio("No hay notas de este tema elegidas por ahora. Abajo, lo que dicen los diarios.")}</div>`;
}
function columna(k){
  const l = merc()[k].map((m, i) => [m, i]).sort((a, b) => Boca.nivelFirmeza(b[0]) - Boca.nivelFirmeza(a[0])), ver = todosMov ? l : l.slice(0, k === "salen" && innerWidth >= 860 ? 10 : 5), falta = l.length - ver.length;
  return `<div class="not-col" data-lado="${k}"><h3>${k === "llegan" ? (l.some(x => cerrado(x[0])) ? "Llegaron o pueden llegar" : "Pueden llegar") : l.some(x => cerrado(x[0])) ? "Se fueron o pueden irse" : "Se van o pueden irse"}</h3>${l.length ? `<ul class="not-lista">${ver.map(([m, i]) => movimiento(m, k, i)).join("")}</ul>` : Boca.vacio("Por ahora, nadie.")}${falta ? `<button type="button" class="boton linea ancho not-mas" data-mas-mov>${falta === 1 ? "Ver el que queda" : `Ver los otros ${falta}`}</button>` : ""}</div>`;
}
function pintarMercado(){
  const el = $("#not-mercado"), M = merc(), a = M.llegan.length, b = M.salen.length, ya = M.llegan.filter(cerrado).length, fue = M.salen.filter(cerrado).length;
  el.hidden = !(tema === "todo" || tema === "mercado") || !(a + b); if (el.hidden) return;
  const que = [[ya, "llegó", "llegaron"], [a - ya, "puede llegar", "pueden llegar"], [fue, "se fue", "se fueron"], [b - fue, "puede irse", "pueden irse"]].filter(x => x[0]).map(([n, uno, mas]) => n === 1 ? "uno " + uno : `${n} ${mas}`);
  el.innerHTML = `<div class="cont"><section class="seccion"><div class="cab"><h2>${Boca.mayuscula(que.join(", ").replace(/, ([^,]+)$/, " y $1"))}</h2>${bloqueFechas()}</div>
    <div class="segmentos not-lados" role="group" aria-label="Llegan o se van"><button type="button" data-v="llegan" aria-pressed="${lado === "llegan"}">Llegan ${a}</button><button type="button" data-v="salen" aria-pressed="${lado === "salen"}">Se van ${b}</button></div>
    <div class="not-escala"><span class="oculto">Qué tan firme es cada pase:</span>${[["Versión", 1], ["Negociando", 2], ["Casi cerrado", 3], ["Confirmado", 4]].map(([est, fir]) => Boca.firmeza({est, fir, tono: ""})).join("")}</div>
    <div class="not-tablero" data-lado="${lado}">${columna("llegan")}${columna("salen")}${bloquePlata()}</div>
    </section></div>`;
  Boca.elegir(el.querySelector(".not-lados"), v => { lado = v; el.querySelector(".not-tablero").dataset.lado = v; });
}
const deTitular = n => ({t: n.t, m: n.m, u: n.u, f: n.f, cat: n.cat});
const cuantosDiarios = h => h.medios.length === 1 ? h.medios[0] : h.medios.length === 2 ? h.medios.join(" y ") : `${h.medios[0]}, ${h.medios[1]} y ${h.medios.length - 2} más`;
const titular = n => `<li data-k="${clave(n.t)}" class="not-tit${leida(n.t) ? " not-leida" : ""}"><a href="${esc(n.u)}" target="_blank" rel="noopener" data-leer="${anotar(deTitular(n))}"><strong>${esc(n.t)}</strong><span>${esc(n.m)}, ${Boca.hace(n.f)}.${visto(leida(n.t))}</span></a>${botonGuardar(deTitular(n))}</li>`;
const historia = h => h.notas.length === 1 ? titular(h.notas[0]) : `<li class="not-tit" data-k="${clave(h.guia.t)}"><button type="button" data-abrir="historia:${clave(h.guia.t)}"><strong>${esc(h.guia.t)}</strong><span>${esc(cuantosDiarios(h))}, ${Boca.hace(h.f)}. ${visto(leida(h.guia.t))}</span></button><span class="not-cuenta" aria-hidden="true">${h.notas.length}<small>notas</small></span></li>`;
const destacada = h => `<div class="todo not-destacada${leida(h.guia.t) ? " not-leida" : ""}" data-k="${clave(h.guia.t)}"><button type="button" data-abrir="historia:${clave(h.guia.t)}"><strong>${esc(h.guia.t)}</strong><span>Es de lo que más se habla: ${Boca.plural(fuerza(h), "medio lo cuenta", "medios lo cuentan")}. Lo último, ${Boca.hace(h.f)}.${visto(leida(h.guia.t))}</span></button></div>`;
function pintarTitulares(){
  const el = $("#not-titulares"), T = Boca.titulares(); if (!el) return;
  agrupar();
  const l = historias.filter(h => tema === "todo" || h.cat === tema), diarios = new Set(l.flatMap(h => h.medios)).size, total = l.reduce((s, h) => s + h.notas.length, 0);
  if (!T.notas.length){ el.innerHTML = `<div class="cont"><section class="seccion"><h2>Los diarios, ahora</h2>${T.intento ? `<p class="vacio">No se pudieron traer los titulares. Puede ser la conexión.</p><div class="botones"><button type="button" class="boton linea" id="not-traer">${icono("recargar", "chico")}Probar de nuevo</button></div>` : Boca.esqueleto(6)}</section></div>`; return; }
  const fuertes = l.filter(h => fuerza(h) > 1).sort((a, b) => fuerza(b) - fuerza(a)).slice(0, 3), max = fuertes.length ? fuerza(fuertes[0]) : 1;
  const resto = l.filter(h => !fuertes.includes(h)).sort((a, b) => b.f.localeCompare(a.f)), ver = resto.slice(0, cuantos), falta = resto.length - ver.length;
  el.innerHTML = `<div class="cont"><section class="seccion"><div class="cab"><h2>Los diarios, ahora</h2>${total ? `<p class="sub">${Boca.plural(total, "titular", "titulares")} de ${Boca.plural(diarios, "medio", "medios")}, con los repetidos juntos.${T.cuando ? ` Se juntaron ${Boca.hace(T.cuando)}.` : ""}</p>` : ""}</div>
    ${total ? `<div class="not-rejilla">${fuertes.length === 1 ? destacada(fuertes[0]) : fuertes.length ? `<div><h3>De lo que más se habla</h3><ol class="not-fuertes">${fuertes.map(h => `<li data-k="${clave(h.guia.t)}" class="${leida(h.guia.t) ? "not-leida" : ""}"><button type="button" data-abrir="historia:${clave(h.guia.t)}"><strong>${esc(h.guia.t)}</strong><i aria-hidden="true"><b style="width:${(fuerza(h) / max * 100).toFixed(0)}%"></b></i><span>${Boca.plural(fuerza(h), "medio lo cuenta", "medios lo cuentan")}. Lo último, ${Boca.hace(h.f)}.${visto(leida(h.guia.t))}</span></button></li>`).join("")}</ol></div>` : ""}
    <div${fuertes.length > 1 ? "" : ' class="todo"'}><h3>Lo último</h3><ul class="not-lista">${ver.map(historia).join("")}</ul>${falta > 0 ? `<button type="button" class="boton linea ancho not-mas" id="not-mas-tit">Ver más titulares</button>` : ""}</div></div>
    <p class="fuente">Estos titulares se juntan solos de Google Noticias y Bing Noticias. No los revisa nadie: lo chequeado está arriba.</p>` : Boca.vacio("Los diarios no trajeron nada de este tema en los últimos días.")}</section></div>`;
}

/* ---------- Hojas ---------- */
const masDe = nombre => { if (!historias.length) agrupar(); const v = new Set(); return Boca.titulares().notas.filter(n => nombra(n.t, nombre) && !v.has(n.t) && v.add(n.t)).map(n => ({...n, m: medio(n.m)})); };
const enDiarios = nombre => { const l = nombre ? masDe(nombre) : []; return l.length ? `<div><h3>${esc(Boca.apellido(nombre))} en los diarios</h3><ul class="not-lista">${l.slice(0, 4).map(titular).join("")}</ul></div>` : ""; };
const compartir = (t, x, u) => `<button type="button" class="boton linea" data-comp="${esc(JSON.stringify({titulo: t, texto: t + ". " + x, url: u || ""}))}">${icono("compartir", "chico")}Compartir</button>`;
const persona = n => { const j = delPlantel(n.t); if (j) return j.nombre; const m = [...merc().llegan, ...merc().salen].find(x => nombra(n.t, x.j)); return m ? m.j : ""; };
function cuerpoNota(n, i){
  const l = filtradas(), p = l.findIndex(x => x[1] === i), sig = p < 0 ? null : l.slice(p + 1).concat(l.slice(0, p)).find(x => !leida(x[0].t)), j = delPlantel(n.t);
  return `${p >= 0 ? `<div class="not-avance" role="img" aria-label="Nota ${p + 1} de ${l.length}">${l.map((x, q) => `<i class="${q === p ? "aca" : leida(x[0].t) ? "ya" : ""}"></i>`).join("")}</div>` : ""}
    <div class="not-pie">${Boca.firmeza(n)}<span>${datos(n)}</span></div>
    <p class="not-texto">${Boca.texto(n.x)}</p>${Boca.fuente(n.s)}
    ${sig ? `<button type="button" class="not-sigue" data-sigue="${sig[1]}"><span>Siguiente</span><strong>${esc(sig[0].t)}</strong>${icono("adelante")}</button>` : p >= 0 ? `<p class="not-listo">${icono("listo")}Ya leíste todo${tema === "todo" ? "" : " de este tema"}. Estás al día.</p>` : ""}
    <div class="botones">${botonGuardar(deNota(n), true)}${compartir(n.t, n.x, n.s && n.s[0] && n.s[0][1])}</div>
    ${j ? `<button type="button" class="not-mov not-ficha" data-abrir="jugador:${j.n}">${Boca.cara(j, 56)}<span class="not-mov-txt"><strong>${esc(j.nombre)}</strong><span>Ver su ficha</span></span>${icono("adelante", "chico")}</button>` : ""}
    ${enDiarios(persona(n))}`;
}
function abrirNota(n, i){
  leer(n.t);
  const h = Boca.hoja({titulo: n.t, clase: "not-hoja", html: cuerpoNota(n, i), alAbrir: c => c.addEventListener("click", e => {
    const b = e.target.closest("[data-sigue]"); if (!b) return;
    const k = +b.dataset.sigue, m = notas()[k]; leer(m.t); h.titulo(m.t); h.cuerpo.innerHTML = cuerpoNota(m, k); h.cuerpo.scrollTop = 0; h.caja.focus({preventScroll: true});
  }), alCerrar: () => { if (!raiz) return; pintarNotas(); const b = $(`[data-abrir="nota:${i}"]:not([tabindex])`); if (b) b.focus({preventScroll: true}); }});
}
Boca.abridor("nota", i => { const n = notas()[+i]; if (n) abrirNota(n, +i); });
Boca.abridor("mercado", id => {
  const [k, i] = String(id).split("-"), m = (merc()[k] || [])[+i]; if (!m) return; const s = MF[m.s], j = Boca.jugadores().find(x => Boca.sinTilde(x.nombre) === Boca.sinTilde(m.j)), c = clubDe(m), llega = k === "llegan";
  Boca.hoja({titulo: m.j, clase: "not-hoja", html: `<div class="not-pase${j ? "" : " libre"}">${j ? Boca.camiseta(j.apellido, j.n, {ancho: "150px", alt: `Camiseta ${j.n}`}) : cami(m, llega)}<div><p class="not-de">${esc(m.de)}</p>${Boca.firmeza(m)}<p class="sub">${llega ? (cerrado(m) ? "Llegó a Boca" : "Puede llegar a Boca") : cerrado(m) ? "Se fue de Boca" : Boca.nivelFirmeza(m) >= 3 ? "Se va de Boca" : "Puede irse de Boca"}${llega && c ? ` desde ${esc(c)}` : ""}.</p></div></div>
    <p class="not-texto">${Boca.texto(m.x)}</p>${s ? Boca.fuente([s]) : ""}
    <div class="botones">${j ? `<button type="button" class="boton" data-abrir="jugador:${j.n}">Ver su ficha</button>` : ""}${compartir(m.j + ": " + m.est, m.x, s && s[1])}</div>${enDiarios(m.j)}`});
});
Boca.abridor("historia", k => {
  const h = historias.find(x => clave(x.guia.t) === k); if (!h) return; leer(h.guia.t);
  Boca.hoja({titulo: h.quien ? `${h.quien} en los diarios` : "La misma historia en los diarios", clase: "not-hoja", html: `<p class="sub">${Boca.plural(h.notas.length, "nota", "notas")} de ${Boca.plural(h.medios.length, "medio", "medios")}, de la más nueva a la más vieja.</p><ul class="not-lista">${h.notas.map(titular).join("")}</ul>`});
});
Boca.abridor("guardadas", () => {
  const html = () => { const l = guardadas(); return l.length ? `<ul class="not-lista">${l.map(n => n.u ? titular(n) : `<li class="not-tit"><button type="button" data-vieja="${anotar(n)}"><strong>${esc(n.t)}</strong><span>${datos(n)}</span></button>${botonGuardar(n)}</li>`).join("")}</ul>` : Boca.vacio("No tenés nada guardado. Tocá la señal al lado de un titular y queda acá."); };
  Boca.hoja({titulo: "Guardadas", clase: "not-hoja", html: html(), alAbrir: c => c.addEventListener("click", e => {
    const b = e.target.closest("[data-vieja]"); if (b){ const n = porClave[b.dataset.vieja]; abrirNota(n, notas().findIndex(x => x.t === n.t)); }
  })});
});
document.addEventListener("click", e => {
  const a = e.target.closest("[data-leer]"); if (a && porClave[a.dataset.leer]) leer(porClave[a.dataset.leer].t);
  const c = e.target.closest("[data-comp]"); if (c) Boca.compartir(JSON.parse(c.dataset.comp));
});

/* ---------- La vista ---------- */
function todo(){ pintarEstado(); pintarNotas(); pintarMercado(); pintarTitulares(); }
Boca.vista("noticias", {
  montar(el){
    raiz = el;
    el.innerHTML = `${Boca.cabeza({titulo: "Noticias", html: '<div id="not-estado"></div>'})}
      <div class="azul not-filtros"><div class="cont">${Boca.chips([["todo", "Todo"], ...Object.entries(CAT)], tema, "Elegir tema")}</div></div>
      <div id="not-tapa" class="azul"></div><div id="not-notas"></div><div id="not-mercado"></div><div id="not-titulares"></div>`;
    todo();
    Boca.elegir(el.querySelector(".chips"), v => {
      tema = v; todasNotas = false; cuantos = 6; pintarNotas(); pintarMercado(); pintarTitulares();
      const f = $(".not-filtros"), top = f.previousElementSibling.getBoundingClientRect().bottom + scrollY - parseFloat(getComputedStyle(f).top || 0);
      if (scrollY > top) scrollTo(0, top);
    });
    el.addEventListener("click", e => {
      if (e.target.closest("#not-mas-notas")){ const n = $(".not-rejilla .not-lista").children.length; todasNotas = true; pintarNotas(); foco("#not-notas .not-lista", n); }
      else if (e.target.closest("[data-mas-mov]")){ const c = e.target.closest(".not-col"), k = c.dataset.lado, n = c.querySelector("ul").children.length; todosMov = true; pintarMercado(); foco(`.not-col[data-lado="${k}"] .not-lista`, n); }
      else if (e.target.closest("#not-mas-tit")){ const n = cuantos; cuantos += 12; pintarTitulares(); foco("#not-titulares .not-lista", n); }
      else if (e.target.closest("#not-traer")){ e.target.closest("button").disabled = true; Boca.traerTitulares(); }
    });
  }
});
const foco = (s, n) => { const li = $(s) && $(s).children[n], b = li && li.querySelector("button,a"); if (b) b.focus({preventScroll: true}); };
Boca.al("titulares", () => { if (raiz) pintarTitulares(); });
Boca.al("dia", () => { if (raiz) todo(); });
})();
