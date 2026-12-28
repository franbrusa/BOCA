// Fixture (viene, jugados, numeros, tablas) y ficha del partido
(function(){
"use strict";
const {esc, plural, numero, fecha} = Boca;
const DEBUT = "2026-07-16"; // debut de Arruabarrena (datos/temporada.js, arruabarrena_2026.desde). Antes, Úbeda
const D = document, enJuego = p => Boca.vivo.de(p) || p, vivos = {};   // subvista -> función que la vuelve a pintar
const jugado = p => p.gf !== undefined && p.gf !== null;
const rivalDe = p => p.rival || p.r, torneoDe = p => p.torneo || p.c;
const esLiga = p => /^(Apertura|Clausura)$/.test(torneoDe(p));
const esPlayoff = p => /final/i.test(p.fase || "");
const cuentaAnual = p => esLiga(p) && !esPlayoff(p) && (p.d < "2027" || /fecha/i.test(p.fase || ""));
const anios = () => [...new Set(Boca.jugados().map(p => +p.d.slice(0, 4)))].sort((a, b) => b - a);
let anio = null; // temporada elegida en Jugados y Números; null = la que corresponde hoy
const temporada = () => anios().includes(anio) ? anio : Boca.anioConPartidos();
const y = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1];
const FILTROS = {
  todo: ["Todos", () => true],
  arrua: ["Con Arruabarrena", p => p.d >= DEBUT],
  ubeda: ["Con Úbeda", p => p.d < DEBUT],
  liga: ["Liga", esLiga],
  copas: ["Copas", p => !esLiga(p)],
  local: ["Local", p => p.l === "L"],
  visitante: ["Visitante", p => p.l === "V"],
  ganados: ["Ganados", p => p.res === "g"],
  clasicos: ["Clásicos", p => Boca.esClasico(rivalDe(p))]
};
const filtros = (claves, actual, nombre) => Boca.chips(claves.map(k => [k, FILTROS[k][0]]), actual, nombre);
// Los técnicos solo dividen el 2026
const clavesDe = (claves, a) => claves.filter(k => a === 2026 || !/arrua|ubeda/.test(k));
const elegirAnio = () => { const l = anios(), a = temporada(); return l.length < 2 ? "" : `<div class="segmentos fix-anios" role="group" aria-label="Temporada">${l.map(x => `<button type="button" data-v="${x}" aria-pressed="${x === a}">Temporada ${x}</button>`).join("")}</div>`; };
const oirAnio = el => { const s = el.querySelector(".fix-anios"); if (s) Boca.elegir(s, v => { anio = +v; ["jugados", "numeros"].forEach(k => vivos[k] && vivos[k]()); }); };
const tramoFechas = (a, b) => a.slice(0, 7) === b.slice(0, 7) ? `del ${+a.slice(8)} al ${fecha(b, "media")}` : `del ${fecha(a, "media")} al ${fecha(b, "media")}`;
const porMes = l => { const g = []; l.forEach(p => { const m = p.d.slice(0, 7), u = g[g.length - 1]; u && u.m === m ? u.l.push(p) : g.push({m, l: [p]}); }); return g; };

/* Recorrer un gráfico con el dedo, el mouse o las flechas. cual(x, y) devuelve el índice según la posición en el dibujo. */
function recorrer(svg, o){
  const en = e => { const r = svg.getBoundingClientRect(), v = svg.viewBox.baseVal; const i = o.cual((e.clientX - r.left) / r.width * v.width, (e.clientY - r.top) / r.height * v.height); if (i !== null && i >= 0) o.ver(i); };
  let baja = false;
  svg.addEventListener("pointerdown", e => { baja = true; en(e); });
  svg.addEventListener("pointermove", e => { if (baja || (e.pointerType === "mouse" && o.mouse)) en(e); });
  ["pointerup", "pointercancel", "pointerleave"].forEach(t => svg.addEventListener(t, () => { baja = false; }));
  svg.addEventListener("keydown", e => { const k = {ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1}[e.key]; if (!k) return; e.preventDefault(); o.paso(k); });
}
const deslizador = (svg, i, n, texto) => { svg.setAttribute("aria-valuenow", i + 1); svg.setAttribute("aria-valuemax", n); svg.setAttribute("aria-valuetext", texto); };
const SLIDER = 'role="slider" tabindex="0" aria-valuemin="1"';
// Vuelve a dibujar si cambia el ancho (girar el teléfono, achicar la ventana)
function alAncho(el, fn){ let w = el.clientWidth; new ResizeObserver(() => { const n = el.clientWidth; if (n && Math.abs(n - w) > 2){ w = n; fn(); } }).observe(el); }

/* ================= Lo que viene ================= */
const viene = {sel: null, tramo: -1, filtro: "todo"};
// Tramos que se marcan en el mapa: el más apretado y las corridas de local y de visitante
function tramos(l){
  const r = [], dias = (a, b) => Boca.dias(a.d, b.d) + 1;
  let mejor = null;
  l.forEach((a, i) => l.forEach((b, j) => { if (j <= i) return; const d = dias(a, b), n = j - i + 1; if (d <= 15 && (!mejor || n > mejor.n || (n === mejor.n && d < mejor.d))) mejor = {n, d, a, b}; }));
  if (mejor && mejor.n > 2) r.push({n: mejor.n, t: `partidos en ${mejor.d} días`, a: mejor.a.d, b: mejor.b.d});
  const corrida = (c, t) => { let m = [], x = []; l.forEach(p => { x = p.l === c ? x.concat(p) : []; if (x.length > m.length) m = x; }); if (m.length > 2) r.push({n: m.length, t, a: m[0].d, b: m[m.length - 1].d}); };
  corrida("L", "seguidos de local"); corrida("V", "seguidos de visitante");
  return r;
}
function mapa(box){
  const pend = Boca.pendientes(), a = pend.length ? +pend[0].d.slice(0, 4) : Boca.anio(), jug = Boca.jugados(a);
  const todos = jug.concat(pend.filter(p => +p.d.slice(0, 4) === a)).sort((x, z) => x.d < z.d ? -1 : 1);
  if (!todos.length){ box.innerHTML = ""; box.hidden = true; return; }
  box.hidden = false;
  if (!todos.some(p => p.d === viene.sel)) viene.sel = (pend[0] || todos[todos.length - 1]).d;
  const T = tramos(pend), mes0 = +todos[0].d.slice(5, 7), mes1 = +todos[todos.length - 1].d.slice(5, 7), filas = mes1 - mes0 + 1;
  const cuenta = porMes(todos).map(g => [g.l.length, g.l[0].d]).sort((x, z) => z[0] - x[0]);
  const sinLib = (typeof FALTA_DEFINIR !== "undefined" ? FALTA_DEFINIR : []).some(f => f[0] === "Libertadores") && !Boca.fixture().some(p => p.c === "Copa Libertadores" && p.d.startsWith(a));
  const mas = cuenta.length > 1 && cuenta[0][0] > cuenta[1][0] && cuenta[0][1], titulo = mas ? `${Boca.mayuscula(Boca.mes(mas))} ${mas.slice(0, 7) < Boca.hoy().slice(0, 7) ? "fue" : "es"}${sinLib ? ", por ahora," : ""} el mes más cargado` : `El ${a} en un mapa`;
  box.innerHTML = `<div class="cont fix-mapa"><div class="fix-mapa-izq"><div class="fix-tit"><h2>${titulo}</h2><p class="bajada">${pend.length ? `${plural(pend.length, "partido", "partidos")} por jugar con fecha en el ${a}.` : "Ya se jugaron todos los que tenían fecha."} Tocá uno o pasá el dedo.</p></div><div class="fix-lee" data-cel></div><div data-lienzo></div>
      <div class="leyenda fix-ley" aria-hidden="true"><span><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="#fff"/></svg>Local</span><span><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="6" class="fix-aro"/></svg>Visitante o neutral</span><span><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="7" fill="var(--oro)"/></svg>Copas</span>${jug.length ? `<span><svg viewBox="0 0 18 18"><circle cx="9" cy="9" r="4" fill="var(--celeste)"/></svg>Ya jugado</span>` : ""}</div></div>
    <div class="fix-mapa-der"><div class="fix-det" aria-live="polite"></div>${T.length ? `<div class="fix-tramos${T.length === 1 ? " uno" : ""}" role="group" aria-label="Partidos seguidos">${T.map((t, i) => `<button type="button" data-t="${i}" aria-pressed="${viene.tramo === i}"><b class="cifra">${t.n}</b><span>${t.t}, ${tramoFechas(t.a, t.b)}</span></button>`).join("")}</div>` : ""}
      ${T.length ? `<p class="sub">Tocalo y se marca en el mapa.${sinLib ? " Falta sumar la Libertadores, que todavía no tiene fechas." : ""}</p>` : ""}</div></div>`;
  const lienzo = box.querySelector("[data-lienzo]"), det = box.querySelector(".fix-det"), cel = box.querySelector("[data-cel]");
  const ver = i => {
    const p = enJuego(todos[i]); viene.sel = p.d; const s = lienzo.firstElementChild, c = s.querySelector(`[data-i="${i}"]`), h = s.querySelector(".fix-halo");
    h.setAttribute("cx", c.dataset.x); h.setAttribute("cy", c.dataset.y); deslizador(s, i, todos.length, `${Boca.cruce(p)}, ${fecha(p.d)}`);
    cel.innerHTML = `<button type="button" data-abrir="partido:${p.d}">${Boca.escudo(rivalDe(p))}<span><strong>${esc(jugado(p) ? Boca.resultado(p) : Boca.cruce(p))}</strong><small>${esc(Boca.mayuscula(fecha(p.d)))}${p.enVivo ? `. ${esc(p.enVivo)}` : p.utc && !jugado(p) ? `, ${Boca.hora(p.utc)}` : ""}, ${Boca.condicion(p).toLowerCase()}<br>${esc(torneoDe(p))}${p.n ? ", " + esc(p.n.toLowerCase()) : ""}</small></span>${Boca.icono("adelante", "chico")}</button>`;
    det.innerHTML = `<div class="fix-det-cruce">${Boca.escudo(rivalDe(p))}<div><h3 class="t2">${esc(jugado(p) ? Boca.resultado(p) : Boca.cruce(p))}</h3><p>${esc(Boca.mayuscula(fecha(p.d)))}${p.utc && !jugado(p) ? `, ${Boca.hora(p.utc)}` : ""}. ${p.enVivo ? esc(p.enVivo) + ". " : ""}${esc(p.torneoTxt || `${p.c}, ${p.n.toLowerCase()}`)}.</p><p class="sub">${esc([Boca.condicion(p), Boca.lugar(p) && p.l !== "V" ? "en " + Boca.lugar(p) : p.lugar || ""].filter(Boolean).join(", "))}. ${esc(jugado(p) ? "" : p.nota ? p.nota + "." : p.utc ? "" : "Horario a confirmar.")}</p></div></div>
      <div class="botones"><button type="button" class="boton" data-abrir="partido:${p.d}">Ver partido</button>${jugado(p) ? "" : Boca.agendar(p, "linea")}</div>`;
  };
  const dibujar = () => {
    const W = lienzo.clientWidth, izq = 40, paso = W > 560 ? 46 : 36, sube = 24, H = sube + filas * paso, x = d => izq + 12 + (d - 1) / 30 * (W - izq - 26), yy = m => sube + (m - mes0) * paso + paso / 2, hoy = Boca.hoy(), r = W > 560 ? 9 : 7.5;
    const meses = Array.from({length: filas}, (_, i) => mes0 + i), t = T[viene.tramo];
    lienzo.innerHTML = `<svg class="fix-svg" viewBox="0 0 ${W} ${H}" ${SLIDER} aria-label="Mapa de partidos del ${a}">
      ${[1, 10, 20, 31].map(d => `<text x="${x(d)}" y="14" text-anchor="middle">${d}</text>`).join("")}
      ${meses.map(m => { const v = !todos.some(p => +p.d.slice(5, 7) === m); return `<text class="fix-mes" x="0" y="${yy(m) + 5}">${Boca.mesCorto(`${a}-${String(m).padStart(2, "0")}-01`)}</text><path class="fix-guia${v ? " vacia" : ""}" d="M${x(1)} ${yy(m)}H${x(31)}"/>`; }).join("")}
      ${t ? meses.map(m => { const d1 = +t.a.slice(5, 7), d2 = +t.b.slice(5, 7); if (m < d1 || m > d2) return ""; return `<path class="fix-tramo" d="M${x(m === d1 ? +t.a.slice(8) : 1)} ${yy(m)}H${x(m === d2 ? +t.b.slice(8) : 31)}"/>`; }).join("") : ""}
      ${hoy.startsWith(String(a)) && +hoy.slice(5, 7) >= mes0 && +hoy.slice(5, 7) <= mes1 ? `<path class="fix-hoy" d="M${x(+hoy.slice(8))} ${yy(+hoy.slice(5, 7)) - 14}v28"/>` : ""}
      <circle class="fix-halo" r="${r + 6}"/>
      ${todos.map((p, i) => { const cx = x(+p.d.slice(8)), cy = yy(+p.d.slice(5, 7)), copa = !esLiga(p), riv = Boca.mismoClub(rivalDe(p), "River"); return `<g data-i="${i}" data-x="${cx}" data-y="${cy}">${jugado(p) ? `<circle cx="${cx}" cy="${cy}" r="4" fill="var(--celeste)"/>` : `<circle cx="${cx}" cy="${cy}" r="${p.l === "L" ? r : r - 1}" class="${p.l === "L" ? "fix-lleno" : "fix-aro"}${copa ? " copa" : ""}"/>`}${riv ? `<text class="fuerte" x="${cx}" y="${cy - 13}" text-anchor="middle">River</text>` : ""}</g>`; }).join("")}</svg>`;
    const s = lienzo.firstElementChild, act = () => todos.findIndex(p => p.d === viene.sel);
    recorrer(s, {ver, paso: k => ver(Math.max(0, Math.min(todos.length - 1, act() + k))), cual: (px, py) => {
      let b = null, bd = 1e9; todos.forEach((p, i) => { const dy = Math.abs(yy(+p.d.slice(5, 7)) - py), d = Math.abs(x(+p.d.slice(8)) - px) + dy * 3; if (d < bd){ bd = d; b = i; } }); return b; }});
    ver(act());
  };
  dibujar(); alAncho(lienzo, dibujar); viene.leer = () => { if (lienzo.isConnected) ver(todos.findIndex(p => p.d === viene.sel)); };
  const bt = box.querySelector(".fix-tramos");
  if (bt) bt.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; const i = +b.dataset.t; viene.tramo = viene.tramo === i ? -1 : i; bt.querySelectorAll("button").forEach((x, k) => x.setAttribute("aria-pressed", k === viene.tramo)); if (viene.tramo >= 0) viene.sel = T[i].a; dibujar(); });
}
const falta = p => { const n = Boca.dias(Boca.hoy(), p.d); return n > 1 ? `Faltan ${n} días` : n === 1 ? "Es mañana" : "Es hoy"; };
function listaViene(box){ // el que terminó hoy sigue arriba hasta mañana, con su resultado
  const pend = Boca.pendientes(), e = Boca.vivo.estado; if (e.fase === "final" && !pend.some(p => p.d === e.p.d)) pend.unshift(e.p);
  const todo = viene.filtro === "todo", l = pend.filter(FILTROS[viene.filtro][1]), g = porMes(l), post = todo ? Boca.postergados() : [];
  box.innerHTML = (g.length ? g.map((m, i) => `<details class="desplegable fix-mesd"${i < 2 || !todo ? " open" : ""}><summary><b class="t3">${Boca.mayuscula(Boca.mes(m.l[0].d))}</b><span class="sub">${plural(m.l.length, "partido", "partidos")}</span></summary><div>${m.l.map(p => Boca.fila(p, p === pend[0] ? {proximo: falta(p)} : {})).join("")}</div></details>`).join("") + (l.some(p => !p.utc) ? '<p class="sub fix-nota">Donde no hay hora, todavía no la confirmaron y el día puede moverse.</p>' : "") : Boca.vacio(todo ? "No hay partidos con fecha por ahora." : "No quedan partidos de este tipo."))
    + (post.length ? `<div class="fix-post"><h2 class="t3">Postergados, sin fecha</h2>${post.map(p => Boca.fila(p)).join("")}</div>` : "");
}
function montarViene(el){
  const falta = typeof FALTA_DEFINIR === "undefined" ? [] : FALTA_DEFINIR;
  el.innerHTML = `<div class="cont fix-dos fix-prim"><section class="seccion"><h2 class="oculto">Partido por partido</h2>${filtros(["todo", "liga", "copas", "local", "visitante", "clasicos"], viene.filtro, "Filtrar partidos")}<div class="fix-lista" aria-live="polite"></div></section>
    <aside class="seccion">${falta.length ? `<h2>Lo que falta definir</h2><div>${falta.map(([q, t]) => `<details class="desplegable"><summary>${esc(q)}</summary><p>${Boca.texto(t)}</p></details>`).join("")}<details class="desplegable"><summary>De dónde salen las fechas</summary>${typeof FIXTURE_FUENTE === "undefined" ? "" : Boca.fuente(FIXTURE_FUENTE)}</details></div>` : ""}
      <div class="fix-cal"><a class="boton" href="${esc(Boca.CALENDARIO)}">${Boca.icono("calendario", "chico")}Sumar todos a mi calendario</a><p class="sub">Te suscribís una vez. Cuando se confirma un horario, se corrige solo.</p></div></aside></div>
    <div class="azul fix-bloque" data-mapa></div>`;
  const lista = el.querySelector(".fix-lista");
  const pintar = vivos.viene = () => { viene.sel = null; viene.tramo = -1; mapa(el.querySelector("[data-mapa]")); listaViene(lista); };
  Boca.elegir(el.querySelector(".chips"), v => { viene.filtro = v; listaViene(lista); });
  // En pleno partido cambian solo la fila y lo que se lee en el mapa: no se cierra nada ni se mueve la pantalla
  let fase = Boca.vivo.estado.fase;
  Boca.al("vivo", e => {
    if (e.fase !== fase){ fase = e.fase; listaViene(lista); if (viene.leer) viene.leer(); return; }
    const f = e.p && lista.querySelector(`.fila[data-abrir="partido:${e.p.d}"]`); if (f) f.outerHTML = Boca.fila(e.p, f.classList.contains("proximo") ? {proximo: "Es hoy"} : {}); if (viene.leer && e.p && viene.sel === e.p.d) viene.leer();
  });
  pintar();
}

/* ================= Jugados ================= */
const jugados = {filtro: "todo"};
function montarJugados(el){
  const pintar = vivos.jugados = () => {
    const a = temporada(), claves = clavesDe(["todo", "arrua", "liga", "copas", "local", "visitante", "ganados", "clasicos"], a);
    if (!claves.includes(jugados.filtro)) jugados.filtro = "todo";
    el.innerHTML = `<div class="cont"><section class="seccion fix-jug">${elegirAnio()}${filtros(claves, jugados.filtro, "Filtrar partidos")}<div class="fix-resu" aria-live="polite"></div><div class="fix-lista"></div></section></div>`;
    oirAnio(el); Boca.elegir(el.querySelector(".chips"), v => { jugados.filtro = v; lista(); }); lista();
  };
  const lista = () => {
    const a = temporada(), l = Boca.jugados(a).filter(FILTROS[jugados.filtro][1]), b = Boca.balance(l), g = porMes(l), corto = l.length <= 12, tit = l.filter(p => p.titulo).length, pen = [l.filter(p => p.pen && p.pen[0] > p.pen[1]).length, l.filter(p => p.pen && p.pen[0] < p.pen[1]).length], tor = Object.entries(l.reduce((o, p) => { (o[p.torneo] = o[p.torneo] || []).push(p); return o; }, {}));
    el.querySelector(".fix-resu").innerHTML = l.length ? `<h2>${jugados.filtro === "ganados" ? `Ganó ${b.g}` : `Jugó ${b.pj} y ganó ${b.g}`}</h2>${Boca.graf.resultados(b)}<p>${plural(b.gf, "gol", "goles")} a favor y ${b.gc} en contra${tit ? `. ${tit === 1 ? "Un partido terminó con vuelta olímpica" : `${Boca.mayuscula(["", "", "dos", "tres", "cuatro", "cinco", "seis"][tit] || String(tit))} terminaron con vuelta olímpica, son los subrayados`}` : ""}.${pen[0] ? ` Pasó ${pen[0]} por penales.` : ""}${pen[1] ? ` Perdió ${pen[1]} por penales.` : ""}</p>
      ${tor.length > 1 ? `<div class="fix-tor"><h3>Torneo por torneo</h3>${tor.map(([t, x]) => `<div><p><b>${esc(t)}</b><span class="sub">${plural(x.length, "partido", "partidos")}</span></p>${Boca.graf.resultados(Boca.balance(x))}</div>`).join("")}${Boca.graf.leyenda()}</div>` : ""}` : "";
    el.querySelector(".fix-lista").innerHTML = g.length ? g.map((m, i) => `<details class="desplegable fix-mesd"${!i || corto ? " open" : ""}><summary><b class="t3">${Boca.mayuscula(Boca.mes(m.l[0].d))}</b><span class="fix-letras">${m.l.slice().reverse().map(p => `<span class="${p.titulo ? "con-copa" : ""}">${Boca.res(p.res)}</span>`).join("")}</span></summary><div>${m.l.map(p => Boca.fila(p)).join("")}</div></details>`).join("") + (a === 2026 ? `<p class="fuente">Solo partidos oficiales. El primero que se nombra en el resultado es el local y la letra dice cómo le fue a Boca. Vale el de los 90 minutos o el alargue; si hubo penales, se aclara. Tocá uno para ver el detalle y su fuente.</p>` : "") : Boca.vacio("No hay partidos de este tipo.");
  };
  pintar();
}

/* ================= Números ================= */
const nums = {filtro: "todo", sel: null, cel: null, paso: null};
const estrella = (cx, cy, r) => { let s = ""; for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * .42 : r; s += (i ? "L" : "M") + (cx + Math.cos(a) * q).toFixed(1) + " " + (cy + Math.sin(a) * q).toFixed(1); } return s + "z"; };

// Todos los partidos: arriba los goles de Boca, abajo los del rival. Un cuadradito por gol.
function graficoAnio(box, L, a){
  box.innerHTML = `<div class="cont">${elegirAnio()}<div class="fix-tit"><h2 data-t></h2><p class="bajada">Cada columna es un partido: arriba los goles de Boca, abajo los del rival. Pasá el dedo.</p></div>${filtros(clavesDe(["todo", "arrua", "ubeda", "liga", "copas", "local", "visitante"], a), nums.filtro, "Elegir partidos")}
    <div class="fix-lee"><div aria-live="polite"></div></div><div data-lienzo></div>${Boca.graf.leyenda()}<div class="cifras"></div></div>`;
  oirAnio(box);
  const lienzo = box.querySelector("[data-lienzo]"), lee = box.querySelector(".fix-lee > div"), entra = p => FILTROS[nums.filtro][1](p);
  const ver = i => {
    const p = L[i]; nums.sel = p.d; const s = lienzo.firstElementChild; deslizador(s, i, L.length, `${Boca.resultado(p)}, ${fecha(p.d, "media")}`);
    const c = s.querySelector(`[data-i="${i}"]`); s.querySelector(".fix-marca").setAttribute("x", c.dataset.x);
    lee.innerHTML = `<button type="button" data-abrir="partido:${p.d}">${Boca.res(p.res)}<span><strong>${esc(Boca.resultado(p))}${p.pen ? ` (${p.pen.join(" a ")} por penales)` : ""}</strong><small>${esc(Boca.mayuscula(fecha(p.d, "media")))}. ${esc(p.torneoTxt || p.torneo)}</small></span>${Boca.icono("adelante", "chico")}</button>`;
  };
  const dibujar = () => {
    const W = lienzo.clientWidth, mF = Math.max(3, ...L.map(p => p.gf)), mC = Math.max(2, ...L.map(p => p.gc)), u = W > 560 ? 26 : 19, sube = 22, cero = sube + mF * u, H = cero + mC * u + 30, w = Math.min(W / L.length, 48), bw = Math.min(26, w * .74);
    let ult = -99, m0 = "";
    const cubo = (x, yy, c) => `<rect class="${c}" x="${x.toFixed(2)}" y="${yy.toFixed(1)}" width="${bw.toFixed(2)}" height="${u - 2.5}" rx="1"/>`;
    lienzo.innerHTML = `<svg class="fix-svg fix-anio" viewBox="0 0 ${W} ${H}" ${SLIDER} aria-label="Los ${L.length} partidos del ${a}"><rect class="fix-marca" y="0" width="${w}" height="${H - 24}" rx="2"/>
      ${L.map((p, i) => { const cx = w * i, x = cx + (w - bw) / 2, m = p.d.slice(0, 7); let t = ""; if (m !== m0){ m0 = m; if (cx - ult > 27 && W - cx > 20){ ult = cx; t = `<text x="${cx.toFixed(1)}" y="${H - 4}">${Boca.mesCorto(p.d)}</text>`; } }
        return `${t}<g data-i="${i}" data-x="${cx.toFixed(2)}"${entra(p) ? "" : ' class="no"'}>${p.gf ? Array.from({length: p.gf}, (_, k) => cubo(x, cero - (k + 1) * u, "b " + p.res)).join("") : `<rect class="nada" x="${x.toFixed(2)}" y="${cero - 4}" width="${bw.toFixed(2)}" height="2.5"/>`}${Array.from({length: p.gc}, (_, k) => cubo(x, cero + 3 + k * u, "r")).join("")}${p.titulo ? `<path class="fix-est" d="${estrella(cx + w / 2, cero - p.gf * u - 11, 8)}"/>` : ""}</g>`; }).join("")}<path class="fix-guia" d="M0 ${cero}H${W}"/></svg>`;
    const s = lienzo.firstElementChild, act = () => L.findIndex(p => p.d === nums.sel);
    recorrer(s, {mouse: true, ver, paso: k => { let i = act() + k; while (L[i] && !entra(L[i])) i += k; if (L[i]) ver(i); }, cual: px => { let b = null, bd = 1e9; L.forEach((p, i) => { const d = Math.abs(w * i + w / 2 - px); if (entra(p) && d < bd){ bd = d; b = i; } }); return b; }});
    let i = act(); if (i < 0 || !entra(L[i])) i = L.length - 1 - L.slice().reverse().findIndex(entra); ver(i);
  };
  const pintar = () => {
    const l = L.filter(entra), b = Boca.balance(l);
    box.querySelector("[data-t]").textContent = y([["Jugó", b.pj], ["ganó", b.g], ["empató", b.e], ["perdió", b.p]].filter(x => x[1]).map(x => x.join(" ")));
    box.querySelector(".cifras").innerHTML = [[numero(b.efectividad, 1) + "%", "de los puntos posibles"], [b.gf, "goles a favor"], [b.gc, "goles en contra"], [b.vallas, "sin recibir goles"]].map(([n, t]) => `<div><b class="cifra">${n}</b><span>${t}</span></div>`).join("");
    dibujar();
  };
  if (!L.some(entra)) nums.filtro = "todo";
  Boca.elegir(box.querySelector(".chips"), v => { nums.filtro = v; if (L.some(entra)) pintar(); else Boca.cartel("Todavía no hay partidos de este tipo."); });
  pintar(); alAncho(lienzo, dibujar);
}

function caraACara(L){
  const u = Boca.balance(L.filter(FILTROS.ubeda[1])), r = Boca.balance(L.filter(FILTROS.arrua[1])); if (!u.pj || !r.pj) return "";
  const pct = b => Math.round(b.pts / b.pj / 3 * 100), sin = b => Math.round(b.vallas / b.pj * 100), m = (x, z) => Math.max(x, z) || 1;
  const filas = [["Puntos ganados", pct(u), pct(r), 100, v => v + "%"], ["Goles a favor por partido", u.gf / u.pj, r.gf / r.pj, m(u.gf / u.pj, r.gf / r.pj), v => v.toFixed(2).replace(".", ",")], ["Goles en contra por partido", u.gc / u.pj, r.gc / r.pj, m(u.gf / u.pj, r.gf / r.pj), v => v.toFixed(2).replace(".", ",")], ["Partidos sin recibir goles", sin(u), sin(r), 100, v => v + "%"]];
  return `<section class="seccion"><h2>${pct(r) > pct(u) ? `Con Arruabarrena sacó ${pct(r)} de cada 100 puntos` : "Úbeda y Arruabarrena, cara a cara"}</h2>${pct(r) > pct(u) ? `<p class="bajada">Con Úbeda habían sido ${pct(u)}.</p>` : ""}
    <div class="fix-cara"><div class="fix-cara-n"><p><strong class="t3">Úbeda</strong><span class="sub">${u.pj} partidos</span></p><p><strong class="t3">Arruabarrena</strong><span class="sub">${r.pj} partidos</span></p></div>
    ${filas.map(([t, a, b, x, f]) => `<div class="fix-cara-f"><p>${t}</p><div><b>${f(a)}</b><i><u style="width:${(a / x * 100).toFixed(1)}%"></u></i><i><u style="width:${(b / x * 100).toFixed(1)}%"></u></i><b>${f(b)}</b></div></div>`).join("")}</div>
    ${Boca.fuente([["Yoxeneize", "https://yoxeneize.com/2026/12/09/2026-boca-numeros-ciclo-ubeda-llegada-arruabarrena-tres-titulos/", "quién dirigió cada partido"]])}</section>`;
}

function montarGrilla(box, L, cerrado){
  box.hidden = L.length < 5; if (box.hidden) return; // con pocos partidos no dice nada
  const c = {}; L.forEach(p => { const k = p.gf + "-" + p.gc; (c[k] = c[k] || []).push(p); });
  const ord = Object.entries(c).sort((a, b) => b[1].length - a[1].length), top = ord[0], solo = ord.length < 2 || top[1].length > ord[1][1].length, max = top[1].length;
  const nF = Math.max(3, ...L.map(p => p.gf)), nC = Math.max(2, ...L.map(p => p.gc)); if (!c[nums.cel]) nums.cel = top[0];
  const deCel = k => k.replace("-", " a ");
  box.innerHTML = `<h2>${max > 1 && solo ? `El resultado del año ${cerrado ? "fue" : "es"} el ${deCel(top[0])}` : "Cuántas veces salió cada marcador"}</h2><p class="bajada">Los goles de Boca, de izquierda a derecha. Los del rival, para abajo. Tocá un casillero.</p>
    <div class="fix-grilla" style="--n:${nF + 1}"><span class="sub fix-eje">Goles de Boca</span><span></span>${Array.from({length: nF + 1}, (_, i) => `<span class="fix-cab">${i}</span>`).join("")}${Array.from({length: nC + 1}, (_, j) => `<span class="fix-cab">${j}</span>` + Array.from({length: nF + 1}, (_, i) => { const l = c[i + "-" + j]; return l ? `<button type="button" data-k="${i}-${j}" class="t${Math.max(1, Math.round(l.length / max * 4))}" aria-pressed="false" aria-label="${i} a ${j}: ${plural(l.length, "vez", "veces")}">${l.length}</button>` : '<span class="fix-hueco"></span>'; }).join("")).join("")}</div><div class="fix-quienes" aria-live="polite"></div>`;
  const ver = k => {
    nums.cel = k; box.querySelectorAll("[data-k]").forEach(b => b.setAttribute("aria-pressed", b.dataset.k === k));
    box.querySelector(".fix-quienes").innerHTML = `<h3>${deCel(k)}, ${plural(c[k].length, "vez", "veces")}</h3><div class="chips">${c[k].map(p => `<button type="button" class="chip" data-abrir="partido:${p.d}">${esc(p.rival)}, ${fecha(p.d, "chica")}</button>`).join("")}</div>`;
  };
  box.querySelector(".fix-grilla").addEventListener("click", e => { const b = e.target.closest("[data-k]"); if (b) ver(b.dataset.k); });
  ver(nums.cel);
}

// El camino en la liga como una tribuna: cada escalón es un partido y su altura, los puntos que llevaba.
async function montarTribuna(box, L, a){
  const l = L.filter(cuentaAnual); if (l.length < 2){ box.hidden = true; return; } box.hidden = false;
  let s = 0; const pts = l.map(p => s += p.res === "g" ? 3 : p.res === "e" ? 1 : 0), total = s;
  let seg = null; if (a === 2026){ const T = await Boca.datos("temporada").catch(() => null); seg = T && T.tabla_anual && T.tabla_anual.final.find(e => !Boca.mismoClub(e.equipo, "Boca")); }
  box.innerHTML = `<h2>${seg && total > seg.pts ? `Así subió a los ${total} puntos y salió campeón de Liga` : `Así va subiendo: ${plural(total, "punto", "puntos")}`}</h2><p class="bajada">Cada escalón es un partido del torneo, sin playoffs. Pasá el dedo y la tribuna se llena.</p>
    <div class="fix-tri"><div class="fix-tri-lee"><b class="cifra"></b><p><strong></strong><span class="sub"></span></p></div><div data-lienzo></div></div>${Boca.graf.leyenda()}${seg ? Boca.fuente([["RSSSF", "https://rsssf.org/tablesa/arg2026.html", `puntos de ${seg.equipo}`]]) : ""}`;
  const lienzo = box.querySelector("[data-lienzo]"), lee = box.querySelector(".fix-tri-lee"); let sel = nums.paso !== null && nums.paso < l.length ? nums.paso : l.length - 1;
  const ver = i => {
    sel = nums.paso = i; const p = l[i], g = lienzo.firstElementChild;
    lee.querySelector(".cifra").textContent = pts[i]; lee.querySelector("strong").textContent = Boca.resultado(p); lee.querySelector(".sub").textContent = `${Boca.resTexto(p.res)}. ${p.torneo}, ${fecha(p.d, "media")}. Partido ${i + 1} de ${l.length}`;
    g.querySelectorAll(".fix-col").forEach((c, k) => c.classList.toggle("vacia", k > i));
    const c = g.querySelectorAll(".fix-col")[i]; g.querySelector(".fix-bandera").setAttribute("transform", `translate(${c.dataset.x} ${c.dataset.y})`);
    deslizador(g, i, l.length, `${plural(pts[i], "punto", "puntos")}: ${Boca.resultado(p)}`);
  };
  const dibujar = () => {
    const W = lienzo.clientWidth, n = l.length, w = Math.min(W / n, 48), alto = Math.min(W > 560 ? 330 : 215, Math.max(40, total * 8)), u = alto / Math.max(total, 1), sube = 50, H = sube + alto + 6, yy = v => H - 6 - v * u, piso = W > 560 ? 15 : 9.6;
    lienzo.innerHTML = `<svg class="fix-svg fix-tribuna" viewBox="0 0 ${W} ${H}" ${SLIDER} aria-label="Puntos partido por partido">
      ${l.map((p, i) => { const x = w * i, top = yy(pts[i]), hay = Math.floor((H - 6 - top - 6) / piso), cab = Math.max(1, Math.round(w / 11)), pw = w / cab; let g = "";
        for (let f = 0; f < hay; f++) for (let q = 0; q < cab; q++){ const h = (i * 7 + f * 13 + q * 5 + f * i) % 11, cx = x + pw * (q + .5), by = H - 6 - f * piso, k = piso / 9.6; g += `<g class="h${h < 4 ? 0 : h < 8 ? 1 : 2}"><circle cx="${cx.toFixed(1)}" cy="${(by - 6.7 * k).toFixed(1)}" r="${(1.9 * k).toFixed(2)}" class="p${(i + f * 3 + q) % 4}"/><rect x="${(cx - 2.8 * k).toFixed(1)}" y="${(by - 4.7 * k).toFixed(1)}" width="${(5.6 * k).toFixed(1)}" height="${(4.2 * k).toFixed(1)}" rx="1"/></g>`; }
        return `<g class="fix-col" data-x="${(x + w / 2).toFixed(1)}" data-y="${top.toFixed(1)}"><rect class="cem" x="${x.toFixed(2)}" y="${top.toFixed(1)}" width="${(w + .4).toFixed(2)}" height="${(H - 6 - top).toFixed(1)}"/><g class="gente">${g}</g><rect class="esca ${p.res}" x="${(x + .8).toFixed(2)}" y="${top.toFixed(1)}" width="${(w - 1.6).toFixed(2)}" height="5"/></g>`; }).join("")}
      ${seg ? `<path class="fix-otro" d="M0 ${yy(seg.pts)}H${W}"/><text x="0" y="${yy(seg.pts) + 18}">${esc(seg.equipo)} terminó con ${seg.pts}</text>` : ""}
      <g class="fix-bandera"><path class="palo" d="M0 0V-44"/><path d="M0-44q-9-4-17 0t-17 0v20q9 4 17 0t17 0z" fill="var(--azul)"/><path d="M0-37.500q-9-4-17 0t-17 0v7q9 4 17 0t17 0z" fill="var(--oro)"/></g><path class="fix-guia" d="M0 ${H - 5.5}H${W}"/></svg>`;
    recorrer(lienzo.firstElementChild, {mouse: true, ver, paso: k => ver(Math.max(0, Math.min(n - 1, sel + k))), cual: px => Math.max(0, Math.min(n - 1, Math.floor(px / w)))});
    ver(sel);
  };
  dibujar(); alAncho(lienzo, dibujar);
}
function localVisitante(L){
  const g = [["L", "Local"], ["V", "Visitante"], ["N", "Cancha neutral"]].map(([k, t]) => [t, Boca.balance(L.filter(p => p.l === k))]).filter(x => x[1].pj), loc = g.find(x => x[0] === "Local"); if (!g.length) return "";
  const b = loc && loc[1];
  return `<section class="seccion"><h2>${!b || b.pj < 3 ? "Dónde sacó los puntos" : b.p ? `De local perdió ${b.p} de ${b.pj}` : `De local no perdió en ${b.pj} partidos`}</h2><div class="fix-lv">${g.map(([t, x]) => `<div><p><strong class="t4">${t}</strong><span class="sub">${plural(x.pj, "partido", "partidos")}, ${Math.round(x.efectividad)}% de los puntos</span></p>${Boca.graf.resultados(x)}<p class="sub">${plural(x.gf, "gol", "goles")} a favor y ${x.gc} en contra</p></div>`).join("")}</div>
    ${window.DATOS_PARTIDOS && DATOS_PARTIDOS[temporada()] ? Boca.fuente(DATOS_PARTIDOS[temporada()].fuentes, "cuentas propias, partido por partido") : Boca.fuente([["ESPN", "https://www.espn.com.ar/futbol/equipo/resultados/_/id/5"]], "cuentas propias, partido por partido")}</section>`;
}
// Lo escrito a mano en CLUB_HOY: cómo fue el año y cómo se juega cada torneo
const pasoAPaso = () => CLUB_HOY.anio2026 ? `<section class="seccion"><details class="desplegable"><summary>El 2026, paso a paso</summary><ul class="pares">${CLUB_HOY.anio2026.map(([c, x]) => `<li><b>${esc(c)}</b><span>${Boca.texto(x)}</span></li>`).join("")}</ul>${Boca.fuente(CLUB_HOY.anio2026Fuente)}</details></section>` : "";
const reglas = () => CLUB_HOY.reglas ? `<section class="seccion"><h2>Cómo se juega cada torneo</h2><div>${CLUB_HOY.reglas.map(([n, x]) => `<details class="desplegable"><summary>${esc(n)}</summary><p>${Boca.texto(x)}</p></details>`).join("")}</div></section>` : "";
function montarNumeros(el){
  const pintar = vivos.numeros = () => {
    nums.sel = nums.paso = nums.cel = null; // arranca en el último partido
    const a = temporada(), L = Boca.jugados(a).reverse();
    if (!L.length){ el.innerHTML = `<div class="cont">${Boca.vacio("Los números aparecen con el primer partido.")}</div>`; return; }
    const cerrado = a < Boca.anio() || !Boca.pendientes().some(p => p.d.startsWith(String(a)));
    el.innerHTML = `<div class="azul fix-bloque" data-anio></div><div class="cont"><section class="seccion" data-tri></section></div><div class="cont fix-par"><section class="seccion" data-grilla></section>${a === 2026 ? caraACara(L) : ""}</div><div class="cont">${localVisitante(L)}${a === 2026 ? pasoAPaso() : ""}</div>`;
    if (!clavesDe([nums.filtro], a).length) nums.filtro = "todo";
    graficoAnio(el.querySelector("[data-anio]"), L, a); montarTribuna(el.querySelector("[data-tri]"), L, a); montarGrilla(el.querySelector("[data-grilla]"), L, cerrado);
  };
  pintar();
}

/* ================= Tablas ================= */
let tablaSel = null;
const signo = n => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n);
function tabla(filas, o = {}){
  return `<div class="rueda"><table class="tabla fix-tabla"><caption class="oculto">${esc(o.titulo || "Posiciones")}</caption><thead><tr><th><span class="oculto">Puesto</span></th><th>Equipo</th><th class="n">Pts</th><th class="n"><abbr title="Partidos jugados">PJ</abbr></th><th class="n"><abbr title="Ganados">G</abbr></th><th class="n"><abbr title="Empatados">E</abbr></th><th class="n"><abbr title="Perdidos">P</abbr></th><th class="n pc"><abbr title="Goles a favor">GF</abbr></th><th class="n pc"><abbr title="Goles en contra">GC</abbr></th><th class="n"><abbr title="Diferencia de gol">Dif</abbr></th></tr></thead>
    <tbody>${filas.map(f => `<tr class="${[Boca.mismoClub(f.equipo, "Boca") && "boca", o.corte === f.pos && "corte", (o.bajan || []).includes(f.equipo) && "baja"].filter(Boolean).join(" ")}"><td class="num">${f.pos}</td><td><span class="fix-eq">${Boca.escudo(f.equipo, "fix-mini")}<span>${esc(f.equipo)}</span></span></td><td class="n"><b>${f.pts}</b></td><td class="n">${f.pj}</td><td class="n">${f.g}</td><td class="n">${f.e}</td><td class="n">${f.p}</td><td class="n pc">${f.gf}</td><td class="n pc">${f.gc}</td><td class="n">${signo(f.dif)}</td></tr>`).join("")}</tbody></table></div>`;
}
async function tablaAnual(box){
  box.innerHTML = Boca.esqueleto(8);
  const T = await Boca.datos("temporada").catch(() => null), t = T && T.tabla_anual; if (tablaSel !== "anual") return;
  if (!t){ box.innerHTML = Boca.vacio("No se pudo cargar la tabla. Probá de nuevo con conexión."); return; }
  const f = t.final, d = f[0].pts - f[1].pts, bajan = (t.descensos || []).map(x => x.replace(/ \(por.*$/, "")), dibujar = todo => {
    box.innerHTML = `<h2>${Boca.mismoClub(f[0].equipo, "Boca") ? `Boca la ganó por ${d === 1 ? "un punto" : d + " puntos"}` : `La ganó ${esc(f[0].equipo)}`}</h2><p class="bajada">Tabla Anual 2026, final. Suma las fases regulares del Apertura y el Clausura, y le dio a Boca el título de Liga.</p>${tabla(todo ? f : f.slice(0, 10), {titulo: "Tabla Anual 2026", bajan})}
      ${todo ? (t.descensos || []).length ? `<p class="sub">Descendieron ${esc(y(t.descensos))}.</p>` : "" : `<button type="button" class="boton linea" data-todo>Ver los ${f.length} equipos</button>`}${Boca.fuente(t.fuentes.map(u => u), "final")}`;
    const b = box.querySelector("[data-todo]"); if (b) b.addEventListener("click", () => { const alto = scrollY; dibujar(true); scrollTo(0, alto); });
  };
  dibujar(false);
}
// Posiciones de ESPN: una tabla por grupo
function leerESPN(j, nombres){
  const grupos = j && j.children && j.children.length ? j.children : j && j.standings ? [j] : [];
  return grupos.map(g => {
    const S = g.standings || {}, filas = (S.entries || []).map(e => {
      const v = n => { const s = (e.stats || []).find(x => x.name === n); return s && s.value !== undefined ? Math.round(+s.value) : 0; }, nom = ((e.team || {}).displayName || "").trim(), lg = ((e.team || {}).logos || [])[0];
      if (lg) Boca.sumarEscudos({[nom]: lg.href});
      return {equipo: nombres.find(n => Boca.mismoClub(n, nom)) || nom, pos: v("rank"), pts: v("points"), pj: v("gamesPlayed"), g: v("wins"), e: v("ties"), p: v("losses"), gf: v("pointsFor"), gc: v("pointsAgainst"), dif: v("pointDifferential")};
    }).filter(f => f.equipo).sort((a, b) => (a.pos || 99) - (b.pos || 99) || b.pts - a.pts || b.dif - a.dif || b.gf - a.gf).map((f, i) => ({...f, pos: f.pos || i + 1}));
    return {nombre: String(g.name || g.abbreviation || "").replace(/\bGroup\b/i, "Zona"), anio: S.season || (g.season && g.season.year) || null, filas};
  }).filter(g => g.filas.length);
}
// El torneo de liga que se está jugando o, si no empezó ninguno, el que viene
function torneoActual(){ const a = Boca.anio(), j = Boca.jugados(a).find(esLiga), p = Boca.pendientes().find(esLiga); return j && !(p && p.d.slice(0, 4) > a) ? `${j.torneo} ${a}` : p ? `${p.c} ${p.d.slice(0, 4)}` : "Torneo en curso"; }
function antesDeArrancar(){
  const p = Boca.pendientes().find(esLiga); if (!p || Boca.jugados(+p.d.slice(0, 4)).some(esLiga)) return "";
  return `<h2>${esc(torneoActual())}</h2><p class="bajada">Arranca para Boca el ${fecha(p.d)}${p.utc ? ` a las ${Boca.hora(p.utc)}` : ""}, ${p.l === "V" ? "de visitante" : "de local"} con ${esc(p.r)}. Las posiciones aparecen acá solas con la primera fecha.</p><div>${Boca.fila(p, {proximo: falta(p)})}</div>`;
}
async function tablaViva(box){
  const sin = antesDeArrancar(); if (sin){ box.innerHTML = sin; return; }
  const a = Boca.anio(), web = "https://www.espn.com.ar/futbol/posiciones/_/liga/arg.1"; box.innerHTML = Boca.esqueleto(8);
  const T = await Boca.datos("temporada").catch(() => null), nombres = (T && T.tabla_anual ? T.tabla_anual.final.map(f => f.equipo) : []).concat(typeof FIXTURE === "undefined" ? [] : FIXTURE.map(p => p.r));
  const {datos, cuando} = await Boca.pedir(`https://site.api.espn.com/apis/v2/sports/soccer/arg.1/standings?season=${a}`, {minutos: 30, sirve: d => leerESPN(d, []).length > 0}); if (tablaSel !== "vivo") return;
  const G = leerESPN(datos, nombres), pie = cuando ? Boca.fuente([["ESPN", web]], `actualizado el ${fecha(Boca.diaAR(cuando.toISOString()), "chica")} a las ${Boca.hora(cuando)}`) : "";
  const boton = `<div class="botones"><a class="boton linea" href="${web}" target="_blank" rel="noopener">Ver posiciones en ESPN</a></div>`;
  if (!G.length){ box.innerHTML = `<h2>Posiciones del torneo</h2>${Boca.vacio("No pude traer las posiciones de ESPN. Puede ser la conexión.")}${boton}`; return; }
  const vieja = G[0].anio && +G[0].anio !== a, jug = G.some(g => g.filas.some(f => f.pj));
  if (vieja || !jug){
    const p = Boca.pendientes().find(esLiga);
    if (Boca.jugados(a).some(esLiga)){ box.innerHTML = `<h2>Posiciones del torneo</h2>${Boca.vacio("ESPN todavía no cargó las posiciones de esta fecha.")}${boton}`; return; }
    box.innerHTML = `<h2>El torneo todavía no empezó</h2><p class="bajada">${p ? `Boca debuta el ${fecha(p.d)}: ${esc(Boca.cruce(p))}. ` : ""}Las posiciones aparecen acá solas con la primera fecha.</p>${boton}`; return;
  }
  G.sort((x, z) => z.filas.some(f => Boca.mismoClub(f.equipo, "Boca")) - x.filas.some(f => Boca.mismoClub(f.equipo, "Boca")));
  const b = G[0].filas.find(f => Boca.mismoClub(f.equipo, "Boca")), corte = a >= 2027 && G.length === 1 && G[0].filas.length > 16 ? 16 : 0, tit = g => /zona|\d/i.test(g.nombre) ? g.nombre : "Posiciones";
  box.innerHTML = `<h2>${b ? `Boca ${Boca.pendientes().some(p => esLiga(p) && p.d.startsWith(String(a))) ? "está" : "terminó"} ${b.pos === 1 ? "primero" : `en el puesto ${b.pos}`} con ${plural(b.pts, "punto", "puntos")}` : "Posiciones del torneo"}</h2>${G.length > 1 ? `<h3>${esc(tit(G[0]))}</h3>` : ""}${tabla(G[0].filas, {titulo: tit(G[0]), corte})}${corte ? '<p class="sub">La línea marca los 16 que pasan a los playoffs.</p>' : ""}
    ${G.length > 1 ? `<div>${G.slice(1).map(g => `<details class="desplegable"><summary>${esc(tit(g))}</summary>${tabla(g.filas, {titulo: tit(g)})}</details>`).join("")}</div>` : ""}${pie}`;
}
function montarTablas(el){
  const pintar = vivos.tablas = () => {
    if (!tablaSel) tablaSel = Boca.anio() > 2026 && Boca.jugados(Boca.anio()).some(esLiga) ? "vivo" : "anual";
    el.innerHTML = `<div class="cont fix-dos fix-tablas"><section class="seccion">${Boca.chips([["anual", "Tabla Anual 2026"], ["vivo", torneoActual()]], tablaSel, "Elegir tabla")}<div class="fix-caja"></div></section>${reglas()}</div>`;
    const caja = el.querySelector(".fix-caja"), ir = v => { tablaSel = v; (v === "vivo" ? tablaViva : tablaAnual)(caja); };
    Boca.elegir(el.querySelector(".chips"), ir); ir(tablaSel);
  };
  pintar();
}

/* ================= Ficha del partido: Boca.abrir("partido", "2026-12-06") ================= */
const marcador = p => { const eq = [["Boca", p.gf], [rivalDe(p), p.gc]]; if (p.l === "V") eq.reverse(); return `<div class="fix-marcador">${eq.map(([n]) => `<div>${Boca.escudo(n, "grande")}<b>${esc(n)}</b></div>`).join(jugado(p) ? `<strong aria-label="${eq[0][1]} a ${eq[1][1]}">${eq[0][1]}<i></i>${eq[1][1]}</strong>` : `<strong class="${p.utc && !p.post ? "hora" : "v"}">${p.utc && !p.post ? Boca.hora(p.utc) : "vs"}</strong>`)}</div>`; };
function antes(p){
  const l = Boca.jugados().filter(q => q.d !== p.d && q.d < p.d && Boca.mismoClub(q.rival, rivalDe(p)));
  return l.length ? `<div><h3>${jugado(p) ? "Los anteriores" : "Los últimos cruces"}</h3>${l.slice(0, 4).map(q => Boca.fila(q, {mes: true})).join("")}</div>` : "";
}
const boton = (t, abre, clase) => `<button type="button" class="boton${clase ? " " + clase : ""}" ${abre}>${t}</button>`, compartir = `<button type="button" class="boton linea" data-comp>${Boca.icono("compartir", "chico")}Compartir</button>`;
function fichaHTML(p){
  const ya = jugado(p), dia = Boca.mayuscula(fecha(p.d, ya && !p.enVivo ? "completa" : "")), lugar = Boca.lugar(p), form = `data-abrir="formacion:${p.d}"`, cabeza = (t, x) => `<div class="azul fix-ficha">${marcador(p)}<p class="fix-como"><b>${t}</b>${x || ""}</p>`;
  if (p.enVivo) // se está jugando o recién terminó: el marcador de ESPN
    return `${cabeza(`${p.jugando && p.reloj !== "ET" ? '<i class="punto-vivo"></i> ' : ""}${esc(p.enVivo)}`)}${p.pen ? `<p class="fix-goles">Penales: Boca ${p.pen[0]}, ${esc(p.rival)} ${p.pen[1]}</p>` : ""}${Boca.vivo.autores(p, "fix-goles")}<p class="sub">${esc(dia)}. ${Boca.condicion(p)}.</p></div>
      ${p.jugando ? `<ul class="pares"><li><b>Dónde verlo</b><span>${Boca.tele(p)}</span></li></ul>` : ""}<div class="botones">${boton("Ver formación", form)}<a class="boton linea" href="${esc(p.link)}" target="_blank" rel="noopener">${p.jugando ? "Seguilo en ESPN" : "Verlo en ESPN"}</a>${compartir}</div><p class="fuente">Marcador de ESPN. Se actualiza solo.</p>${antes(p)}`;
  if (ya){
    const boca = p.pen ? p.pen[0] > p.pen[1] ? `Boca pasó por penales, ${p.pen.join(" a ")}` : `Boca perdió por penales, ${p.pen.join(" a ")}` : {g: "Ganó Boca", e: "Empate", p: "Perdió Boca"}[p.res];
    const pares = p.detalle.slice(); if (!pares.some(x => x[0] === "Cancha") && lugar) pares.push(["Cancha", lugar + "."]); if (p.nota) pares.push(["Qué pasó", p.nota]);
    return `${cabeza(esc(boca), p.titulo ? `<span class="copa">${esc(p.titulo)}</span>` : "")}<p class="sub">${esc(dia)}. ${Boca.condicion(p)}.</p></div>
      ${pares.length ? `<ul class="pares">${pares.map(([q, t]) => `<li><b>${esc(q)}</b><span>${Boca.texto(t)}</span></li>`).join("")}</ul>` : ""}
      <div class="botones">${boton("Ver formación", form)}${compartir}</div>${Boca.fuente(p.fuentes)}${antes(p)}`;
  }
  const n = Boca.dias(Boca.hoy(), p.d), tuya = p.utc ? Boca.horaTuya(p.utc) : "", e = Boca.vivo.estado, enCurso = n < 1 && e.p && e.p.d === p.d && e.fase === "sin-datos";
  const estado = p.post ? "Postergado, sin fecha nueva" : enCurso ? "Se está jugando" : n >= 0 ? falta(p) : "Ya se jugó, falta el resultado";
  return `${cabeza(estado)}<p class="sub">${p.post ? `Estaba para el ${fecha(p.d)}` : esc(dia)}. ${Boca.condicion(p)}.</p></div>
    <ul class="pares">${p.post ? `<li><b>Cuándo</b><span>${p.post === "espn" ? "ESPN lo marca como postergado o suspendido. " : ""}Cuando haya fecha nueva, aparece acá.</span></li>` : `<li><b>Hora</b><span>${p.utc ? `${Boca.hora(p.utc)} de Argentina${tuya ? ` (${esc(tuya)} donde estás)` : ""}${p.porESPN ? ", según ESPN" : ""}.` : "A confirmar. El día también puede moverse."}</span></li>`}
      <li><b>Dónde</b><span>${esc(lugar ? `${lugar}. ` : "")}${p.nota && !(lugar && /^Sede/.test(p.nota)) ? `${esc(p.nota)}.` : lugar ? "" : `De ${Boca.condicion(p).toLowerCase()}. Cancha a confirmar.`}</span></li>
      ${p.post || (n < 0 && !enCurso) ? "" : `<li><b>Dónde verlo</b><span>${p.tv || n < 2 ? Boca.tele(p) : "Canal sin confirmar todavía."}</span></li>`}</ul>
    <div class="botones">${p.post || n < 0 || enCurso ? "" : Boca.agendar(p)}${n < 1 && !p.post ? boton("Ver formación", form, n < 0 || enCurso ? "" : "linea") : ""}${compartir}</div>${antes(p)}
    ${typeof FIXTURE_FUENTE === "undefined" ? "" : `<details class="desplegable"><summary>De dónde sale la fecha</summary>${Boca.fuente(FIXTURE_FUENTE)}</details>`}`;
}
Boca.abridor("partido", id => {
  const leer = () => { const p = Boca.partido(id); return p && enJuego(p); }, inicio = leer(); if (!inicio){ Boca.cartel("No encuentro ese partido."); return; }
  const torneo = inicio.c ? `${inicio.c}, ${inicio.n.toLowerCase()}` : inicio.torneoTxt || inicio.torneo; let html = fichaHTML(inicio);
  const pintar = () => { const p = leer(); if (!p) return; const x = fichaHTML(p); if (x !== html){ html = x; const alto = h.cuerpo.scrollTop; h.cuerpo.innerHTML = x; h.cuerpo.scrollTop = alto; } };
  const sueltas = [Boca.al("vivo", pintar), Boca.al("partidos", pintar)];
  const h = Boca.hoja({titulo: torneo, html, alCerrar(){ sueltas.forEach(f => f()); }});
  h.cuerpo.addEventListener("click", e => { if (!e.target.closest("[data-comp]")) return; const p = leer(); Boca.compartir({titulo: Boca.cruce(p), texto: jugado(p) ? `${p.jugando ? `${p.enVivo}: ` : ""}${Boca.resultado(p)}. ${torneo}, ${fecha(p.d, "completa")}.` : `${Boca.cruce(p)}. ${torneo}${p.post ? ". Postergado" : `, ${fecha(p.d)}${p.utc ? ` a las ${Boca.hora(p.utc)}` : ""}`}.`}); });
  Boca.vivo.completar(inicio); // si el resultado vino de ESPN sin los goles, los busca en la planilla
});

/* ================= La vista ================= */
Boca.vista("fixture", {montar(el, sub){ ({viene: montarViene, jugados: montarJugados, numeros: montarNumeros, tablas: montarTablas})[sub || "viene"](el); }});
// Llegaron resultados u horarios: se repinta lo ya montado. Lo que no se ve espera a que vuelva (hay que poder medirlo).
const sucias = new Set();
const repintar = () => { const x = Boca.actual(); Object.keys(vivos).forEach(k => { if (k === "tablas" && tablaSel === "anual") return; if (x.vista === "fixture" && (x.sub || "viene") === k) vivos[k](); else sucias.add(k); }); };
Boca.al("partidos", repintar); Boca.al("dia", repintar);
Boca.al("ruta", () => { const x = Boca.actual(), k = x.sub || "viene"; if (x.vista === "fixture" && sucias.delete(k) && vivos[k]) vivos[k](); });
})();
