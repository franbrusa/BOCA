// Plantel (jugadores, once, goles) y ficha del jugador
(function(){
"use strict";
const {esc, icono, plural, numero} = Boca, st = Boca.sinTilde;

/* ---------- Datos: P + la temporada 2026 (datos/temporada.js) + la Liga del año nuevo (ESPN) ---------- */
let T = null, liga = null; // liga: {anio, por:{nombre sin tilde: {pj, goles, asis, ama, roj}}, cuando}
const TORNEOS = [["apertura", "Apertura", 1], ["clausura", "Clausura", 1], ["copa_argentina", "Copa Argentina"], ["copa_libertadores", "Copa Libertadores"], ["sudamericana", "Copa Sudamericana"]];
const listo = Boca.datos("temporada").then(d => { T = d; }, () => {});
const cami = (n, ape, chica) => `<span class="pla-tela" aria-hidden="true">${CamisetaViva({nombre: ape, numero: n, chica, alt: ""})}</span>`;

function jugadores(){
  const pl = {}, tot = {}, hoy = Boca.hoy();
  if (T){ T.plantel.forEach(x => pl[st(x.nombre)] = x); T.jugadores.total_anual.lista.forEach(x => tot[st(x.jugador)] = x); }
  const l = Boca.jugadores();
  l.forEach(j => {
    const k = st(j.nombre), x = j.t = pl[k] || {}, y = tot[k];
    if (x.fecha_nacimiento) j.edad = +hoy.slice(0, 4) - +x.fecha_nacimiento.slice(0, 4) - (hoy.slice(5) < x.fecha_nacimiento.slice(5) ? 1 : 0);
    j.a26 = y ? {pj: y.pj, goles: y.goles, por: y.por_torneo} : null;
    j.liga = liga ? liga.por[k] || null : null;
    j.corto = l.some(o => o !== j && o.apellido === j.apellido) ? j.nombre[0] + ". " + j.apellido : j.apellido;
  });
  return l;
}
// Números que mandan hoy: los de la Liga nueva si ya hay; si no, los de 2026
const val = (j, q) => { const s = liga ? j.liga : j.a26; return s ? s[q] : null; };
const cualTemporada = () => liga ? `Liga ${liga.anio}` : "2026";
const suma = (j, torneos) => TORNEOS.filter(t => !!t[2] === torneos).reduce((s, [k]) => s + ((j.por_torneo[k] || {}).goles || 0), 0);

// La Liga del año nuevo. ESPN a veces contesta con los números del año anterior: solo valen si nadie tiene más partidos que los que Boca jugó.
let pidiendo = null;
function traerLiga(){
  const anio = Boca.anio(); if (anio < 2027 || pidiendo) return pidiendo || Promise.resolve(false);
  const jugo = Boca.jugados(anio).filter(p => /Apertura|Clausura/.test(p.torneo)).length; if (!jugo) return Promise.resolve(false);
  return pidiendo = Boca.pedir(`${Boca.API}arg.1/teams/5/roster?season=${anio}`, {minutos: 120, clave: "plantel:" + anio}).then(({datos, cuando}) => {
    pidiendo = null;
    let at = datos && datos.athletes; if (!Array.isArray(at)) return false;
    at = at.flatMap(a => a && a.items ? a.items : [a]).filter(Boolean);
    const por = {}; let max = 0, hay = 0;
    at.forEach(a => {
      const s = {}; (((((a.statistics || {}).splits || {}).categories) || [])).forEach(c => (c.stats || []).forEach(x => s[x.name] = +x.value || 0));
      if (s.appearances === undefined) return;
      const v = {pj: s.appearances, goles: s.totalGoals || 0, asis: s.goalAssists || 0, ama: s.yellowCards || 0, roj: s.redCards || 0};
      const j = Boca.jugadores().find(j => st(j.nombre) === st(a.displayName)) || Boca.jugadores().find(j => j.n === +a.jersey && st(a.displayName).endsWith(st(j.apellido)));
      por[st(j ? j.nombre : a.displayName)] = {...v, nombre: j ? j.nombre : a.displayName}; max = Math.max(max, v.pj); hay += v.pj;
    });
    if (!hay || max > jugo + 1) return false;
    const antes = JSON.stringify(liga && liga.por); liga = {anio, por, cuando, jugo};
    return JSON.stringify(por) !== antes;
  });
}

const montados = {};
const repintar = () => Object.values(montados).forEach(f => f());
["partidos", "dia"].forEach(a => Boca.al(a, () => { if (!Object.keys(montados).length) return; traerLiga().then(c => (c || a === "dia") && repintar()); }));

/* ---------- Jugadores ---------- */
const E = {busca: "", puesto: "todo", orden: "puesto"};
let enPantalla = []; // el orden que siguen las flechas de la ficha
const FOTO_OK = `onload="this.parentNode.classList.add('con')" onerror="this.remove()"`;
const retrato = j => `<span class="pla-foto">${cami(j.n, j.corto, true)}${j.foto ? `<img src="${esc(j.foto)}" alt="" loading="lazy" ${FOTO_OK}>` : ""}<b class="pla-n">${j.n}</b>${j.mercado ? `<em>${esc(j.mercado.est)}</em>` : ""}</span>`;
function datoDe(j){
  const pj = val(j, "pj"), g = val(j, "goles");
  if (E.orden === "goles") return g === null ? "Sin partidos" : plural(g, "gol", "goles");
  if (E.orden === "partidos") return pj === null ? "Sin partidos" : plural(pj, "partido", "partidos");
  if (E.orden === "puesto" && (T || liga)) return pj === null ? "Sin partidos" : plural(pj, "partido", "partidos");
  return j.edad ? j.edad + " años" : esc(j.pais);
}
const tarjeta = j => `<li><button type="button" class="pla-carta" data-abrir="jugador:${j.n}" aria-label="${esc(j.nombre)}, camiseta ${j.n}. ${datoDe(j)}${j.mercado ? ". " + esc(j.mercado.est) : ""}">${retrato(j)}<strong>${esc(j.corto)}</strong><small>${datoDe(j)}</small></button></li>`;
const grilla = l => `<ul class="pla-grilla">${l.map(tarjeta).join("")}</ul>`;
const coincide = (j, q) => !q || st(j.nombre).includes(q) || String(j.n) === q || st(j.pais || "").startsWith(q);
const deMercado = m => { const f = MF[m.s]; return f ? Boca.link(f[0], f[1]) : ""; };

function pintarJugadores(el){
  const caja = el.querySelector(".pla-res"), q = st(E.busca.trim()), todos = jugadores();
  let l = todos.filter(j => coincide(j, q) && (E.puesto === "todo" || E.puesto === "salen" || j.puesto === E.puesto));
  el.querySelector(".pla-orden").hidden = E.puesto === "salen";
  if (E.puesto === "salen"){
    const s = MERCADO.salen.map(m => ({m, j: todos.find(j => j.n === m.camiseta && st(j.nombre) === st(m.j))})).filter(({m, j}) => j ? coincide(j, q) : !q || st(m.j).includes(q)).sort((a, b) => Boca.nivelFirmeza(b.m) - Boca.nivelFirmeza(a.m));
    enPantalla = s.filter(x => x.j).map(x => x.j.n);
    caja.innerHTML = s.length ? `<ul class="pla-salen">${s.map(({m, j}) => `<li>${j ? Boca.cara(j, 56) : `<span class="pla-sin">${cami("", "", true)}</span>`}<div>
      ${j ? `<button type="button" class="t4" data-abrir="jugador:${j.n}">${esc(m.j)}</button>` : `<strong class="t4">${esc(m.j)}</strong>`}${Boca.firmeza(m)}<p>${esc(m.x)}</p><p class="fuente">${esc(m.de)}. ${deMercado(m)}</p></div></li>`).join("")}</ul>
      <p><a href="#noticias">Ver quién puede llegar</a></p>` : Boca.vacio("Nadie con ese nombre en la lista de los que pueden irse.");
    return;
  }
  const por = {edad: (a, b) => (a.edad || 99) - (b.edad || 99), goles: (a, b) => (val(b, "goles") ?? -1) - (val(a, "goles") ?? -1) || (val(a, "pj") ?? 99) - (val(b, "pj") ?? 99), partidos: (a, b) => (val(b, "pj") ?? -1) - (val(a, "pj") ?? -1)}[E.orden];
  if (por) l.sort(por);
  let h;
  if (!l.length) h = Boca.vacio("No hay nadie así en el plantel. Probá con el apellido o el número.");
  else if (por || q || E.puesto !== "todo") h = grilla(l);
  else { const g = Object.keys(Boca.PUESTOS).map(p => [p, l.filter(j => j.puesto === p).sort((a, b) => (val(b, "pj") || 0) - (val(a, "pj") || 0) || jugo(b) - jugo(a))]).filter(x => x[1].length); l = g.flatMap(x => x[1]); h = g.map(([p, x]) => `<div class="pla-grupo"><h2 class="t3">${Boca.PUESTOS[p][1]}</h2>${grilla(x)}</div>`).join(""); }
  enPantalla = l.map(j => j.n);
  caja.innerHTML = h + (l.length && E.orden !== "edad" ? `<p class="fuente">${liga ? `Solo la Liga ${liga.anio}, según ESPN.` : "Partidos oficiales de 2026."}${por || q || E.puesto !== "todo" ? "" : " En cada puesto, primero los que más jugaron."}</p>` : "");
}
// Arriba de todo, el goleador del plantel (de la Liga nueva si hay uno solo; si no, de 2026) y quién dirige
function pintarDestacado(el){
  const l = jugadores(), v = PLANTEL_INFO.vuelta, solo = k => { const g = l.filter(j => j[k] && j[k].goles).sort((a, b) => b[k].goles - a[k].goles); return g[0] && (!g[1] || g[0][k].goles > g[1][k].goles) ? g[0] : null; };
  const nueva = solo("liga"), j = nueva || solo("a26"), s = j && (nueva ? j.liga : j.a26), total = nueva ? liga.jugo : Boca.jugados(2026).length;
  el.querySelector(".pla-cabecera").innerHTML = `${j ? `<button type="button" class="pla-destacado" data-abrir="jugador:${j.n}">${cami(j.n, j.corto)}<span><strong class="t2">${esc(j.corto)} es el goleador del plantel</strong>
      <span class="cifras"><span><b class="cifra">${s.goles}</b><span>${s.goles === 1 ? "gol" : "goles"} en ${nueva ? `la Liga ${liga.anio}` : "2026"}</span></span><span><b class="cifra">${s.pj}</b><span>de ${plural(total, "partido", "partidos")}</span></span></span></span></button>` : ""}
    <p class="pla-dt">Dirige <strong>${esc(PLANTEL_INFO.dt)}</strong>.${v && Boca.hoy() <= v.hasta ? " " + Boca.texto(v.texto) : ""}</p>`;
}
function montarJugadores(el){
  el.innerHTML = `<div class="azul"><div class="cont pla-cabecera"></div></div><div class="cont"><section class="seccion"><div class="pla-barra"><label><span class="oculto">Buscar jugador</span><input class="campo" type="search" placeholder="Nombre o número" autocomplete="off" enterkeyhint="search" value="${esc(E.busca)}"></label>
    <label class="pla-orden"><span class="oculto">Ordenar</span><select class="campo">${[["puesto", "Por puesto"], ["edad", "Más jóvenes"], ["goles", "Más goles"], ["partidos", "Más partidos"]].map(([v, t]) => `<option value="${v}"${v === E.orden ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    ${Boca.chips([["todo", "Todos"], ["salen", "Pueden irse"], ...Object.entries(Boca.PUESTOS).map(([k, v]) => [k, v[1]])], E.puesto, "Filtrar jugadores")}</div>
    <div class="pla-res"></div>
    <div class="pla-pie"><p class="fuente">${Boca.texto(PLANTEL_INFO.fuente)}</p></div></section></div>`;
  const pintar = () => pintarJugadores(el);
  el.querySelector("input").addEventListener("input", e => { E.busca = e.target.value; pintar(); });
  el.querySelector("select").addEventListener("change", e => { E.orden = e.target.value; pintar(); });
  Boca.elegir(el.querySelector(".chips"), v => { E.puesto = v; pintar(); });
  const todo = () => { pintarDestacado(el); pintar(); }; montados.jugadores = todo; todo();
}

/* ---------- Ficha ---------- */
const cuando = d => `${Boca.mes(d)} de ${d.slice(0, 4)}`;
function contrato(j){
  const x = j.t; if (!x.contrato_hasta) return null;
  const fin = x.contrato_hasta < Boca.hoy();
  return {corto: x.contrato_hasta.slice(0, 4), texto: (fin ? "Terminó en " : "Hasta ") + cuando(x.contrato_hasta) + ".",
    aviso: x.contrato_dudoso ? "Las fuentes no coinciden en la fecha." : x.contrato_una_sola_fuente ? "Lo dice una sola fuente." : ""};
}
const porGol = s => s && s.goles ? s.pj / s.goles : null;
function fuentesDe(j){
  const x = j.t, l = [x.fuente_contrato, x.segunda_fuente_contrato, ...(x.fuentes_contrato_en_conflicto || []), x.fuente_nacimiento].filter(Boolean), v = [];
  if (j.a26) TORNEOS.forEach(([k]) => { if (j.a26.por[k]) v.push(T.jugadores[k].fuente); });
  const una = u => new URL(u).hostname.replace(/^(www|mail)\./, ""), ya = new Set();
  return [...v, ...l].filter(u => { const k = una(u); return !ya.has(k) && ya.add(k); });
}
function tablaTorneos(j){
  if (!j.a26) return "";
  const arq = j.puesto === "ARQ";
  return `<table class="tabla"><caption class="oculto">Partidos${arq ? "" : " y goles"} de 2026 por torneo</caption><thead><tr><th>Torneo de 2026</th><th class="n">Partidos</th>${arq ? "" : '<th class="n">Goles</th>'}</tr></thead><tbody>${TORNEOS.filter(([k]) => j.a26.por[k]).map(([k, t]) => `<tr><td>${t}</td><td class="n">${j.a26.por[k].pj}</td>${arq ? "" : `<td class="n">${j.a26.por[k].goles}</td>`}</tr>`).join("")}</tbody></table>`;
}
function numerosDe(j){
  const arq = j.puesto === "ARQ", total = Boca.jugados(2026).length, c = [];
  if (j.liga){
    const l = j.liga; c.push([l.pj, `${l.pj === 1 ? "partido" : "partidos"} en la Liga ${liga.anio}`]);
    if (!arq) c.push([l.goles, l.goles === 1 ? "gol" : "goles"], [l.asis, l.asis === 1 ? "asistencia" : "asistencias"]); else c.push([l.ama, l.ama === 1 ? "amarilla" : "amarillas"]);
    return `<div class="cifras pla-cifras">${c.map(([n, t]) => `<div><b class="cifra">${n}</b><span>${t}</span></div>`).join("")}</div>`;
  }
  if (!j.a26) return '<p class="sub">No figura en ningún partido oficial de 2026.</p>';
  c.push([j.a26.pj, `de ${total} partidos en 2026`]);
  if (!arq){ c.push([j.a26.goles, j.a26.goles === 1 ? "gol" : "goles"]); const g = porGol(j.a26); if (g && j.a26.goles > 1) c.push([numero(g, 1), "partidos por gol"]); }
  return `<div class="cifras pla-cifras">${c.map(([n, t]) => `<div><b class="cifra">${n}</b><span>${t}</span></div>`).join("")}</div>`;
}
function comparado(a, b){
  const fila = (t, x, y, f = v => numero(v), mejor = 1) => { if (x == null || y == null) return ""; const m = Math.max(x, y) || 1, g = f(x) === f(y) || !mejor ? 0 : (x > y) === (mejor > 0) ? 1 : 2;
    return `<li><span>${t}</span><b class="${g === 1 ? "gana" : ""}">${f(x)}</b><i class="iz${g === 1 ? " gana" : ""}"><u style="width:${(x / m * 100).toFixed(1)}%"></u></i><i class="${g === 2 ? "gana" : ""}"><u style="width:${(y / m * 100).toFixed(1)}%"></u></i><b class="${g === 2 ? "gana" : ""}">${f(y)}</b></li>`; };
  const A = a.a26, B = b.a26, ca = contrato(a), cb = contrato(b), arq = a.puesto === "ARQ" || b.puesto === "ARQ";
  return `<div class="pla-vs"><div>${cami(a.n, a.corto, true)}</div><div>${cami(b.n, b.corto, true)}</div></div>
    <ul class="pla-duelo">${a.liga && b.liga ? fila(`Partidos en la Liga ${liga.anio}`, a.liga.pj, b.liga.pj) + (arq ? "" : fila(`Goles en la Liga ${liga.anio}`, a.liga.goles, b.liga.goles)) : ""}
    ${fila("Partidos en 2026", A && A.pj, B && B.pj)}${arq ? "" : fila("Goles en 2026", A && A.goles, B && B.goles)}${arq ? "" : fila("Partidos por gol, menos es mejor", porGol(A), porGol(B), v => numero(v, 1), -1)}${fila("Edad", a.edad, b.edad, v => v, 0)}
    ${ca && cb ? `<li><span>Fin del contrato</span><b>${ca.corto}</b><em></em><em></em><b>${cb.corto}</b></li>` : ""}</ul>
    ${!A || !B ? `<p class="sub">${esc((A ? b : a).corto)} no figura en ningún partido oficial de 2026.</p>` : ""}`;
}
function fichaHTML(j, l){
  const c = contrato(j), x = j.t, m = j.mercado, club = x.ultimo_club_previo, f = fuentesDe(j);
  const pares = [c && ["Contrato", `${c.texto}${c.aviso ? ` <span class="pla-ojo">${c.aviso}</span>` : ""}`],
    club && ["Antes", /inferiores/i.test(club) ? "Salió de las inferiores de Boca." : `Vino de ${esc(club)}.`],
    x.fecha_nacimiento && ["Nació", `El ${Boca.fecha(x.fecha_nacimiento, "completa")}.`], j.dato && ["Dato", esc(j.dato) + "."]].filter(Boolean);
  return `<div class="azul pla-escena"><button type="button" class="boton-icono" data-ir="-1" aria-label="Jugador anterior">${icono("atras")}</button>
      <div class="pla-grande">${cami(j.n, j.corto)}</div><button type="button" class="boton-icono" data-ir="1" aria-label="Jugador siguiente">${icono("adelante")}</button>
      <p>${j.foto ? `<img src="${esc(j.foto)}" alt="" width="56" height="56" onerror="this.remove()">` : ""}<span>${[Boca.PUESTOS[j.puesto][0], j.edad && j.edad + " años", esc(j.pais)].filter(Boolean).join(", ")}</span></p></div>
    ${numerosDe(j)}
    ${m ? `<div class="pla-mercado">${Boca.firmeza(m)}<p>${esc(m.x)}</p><p class="fuente">Fuente: ${deMercado(m)}.</p></div>` : ""}
    ${pares.length ? `<ul class="pares">${pares.map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join("")}</ul>` : ""}
    ${tablaTorneos(j)}
    <div class="pla-comparar"><label class="t4" for="pla-con">Comparar con</label><select class="campo" id="pla-con"><option value="">Elegí un jugador</option>${Object.entries(Boca.PUESTOS).map(([p, t]) => `<optgroup label="${t[1]}">${l.filter(o => o.puesto === p && o.n !== j.n).map(o => `<option value="${o.n}">${esc(o.nombre)}</option>`).join("")}</optgroup>`).join("")}</select><div class="pla-duelo-caja" aria-live="polite"></div></div>
    ${f.length ? Boca.fuente(f, j.a26 ? "Partidos y goles: temporada 2026 completa" : undefined) : ""}`;
}
async function ficha(n){
  await listo;
  const l = jugadores(); let j = l.find(x => x.n === +n); if (!j) return Boca.cartel("Ese jugador ya no está en el plantel.");
  const orden = enPantalla.includes(j.n) && enPantalla.length > 1 ? enPantalla : Object.keys(Boca.PUESTOS).flatMap(p => l.filter(x => x.puesto === p)).map(x => x.n);
  const h = Boca.hoja({titulo: j.nombre, html: fichaHTML(j, l), clase: "pla-hoja"});
  const ir = k => { j = l.find(x => x.n === orden[(orden.indexOf(j.n) + k + orden.length) % orden.length]); h.titulo(j.nombre); h.cuerpo.innerHTML = fichaHTML(j, l); h.cuerpo.scrollTop = 0; };
  h.cuerpo.addEventListener("click", e => { const b = e.target.closest("[data-ir]"); if (b){ const k = b.dataset.ir; ir(+k); h.cuerpo.querySelector(`[data-ir="${k}"]`).focus({preventScroll: true}); } });
  h.cuerpo.addEventListener("change", e => { if (e.target.id !== "pla-con") return; const o = l.find(x => x.n === +e.target.value), c = h.cuerpo.querySelector(".pla-duelo-caja"); c.innerHTML = o ? comparado(j, o) : ""; if (o) e.target.scrollIntoView({block: "start", behavior: Boca.quieto() ? "auto" : "smooth"}); });
  h.caja.addEventListener("keydown", e => { const k = {ArrowLeft: -1, ArrowRight: 1}[e.key]; if (k && !/SELECT|INPUT/.test(e.target.tagName)){ e.preventDefault(); ir(k); } });
  let x0 = null, y0 = 0; // pasar de jugador deslizando la camiseta
  h.cuerpo.addEventListener("touchstart", e => { x0 = e.touches.length === 1 && e.target.closest(".pla-escena") ? e.touches[0].clientX : null; y0 = e.touches[0].clientY; }, {passive: true});
  h.cuerpo.addEventListener("touchend", e => { if (x0 === null) return; const t = e.changedTouches[0], dx = t.clientX - x0; x0 = null; if (Math.abs(dx) > 48 && Math.abs(dx) > 1.6 * Math.abs(t.clientY - y0)) ir(dx < 0 ? 1 : -1); }, {passive: true});
}
Boca.abridor("jugador", ficha);

/* ---------- El once ---------- */
// Lugares en % de la cancha: arquero, defensa de derecha a izquierda, medio y ataque
const ESQ = {
  "4-3-1-2": [[50,88],[86,70],[63,75],[37,75],[14,70],[78,49],[50,55],[22,49],[50,33],[68,13],[32,13]],
  "4-3-3": [[50,88],[86,70],[63,75],[37,75],[14,70],[76,46],[50,53],[24,46],[83,20],[50,12],[17,20]],
  "4-4-2": [[50,88],[86,70],[63,75],[37,75],[14,70],[87,42],[62,48],[38,48],[13,42],[66,15],[34,15]],
  "4-2-3-1": [[50,88],[86,70],[63,76],[37,76],[14,70],[67,54],[33,54],[84,31],[50,34],[16,31],[50,11]],
  "3-5-2": [[50,88],[78,71],[50,73],[22,71],[88,45],[68,53],[32,53],[12,45],[50,33],[68,13],[32,13]],
  "5-3-2": [[50,88],[88,60],[70,69],[50,71],[30,69],[12,60],[78,43],[50,47],[22,43],[67,15],[33,15]]
};
// De qué lado juega cada uno. Solo sirve para acomodar el once de entrada (1 derecha, -1 izquierda).
const LADO = {"leandro lozano": 1, "dylan gorosito": 1, "lautaro di lollo": .5, "nicolas figal": .4, "ayrton costa": -.5, "marco pellegrino": -.4, "facundo herrera": -.3, "lautaro blanco": -1, "malcom braida": -1, "santiago ascacibar": .8, "leandro paredes": 0, "milton delgado": -.8, "miguel merentiel": .5, "sebastian villa": -.5, "leonel flores": .6};
const rol = (e, i) => { const n = e.split("-").map(Number); return !i ? "ARQ" : i <= n[0] ? "DEF" : i > 10 - n[n.length - 1] ? "DEL" : "MED"; };
const jugo = j => (j.a26 ? j.a26.pj : 0) + (j.liga ? j.liga.pj * 3 : 0);
function deEntrada(l){ // los que más jugaron, puesto por puesto, en un 4-3-1-2
  const mas = (p, n) => l.filter(j => j.puesto === p).sort((a, b) => jugo(b) - jugo(a)).slice(0, n), lado = x => x.sort((a, b) => (LADO[st(b.nombre)] || 0) - (LADO[st(a.nombre)] || 0));
  const med = mas("MED", 4), diez = med.find(j => j.n === 10) || med[3], resto = med.filter(j => j !== diez);
  return {e: "4-3-1-2", o: [...mas("ARQ", 1), ...lado(mas("DEF", 4)), ...lado(resto), diez, ...lado(mas("DEL", 2))].map(j => j.n), m: {}, nombre: O ? O.nombre : ""};
}
let O = null;
const guardarOnce = () => Boca.guardar("plantel-once", O);
function leerOnce(l){
  const g = Boca.leer("plantel-once"), base = deEntrada(l);
  O = g && ESQ[g.e] && Array.isArray(g.o) && g.o.length === 11 ? {m: {}, nombre: "", ...g} : base;
  const hay = new Set(l.map(j => j.n)), us = new Set(O.o.filter(n => hay.has(n)));
  O.o = O.o.map((n, i) => { if (hay.has(n)) return n; const r = l.filter(j => !us.has(j.n)).sort((a, b) => (b.puesto === rol(O.e, i)) - (a.puesto === rol(O.e, i)) || jugo(b) - jugo(a))[0]; us.add(r.n); return r.n; });
}
// Al cambiar de esquema cada uno va al lugar libre más cercano: el reparto que mueve menos al equipo, respetando el puesto de cada uno
function acomodar(e){
  const de = O.o.map((_, i) => lugar(i)), a = ESQ[e], L = ["DEF", "MED", "DEL"], pu = O.o.map(n => L.indexOf((Boca.jugador(n) || {}).puesto)), ro = a.map((_, i) => L.indexOf(rol(e, i))), N = 10, mejor = new Array(1 << N).fill(Infinity), via = []; mejor[0] = 0;
  for (let m = 0; m < 1 << N; m++){ if (mejor[m] === Infinity) continue; let k = 1; for (let x = m; x; x &= x - 1) k++; if (k > N) continue;
    for (let j = 0; j < N; j++) if (!(m & 1 << j)){ const c = mejor[m] + (de[k][0] - a[j + 1][0]) ** 2 + (de[k][1] - a[j + 1][1]) ** 2 + 2500 * (pu[k] - ro[j + 1]) ** 2, q = m | 1 << j; if (c < mejor[q]){ mejor[q] = c; via[q] = j; } } }
  const o = [O.o[0]]; for (let m = (1 << N) - 1, k = N; k; k--){ const j = via[m]; o[j + 1] = O.o[k]; m ^= 1 << j; }
  O.o = o; O.e = e; O.m = {};
}
const lugar = i => O.m[i] || ESQ[O.e][i];
const LINEAS = '<path d="M12 250H378M100 10V86H290V10M150 10V38H240V10M100 490V414H290V490M150 490V462H240V490M160 86a42 42 0 0 0 70 0M160 414a42 42 0 0 1 70 0"/><rect x="12" y="10" width="366" height="480"/><circle cx="195" cy="250" r="50"/>';
function montarOnce(el){
  leerOnce(jugadores());
  el.innerHTML = `<div class="cont pla-once"><section class="seccion pla-mesa"><label><span class="t4">Nombre del equipo</span><input class="campo" maxlength="22" placeholder="Mi once" autocomplete="off" enterkeyhint="done" value="${esc(O.nombre)}"></label>
      ${Boca.chips(Object.keys(ESQ).map(k => [k, k]), O.e, "Esquema")}<p class="sub">Tocá a un jugador para cambiarlo. Para moverlo, mantenelo apretado y arrastralo. Se guarda solo.</p></section>
    <div class="pla-cancha"><svg viewBox="0 0 390 500" preserveAspectRatio="none" aria-hidden="true">${LINEAS}</svg>${O.o.map((_, i) => `<button type="button" class="pla-ficha" data-i="${i}"></button>`).join("")}</div>
    <section class="seccion pla-abajo"><div class="botones"><button type="button" class="boton" data-que="compartir">${icono("compartir", "chico")}Compartir mi once</button><button type="button" class="boton linea" data-que="volver">Empezar de nuevo</button></div>
      <div class="cifras pla-cifras"></div><p class="fuente">El equipo de entrada es el de los que más jugaron en 2026.</p></section></div>`;
  const z = el.querySelector(".pla-cancha"), chips = el.querySelector(".chips");
  function pintar(){
    const l = jugadores(); if (O.o.some(n => !l.find(j => j.n === n))) leerOnce(l);
    const q = O.o.map(n => l.find(j => j.n === n));
    q.forEach((j, i) => {
      const b = z.querySelector(`[data-i="${i}"]`), [x, y] = lugar(i); b.style.left = x + "%"; b.style.top = y + "%";
      if (b.dataset.n != j.n){ b.dataset.n = j.n; b.innerHTML = `${cami(j.n, "", true)}<span>${esc(j.corto)}</span>`; b.setAttribute("aria-label", `${j.nombre}. Tocar para cambiarlo, flechas para moverlo`); }
    });
    chips.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.v === O.e));
    const ed = q.filter(j => j.edad), s = k => q.reduce((t, j) => t + (j.a26 ? j.a26[k] : 0), 0);
    el.querySelector(".pla-cifras").innerHTML = [[numero(ed.reduce((t, j) => t + j.edad, 0) / ed.length, 1), "años de promedio"], ...(T ? [[s("goles"), "goles hicieron en 2026"], [q.filter(j => /inferiores/i.test(j.t.ultimo_club_previo || "")).length, "de las inferiores"]] : [])].map(([n, t]) => `<div><b class="cifra">${n}</b><span>${t}</span></div>`).join("");
  }
  const hecho = () => { guardarOnce(); pintar(); };
  Boca.elegir(chips, v => { acomodar(v); hecho(); });
  el.querySelector("input").addEventListener("input", e => { O.nombre = e.target.value; guardarOnce(); });
  el.querySelector("input").addEventListener("keydown", e => { if (e.key === "Enter") e.target.blur(); });
  el.addEventListener("click", e => { const b = e.target.closest("[data-que]"); if (!b) return; if (b.dataset.que === "compartir") return compartir(); const v = O; O = deEntrada(jugadores()); O.nombre = v.nombre; hecho(); Boca.cartel("Volvió el equipo de entrada."); });
  // Arrastrar. Con el dedo recién al mantener apretado, así la página baja igual aunque se empiece sobre una camiseta.
  let d = null, movio = false, espera = 0;
  const tomar = () => { if (!d) return; d.tomado = true; d.b.classList.add("mueve"); }; const tope = (v, a, b) => +Math.max(a, Math.min(b, v)).toFixed(1);
  z.addEventListener("pointerdown", e => { const b = e.target.closest(".pla-ficha"); movio = false; if (!b || e.button) return; const [x, y] = lugar(+b.dataset.i), r = z.getBoundingClientRect(); d = {b, x: e.clientX, y: e.clientY, dx: r.left + x / 100 * r.width - e.clientX, dy: r.top + y / 100 * r.height - e.clientY, id: e.pointerId}; clearTimeout(espera); if (e.pointerType === "touch") espera = setTimeout(tomar, 180); });
  z.addEventListener("pointermove", e => {
    if (!d || e.pointerId !== d.id) return;
    if (!movio){ if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) return; if (!d.tomado){ if (e.pointerType === "touch"){ movio = true; return suelta(); } tomar(); } movio = true; d.b.setPointerCapture(e.pointerId); }
    const r = z.getBoundingClientRect(), p = O.m[d.b.dataset.i] = [tope((e.clientX + d.dx - r.left) / r.width * 100, 9, 91), tope((e.clientY + d.dy - r.top) / r.height * 100, 8, 91)];
    d.b.style.left = p[0] + "%"; d.b.style.top = p[1] + "%";
  });
  function suelta(){ clearTimeout(espera); if (!d) return; d.b.classList.remove("mueve"); if (movio && d.tomado) guardarOnce(); d = null; }
  z.addEventListener("touchmove", e => { if (d && d.tomado && e.cancelable) e.preventDefault(); }, {passive: false});
  z.addEventListener("contextmenu", e => e.preventDefault());
  z.addEventListener("pointerup", suelta); z.addEventListener("pointercancel", suelta);
  z.addEventListener("keydown", e => { const b = e.target.closest(".pla-ficha"), k = {ArrowLeft: [-3, 0], ArrowRight: [3, 0], ArrowUp: [0, -3], ArrowDown: [0, 3]}[e.key]; if (!b || !k) return; e.preventDefault(); const p = lugar(+b.dataset.i); O.m[b.dataset.i] = [tope(p[0] + k[0], 9, 91), tope(p[1] + k[1], 8, 91)]; hecho(); });
  z.addEventListener("click", e => { const b = e.target.closest(".pla-ficha"); if (b && !movio) cambiar(+b.dataset.i, hecho); movio = false; });
  montados.once = pintar; pintar();
}
function cambiar(i, hecho){
  const l = jugadores(), j = l.find(x => x.n === O.o[i]), r = rol(O.e, i), en = new Set(O.o), mas = (a, b) => jugo(b) - jugo(a);
  const libres = l.filter(x => !en.has(x.n)), G = [[Boca.PUESTOS[r][1], libres.filter(x => x.puesto === r).sort(mas)], ["Los demás", libres.filter(x => x.puesto !== r).sort(mas)], ["Cambiar de lugar con otro del once", O.o.filter(n => n !== j.n).map(n => l.find(x => x.n === n))]];
  const fila = x => `<li><button type="button" class="pla-fila" data-n="${x.n}">${Boca.cara(x, 48)}<span><strong>${esc(x.nombre)}</strong><small>${x.a26 ? plural(x.a26.pj, "partido", "partidos") + (x.puesto === "ARQ" ? "" : ", " + plural(x.a26.goles, "gol", "goles")) + " en 2026" : Boca.PUESTOS[x.puesto][0]}</small></span></button></li>`;
  const h = Boca.hoja({titulo: `Cambiar a ${j.corto}`, html: `<div class="botones"><button type="button" class="boton linea" data-abrir="jugador:${j.n}">Ver su ficha</button></div>${G.filter(g => g[1].length).map(([t, x]) => `<div><h3 class="t4">${t}</h3><ul>${x.map(fila).join("")}</ul></div>`).join("")}`});
  h.cuerpo.addEventListener("click", e => { const b = e.target.closest("[data-n]"); if (!b) return; const n = +b.dataset.n, k = O.o.indexOf(n); if (k >= 0) O.o[k] = j.n; O.o[i] = n; hecho(); h.cerrar(); });
}
// La imagen para compartir: 1080 x 1620
const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
async function dibujarOnce(){
  const W = 1080, H = 1620, c = document.createElement("canvas"), g = c.getContext("2d"), l = jugadores(), f = (p, px) => `${p} condensed ${px}px Archivo, "Arial Narrow", sans-serif`;
  c.width = W; c.height = H;
  const [tela] = await Promise.all([imagen("img/camiseta-chica.webp").catch(() => null), ...["800", "900", "700"].map(p => document.fonts.load(f(p, 40), "Ñá1").catch(() => {}))]);
  g.fillStyle = "#001547"; g.fillRect(0, 0, W, H);
  g.textBaseline = "alphabetic"; g.font = f(700, 58); const an = g.measureText(O.e).width; g.fillStyle = "#ffc423"; g.textAlign = "right"; g.fillText(O.e, W - 48, 126);
  const t = O.nombre.trim() || "Mi once"; let px = 104; do g.font = f(900, px); while (g.measureText(t).width > W - 150 - an && (px -= 2) > 40);
  g.fillStyle = "#fff"; g.textAlign = "left"; g.fillText(t, 48, 126);
  g.fillStyle = "#ffc423"; g.fillRect(0, 172, W, 12);
  const Y = 184, HH = H - Y, FX = v => v / 390 * W, FY = v => Y + v / 500 * HH; // la cancha
  for (let i = 0; i < 10; i++){ g.fillStyle = i % 2 ? "#002a7a" : "#003087"; g.fillRect(0, Y + i * HH / 10, W, HH / 10 + 1); }
  g.save(); g.translate(0, Y); g.scale(W / 390, HH / 500); g.strokeStyle = "rgba(157,188,255,.55)"; g.lineWidth = 1.3;
  g.stroke(new Path2D([...LINEAS.matchAll(/ d="([^"]+)"/g)].map(m => m[1]).join(""))); g.strokeRect(12, 10, 366, 480); g.beginPath(); g.arc(195, 250, 50, 0, 7); g.stroke(); g.restore();
  g.textAlign = "center"; g.lineJoin = "round";
  O.o.map((n, i) => ({j: l.find(x => x.n === n), p: lugar(i)})).sort((a, b) => a.p[1] - b.p[1]).forEach(({j, p}) => {
    const x = FX(p[0] * 3.9), y = FY(p[1] * 5) - 12, w = 190, h = w * 1100 / 1138;
    if (tela) g.drawImage(tela, x - w / 2, y - h / 2, w, h); else { g.fillStyle = "#0a45b8"; g.fillRect(x - 55, y - 70, 110, 140); }
    g.fillStyle = "#ffc423"; g.font = f(900, 100); g.fillText(j.n, x, y - h / 2 + h * .873);
    g.font = f(800, 44); g.strokeStyle = "#002a7a"; g.lineWidth = 10; g.strokeText(j.corto, x, y + h / 2 + 38); g.fillStyle = "#fff"; g.fillText(j.corto, x, y + h / 2 + 38);
  });
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error("Sin imagen")), "image/png"));
}
async function compartir(){
  let blob; try { blob = await dibujarOnce(); } catch(e){ return Boca.cartel("No se pudo armar la imagen."); }
  const url = URL.createObjectURL(blob), t = O.nombre.trim() || "Mi once";
  const h = Boca.hoja({titulo: t, html: `<img class="pla-imagen" src="${url}" width="1080" height="1620" alt="${esc(t)}, ${O.e}"><button type="button" class="boton ancho">${icono("compartir", "chico")}Compartir imagen</button>`, alCerrar: () => URL.revokeObjectURL(url)});
  h.cuerpo.querySelector("button").addEventListener("click", () => Boca.compartir({titulo: t, texto: `${t} (${O.e})`, archivo: blob, nombre: "mi-once.png", url: ""}));
}

/* ---------- Goles ---------- */
let G = null, todosGol = false; // G: "2026" o "liga"
const EN_LETRAS = ["", "", "", "", "Cuatro", "Cinco", "Seis", "Siete", "Ocho", "Nueve", "Diez"];
const listaY = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + " y " + l[l.length - 1];
function barras(l, max, o){ // l: [{nombre, j, v, partes:[[valor, clase]], globo}]
  return `<ul class="pla-barras">${l.map(x => { const t = x.j ? "button" : "div", dentro = `${x.j ? Boca.cara(x.j, 44) : `<span class="pla-sin chica">${cami("", "", true)}</span>`}<span class="pla-quien"><strong>${esc(x.nombre)}</strong><small>${esc(x.sub)}</small></span><b>${x.v}</b><i>${x.partes.filter(p => p[0]).map(([v, c]) => `<u class="${c}" style="width:${(v / max * 100).toFixed(2)}%"></u>`).join("")}</i>`;
    return `<li><${t}${x.j ? ` type="button" data-abrir="jugador:${x.j.n}"` : ""} class="pla-barra-f${o && o.pista ? " pista" : ""}">${dentro}</${t}></li>`; }).join("")}</ul>`;
}
const cuadro = (j, t, c) => `<button type="button" class="pla-q${c ? " " + c : ""}" data-abrir="jugador:${j.n}" title="${esc(j.nombre)}" aria-label="${esc(j.nombre)}, ${esc(t)}">${j.n}</button>`;
function pintarGoles(el){
  const l = jugadores(), enP = n => l.find(j => st(j.nombre) === st(n)); let h = "";
  if (!liga) G = "2026"; else if (!G || !el.dataset.eligio) G = "liga";
  const deLiga = G === "liga", total = deLiga ? liga.jugo : Boca.jugados(2026).length;
  const gente = deLiga ? Object.values(liga.por).map(x => ({nombre: x.nombre, pj: x.pj, goles: x.goles, asis: x.asis})) : T ? T.jugadores.total_anual.lista.map(x => ({nombre: x.jugador, pj: x.pj, goles: x.goles, li: suma(x, true), co: suma(x, false)})) : [];
  const ape = n => { const j = enP(n); return j ? j.corto : Boca.apellido(n); }, dato = t => deLiga ? `en la Liga ${liga.anio}` : "en " + t;
  const gol = gente.filter(x => x.goles).sort((a, b) => b.goles - a.goles || a.pj - b.pj), jug = gente.slice().sort((a, b) => b.pj - a.pj || b.goles - a.goles);
  if (liga) h += `<div class="segmentos" role="group" aria-label="Temporada">${[["liga", `Liga ${liga.anio}`], ["2026", "Todo 2026"]].map(([v, t]) => `<button type="button" data-v="${v}" aria-pressed="${v === G}">${t}</button>`).join("")}</div>`;
  h += '<div class="dos">';
  if (gol.length){
    const p = gol[0], emp = gol.filter(x => x.goles === p.goles), rinde = gol.filter(x => x.pj >= 10 && x.goles > 2).sort((a, b) => a.pj / a.goles - b.pj / b.goles)[0], ver = todosGol ? gol : gol.slice(0, 7), suman = gol.reduce((s, x) => s + x.goles, 0);
    h += `<section class="seccion"><div class="cab"><h2>${emp.length > 1 ? `${emp.length > 3 ? `${EN_LETRAS[emp.length] || emp.length} jugadores` : esc(listaY(emp.map(x => ape(x.nombre))))} van arriba con ${plural(p.goles, "gol", "goles")}` : `${esc(ape(p.nombre))} hizo ${suman === 1 ? "el único gol" : p.goles === suman ? `los ${suman} goles` : `${p.goles} de los ${suman} goles`} ${dato("2026")}`}</h2></div>
      ${!deLiga && rinde ? `<p class="bajada">El que más rinde es ${esc(ape(rinde.nombre))}: un gol cada ${numero(rinde.pj / rinde.goles, 1)} partidos. Cuentan los que jugaron 10 o más.</p>` : ""}
      ${deLiga ? "" : '<div class="leyenda" aria-hidden="true"><span><i></i>Liga</span><span><i style="background:var(--marca-2)"></i>Copas</span></div>'}
      ${barras(ver.map(x => ({nombre: x.nombre, j: enP(x.nombre), v: x.goles, sub: plural(x.pj, "partido", "partidos"), partes: deLiga ? [[x.goles, "uno"]] : [[x.li, "uno"], [x.co, "dos"]]})), p.goles)}
      ${gol.length > 7 ? `<button type="button" class="boton linea" data-que="todos">${todosGol ? "Ver menos" : `Ver los ${gol.length} que hicieron goles`}</button>` : ""}</section>`;
  }
  if (jug.length){
    const p = jug[0], a = T && T.asistencias && T.asistencias.anual_maximo, asis = deLiga ? gente.slice().sort((x, y) => y.asis - x.asis)[0] : null;
    h += `<section class="seccion"><div class="cab"><h2>${p.pj >= total ? (n => n > 1 ? `${n} jugaron todos los partidos` : `${esc(ape(p.nombre))} jugó todos los partidos`)(jug.filter(x => x.pj >= total).length) : `${esc(ape(p.nombre))} jugó ${p.pj} de los ${total} partidos`}</h2></div>
      ${barras(jug.slice(0, 7).map(x => ({nombre: x.nombre, j: enP(x.nombre), v: x.pj, sub: Math.min(100, Math.round(x.pj / total * 100)) + "% de los partidos", partes: [[x.pj, "uno"]]})), total, {pista: true})}
      ${!deLiga && a ? `<div class="pla-asis"><b class="cifra">${a.asistencias}</b><p><strong>${esc(a.jugador)}</strong> fue el que más asistencias dio en 2026. Es la cuenta de un solo medio: ${Boca.link("Yoxeneize", a.fuentes[0])}.</p></div>` : ""}
      ${asis && asis.asis ? `<div class="pla-asis"><b class="cifra">${asis.asis}</b><p><strong>${esc(asis.nombre)}</strong> es el que más asistencias dio en la Liga.</p></div>` : ""}</section>`;
  }
  if (gente.length) h += `<section class="seccion todo pla-corta">${deLiga ? Boca.fuente([["ESPN", "https://www.espn.com.ar/futbol/equipo/plantel/_/id/5"]], "solo la Liga, no cuenta las copas") : Boca.fuente(["https://historiadeboca.com.ar/torneo-apertura-2026/2026/1030.html", ...T.goleadores_anio.fuentes.filter(u => /yoxeneize|wikipedia/.test(u))], "partidos oficiales de 2026")}</section>`;
  h += '</div><hr class="franja pla-franja"><div class="dos">';
  // Edades
  const ed = l.filter(j => j.edad).sort((a, b) => a.edad - b.edad);
  if (ed.length){
    const med = ed[Math.ceil(ed.length / 2) - 1].edad, ch = ed[0], gr = ed[ed.length - 1];
    h += `<section class="seccion"><div class="cab"><h2>La mitad del plantel tiene ${med} años o menos</h2></div><p class="bajada">El más chico es ${esc(ch.corto)}, con ${ch.edad}. El más grande, ${esc(gr.corto)}, con ${gr.edad}.</p>
      <ul class="pla-filas">${[[0, 20, "Hasta 20"], [21, 23, "21 a 23"], [24, 26, "24 a 26"], [27, 29, "27 a 29"], [30, 32, "30 a 32"], [33, 35, "33 a 35"], [36, 99, "36 o más"]].map(([a, b, t]) => [t, ed.filter(j => j.edad >= a && j.edad <= b)]).map(([t, x]) => `<li><b>${t}</b><div>${x.map(j => cuadro(j, j.edad + " años")).join("")}</div><span>${x.length}</span></li>`).join("")}</ul>
      <p class="sub">Cada cuadro es un jugador, con su número. Tocalo para ver la ficha.</p></section>`;
  }
  // Contratos
  const co = l.filter(j => j.t.contrato_hasta).sort((a, b) => a.t.contrato_hasta < b.t.contrato_hasta ? -1 : 1), sin = l.filter(j => !j.t.contrato_hasta);
  if (co.length){
    const hoy = Boca.hoy(), an = [...new Set(co.map(j => j.t.contrato_hasta.slice(0, 4)))], de = y => co.filter(j => j.t.contrato_hasta.startsWith(y)), vig = an.filter(y => de(y).some(j => j.t.contrato_hasta >= hoy)), [y1, y2] = vig, du = co.filter(j => j.t.contrato_dudoso);
    h += `<section class="seccion"><div class="cab"><h2>${y1 ? `A ${de(y1).length} se ${de(y1).length === 1 ? "le" : "les"} termina el contrato en ${y1}${y2 ? ` y a ${de(y2).length} en ${y2}` : ""}` : "Los contratos"}</h2></div>
      <ul class="pla-filas anios">${an.map(y => `<li><b>${y}</b><div>${de(y).map(j => cuadro(j, "contrato hasta " + cuando(j.t.contrato_hasta) + (j.t.contrato_dudoso ? ", las fuentes no coinciden" : ""), j.t.contrato_dudoso ? "duda" : "")).join("")}</div><span>${de(y).length}</span>${y === y1 || y === y2 ? `<small>${esc(listaY(de(y).map(j => j.corto)))}</small>` : vig.includes(y) ? "" : "<small>Ya terminaron</small>"}</li>`).join("")}</ul>
      <p class="sub">${du.length ? `Con borde punteado, las fuentes no coinciden en la fecha: ${esc(listaY(du.map(j => j.corto)))}. ` : ""}${sin.length ? `Sin contrato publicado: ${esc(listaY(sin.map(j => j.corto)))}.` : ""}</p>
      ${Boca.fuente(["https://www.footballtransfers.com/en/teams/ar/boca-juniors", ...["elgrafico", "442.perfil"].map(k => co.flatMap(j => [j.t.segunda_fuente_contrato, j.t.fuente_contrato]).find(u => u && u.includes(k))).filter(Boolean)], "al " + Boca.fecha(T.actualizado, "numero"))}</section>`;
  }
  el.innerHTML = `<div class="cont pla-goles">${h}</div></div>`;
  const s = el.querySelector(".segmentos"); if (s) Boca.elegir(s, v => { G = v; el.dataset.eligio = "1"; pintarGoles(el); el.querySelector(`.segmentos [data-v="${v}"]`).focus({preventScroll: true}); });
  const b = el.querySelector('[data-que="todos"]'); if (b) b.addEventListener("click", () => { const y = scrollY; todosGol = !todosGol; pintarGoles(el); if (todosGol) scrollTo(0, y); else el.scrollIntoView(); });
}

Boca.vista("plantel", {
  montar(el, sub){
    el.innerHTML = `<div class="cont">${Boca.esqueleto(9)}</div>`;
    listo.then(() => {
      if (sub === "jugadores") montarJugadores(el);
      else if (sub === "once") montarOnce(el);
      else { montados.goles = () => pintarGoles(el); pintarGoles(el); }
      traerLiga().then(c => c && repintar());
    }).catch(e => { console.error(e); el.innerHTML = `<div class="cont">${Boca.vacio("No se pudo abrir esta parte. Probá recargar.")}</div>`; });
  }
});
})();
