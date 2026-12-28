// Partido en vivo y formaciones. El teléfono le pide todo a ESPN; si no contesta, queda un link para verlo allá.
// En día de partido busca solo: no hace falta que nadie cargue la hora en FIXTURE.
(function(){
"use strict";
const {esc, sinTilde, bajar, API, LIGAS} = Boca;
const ESPN_BOCA = "https://www.espn.com.ar/futbol/equipo/_/id/5";
const LIGA_DE = {Apertura: "arg.1", Clausura: "arg.1", Liga: "arg.1", "Copa Argentina": "arg.copa", "Copa Libertadores": "conmebol.libertadores", "Copa Sudamericana": "conmebol.sudamericana", "Recopa Sudamericana": "conmebol.recopa"};
const encontrada = {};

// El partido de Boca de ese día (AAAA-MM-DD). Pregunta primero en la liga que corresponde y, si no está, en las demás.
async function buscar(dia, torneo){
  const primera = encontrada[dia] || LIGA_DE[torneo], fecha = dia.replace(/-/g, "");
  const en = l => bajar(`${API}${l}/scoreboard?dates=${fecha}`).then(j => { const ev = ((j && j.events) || []).find(e => /boca juniors/i.test(e.name || "") || partes(e).hay); return ev ? {ev, liga: l} : null; });
  let r = primera ? await en(primera) : null;
  if (!r) r = (await Promise.all(Object.keys(LIGAS).filter(l => l !== primera).map(en))).find(Boolean) || null;
  if (r) encontrada[dia] = r.liga;
  return r;
}
const resumen = (liga, id) => bajar(`${API}${liga}/summary?event=${id}`);
const linkESPN = ev => (ev && ev.links && ev.links[0] && ev.links[0].href) || ESPN_BOCA;
function partes(ev){
  const cs = (ev && ev.competitions && ev.competitions[0] && ev.competitions[0].competitors) || [];
  const esB = c => String(c.team && c.team.id) === "5" || /boca juniors/i.test((c.team && c.team.displayName) || "");
  const boca = cs.find(esB), riv = cs.find(c => c !== boca);
  return {hay: !!boca, boca: boca || {}, riv: riv || {}, rival: ((riv && riv.team && (riv.team.displayName || riv.team.shortDisplayName)) || "Rival").trim()};
}
const goles = c => { const s = c.score; return s && typeof s === "object" ? s.displayValue ?? s.value ?? "0" : s ?? "0"; };

/* ---------- Formación ---------- */
const posDe = j => ((j.position && j.position.abbreviation) || "").toUpperCase();
function linea(a){ // 0 arquero, 1 defensa, 2 volante central, 3 medio, 4 enganche, 5 delantero
  if (a === "G" || a === "GK") return 0;
  if (/^(CD|CB|SW|D|RB|LB|RWB|LWB)(-|$)/.test(a)) return 1;
  if (/^DM/.test(a)) return 2;
  if (/^(CM|M|RM|LM)(-|$)/.test(a)) return 3;
  if (/^AM/.test(a)) return 4;
  return 5;
}
function lado(a){ if (/^L/.test(a)) return 0; if (/-L$/.test(a)) return 1; if (/-R$/.test(a)) return 3; if (/^R/.test(a)) return 4; return 2; }
const porLado = (a, b) => lado(posDe(a)) - lado(posDe(b)) || (+a.formationPlace || 0) - (+b.formationPlace || 0);
const porLinea = (a, b) => linea(posDe(a)) - linea(posDe(b)) || porLado(a, b);
function filasDe(r){
  const tit = (r.roster || []).filter(j => j.starter), arq = tit.filter(j => linea(posDe(j)) === 0), resto = tit.filter(j => linea(posDe(j)) !== 0).sort(porLinea);
  const nums = String(r.formation || "").split("-").map(Number).filter(n => n > 0);
  let filas = [];
  if (nums.length && nums.reduce((a, b) => a + b, 0) === resto.length){ let i = 0; for (const n of nums){ filas.push(resto.slice(i, i + n)); i += n; } }
  else { const g = {}; resto.forEach(j => (g[linea(posDe(j))] = g[linea(posDe(j))] || []).push(j)); filas = Object.keys(g).sort((a, b) => a - b).map(k => g[k]); }
  return [...filas.map(f => f.slice().sort(porLado)).reverse(), arq].filter(f => f.length); // arriba los delanteros, abajo el arquero
}
const nombreESPN = j => (j.athlete && j.athlete.displayName) || "";
function nuestro(j){ // el jugador de nuestro plantel con ese número, si el apellido coincide
  const p = Boca.jugador(+j.jersey);
  return p && sinTilde(p.apellido) === sinTilde(Boca.apellido(nombreESPN(j))) ? p : null;
}
function marcasDe(j){
  const pl = j.plays || [], min = x => (x.clock && x.clock.displayValue) || "", cambios = pl.filter(x => x.substitution).map(min);
  return {goles: pl.filter(x => x.didScore && !x.ownGoal).map(min), amarilla: pl.some(x => x.yellowCard), roja: pl.some(x => x.redCard), entro: j.subbedIn ? cambios[0] || "" : null, salio: j.subbedOut ? cambios[cambios.length - 1] || "" : null};
}
const PELOTA = '<svg class="pelota" viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.6"/><path d="M8 4.8l3 2.2-1.15 3.5h-3.7L5 7z"/></svg>';
const marcasHTML = m => m.goles.map(() => `<span role="img" aria-label="Gol">${PELOTA}</span>`).join("") + (m.amarilla ? '<i class="tarjeta" role="img" aria-label="Amarilla"></i>' : "") + (m.roja ? '<i class="tarjeta roja" role="img" aria-label="Roja"></i>' : "");
const nombreDe = (j, boca) => { const p = boca ? nuestro(j) : null; return p ? p.nombre : nombreESPN(j); };
function enCancha(j){
  const p = nuestro(j), m = marcasDe(j);
  const dentro = `${Boca.cara(p || {n: j.jersey || ""}, 48)}<span>${esc(p ? p.apellido : Boca.apellido(nombreESPN(j)))}</span><small>${marcasHTML(m)}${m.salio ? `<span aria-label="Salió a los ${esc(m.salio)}">sale ${esc(m.salio)}</span>` : ""}</small>`;
  return p ? `<button type="button" class="en-cancha" data-abrir="jugador:${p.n}">${dentro}</button>` : `<div class="en-cancha">${dentro}</div>`;
}
function filaJug(j, boca){
  const p = boca ? nuestro(j) : null, m = marcasDe(j), cuando = [m.entro !== null ? "Entró " + m.entro : "", m.salio !== null ? "salió " + m.salio : ""].filter(Boolean).join(", ");
  return `<li><b class="num">${esc(j.jersey || "")}</b><span>${p ? `<button type="button" data-abrir="jugador:${p.n}">${esc(p.nombre)}</button>` : esc(nombreDe(j, boca))}${marcasHTML(m)}</span><small>${esc(Boca.mayuscula(cuando))}</small></li>`;
}
function banco(r, boca, pre){
  const sup = (r.roster || []).filter(j => !j.starter), min = j => parseInt(marcasDe(j).entro, 10) || 0;
  if (!sup.length) return '<p class="sub">ESPN no cargó los suplentes.</p>';
  if (pre) return `<ul class="banco">${sup.map(j => filaJug(j, boca)).join("")}</ul>`;
  const si = sup.filter(j => j.subbedIn).sort((a, b) => min(a) - min(b)), no = sup.filter(j => !j.subbedIn);
  return (si.length ? `<ul class="banco">${si.map(j => filaJug(j, boca)).join("")}</ul>` : '<p class="sub">Todavía no hubo cambios.</p>')
    + (no.length ? `<p class="sub"><b>No entraron:</b> ${no.map(j => `${esc(nombreDe(j, boca))} (${esc(j.jersey || "")})`).join(", ")}</p>` : "");
}
const planteles = sum => { const R = (sum && sum.rosters) || [], boca = R.find(r => String(r.team && r.team.id) === "5" || /boca juniors/i.test((r.team && r.team.displayName) || "")); return {boca, riv: R.find(r => r !== boca)}; };
const hayOnce = sum => { const {boca} = planteles(sum); return !!boca && (boca.roster || []).some(j => j.starter); };
function formacionHTML(sum, ev){
  if (!hayOnce(sum)) return null;
  const {boca, riv} = planteles(sum), pre = (((ev && ev.status) || {}).type || {}).state === "pre";
  let rival = "";
  if (riv && (riv.roster || []).some(j => j.starter)){
    const nom = (riv.team && riv.team.displayName) || "el rival";
    rival = `<details class="desplegable"><summary>Formación de ${esc(nom)}${riv.formation ? ` (${esc(riv.formation)})` : ""}</summary><h3 class="t4">Titulares</h3><ul class="banco">${riv.roster.filter(j => j.starter).sort(porLinea).map(j => filaJug(j, false)).join("")}</ul><h3 class="t4">Suplentes</h3>${banco(riv, false, pre)}</details>`;
  }
  return `<div class="formacion"><h3 class="t4">Titulares de Boca${boca.formation ? `, ${esc(boca.formation)}` : ""}</h3>
    <div class="campo-juego">${filasDe(boca).map(f => `<div>${f.map(enCancha).join("")}</div>`).join("")}</div>
    <h3 class="t4">${pre ? "Suplentes" : "Los que entraron"}</h3>${banco(boca, true, pre)}${rival}
    <p class="fuente">Formación, cambios, goles y tarjetas: ${Boca.link("ESPN", linkESPN(ev))}. Tocá un jugador de Boca para ver su ficha.</p></div>`;
}
// Quiénes hicieron los goles, sacado de la planilla de ESPN: ["Merentiel 12'", ...]
const goleadores = (r, otro) => {
  const de = (x, sirve, mas) => ((x && x.roster) || []).flatMap(j => (j.plays || []).filter(sirve).map(g => { const m = (g.clock && g.clock.displayValue) || ""; return [parseInt(m, 10) || 0, `${Boca.apellido(nombreESPN(j))} ${m}${mas}`.trim()]; }));
  return de(r, g => g.didScore && !g.ownGoal, "").concat(de(otro, g => g.ownGoal, " (en contra)")).sort((a, b) => a[0] - b[0]).map(x => x[1]);
};
const autoresDe = sum => { const {boca, riv} = planteles(sum); return {boca: goleadores(boca, riv), rival: goleadores(riv, boca)}; };
// "Boca: Romero 12', Romero 51'. Atenas: Inventado 30'." para el detalle del partido. Si a ESPN le falta alguno, no se pone nada a medias.
function textoGoles(a, p){
  if (!a || a.boca.length !== p.gf || a.rival.length !== p.gc) return "";
  return [["Boca", a.boca], [p.rival, a.rival]].filter(x => x[1].length).map(([n, l]) => `${n}: ${l.join(", ")}.`).join(" ");
}
const conGoles = (p, a) => { const t = p && textoGoles(a, p); return t ? {...p, detalle: [["Goles", t]]} : p; };
// Un resultado que trajo ESPN no dice quién hizo los goles: se busca en la planilla una sola vez y queda guardado
const pedidos = new Set();
async function completar(p){
  if (!p || !p.id || !p.liga || p.gf === null || !(p.gf + p.gc) || p.detalle.some(x => x[0] === "Goles") || pedidos.has(p.id)) return;
  pedidos.add(p.id); const sum = await resumen(p.liga, p.id); if (!sum) return void pedidos.delete(p.id);
  const c = conGoles(p, autoresDe(sum)); if (c !== p) Boca.sumarPartido(c);
}

/* ---------- Hoja con la formación de un partido: Boca.abrir("formacion", "2026-12-06") ---------- */
Boca.abrirFormacion = async dia => {
  const p = Boca.partido(dia) || {}, h = Boca.hoja({titulo: "Formación", html: `<p class="sub">${esc(p.gf !== undefined && p.gf !== null ? `${Boca.resultado(p)}. ${p.torneoTxt}, ${Boca.fecha(p.d, "media")}` : p.r ? `${Boca.cruce(p)}, ${Boca.fecha(p.d, "media")}` : Boca.fecha(dia, "completa"))}</p><div data-form>${Boca.esqueleto(8)}</div>`});
  const r = await buscar(dia, p.torneo || p.c), sum = r && await resumen(r.liga, r.ev.id), box = h.cuerpo.querySelector("[data-form]"); if (!box) return;
  box.innerHTML = !r ? `${Boca.vacio("No pude traer la formación. Puede ser la conexión o que ESPN no tenga este partido.")}<a class="boton linea" href="${ESPN_BOCA}" target="_blank" rel="noopener">Ver Boca en ESPN</a>`
    : formacionHTML(sum, r.ev) || `${Boca.vacio("ESPN todavía no publicó la formación. Suele salir una hora antes del partido.")}<a class="boton linea" href="${esc(linkESPN(r.ev))}" target="_blank" rel="noopener">Ver el partido en ESPN</a>`;
};
Boca.abridor("formacion", Boca.abrirFormacion);

/* ---------- El partido de hoy ----------
   Boca.vivo.estado = {fase, p, utc, boca, rival, golesBoca, golesRival, pen, reloj, autores, hayFormacion, link}
   fase: "nada" · "previa" (hoy juega y no empezó) · "vivo" · "entretiempo" · "final" · "sin-datos" (ya debería estar jugándose y ESPN no contesta)
     · "suspendido" (ESPN lo marca postergado o suspendido; suspendido: "Postergado" o "Suspendido") */
const nada = {fase: "nada", p: null};
const vivo = Boca.vivo = {estado: nada, buscar: () => mirar(true)};
let ultimoPedido = 0, pidiendo = false, crudo = null;
function deHoy(){
  const hoy = Boca.hoy(), ayer = Boca.sumarDias(hoy, -1), madrugada = +Boca.hora(Boca.ahora()).slice(0, 2) < 5, cargados = typeof JUGADOS === "undefined" ? [] : JUGADOS;
  return Boca.fixture().find(p => p.post !== true && (p.d === hoy || (madrugada && p.d === ayer)) && !cargados.some(j => j.d === p.d)) || null;
}
function poner(e){ const a = JSON.stringify(vivo.estado), b = JSON.stringify(e); vivo.estado = e; if (a !== b) Boca.avisar("vivo", e); }
function armar(p){
  const {ev, sum} = crudo || {}, utc = (ev && ev.competitions[0].timeValid !== false && ev.date ? new Date(ev.date).toISOString() : "") || p.utc || "", st = (((ev && ev.status) || (ev && ev.competitions[0].status) || {}).type) || {};
  const e = {fase: "previa", p: {...p, utc}, utc, rival: p.r, link: linkESPN(ev), hayFormacion: hayOnce(sum)};
  if (Boca.seSuspendio(st)){ e.fase = "suspendido"; e.suspendido = /POSTPONED/.test(st.name || "") ? "Postergado" : "Suspendido"; }
  else if (st.state === "in"|| st.state === "post"){
    const x = partes(ev);
    e.fase = st.state === "post" ? "final" : st.name === "STATUS_HALFTIME" || st.shortDetail === "HT" ? "entretiempo" : "vivo";
    e.golesBoca = +goles(x.boca); e.golesRival = +goles(x.riv); e.reloj = (ev.status && ev.status.displayClock) || st.shortDetail || "";
    e.pen = x.boca.shootoutScore != null && x.riv.shootoutScore != null ? [+x.boca.shootoutScore, +x.riv.shootoutScore] : null;
    e.autores = autoresDe(sum);
  }
  else if (utc && Boca.ahora() - new Date(utc) > 6e5 && !ev) e.fase = "sin-datos";
  return e;
}
async function mirar(yaMismo){
  const p = deHoy();
  if (!p){ crudo = null; poner(nada); return; }
  if (!crudo || crudo.d !== p.d) crudo = {d: p.d};
  poner(armar(p));
  if (vivo.estado.fase === "final" && crudo.cerrado) return;
  const utc = vivo.estado.utc, falta = utc ? new Date(utc) - Boca.ahora() : null, espera = falta !== null && falta < 75 * 6e4 && falta > -4 * 36e5 ? 55e3 : 6e5; // cerca del partido, cada minuto; si no, cada 10
  if (pidiendo || D.hidden || (!yaMismo && Date.now() - ultimoPedido < espera)) return;
  pidiendo = true; ultimoPedido = Date.now();
  try {
    const r = await buscar(p.d, p.c);
    if (r){
      crudo = {d: p.d, ev: r.ev, liga: r.liga, sum: crudo.sum};
      const antes = vivo.estado.fase, f = new Date(r.ev.date) - Boca.ahora();
      if (f < 75 * 6e4) crudo.sum = await resumen(r.liga, r.ev.id) || crudo.sum;
      const e = armar(p); if (e.fase === "final") crudo.cerrado = true;
      poner(e);
      if (e.fase === "final" || e.fase === "suspendido" || antes === "previa") Boca.sumarPartido(conGoles(Boca.deESPN(r.ev, r.liga), e.autores)); // el resultado (o la hora) queda guardado para toda la app
    } else poner(armar(p));
  } finally { pidiendo = false; }
}
const D = document;
// Qué se lee arriba del marcador: "En vivo, 67'", "Entretiempo" o "Terminó"
vivo.texto = (e = vivo.estado) => ({vivo: `En vivo${e.reloj ? ", " + e.reloj : ""}`, entretiempo: "Entretiempo", final: "Terminó"}[e.fase] || "");
// El partido p con el marcador del momento, si es el que se está jugando o el que recién terminó; si no, null
vivo.de = p => {
  const e = vivo.estado, t = vivo.texto(e); if (!t || !p || !e.p || p.d !== e.p.d || (p.gf !== undefined && p.gf !== null)) return null;
  return {...p, utc: e.utc || p.utc, rival: p.r, gf: e.golesBoca, gc: e.golesRival, pen: e.pen, res: e.golesBoca > e.golesRival ? "g" : e.golesBoca < e.golesRival ? "p" : "e", enVivo: t, jugando: e.fase !== "final", reloj: e.fase === "entretiempo" ? "ET" : e.reloj, autores: e.autores, link: e.link};
};
vivo.autores = (e, clase) => { const l = [["Boca", e.autores && e.autores.boca], [e.rival, e.autores && e.autores.rival]].filter(x => x[1] && x[1].length); return l.length ? `<ul class="${clase || "vivo-goles"}">${l.map(([n, a]) => `<li><b>${esc(n)}</b> ${esc(a.join(", "))}</li>`).join("")}</ul>` : ""; };
vivo.completar = p => { if (p && p.origen === "espn") completar(p); };
D.addEventListener("DOMContentLoaded", () => {
  mirar(true);
  setInterval(() => { if (!D.hidden){ mirar(); Boca.avisar("minuto"); } }, 2e4);
  D.addEventListener("visibilitychange", () => { if (!D.hidden) mirar(true); });
  Boca.al("dia", () => mirar(true));
  const elUltimo = () => { const u = Boca.ultimo(); if (u && Boca.dias(u.d, Boca.hoy()) < 15) completar(u); }; elUltimo(); Boca.al("partidos", elUltimo);
});
})();
