// Club: River, ir a la cancha, el club hoy y más Boca. Cada subvista se registra sola y le gana a la de club.js
(function(){
"use strict";
const {esc, link} = Boca;
const VOLVER = "#club";
const ico = Boca.icono;
const suma = l => l.reduce((a, b) => a + b, 0);
const externo = (texto, url, clase, icono) => `<a class="${clase}" href="${esc(url)}" target="_blank" rel="noopener">${icono ? ico(icono) : ""}${esc(texto)}</a>`;
const minuscula = t => t.charAt(0).toLowerCase() + t.slice(1);
const tapa = titulo => Boca.cabeza({titulo, volver: VOLVER}) + `<div class="cont"><section class="seccion">${Boca.esqueleto()}</section></div>`;

// montar puede volver a llamarse: pinta(el) dibuja entero lo que depende de los datos que llegan después
const armadas = {};
function subvista(nombre, titulo, datos, pinta, avisos){
  const v = {
    titulo,
    async montar(el){
      el.classList.add("clh");
      el.innerHTML = tapa(titulo);
      const d = datos ? await Boca.datos(datos).catch(() => null) : null;
      if (datos && !d){
        el.innerHTML = Boca.cabeza({titulo, volver: VOLVER}) + `<div class="cont">${Boca.vacio("No se pudieron cargar estos datos. Fijate la conexión.")}<button type="button" class="boton linea">Probar de nuevo</button></div>`;
        el.querySelector("button.boton").addEventListener("click", () => v.montar(el)); return;
      }
      armadas[nombre] = () => pinta(el, d);
      armadas[nombre]();
    }
  };
  Boca.vista("club/" + nombre, v);
  (avisos || []).forEach(a => Boca.al(a, () => armadas[nombre] && armadas[nombre]()));
}

/* ================= River ================= */
const esRiver = r => Boca.mismoClub(r, "River");
const tipoDe = t => /libertadores|recopa sudamericana|sudamericana/i.test(t) ? "Copas internacionales" : /apertura|clausura|liga/i.test(t) ? "Ligas nacionales" : "Copas nacionales";
// Al historial con fuente se le suman solos los superclásicos que se jueguen después
function historial(R){
  const b = R.historial_river, desde = b.vigente_al || b.corte;
  const nuevos = Boca.jugados().filter(p => esRiver(p.rival) && p.d > desde && !/amistoso/i.test(p.torneo));
  const h = {pj: b.jugados, g: b.ganados, e: b.empatados, p: b.perdidos, gf: b.goles_boca, gc: b.goles_river, base: b, nuevos, corte: nuevos.length ? nuevos[0].d : b.corte,
    comp: b.por_competencia.map(c => ({tipo: c.tipo, pj: c.jugados, g: c.ganados, e: c.empatados, p: c.perdidos, fuente: c.fuente}))};
  for (const n of nuevos){
    h.pj++; h[n.res]++; h.gf += n.gf; h.gc += n.gc;
    const c = h.comp.find(x => x.tipo === tipoDe(n.torneo)); if (c){ c.pj++; c[n.res]++; }
  }
  const items = R.ultimos_superclasicos.items.map(i => {
    const local = i.local === "Boca", hay = i.goles_local !== undefined;
    return {d: i.fecha, torneo: i.torneo, l: local ? "L" : "V", lugar: i.estadio || i.ciudad || "", nota: i.dudoso ? "No encontramos el marcador confirmado, solo que empataron." : /^Se jugó/.test(i.nota || "") ? "" : i.nota || "", gol: i.gol_boca,
      gf: hay ? (local ? i.goles_local : i.goles_visitante) : null, gc: hay ? (local ? i.goles_visitante : i.goles_local) : null,
      res: i.ganador === "Boca" ? "g" : i.ganador === "River" ? "p" : "e", fuentes: [i.fuente].concat((i.fuentes_extra || []).map(f => f.url))};
  });
  const ult = items[0].d;
  const extra = Boca.jugados().filter(p => esRiver(p.rival) && p.d > ult).map(p => ({d: p.d, torneo: `${p.torneo} ${p.d.slice(0, 4)}`, l: p.l, lugar: Boca.lugar(p), nota: p.pen ? `Penales: Boca ${p.pen[0]}, River ${p.pen[1]}.` : "", gf: p.gf, gc: p.gc, res: p.res, fuentes: p.fuentes || []}));
  h.ultimos = extra.concat(items).slice(0, 15).reverse(); // del más viejo al más nuevo: el tiempo va a la derecha
  return h;
}
function tituloUltimos(l){
  const alReves = l.slice().reverse(); let n = 0, k = alReves[0].res;
  while (n < alReves.length && alReves[n].res === k) n++;
  if (n > 1) return k === "g" ? `Boca ganó los últimos ${n}` : k === "p" ? `River ganó los últimos ${n}` : `Empataron los últimos ${n}`;
  const g = l.filter(x => x.res === "g").length, p = l.filter(x => x.res === "p").length;
  return g === p ? `Los últimos ${l.length} están parejos` : `De los últimos ${l.length}, ${g > p ? `Boca ganó ${g}` : `River ganó ${p}`}`;
}
const bloques = (n, c) => n === null ? "" : `<i class="${c}"></i>`.repeat(n);
function anios(l){
  const g = []; l.forEach(x => { const a = x.d.slice(0, 4), u = g[g.length - 1]; if (u && u[0] === a) u[1]++; else g.push([a, 1]); });
  return g.map(([a, n]) => `<span style="grid-column:span ${n}">${n > 1 ? a : "’" + a.slice(2)}</span>`).join("");
}
function fichaSuper(x){
  const boca = `<div>${Boca.escudo("Boca")}<span>Boca</span></div>`, river = `<div>${Boca.escudo("River")}<span>River</span></div>`;
  const izq = x.l === "V" ? [river, x.gc] : [boca, x.gf], der = x.l === "V" ? [boca, x.gf] : [river, x.gc];
  return `<div class="clh-tanteador">${izq[0]}<p>${x.gf === null ? "<b class=\"clh-nose\">Empate</b>" : `<b>${izq[1]}</b><i></i><b>${der[1]}</b>`}</p>${der[0]}</div>
    <div class="clh-ficha-txt"><p><strong>${esc(Boca.fecha(x.d, "completa"))}</strong></p><p class="sub">${esc(x.torneo)}${x.lugar ? ", " + esc(x.lugar === "Monumental" ? "en el Monumental" : x.lugar === "La Bombonera" ? "en la Bombonera" : "en " + x.lugar) : ""}.${x.gol ? ` Gol de ${esc(x.gol)}.` : ""}${x.nota ? " " + esc(x.nota) : ""}</p></div>`;
}
let elegido = null; // día del superclásico elegido, para no perderlo al repintar
subvista("river", "Boca y River", "records", (el, R) => {
  const h = historial(R), dif = h.g - h.p, u = h.ultimos, difGol = h.gf - h.gc;
  const abajo = h.comp.filter(c => c.g < c.p), prox = Boca.pendientes().filter(p => esRiver(p.r || p.rival));
  const falta = (typeof FALTA_DEFINIR === "undefined" ? [] : FALTA_DEFINIR).find(f => f[0] === "River");
  const col = (k, n, t) => `<div class="${k}" style="flex:${n} 1 0"><b class="cifra">${n}</b><span>${t}</span><i></i></div>`;
  el.innerHTML = Boca.cabeza({titulo: "Boca y River", volver: VOLVER,
    bajada: `En ${h.pj} partidos oficiales, ${dif > 0 ? `Boca ganó ${dif} más que River` : dif < 0 ? `River ganó ${-dif} más que Boca` : "ganaron la misma cantidad"}.`,
    html: `<div class="clh-historial" role="img" aria-label="Ganó Boca ${h.g}, empates ${h.e}, ganó River ${h.p}">${col("g", h.g, "Ganó Boca")}${col("e", h.e, "Empates")}${col("p", h.p, "Ganó River")}</div>
      ${Boca.fuente([h.base.fuente], h.nuevos.length ? `más ${Boca.plural(h.nuevos.length, "partido sumado", "partidos sumados")} por la app, al ${Boca.fecha(h.corte, "numero")}` : `al ${Boca.fecha(h.corte, "numero")}, el último que jugaron`)}`}) + `
  <div class="cont dos">
    <section class="seccion todo clh-ultimos">
      <div class="cab"><h2>${esc(tituloUltimos(u))}</h2><p class="sub">Cada cuadrado es un gol: arriba los de Boca, abajo los de River. Pasá el dedo por los últimos ${u.length}.</p></div>
      <div class="clh-pasa">
        <div class="clh-ficha" aria-live="polite"></div>
        <div>
          <div class="clh-tira" role="slider" tabindex="0" aria-label="Últimos superclásicos" aria-valuemin="1" aria-valuemax="${u.length}" style="--n:${u.length}">
            ${u.map((x, i) => `<div class="clh-col" data-i="${i}"><span class="a">${bloques(x.gf, "b")}</span><span class="z">${bloques(x.gc, "r")}</span>${Boca.res(x.res)}</div>`).join("")}
          </div>
          <div class="clh-anios" style="--n:${u.length}" aria-hidden="true">${anios(u)}</div>
          <div class="clh-pie"><button type="button" class="boton-icono" data-paso="-1" aria-label="El anterior">${Boca.icono("atras")}</button><span class="sub num"></span><button type="button" class="boton-icono" data-paso="1" aria-label="El siguiente">${Boca.icono("adelante")}</button></div>
        </div>
      </div>
      <div class="clh-de"></div>
    </section>
    <section class="seccion">
      <h2>${esc(abajo.length === 1 ? `River solo está arriba en las ${minuscula(abajo[0].tipo)}` : abajo.length ? "Por competencia" : "Boca está arriba en todas las competencias")}</h2>
      <ul class="clh-comp">${h.comp.map(c => `<li><p><strong>${esc(c.tipo)}</strong><span>${c.pj} partidos</span></p>${Boca.graf.resultados(c)}</li>`).join("")}</ul>
      ${Boca.graf.leyenda()}
      ${Boca.fuente([...new Set(h.comp.map(c => c.fuente))])}
    </section>
    <section class="seccion">
      <h2>${difGol > 0 ? `Boca hizo ${difGol} goles más` : difGol < 0 ? `River hizo ${-difGol} goles más` : "Hicieron los mismos goles"}</h2>
      ${Boca.graf.barras([{t: "Boca", v: h.gf, destaca: true}, {t: "River", v: h.gc}])}
      <p class="sub">Es una cuenta propia: ${esc(h.base.goles_como.replace(/^Cuenta propia: /, "").replace(/\.$/, "").replace(/(\d+\/\d+\/)(\d{4})/g, "$1$2"))}${h.nuevos.length ? `, y ${Boca.plural(h.nuevos.length, "partido que se jugó", "partidos que se jugaron")} después` : ""}.</p>
      ${Boca.fuente(h.base.fuentes_goles.slice(0, 2))}
    </section>
    ${prox.length ? `<section class="seccion todo"><h2>${prox[0].d === Boca.hoy() ? "Hoy hay superclásico" : `El próximo es el ${esc(Boca.fecha(prox[0].d, "media"))}`}</h2><div class="clh-prox">${prox.map(p => Boca.fila(p, {mes: true})).join("")}</div>${falta ? `<p class="sub">${Boca.texto(falta[1])}</p>` : ""}</section>` : ""}
  </div>`;

  const tira = el.querySelector(".clh-tira"), ficha = el.querySelector(".clh-ficha"), de = el.querySelector(".clh-de"), pie = el.querySelector(".clh-pie span"), cols = [...tira.children], botones = [...el.querySelectorAll("[data-paso]")];
  let ahora = -1;
  const ver = i => {
    i = Math.max(0, Math.min(u.length - 1, i)); if (i === ahora) return; ahora = i; elegido = i === u.length - 1 ? null : u[i].d;
    cols.forEach((c, j) => c.classList.toggle("si", j === i));
    ficha.innerHTML = fichaSuper(u[i]); de.innerHTML = Boca.fuente(u[i].fuentes);
    pie.textContent = i === u.length - 1 ? "El último" : `Hace ${u.length - 1 - i} superclásico${u.length - 1 - i > 1 ? "s" : ""}`;
    tira.setAttribute("aria-valuenow", i + 1); tira.setAttribute("aria-valuetext", `${Boca.fecha(u[i].d, "completa")}: ${u[i].gf === null ? "empate" : `Boca ${u[i].gf}, River ${u[i].gc}`}`);
    botones[0].disabled = !i; botones[1].disabled = i === u.length - 1;
  };
  const enX = e => { const r = tira.getBoundingClientRect(); ver(Math.floor((e.clientX - r.left) / r.width * u.length)); };
  tira.addEventListener("pointerdown", e => { try { tira.setPointerCapture(e.pointerId); } catch(err){} enX(e); });
  tira.addEventListener("pointermove", e => { if (e.pointerType === "mouse" || e.buttons || e.pressure) enX(e); });
  tira.addEventListener("keydown", e => { const k = {ArrowLeft: ahora - 1, ArrowDown: ahora - 1, ArrowRight: ahora + 1, ArrowUp: ahora + 1, Home: 0, End: u.length - 1}[e.key]; if (k === undefined) return; e.preventDefault(); ver(k); });
  botones.forEach(b => b.addEventListener("click", () => ver(ahora + +b.dataset.paso)));
  const j = u.findIndex(x => x.d === elegido); ver(j < 0 ? u.length - 1 : j);
}, ["partidos", "dia"]);

/* ================= Ir a la cancha ================= */
const MAPA = "https://maps.apple.com/?daddr=" + encodeURIComponent("Estadio Alberto J. Armando, Brandsen 805, Buenos Aires");
const COLECTIVO = "https://www.google.com/maps/dir/?api=1&travelmode=transit&destination=" + encodeURIComponent("Estadio Alberto J. Armando, Brandsen 805, Buenos Aires");
// Páginas oficiales del club, vistas en el buscador y en la tienda de Apple el 27/12/2026
const OFICIAL = [
  ["socio", "Cuota y categorías de socio", "Los valores al día, en la web del club", "https://www.bocajuniors.com.ar/socios-valores"],
  ["entrada", "Boca Socios para iPhone", "Reservar lugar, comprar y pagar la cuota", "https://apps.apple.com/ar/app/boca-socios/id6473851306"],
  ["club", "Hacerse adherente", "Qué es y cómo funciona, en Soy Socio", "https://soysocio.bocajuniors.com.ar/significado_socio_adherente.php"]
];
const pesos = n => "$" + Boca.numero(n);
function proximoLocal(){
  const p = Boca.pendientes().find(x => x.l === "L"); if (!p) return "";
  const n = Boca.dias(Boca.hoy(), p.d);
  return `<section class="seccion todo"><h2>${n === 0 ? "Hoy se juega en la Bombonera" : n === 1 ? "Mañana se juega en la Bombonera" : `Faltan ${n} días para volver a la Bombonera`}</h2><div class="clh-local"><div>${Boca.fila(p, {mes: true})}</div>${Boca.agendar(p, "linea")}</div></section>`;
}
// Abierto o cerrado según el horario publicado. Los días que Boca es local no se afirma nada.
function estadoMuseo(m){
  const r = /de (\d{1,2}) a (\d{1,2})/.exec(m.horario), b = /cierra (\d{1,2}:\d{2})/.exec(m.horario); if (!r || !/lunes a domingo/i.test(m.horario)) return "";
  const p = Boca.partido(Boca.hoy()); if (p && p.l === "L") return "Hoy Boca juega de local: preguntá antes de ir";
  const [hh, mm] = Boca.hora(Boca.ahora().toISOString()).split(":").map(Number), t = hh + mm / 60, cierra = b ? +b[1].split(":")[0] + b[1].split(":")[1] / 60 : +r[2];
  return t < +r[1] ? `Hoy abre a las ${+r[1]}` : t < cierra ? "Según su horario, ahora está abierto" : t < +r[2] ? "La boletería ya cerró por hoy" : `Ya cerró. Mañana abre a las ${+r[1]}`;
}
function calculadora(caja, m){
  const visitas = [...new Set(m.precios.map(p => p.visita))], corto = v => v.replace(/^Museo \+ /, "");
  caja.innerHTML = `<div class="segmentos" role="group" aria-label="Tipo de visita">${visitas.map((v, i) => `<button type="button" data-v="${i}" aria-pressed="${!i}">${esc(corto(v))}</button>`).join("")}</div><ul class="clh-precios"></ul><div class="clh-total" aria-live="polite"></div>`;
  const ul = caja.querySelector("ul"), tot = caja.querySelector(".clh-total"); let lista, n;
  const total = () => { const q = suma(n), t = suma(n.map((x, i) => x * lista[i].pesos)); tot.innerHTML = q ? `<span>${Boca.plural(q, "entrada", "entradas")}</span><b class="cifra">${pesos(t)}</b>` : `<span>Sumá quiénes van y te digo cuánto sale.</span>`; };
  const poner = i => {
    lista = m.precios.filter(p => p.visita === visitas[i]); n = lista.map(() => 0);
    ul.innerHTML = lista.map((p, k) => `<li data-k="${k}"><p><strong>${esc(p.quien === "General" ? "No residente" : /^(General menor|Menor)$/.test(p.quien) ? "Menor no residente" : p.quien)}</strong><span class="num">${pesos(p.pesos)}</span></p><button type="button" class="boton-icono" data-mas="-1" aria-label="Uno menos" disabled>${Boca.icono("menos")}</button><b class="num" aria-live="polite">0</b><button type="button" class="boton-icono" data-mas="1" aria-label="Uno más">${Boca.icono("mas")}</button></li>`).join("")
      + (/express/i.test(visitas[i]) && m.que_es_la_express ? `<li class="sub">${esc(m.que_es_la_express)}</li>` : "");
    total();
  };
  Boca.elegir(caja.querySelector(".segmentos"), v => poner(+v));
  ul.addEventListener("click", e => { const b = e.target.closest("[data-mas]"); if (!b) return; const li = b.closest("li"), k = +li.dataset.k; n[k] = Math.max(0, Math.min(20, n[k] + +b.dataset.mas)); li.querySelector("b").textContent = n[k]; li.classList.toggle("si", n[k] > 0); li.querySelector('[data-mas="-1"]').disabled = !n[k]; total(); });
  poner(0);
}
const conAviso = x => `<li>${esc(x.dato)}${x.aviso ? ` <span class="clh-ojo">${esc(x.aviso)}</span>` : ""}</li>`;
function pintarCancha(el, D){
  const c = D.como_llegar, m = D.museo, lineas = new Set(c.colectivos.flatMap(x => x.lineas)), tv = D.donde_ver_2027.filter(x => x.torneo === "Copa Libertadores");
  const precios = D.entradas.items.filter(x => x.pesos), generos = x => /femenino/.test(x.dato) ? "Fútbol femenino" : /futsal/.test(x.dato) ? "Futsal" : "Primera División";
  const urls = l => l.flatMap(x => x.fuentes || []);
  el.innerHTML = Boca.cabeza({titulo: "Ir a la cancha", volver: VOLVER, bajada: `La Bombonera queda en ${c.direccion}.`,
    html: `<div class="botones">${externo("Abrir en Mapas", MAPA, "boton", "mapa")}${externo("Ir en colectivo", COLECTIVO, "boton linea", "colectivo")}</div>`}) + `
  <div class="cont dos">
    <div class="todo clh-proximo"></div>
    <section class="seccion">
      <h2>${lineas.size} líneas te dejan cerca</h2>
      <ul class="clh-lineas">${c.colectivos.map(x => `<li><span>Por ${esc(x.por)}</span><p>${x.lineas.map(l => `<b>${esc(l)}</b>`).join("")}</p></li>`).join("")}</ul>
      <p class="aviso">${esc(c.aviso)} En día de partido puede haber cortes.</p>
      ${Boca.fuente([["Museo de la Pasión Boquense", c.fuente]], "copia del 27/12/2026")}
    </section>
    <section class="seccion">
      <h2>Entradas y socios</h2>
      <ul class="clh-oficial">${OFICIAL.map(([i, t, x, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${ico(i)}<span><strong>${t}</strong><small>${x}</small></span>${Boca.icono("afuera", "chico")}</a></li>`).join("")}</ul>
      <div>
        <details class="desplegable"><summary>Cómo reserva lugar un socio</summary><div class="clh-puntos"><ul>${D.socios.items.map(conAviso).join("")}</ul>${Boca.fuente(urls(D.socios.items), "agosto de 2026")}</div></details>
        ${precios.length ? `<details class="desplegable"><summary>Desde ${pesos(precios[0].pesos)} la general en 2027</summary><div class="clh-puntos"><p>Es el piso que fija la AFA para todos los clubes, no el precio de Boca.</p><table class="tabla"><tbody>${precios.map(x => `<tr><td>${generos(x)}</td><td class="n"><b>${pesos(x.pesos)}</b></td></tr>`).join("")}</tbody></table>${Boca.fuente(urls(precios), precios[0].fecha_fuente)}</div></details>` : ""}
      </div>
    </section>
    <section class="seccion todo clh-museo">
      <div class="clh-dospartes">
        <div class="clh-datos">
          <h2>El museo y la visita al estadio</h2>
          <p class="clh-abre">${ico("reloj")}<span><strong></strong>${esc(m.horario)}</span></p>
          <p class="sub">${esc(m.aviso)}</p>
          <ul class="clh-puntos">${m.condiciones.map(x => `<li>${esc(x)}</li>`).join("")}<li>No vende entradas para los partidos.</li></ul>
          <div class="botones">${externo("Comprar visita", m.comprar, "boton", "entrada")}<a class="boton linea" href="tel:${esc(m.telefono.replace(/[^\d+]/g, ""))}">Llamar</a></div>
          ${Boca.fuente([["Museo de la Pasión Boquense", m.fuente]], "copia del 26/12/2026")}
        </div>
        <div class="clh-datos"><h2>Cuánto sale la visita</h2><div class="clh-calc"></div></div>
      </div>
    </section>
    ${tv.length ? `<section class="seccion todo"><h2>Dónde ver la Libertadores 2027</h2><p class="aviso">El reparto para la Argentina todavía no está confirmado oficialmente.</p><ul class="clh-puntos clh-tv">${tv.map(x => conAviso({dato: x.dato.replace(/^Copa Libertadores: (.)/, (_, a) => a.toUpperCase()), aviso: x.aviso})).join("")}</ul>${Boca.fuente(urls(tv), "al 21/12/2026")}</section>` : ""}
  </div>`;
  calculadora(el.querySelector(".clh-calc"), m);
  const vivo = () => { el.querySelector(".clh-proximo").innerHTML = proximoLocal(); el.querySelector(".clh-abre strong").textContent = estadoMuseo(m); };
  vivo(); armadas.cancha = vivo; // después solo se refresca lo que cambia: no se pierde lo elegido en la cuenta
}
subvista("cancha", "Ir a la cancha", "utiles", pintarCancha, ["partidos", "dia", "minuto"]);

/* ================= El club hoy ================= */
const CLASE = ["uno", "dos", "tres", "cuatro"];
// Reparte 100 cuadritos sin que la suma se pase (los restos más grandes se llevan los que sobran)
function centavos(partes, total){
  const ex = partes.map(p => p[1] / total * 100), n = ex.map(Math.floor); let falta = 100 - suma(n);
  ex.map((x, i) => [x - n[i], i]).sort((a, b) => b[0] - a[0]).slice(0, Math.max(0, falta)).forEach(([, i]) => n[i]++);
  return n;
}
function obras(o){
  const partes = o.partes, n = centavos(partes, o.total), max = n.indexOf(Math.max(...n));
  const k = n.flatMap((c, i) => Array(c).fill(i));
  return {titulo: `De cada $100 para obras, ${n[max]} van a ${/^Bombonera/.test(partes[max][0]) ? "la Bombonera" : esc(partes[max][0])}`,
    html: `<div class="clh-obras"><div class="clh-cien" aria-hidden="true">${k.map(i => `<i class="${CLASE[i % 4]}" data-k="${i}"></i>`).join("")}</div>
    <ul class="clh-partes">${partes.map(([t, v], i) => `<li><button type="button" data-k="${i}" aria-pressed="false"><i class="${CLASE[i % 4]}"></i><span>${esc(t)}</span><b class="num">$${Boca.numero(v)} M</b></button></li>`).join("")}</ul></div>`};
}
// Un "Sin fecha" no es una cifra: va pegado a la obra de arriba. Quedan solo los números
const cifrasPlata = l => l.reduce((r, [d, t]) => { if (!/\d/.test(d) && r.length) r[r.length - 1][1] += `. ${d}${/^sin fecha/i.test(d) ? " para" : ":"} ${t}`; else r.push([d, t]); return r; }, []);
const soloLinks = t => (l => l ? `Fuentes: ${l.join(", ")}.` : t)(t.match(/\[[^\]]+\]\([^)]+\)/g));
const filaNota = ([n, i]) => `<button type="button" class="clh-nota" data-abrir="nota:${i}"><small class="num">${esc(n.f)}</small><span><strong>${esc(n.t)}</strong>${Boca.firmeza(n)}</span>${Boca.icono("adelante", "chico")}</button>`;
subvista("hoy", "El club hoy", null, el => {
  const H = CLUB_HOY, o = H.obras && H.obras.total ? obras(H.obras) : null, notas = NOTAS.map((n, i) => [n, i]), pol = notas.filter(([n]) => n.cat === "politica"), pla = notas.filter(([n]) => n.cat === "club");
  const quien = H.club.filter(x => /^(Preside|Dirige)$/.test(x[0])), tit = Boca.titulares().notas.filter(n => n.cat === "politica" || n.cat === "club").slice(0, 5);
  el.innerHTML = Boca.cabeza({titulo: "El club hoy", volver: VOLVER, bajada: "La plata, las obras y la política."}) + `
  ${o ? `<div class="azul noche clh-banda"><div class="cont"><section class="seccion"><h2>${o.titulo}</h2>${o.html}<p class="sub">Son $${Boca.numero(H.obras.total)} millones presupuestados para ${esc(H.obras.periodo)}.</p>${Boca.fuente(H.plataFuente)}</section></div></div>` : ""}
  <div class="cont dos">
    <section class="seccion">
      <h2>La plata</h2>
      <ul class="clh-plata">${cifrasPlata(H.plata).map(([d, t]) => `<li><b class="t2">${esc(d)}</b><span>${Boca.texto(t)}</span></li>`).join("")}</ul>
      ${pla.length ? `<div>${pla.map(filaNota).join("")}</div>` : ""}
      ${Boca.fuente(o ? soloLinks(H.plataFuente) : H.plataFuente)}
    </section>
    <section class="seccion">
      <h2>Riquelme y las elecciones</h2>
      <ul class="pares">${quien.map(([k, t]) => `<li><b>${esc(k)}</b><span>${Boca.texto(t)}</span></li>`).join("")}</ul>
      ${pol.map(([n]) => `<article class="clh-pol"><h3>${esc(n.t)}</h3>${Boca.firmeza(n)}<p>${Boca.texto(n.x)}</p>${Boca.fuente(n.s, n.f)}</article>`).join("")}
    </section>
    ${tit.length ? `<section class="seccion todo"><div class="cab"><h2>En los medios</h2><a href="#noticias">Todas las noticias</a></div><ul class="clh-tit">${tit.map(n => `<li><a href="${esc(n.u)}" target="_blank" rel="noopener"><strong>${esc(n.t)}</strong><small>${esc(n.m)}${n.f ? ", " + esc(Boca.hace(n.f)) : ""}</small></a></li>`).join("")}</ul></section>` : ""}
  </div>`;
  const banda = el.querySelector(".clh-obras"); if (!banda) return;
  banda.addEventListener("click", e => {
    const b = e.target.closest("[data-k]"); if (!b) return;
    const v = banda.dataset.ver === b.dataset.k ? "" : b.dataset.k; banda.dataset.ver = v;
    banda.querySelectorAll("[data-k]").forEach(x => { x.classList.toggle("no", v !== "" && x.dataset.k !== v); if (x.tagName === "BUTTON") x.setAttribute("aria-pressed", v !== "" && x.dataset.k === v); });
  });
}, ["titulares"]);

/* ================= Más Boca ================= */
// "Campeonas del Clausura 2026: 1-1 con..." se parte en titular y resto
function partir(t){ const m = /^(.{8,70}?)(?::\s+|\.\s+)(.+)$/.exec(t); return m ? [m[1], Boca.mayuscula(m[2])] : [t.replace(/\.$/, ""), ""]; }
const quees = (nombre, d) => `<div class="clh-quees"><p>${nombre}</p>${d.dt ? `<p class="sub">Dirige ${esc(d.dt)}</p>` : ""}</div>`;
const renglon = x => `<p>${esc(x.dato)}${x.aviso ? ` <span class="clh-ojo">${esc(x.aviso)}</span>` : ""}</p>`;
const fuenteD = l => Boca.fuente([...new Set(l.flatMap(x => x.fuentes))], Boca.mayuscula(l[0].fecha_fuente));
const hay = d => d && d.items && d.items.length;
// La tapa: la franja de la camiseta con el título, la copa encima y cuántos van
function femenino(d){
  if (!hay(d)) return "";
  const [a, b] = partir(d.items[0].dato), van = d.items.find(x => x.titulos), resto = d.items.slice(1).filter(x => x !== van), gano = /^campeona/i.test(a);
  return `<section class="azul clh-fem"><div class="cont">${quees("Fútbol femenino", d)}</div>
    <div class="clh-franja"><div class="cont"><h2>${esc(a)}</h2>${gano ? CopaImg("nac") : ""}</div></div>
    <div class="cont clh-fem-t">${van ? `<b class="clh-van" aria-hidden="true">${van.titulos}</b>` : ""}<div>${van ? `<p class="t3">${esc(van.dato)}</p>` : ""}${b ? renglon({dato: b, aviso: d.items[0].aviso}) : ""}${resto.map(renglon).join("")}${fuenteD(d.items)}${gano ? '<p class="fuente">La copa es un dibujo ilustrativo.</p>' : ""}</div></div></section>`;
}
function reserva(d){
  if (!hay(d)) return "";
  const [a, b] = partir(d.items[0].dato);
  return `<div class="cont"><section class="seccion clh-res">${quees("Reserva", d)}<h2>${esc(a)}</h2><div>${b ? renglon({dato: b, aviso: d.items[0].aviso}) : ""}${d.items.slice(1).map(renglon).join("")}${fuenteD(d.items)}</div></section></div>`;
}
// Un partido suelto vale quince días; después queda solo la temporada
function basquet(b){
  if (!b) return "";
  const l = (b.items || []).filter(x => !x.dia || Boca.dias(x.dia, Boca.hoy()) <= 15);
  return `<section class="seccion">${quees("Básquet", b)}<h2>Juega la ${esc(b.temporada)}</h2>${l.map(x => x.dia ? `<div class="clh-ult"><p class="t4">El ${Boca.fecha(x.dia, "media")}</p>${renglon(x)}</div>` : renglon(x)).join("")}${l.length ? fuenteD(l) : ""}${b.fixture_oficial ? `<div class="botones">${externo("Ver el fixture de la Liga", b.fixture_oficial, "boton linea", "fixture")}</div>` : ""}</section>`;
}
const CANCHA = `<svg viewBox="0 0 350 300" preserveAspectRatio="none" aria-hidden="true"><path d="M2 2H348V298H2ZM112 2V164H238V2M112 164a63 36 0 0 0 126 0M16 2V70C16 232 334 232 334 70V2M130 298a45 20 0 0 1 90 0"/><path class="aro" d="M150 14H200"/><ellipse class="aro" cx="175" cy="24" rx="11" ry="9"/></svg>`;
const pintarMas = (el, D) => {
  const d = D.disciplinas, b = d.basquet;
  const equipo = b && b.plantel ? `<div class="clh-parquet">${CANCHA}${Object.entries(b.plantel).map(([p, l]) => `<div class="${esc(p.toLowerCase())}"><b>${esc(p)}</b>${l.map(j => `<span>${esc(j)}</span>`).join("")}</div>`).join("")}</div>
    <p class="sub">El plantel por puesto, al empezar la temporada. Pudo cambiar.</p>${Boca.fuente([["DeporTV", b.plantel_fuente]], (b.plantel_fecha || "").split(" ")[0])}` : "";
  el.innerHTML = Boca.cabeza({titulo: "Más Boca", volver: VOLVER, bajada: "Las chicas, la reserva y el básquet."}) + femenino(d.futbol_femenino) + reserva(d.reserva)
    + (b ? `<div class="azul clh-banda clh-basquet"><div class="cont dos">${basquet(b)}${equipo ? `<section class="seccion">${equipo}</section>` : ""}</div></div>` : "");
};
subvista("mas", "Más Boca", "utiles", async (el, D) => { await Boca.cargar("js/copas3d.js").catch(() => { window.CopaImg = window.CopaImg || (() => ""); }); pintarMas(el, D); }, ["dia"]);
})();
