// Club: índice, títulos, ídolos, historia y camisetas. River, la cancha, el club hoy y más Boca están en clubhoy.js; la Bombonera, en bombonera.js.
// Otras piezas para compartir: Boca.club.filete(html, clase), Boca.club.escudo(titulos), Boca.club.estrella(x, y, radio).
// Hojas: Boca.abrir("titulo", 77) y Boca.abrir("idolo", "Martín Palermo").
(function(){
"use strict";
const {esc, icono} = Boca, $$ = (s, el) => [...el.querySelectorAll(s)];
const f1 = n => Math.round(n * 10) / 10;
const TITULO = {"": "Club", titulos: "Títulos", idolos: "Ídolos", historia: "Historia", camisetas: "Camisetas", river: "Boca y River", bombonera: "La Bombonera", cancha: "Ir a la cancha", hoy: "El club hoy", mas: "Más Boca"};
const Club = Boca.club = {};

const enumerar = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + (/^i(?!a|e)/i.test(Boca.sinTilde(l[l.length - 1])) ? " e " : " y ") + l[l.length - 1];
const separar = d => String(d || "").split(/,\s*/).filter(Boolean);
const apellidoDe = n => ({"Juan Román Riquelme": "Riquelme", "Guillermo Barros Schelotto": "Guillermo", "Ángel Clemente Rojas": "Rojitas", "Hugo Orlando Gatti": "Gatti"})[n] || n.split(" ").pop();

/* ---------- Estrellas y escudo ---------- */
const COLOR = {liga: "var(--oro)", "copa nacional": "var(--celeste)", internacional: "#fff"};
const NOMBRE = {liga: ["liga", "ligas"], "copa nacional": ["copa nacional", "copas nacionales"], internacional: ["internacional", "internacionales"]};
const estrella = Club.estrella = (x, y, r) => { let d = ""; for (let i = 0; i < 10; i++){ const a = -Math.PI / 2 + i * Math.PI / 5, k = i % 2 ? r * .45 : r; d += (i ? "L" : "M") + f1(x + k * Math.cos(a)) + " " + f1(y + k * Math.sin(a)); } return d + "z"; };
const EST = estrella(0, 0, 12.5);
const MARCO = "M175 5C140 19 70 21 22 11C14 91 18 171 40 227C66 293 120 351 175 389C230 351 284 293 310 227C332 171 336 91 328 11C280 21 210 19 175 5z";
// Renglones del escudo para cualquier cantidad: con el título 78 no hay que tocar nada
function lugares(n){
  const f = [9, 9, 9, 9, 9, 8, 7, 6, 5, 3, 2, 1]; let s = f.reduce((a, b) => a + b), k = 0;
  while (s < n){ f[5 + k % 6]++; k++; s++; }
  while (s > n){ const i = f.findIndex((x, j) => x > (f[j + 1] || 0) + 1); f[i < 0 ? 0 : i]--; s--; }
  const paso = Math.min(32, 288 / Math.max(...f));
  return f.flatMap((c, r) => Array.from({length: c}, (_, j) => [175 + (j - (c - 1) / 2) * paso, 41 + r * 29.5]));
}
Club.escudo = T => { const p = lugares(T.length); return `<svg class="clu-escudo" viewBox="0 0 350 394" aria-hidden="true"><path class="marco" d="${MARCO}"/>${T.map((t, i) => `<path d="${estrella(p[i][0], p[i][1], 12.5)}" fill="${COLOR[t.tipo]}"/>`).join("")}</svg>`; };

/* ---------- Filete porteño: volutas dibujadas con cuentas, en azul y oro ---------- */
const FILETE = (() => {
  const espiral = (cx, cy, R, a0, vueltas, n = 44) => Array.from({length: n}, (_, i) => { const t = i / (n - 1), a = a0 - vueltas * 2 * Math.PI * t, r = R * Math.pow(1 - t, .82) + R * .1; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
  const curva = (p0, p1, p2, p3, n = 26) => Array.from({length: n}, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(k => u * u * u * p0[k] + 3 * u * u * t * p1[k] + 3 * u * t * t * p2[k] + t * t * t * p3[k]); });
  // cinta que se afina, con luz de un lado y sombra del otro
  const cinta = (pts, ancho, corre = 0) => { const a = [], b = [], n = pts.length; pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)], s = pts[Math.min(n - 1, i + 1)], dx = s[0] - q[0], dy = s[1] - q[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, w = ancho(i / (n - 1)), c = corre * w, m = corre ? w * .16 : w / 2; a.push([p[0] + nx * (c + m), p[1] + ny * (c + m)]); b.unshift([p[0] + nx * (c - m), p[1] + ny * (c - m)]); }); return "M" + a.concat(b).map(p => f1(p[0]) + " " + f1(p[1])).join("L") + "z"; };
  const rollo = (pts, w) => `<path d="${cinta(pts, w)}" fill="#ffc423" stroke="#001030" stroke-width="1.6" stroke-linejoin="round" paint-order="stroke"/><path d="${cinta(pts, w, -.3)}" fill="#c47a00"/><path d="${cinta(pts, w, .27)}" fill="#fff2bd"/>`;
  const hoja = (x, y, l, g, c, luz) => `<g transform="translate(${x} ${y}) rotate(${g})"><path d="M0 0C${f1(l * .22)} ${f1(-l * .34)} ${f1(l * .72)} ${f1(-l * .3)} ${l} ${f1(l * .06)}C${f1(l * .62)} ${f1(-l * .02)} ${f1(l * .3)} ${f1(l * .2)} 0 0z" fill="${c}" stroke="#001030" stroke-width="1.4" paint-order="stroke"/><path d="M${f1(l * .12)} ${f1(-l * .08)}C${f1(l * .34)} ${f1(-l * .22)} ${f1(l * .66)} ${f1(-l * .18)} ${f1(l * .86)} ${f1(-l * .02)}" fill="none" stroke="${luz}" stroke-width="1.3" stroke-linecap="round"/></g>`;
  const punto = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="#001030" stroke-width="1"/>`;
  const gota = t => Math.sin(Math.PI * Math.min(1, Math.pow(t, .75)));
  const uno = curva([152, 9], [118, 20], [84, 10], [47, 12]).concat(espiral(47, 44, 29, -Math.PI / 2, 1.45));
  const dos = curva([14, 40], [6, 58], [9, 74], [10, 92], 18).concat(espiral(27, 93, 15.5, Math.PI, 1.3, 34));
  const tres = curva([10, 128], [16, 136], [12, 144], [12, 158], 14);
  const esquina = hoja(74, 22, 38, 34, "#9dbcff", "#fff") + hoja(70, 20, 30, 66, "#0a45b8", "#9dbcff") + hoja(96, 18, 30, 24, "#fff", "#9dbcff") + hoja(18, 62, 27, 52, "#9dbcff", "#fff") + hoja(24, 112, 24, 40, "#fff", "#9dbcff")
    + rollo(dos, t => 1.2 + 7.5 * gota(t * .96 + .04)) + rollo(uno, t => 1.2 + 10.5 * gota(t * .96 + .04)) + rollo(tres, t => 1 + 4 * gota(t))
    + punto(114, 27, 2.6) + punto(123, 26, 2) + punto(131, 24.500, 1.5) + punto(15, 11, 3) + punto(7, 24, 2) + punto(28, 5.500, 2);
  const lado = curva([66, 26], [48, 10], [30, 30], [16, 24], 18).concat(espiral(15, 14, 9.5, Math.PI / 2, -1.2, 28));
  const media = `<g>${hoja(52, 24, 24, 196, "#9dbcff", "#fff")}${rollo(lado, t => 1 + 5.5 * gota(t * .95 + .05))}</g>`;
  let caras = ""; for (let i = 0; i < 10; i++){ const p = k => { const a = -Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? 7.2 : 16; return f1(70 + r * Math.cos(a)) + " " + f1(20 + r * Math.sin(a)); }; caras += `<path d="M70 20L${p(i)}L${p(i + 1)}z" fill="${i % 2 ? "#d98f00" : "#ffd75e"}"/>`; }
  const centro = media + `<g transform="translate(140 0) scale(-1 1)">${media}</g><path d="${estrella(70, 20, 17.5)}" fill="#001030"/>${caras}`;
  return {esquina, centro};
})();
let usoFilete = false;
const simbolos = () => { if (usoFilete) return; usoFilete = true; const d = document.createElement("div"); d.innerHTML = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><symbol id="clu-esquina" viewBox="0 0 156 160">${FILETE.esquina}</symbol><symbol id="clu-centro" viewBox="0 0 140 40">${FILETE.centro}</symbol></svg>`; document.body.appendChild(d.firstChild); };
Club.filete = (html, clase) => { simbolos(); const u = (id, c) => `<svg class="${c}" aria-hidden="true"><use href="#clu-${id}"/></svg>`; return `<div class="clu-filete${clase ? " " + clase : ""}">${["ai", "ad", "bi", "bd"].map(c => u("esquina", "esq " + c)).join("")}${u("centro", "cen a")}${u("centro", "cen b")}<div class="clu-filete-in">${html}</div></div>`; };

const letra = t => `<b class="clu-letra${t.length > 11 ? " larga" : ""}">${esc(t)}</b>`;

/* ---------- Títulos: datos ---------- */
// Aclaraciones cortas, escritas a partir de las notas de la investigación
const NOTA = {
  4: "Copa rioplatense: se cuenta como internacional.", 6: "Copa rioplatense, edición 1920. Se definió en 1923.", 7: "Se definió en un desempate.", 11: "Se suspendió a los 91 minutos y quedó firme el resultado.",
  13: "Otra fuente pone la final el 27 de enero.", 24: "Copa rioplatense. Las asociaciones nunca proclamaron campeón de manera oficial, según RSSSF.", 28: "Otra fuente pone de técnico a Deambrossi.",
  36: "Edición 1977, jugada en 1978.", 68: "Edición 2018, jugada en 2019.", 70: "Edición 2020, definida en 2021.", 71: "Edición 2019/20, definida en 2021.", 74: "Edición 2022, jugada en 2023.",
  75: "Por terminar primero en la Tabla Anual.", 77: "Goles de Villa, Velasco y Bareiro, en Santiago del Estero."
};
const DUDA = {22: "Título discutido: ganó un partido cada uno. RSSSF la da como compartida y sin definir."};
const nombreT = t => /\d{4}/.test(t.torneo) ? t.torneo : `${t.torneo} ${t.anio}`;
const datosT = t => [["Fecha", t.fecha_consagracion && Boca.fecha(t.fecha_consagracion, "completa")], ["Rival", t.rival_final], ["Resultado", t.resultado], [/,/.test(t.dt || "") ? "Técnicos" : "Técnico", t.dt && enumerar(separar(t.dt))]].filter(x => x[1]);
const renglonesT = t => `<dl class="clu-dl">${datosT(t).map(([a, b]) => `<div><dt>${a}</dt><dd>${Boca.texto(b)}</dd></div>`).join("")}</dl>`;
const avisosT = (t, total) => (DUDA[t.n] || t.dudoso ? `<p class="aviso">${esc(DUDA[t.n] || "Título discutido: las fuentes no coinciden.")} Sin ella serían ${total - 1}.</p>` : "") + (NOTA[t.n] ? `<p class="sub">${esc(NOTA[t.n])}</p>` : "");
const fuenteT = t => Boca.fuente([t.fuente].concat(t.fuentes || []).map(x => x && x.url || x));
const copas = () => Boca.cargar("js/copas3d.js");
const filaT = t => `<li><button type="button" class="clu-ft" data-abrir="titulo:${t.n}"><b>${t.anio}</b><span>${esc(t.torneo)}${t.rival_final ? `<small>Final con ${esc(t.rival_final)}</small>` : ""}</span>${icono("adelante", "chico")}</button></li>`;

let festejo = false;
Boca.abridor("titulo", async n => {
  let T; try { [T] = await Promise.all([Boca.datos("titulos"), copas()]); } catch(e){ Boca.cartel("No se pudo abrir. Fijate la conexión."); return; }
  T = T.titulos; let i = T.findIndex(t => t.n === +n); if (i < 0) return; let copa = null;
  const h = Boca.hoja({titulo: "", html: `<div class="clu-copa"></div><p class="fuente clu-centro">Girala con el dedo. Dibujo ilustrativo.</p><div class="clu-td" aria-live="polite"></div><div class="clu-pasos"><button type="button" class="boton linea" data-p="-1">${icono("atras", "chico")}Anterior</button><button type="button" class="boton linea" data-p="1">Siguiente${icono("adelante", "chico")}</button></div><button type="button" class="boton" data-c>${icono("compartir", "chico")}Compartir</button>`, alCerrar(){ if (copa) copa.parar(); }});
  const c = h.cuerpo, caja = c.querySelector(".clu-copa");
  const ver = () => {
    const t = T[i], tipo = CopaTipo(t); h.titulo(nombreT(t));
    if (!copa) copa = CopaGira(caja, tipo, {alt: t.torneo}); else if (caja.dataset.tipo !== tipo) copa.ver(tipo, t.torneo); caja.dataset.tipo = tipo;
    c.querySelector(".clu-td").innerHTML = `<p class="t4">Título ${t.n} de ${T.length}, ${NOMBRE[t.tipo][0]}</p>${renglonesT(t)}${avisosT(t, T.length)}${fuenteT(t)}`;
    c.querySelector('[data-p="-1"]').disabled = i === 0; c.querySelector('[data-p="1"]').disabled = i === T.length - 1;
  };
  c.addEventListener("click", e => {
    const p = e.target.closest("[data-p]"); if (p){ i = Math.max(0, Math.min(T.length - 1, i + +p.dataset.p)); ver(); }
    if (e.target.closest("[data-c]")){ const t = T[i]; Boca.compartir({titulo: nombreT(t), texto: `${nombreT(t)}: título ${t.n} de ${T.length} de Boca.${t.rival_final ? ` Final con ${t.rival_final}${t.resultado ? ", " + t.resultado : ""}.` : ""}`}); }
  });
  ver(); if (!festejo){ festejo = true; Boca.papelitos({desde: caja, cantidad: 80}); }
});
const hojaLista = (titulo, l, extra = "") => Boca.hoja({titulo, html: `${extra}<ul class="clu-lista">${l.slice().reverse().map(filaT).join("")}</ul>`});

/* ---------- Títulos: vista ---------- */
const GRUPOS = [["lib", "Copa Libertadores", "Libertadores"], ["inter", "Copa Intercontinental", "Intercontinental"], ["sud", "Copa Sudamericana", "Sudamericana"], ["recopa", "Recopa Sudamericana", "Recopa"], ["recopa", null, "Otras internacionales"], ["liga", "liga", "Ligas"], ["nac", "Copa Argentina", "Copa Argentina"], ["nac", null, "Otras nacionales"]];
function vitrina(T){
  const usados = new Set(), r = [];
  GRUPOS.forEach(([img, k, nombre]) => { if (!k) return; const l = T.filter(t => k === "liga" ? t.tipo === "liga" : t.torneo === k); l.forEach(t => usados.add(t)); r.push({img, nombre, l}); });
  const resto = tipo => T.filter(t => t.tipo === tipo && !usados.has(t));
  r.splice(4, 0, {img: "recopa", nombre: "Otras internacionales", l: resto("internacional")}); r.push({img: "nac", nombre: "Otras nacionales", l: resto("copa nacional")});
  return r.filter(x => x.l.length);
}
const anios = l => { const a = [...new Set(l.map(t => t.anio))]; return a.length > 9 ? `Entre ${a[0]} y ${a[a.length - 1]}` : enumerar(a.map(String)); };

async function titulos(el){
  const [D, R] = await Promise.all([Boca.datos("titulos"), Boca.datos("records"), copas()]), T = D.titulos, N = T.length;
  const dec = {}; T.forEach(t => { const d = Math.floor(t.anio / 10) * 10; (dec[d] = dec[d] || []).push(t); });
  const ds = []; for (let d = Math.floor(T[0].anio / 10) * 10; d <= Math.floor(Math.max(...T.map(t => t.anio)) / 10) * 10; d += 10) ds.push(d);
  const mayor = Math.max(...ds.map(d => (dec[d] || []).length)), cual = ds.filter(d => (dec[d] || []).length === mayor), tipos = ["liga", "copa nacional", "internacional"], cuenta = Object.fromEntries(tipos.map(k => [k, T.filter(t => t.tipo === k).length]));
  // Los tres dibujos posibles con las mismas estrellas
  const pos = {escudo: lugares(N).map(p => [...p, 1])}, letras = {escudo: "", decada: "", tipo: ""};
  const px = 344 / ds.length, py = Math.min(20, 318 / mayor), base = 354, ct = {};
  pos.decada = T.map(t => { const k = Math.floor(t.anio / 10) * 10, c = ct[k] = (ct[k] || 0) + 1; return [3 + px * (ds.indexOf(k) + .5), base - (c - .5) * py, Math.min(.78, py / 24)]; });
  letras.decada = `<path d="M0 ${base + 3}H350" stroke="var(--linea-2)"/>` + ds.map((d, i) => { const x = f1(3 + px * (i + .5)), c = (dec[d] || []).length; return `<text x="${x}" y="${base + 22}">${d}</text>${c ? `<text class="n" x="${x}" y="${f1(base - c * py - 6)}">${c}</text>` : ""}`; }).join("");
  { const cu = {}; let y = 0; const arriba = {}, paso = Math.min(28, (394 - 3 * 36) / tipos.reduce((s, k) => s + Math.ceil(cuenta[k] / 10), 0));
    tipos.forEach(k => { arriba[k] = y; letras.tipo += `<text class="g" x="2" y="${f1(y + 23)}">${cuenta[k]} ${NOMBRE[k][1] === "internacionales" ? "copas internacionales" : NOMBRE[k][1]}</text>`; y += 34 + Math.ceil(cuenta[k] / 10) * paso + 8; });
    pos.tipo = T.map(t => { const c = cu[t.tipo] = (cu[t.tipo] ?? -1) + 1; return [16 + (c % 10) * 35, arriba[t.tipo] + 34 + (Math.floor(c / 10) + .5) * paso, .96]; }); }
  const decir = {escudo: `De ${T[0].anio} a ${T[N - 1].anio}, una estrella por título.`, decada: cual.length === 1 ? `Los ${cual[0]} fueron la mejor década: ${mayor} títulos.` : `La mejor década tuvo ${mayor} títulos.`, tipo: `Por cada copa internacional hay ${Boca.numero((N - cuenta.internacional) / cuenta.internacional, 1)} títulos locales.`};
  const dts = R.titulos_dt.items, jug = R.titulos_jugador.items.slice(0, 7);
  el.innerHTML = `${Boca.cabeza({titulo: `${N} títulos`, volver: "#club", html: `<div class="segmentos" role="group" aria-label="Cómo ordenar los títulos"><button type="button" data-v="escudo" aria-pressed="true">El escudo</button><button type="button" data-v="decada" aria-pressed="false">Por década</button><button type="button" data-v="tipo" aria-pressed="false">Por tipo</button></div>`})}
  <div class="azul clu-tit"><div class="cont">
    <div class="clu-cielo"><p class="clu-decir" aria-live="polite"></p>
      <svg class="clu-estrellas" viewBox="0 0 350 394" tabindex="0" role="group" aria-label="Los ${N} títulos. Con las flechas pasás de uno a otro."><path class="marco" d="${MARCO}"/>${["decada", "tipo"].map(k => `<g class="letras" data-k="${k}">${letras[k]}</g>`).join("")}${T.map((t, i) => `<g class="est"><path d="${EST}" fill="${COLOR[t.tipo]}"/></g>`).join("")}</svg>
      <p class="leyenda">${tipos.map(k => `<span><svg viewBox="-13 -13 26 26" width="17" height="17" aria-hidden="true"><path d="${EST}" fill="${COLOR[k]}"/></svg>${Boca.mayuscula(NOMBRE[k][1])}</span>`).join("")}</p></div>
    <div class="clu-placa" aria-live="polite"></div>
  </div></div>
  <div class="cont">
    <section class="seccion"><div class="cab"><h2>La vitrina</h2><button type="button" class="clu-link" data-todos>Ver los ${N}</button></div>
      <ul class="clu-vitrina">${vitrina(T).map((g, i) => `<li><button type="button" data-g="${i}">${CopaImg(g.img)}<b class="cifra">${g.l.length}</b><strong>${esc(g.nombre)}</strong><span>${anios(g.l)}</span></button></li>`).join("")}</ul>
      <p class="fuente">Copas: dibujos ilustrativos, no réplicas.</p></section>
  </div>
  <div class="cont dos">
    <section class="seccion"><h2>${esc(apellidoDe(dts[0].dt))} es el técnico con más títulos</h2>${Boca.graf.barras(dts.map((d, i) => ({t: d.dt, v: d.titulos, globo: d.detalle, destaca: !i})))}<p class="sub">Tocá una barra para ver cuáles. Los compartidos cuentan para los dos.</p>${Boca.fuente(dts[0].fuente, "cuenta propia sobre esa tabla, al " + Boca.fecha(R.titulos_dt.corte, "numero") + ". De 1919 a 1926 no figura el técnico")}</section>
    <section class="seccion"><h2>${esc(apellidoDe(jug[0].jugador))} es el jugador que más ganó</h2>${Boca.graf.barras(jug.map((d, i) => ({t: d.jugador, v: d.titulos, texto: d.texto ? String(d.titulos) : undefined, globo: [d.texto && "Títulos: " + d.texto, d.detalle].filter(Boolean).join("\n") || undefined, destaca: !i})))}<p class="sub">Guillermo tiene 16, o 15 según El Gráfico.</p>${Boca.fuente(jug[0].fuente, "al " + Boca.fecha(R.titulos_jugador.corte, "numero") + ", sin los títulos de 2026")}</section>
    <section class="seccion todo"><div><details class="desplegable"><summary>Cómo se cuentan los ${N}</summary><div class="clu-texto"><p>${esc(D.criterio.criterio)}</p><p>Las ligas: ${esc(D.criterio.ligas)}</p><p>Las internacionales: ${esc(D.criterio.internacionales)}</p><p>${esc(D.criterio.discutido)}</p>${Boca.fuente(D.fuentes)}</div></details></div></section>
  </div>`;

  const svg = el.querySelector(".clu-estrellas"), G = $$(".est", svg), placa = el.querySelector(".clu-placa"), dichos = el.querySelector(".clu-decir"); let modo = "escudo", sel = N - 1, gira = null;
  const pc = matchMedia("(min-width:860px)");
  const poner = () => { G.forEach((g, i) => { const [x, y, s] = pos[modo][i]; g.style.transform = `translate(${f1(x)}px,${f1(y)}px) scale(${s})`; }); svg.dataset.modo = modo; dichos.textContent = decir[modo]; };
  const ver = i => {
    G[sel].classList.remove("on"); sel = i; G[i].classList.add("on"); svg.appendChild(G[i]); const t = T[i], tipo = CopaTipo(t);
    let caja = placa.querySelector(".clu-gira"); if (!caja){ placa.innerHTML = '<div class="clu-gira"></div><div class="clu-pt"></div>'; caja = placa.firstChild; }
    if (caja.dataset.tipo !== tipo || caja.dataset.pc !== String(pc.matches)){
      if (!pc.matches){ if (gira){ gira.parar(); gira = null; } caja.innerHTML = `<button type="button" aria-label="Ver la copa girando">${CopaImg(tipo).replace('loading="lazy"', "")}</button>`; }
      else if (gira) gira.ver(tipo, t.torneo); else gira = CopaGira(caja, tipo, {alt: t.torneo});
      caja.dataset.tipo = tipo; caja.dataset.pc = pc.matches;
    }
    placa.querySelector(".clu-pt").innerHTML = `<h2>${esc(nombreT(t))}</h2><p class="sub">Título ${t.n} de ${N}, ${NOMBRE[t.tipo][0]}</p>${renglonesT(t)}${avisosT(t, N)}${fuenteT(t)}`;
  };
  const paso = d => ver((sel + d + N) % N);
  svg.addEventListener("click", e => { const m = svg.getScreenCTM(); if (!m) return; const x = (e.clientX - m.e) / m.a, y = (e.clientY - m.f) / m.d; let b = -1, bd = 26 * 26; pos[modo].forEach((p, i) => { const d = (p[0] - x) ** 2 + (p[1] - y) ** 2; if (d < bd){ bd = d; b = i; } }); if (b >= 0) ver(b); });
  svg.addEventListener("keydown", e => { const d = {ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1}[e.key]; if (d){ e.preventDefault(); paso(d); } else if (e.key === "Enter") Boca.abrir("titulo", T[sel].n); });
  placa.addEventListener("click", e => { if (e.target.closest(".clu-gira button")) Boca.abrir("titulo", T[sel].n); });
  placa.insertAdjacentHTML("afterend", `<div class="clu-pasos azules"><button type="button" class="boton linea" data-p="-1">${icono("atras", "chico")}Anterior</button><button type="button" class="boton linea" data-p="1">Siguiente${icono("adelante", "chico")}</button></div>`);
  el.querySelector(".clu-tit .clu-pasos").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b) paso(+b.dataset.p); });
  Boca.elegir(el.querySelector(".segmentos"), v => { modo = v; poner(); });
  el.querySelector("[data-todos]").addEventListener("click", () => hojaLista(`Los ${N} títulos`, T));
  const V = vitrina(T); el.querySelector(".clu-vitrina").addEventListener("click", e => { const b = e.target.closest("[data-g]"); if (b){ const g = V[b.dataset.g]; g.l.length === 1 ? Boca.abrir("titulo", g.l[0].n) : hojaLista(`${g.nombre}: ${g.l.length}`, g.l); } });
  poner(); ver(sel); pc.addEventListener("change", () => ver(sel));
  requestAnimationFrame(() => svg.classList.add("lista"));
  return {ocultar(){ if (gira) gira.parar(); }};
}

/* ---------- Ídolos ---------- */
const etapas = i => (i.epoca || "").split(";").map(x => (x.match(/\d{4}/g) || []).map(Number)).filter(x => x.length).map(x => [x[0], x[1] || x[0]]);
const epocaTxt = i => i.epoca ? enumerar(i.epoca.split(/;\s*/).map(x => x.replace("-", " a "))) : "";
// "Apertura 2000, 2003 y 2005, Clausura 2006 y Recopa 2008" -> una línea por copa. Los paréntesis no se parten.
function listaTitulos(t){
  const guarda = []; t = t.replace(/\.$/, "").replace(/\([^)]*\)/g, m => `§${guarda.push(m) - 1}§`);
  const l = []; t.split(/, | y (?=\d{1,2} [A-Za-z])| y (?=[A-ZÁÉÍÓÚ])/).forEach(x => { if (/^\d{4}/.test(x) && l.length) l[l.length - 1] += ", " + x; else l.push(x); });
  return l.map(x => Boca.mayuscula(x.replace(/§(\d+)§/g, (_, n) => guarda[n])));
}
const numeros = i => [[i.partidos, "partidos" + (i.rol === "DT" ? " dirigidos" : "")], [i.goles_texto || i.goles, "goles"], [i.titulos_texto || i.titulos, i.rol === "DT" ? "títulos como técnico" : i.titulos === 1 ? "título" : "títulos"]].filter(x => x[0] !== undefined && !(x[1] === "goles" && x[0] === 0));
const partirCifra = v => { const s = String(v), k = s.match(/^(\d+)\s*(\(.*\))?$/); return k ? [k[1], k[2] || ""] : [s, ""]; };
Boca.abridor("idolo", async nombre => {
  let D; try { D = await Boca.datos("idolos"); } catch(e){ Boca.cartel("No se pudo abrir. Fijate la conexión."); return; }
  const i = D.idolos.find(x => x.nombre === nombre); if (!i) return;
  let det = i.titulos_detalle || "", dt = ""; const m = det.match(/^(.*?\.)\s+(Como DT .*)$/); if (m){ det = m[1]; dt = m[2]; }
  let quien = ""; det = det.replace(/^(Como jugador|Según El Gráfico):\s*/, (_, q) => { quien = q; return ""; });
  const cada = i.goles >= 20 && i.partidos ? i.partidos / i.goles : 0, cifra = partirCifra;
  Boca.hoja({titulo: i.nombre, html: `${Club.filete(`${letra(i.apodo || apellidoDe(i.nombre))}<p>${esc(i.frase)}</p>`)}
    <p class="t4">${[i.puesto && esc(i.puesto), epocaTxt(i)].filter(Boolean).join(", ") || "Años en el club sin confirmar"}</p>
    <div class="cifras clu-num">${numeros(i).map(([v, t]) => { const [a, b] = cifra(v); return `<div><b class="cifra">${esc(a)}</b><span>${t} ${esc(b)}</span></div>`; }).join("")}</div>
    ${cada ? `<p class="bajada">Un gol cada ${Boca.numero(cada, 1)} partidos.</p>` : ""}
    ${det ? `<div><h3>${i.titulos === 1 ? "Su título" : "Sus títulos"}${quien ? `<small class="sub"> ${esc(quien.toLowerCase().replace("el gráfico", "El Gráfico"))}</small>` : ""}</h3><ul class="clu-logros">${listaTitulos(det).map(x => `<li><svg viewBox="-13 -13 26 26" width="18" height="18" aria-hidden="true"><path d="${EST}"/></svg><span>${esc(x)}</span></li>`).join("")}</ul>${dt ? `<p class="sub">${esc(dt)}</p>` : ""}</div>` : ""}
    ${i.dudoso_motivo ? `<p class="aviso">${esc(i.dudoso_motivo.replace(/ No verificamos.*$/, ""))}</p>` : ""}
    ${i.nombre === "Diego Maradona" ? '<p class="aviso">Las fuentes no aclaran si estos partidos y goles incluyen amistosos.</p>' : ""}
    ${Boca.fuente(i.fuentes.map(f => f.url))}`});
});

function nube(I, W){
  const H = Math.max(300, Math.min(440, W * .84)), l = I.filter(i => i.partidos && i.goles !== undefined && i.rol !== "DT"), mx = Math.ceil(Math.max(...l.map(i => i.partidos)) / 50) * 50, my = Math.ceil(Math.max(...l.map(i => i.goles)) / 50) * 50;
  const x = v => 34 + v / mx * (W - 46), y = v => H - 44 - v / my * (H - 78), lejos = {};
  // nombres que entran: de los más goleadores a los menos; si dos se pisan, queda el primero
  const puestos = l.map(i => ({x0: x(i.partidos) - 9, x1: x(i.partidos) + 9, y0: y(i.goles) - 9, y1: y(i.goles) + 9})), textos = [];
  const pisa = c => puestos.concat(textos).some(o => c.x0 < o.x1 && c.x1 > o.x0 && c.y0 < o.y1 && c.y1 > o.y0);
  l.slice().sort((a, b) => b.goles - a.goles || b.partidos - a.partidos).forEach(i => {
    const t = apellidoDe(i.nombre), w = t.length * 7.1, cx = x(i.partidos), cy = y(i.goles);
    for (const [ax, dx, dy] of [["start", 11, 4.5], ["end", -11, 4.5], ["middle", 0, -13], ["middle", 0, 22]]){ const x0 = ax === "start" ? cx + dx : ax === "end" ? cx + dx - w : cx - w / 2, c = {x0, x1: x0 + w, y0: cy + dy - 12, y1: cy + dy + 3}; if (c.x0 < 32 || c.x1 > W || c.y1 > H - 32 || pisa(c)) continue; textos.push(c); lejos[i.nombre] = `<text class="fuerte" x="${f1(cx + dx)}" y="${f1(cy + dy)}" text-anchor="${ax}">${esc(t)}</text>`; break; }
  });
  return `<svg class="grafico clu-nube" viewBox="0 0 ${W} ${f1(H)}" role="group" aria-label="Partidos y goles de cada ídolo">${Array.from({length: my / 50 + 1}, (_, k) => k * 50).map(v => `<path class="guia" d="M34 ${f1(y(v))}H${W}"/><text x="26" y="${f1(y(v) + 4.5)}" text-anchor="end">${v}</text>`).join("")}${[0, 1, 2, 3, 4].filter(k => k * 100 <= mx).map(k => `<text x="${f1(x(k * 100))}" y="${f1(H - 24)}" text-anchor="middle">${k * 100}</text>`).join("")}<text x="${W}" y="${f1(H - 4)}" text-anchor="end">partidos</text><text x="0" y="11">goles</text>${l.map(i => `<g class="p" data-n="${esc(i.nombre)}">${lejos[i.nombre] || ""}<circle class="punto" cx="${f1(x(i.partidos))}" cy="${f1(y(i.goles))}" r="7"/></g>`).join("")}</svg>`;
}
async function idolos(el){
  const [D, R] = await Promise.all([Boca.datos("idolos"), Boca.datos("records")]), I = D.idolos;
  const dia = Math.floor(Date.parse(Boca.hoy()) / 864e5), hoy = I[dia % I.length], ini = Math.min(...I.flatMap(etapas).map(x => x[0])), a0 = Math.floor(ini / 10) * 10, a1 = Boca.anio(), pc = a => f1((a - a0) / (a1 - a0) * 100);
  const gol = I.filter(i => i.partidos && i.goles && i.rol !== "DT").sort((a, b) => b.goles / b.partidos - a.goles / a.partidos)[0], g = R.goleadores, mp = R.mas_partidos;
  const orden = I.slice().sort((a, b) => (etapas(a)[0] || [9999])[0] - (etapas(b)[0] || [9999])[0]);
  const conAnios = orden.filter(i => i.epoca);
  const W = Math.min(el.clientWidth || innerWidth, 1120) - 40, ancho = innerWidth >= 860 ? Math.min(W, 1080) : W;
  el.innerHTML = `${Boca.cabeza({titulo: "Ídolos", volver: "#club", html: `<button type="button" class="clu-hoy" data-abrir="idolo:${esc(hoy.nombre)}">${Club.filete(`<span>El ídolo de hoy</span>${letra(apellidoDe(hoy.nombre))}<p>${esc(hoy.frase)}</p>`)}<span class="clu-hoy-num">${numeros(hoy).map(([v, t]) => { const [a, b] = partirCifra(v); return `<span><b class="cifra">${esc(a)}</b>${t}${b ? ` <small>${esc(b)}</small>` : ""}</span>`; }).join("")}</span></button>`})}
  <div class="cont">
    <section class="seccion"><h2>De ${esc(apellidoDe(conAnios[0].nombre))} a ${esc(apellidoDe(conAnios[conAnios.length - 1].nombre))}, ${I.length} ídolos</h2>
      <div class="clu-idolos">${orden.map(i => `<button type="button" data-abrir="idolo:${esc(i.nombre)}">${CamisetaViva({nombre: apellidoDe(i.nombre), chica: true, alt: " "}).replace('viewBox="0 0 1138 1100"', 'viewBox="0 0 1138 660"')}<strong>${esc(i.nombre)}</strong><span>${etapas(i).length ? `${etapas(i)[0][0]} a ${etapas(i).pop()[1]}` : "Años sin confirmar"}${i.rol === "DT" ? ", técnico" : ""}</span></button>`).join("")}</div>
      <p class="fuente">Camisetas: dibujo ilustrativo, la de hoy con el apellido de cada uno.</p>
      <div><details class="desplegable"><summary>Quiénes coincidieron en el club</summary><div><ul class="clu-epocas">${conAnios.map(i => `<li><b>${esc(apellidoDe(i.nombre))}</b><i aria-hidden="true">${etapas(i).map(([a, b]) => `<u style="left:${pc(a)}%;width:${Math.max(1.4, f1(pc(b) - pc(a)))}%"${i.rol === "DT" ? ' class="dt"' : ""}></u>`).join("")}</i></li>`).join("")}<li aria-hidden="true"><b></b><span>${a0}</span><span>${a1}</span></li></ul><p class="leyenda"><span><i></i>Jugador</span><span><i class="clu-dt"></i>Técnico</span></p></div></details></div></section>
    <section class="seccion"><h2>${esc(apellidoDe(gol.nombre))} fue el de mejor promedio: ${gol.goles} goles en ${gol.partidos} partidos</h2><p class="sub">Cuanto más arriba, más goles. Cuanto más a la derecha, más partidos. Tocá un punto.</p><div class="clu-caja-nube">${nube(I, ancho)}</div>${Boca.fuente([I.flatMap(i => i.fuentes.map(f => f.url)).find(u => /goleadores|cuantos|cu%C3%A1ntos|54364/.test(u))])}<p class="fuente">El Gráfico no aclara qué competencias cuenta.</p></section>
  </div>
  <div class="cont dos">
    <section class="seccion"><h2>${esc(apellidoDe(g.items[0].jugador))}, el máximo goleador</h2>${mitad(g.items.map((x, i) => ({t: x.jugador, v: x.goles, globo: `${x.goles} goles en ${x.partidos} partidos`, destaca: !i})))}${Boca.fuente([g.items[0].fuente, g.items[0].fuente_2], "al " + Boca.fecha(g.corte, "numero"))}</section>
    <section class="seccion"><h2>${esc(apellidoDe(mp.items[0].jugador))}, el que más jugó</h2>${mitad(mp.items.map((x, i) => ({t: x.jugador, v: x.partidos, destaca: !i})))}${Boca.fuente(mp.items[0].fuente, "al " + Boca.fecha(mp.corte, "numero"))}</section>
  </div>`;
  el.querySelector(".clu-caja-nube").addEventListener("click", e => { const s = e.currentTarget.firstChild; let b = null, bd = 30 * 30; $$(".punto", s).forEach(c => { const r = c.getBoundingClientRect(), d = (r.left + r.width / 2 - e.clientX) ** 2 + (r.top + r.height / 2 - e.clientY) ** 2; if (d < bd){ bd = d; b = c; } }); if (b) Boca.abrir("idolo", b.parentNode.dataset.n); });
}
// Barras: las cinco primeras a la vista y el resto plegado, con la misma escala
function mitad(l){ const max = l[0].v, b = x => Boca.graf.barras(x).replace(/width:[\d.]+%/g, (() => { let k = 0; return () => `width:${f1(x[k++].v / max * 100)}%`; })()); return `<div>${b(l.slice(0, 5))}<details class="desplegable clu-resto"><summary>Del 6 al ${l.length}</summary>${b(l.slice(5))}</details></div>`; }

/* ---------- Historia ---------- */
// Desde, hasta, nombre y dibujo de cada época
const EPOCAS = [[1905, 1919, "El barrio y los colores", ["1905"]], [1920, 1939, "La gira por Europa y el primer campeón profesional", ["1913"]], [1940, 1959, "La Bombonera", ["cancha"]], [1960, 1989, "América por primera vez", ["lib"]], [1990, 2007, "De Bianchi a la sexta Libertadores", ["inter"]], [2008, 9999, "De la Copa Argentina al año de los tres títulos", ["liga", "sud", "nac"]]];
const dibujoE = l => `<span class="clu-dib n${l.length}">${l.map(x => x === "cancha" ? '<img src="img/bombonera.webp" alt="" loading="lazy" decoding="async">' : /^\d/.test(x) ? CamisetaSVG(x) : CopaImg(x)).join("")}</span>`;
const ACLARA = {
  "El barco sueco y los colores": "Otra versión: Juan Antonio Farenga, uno de los fundadores, lo consideraba un mito.", "La franja horizontal": "El año no está confirmado: según El Gráfico, en agosto de 1913 Boca jugó todo de azul oscuro.",
  "La gira por Europa": "Los goles son la suma de los 19 partidos. Una nota de El Gráfico dice 14 en contra.", "Se inaugura la Bombonera": "Hay otras versiones del origen del apodo.", "La tercera bandeja y las luces": "Billiken la pone en 1951.",
  "Campeón del mundo en Alemania": "Es la Copa Intercontinental de 1977."
};
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"], dos = n => String(n).padStart(2, "0");
const diaDe = h => { const m = /(\d{1,2}) de ([a-z]+) de (\d{4})$/.exec(h.fecha || ""), k = m ? MESES.indexOf(m[2]) + 1 : 0; return k ? `${m[3]}-${dos(k)}-${dos(m[1])}` : ""; };
// Lo que pasó un día como hoy; si no hay nada, el aniversario más cercano que viene
function efemerides(H, T){
  const l = H.map(h => ({d: diaDe(h), t: h.titulo, x: h.texto})).filter(x => x.d), ya = new Set(l.map(x => x.d));
  T.forEach(t => { if (t.fecha_consagracion && !ya.has(t.fecha_consagracion)) l.push({d: t.fecha_consagracion, t: `Boca campeón: ${nombreT(t)}`, x: `${t.rival_final ? `Final con ${t.rival_final}${t.resultado ? ", " + t.resultado : ""}. ` : ""}Es el título ${t.n} de ${T.length}.`, n: t.n}); });
  const hoy = Boca.hoy(), falta = x => { const a = +hoy.slice(0, 4); let q = `${a}-${x.d.slice(5)}`; if (q < hoy) q = `${a + 1}-${x.d.slice(5)}`; return [Boca.dias(hoy, q), +q.slice(0, 4) - +x.d.slice(0, 4)]; };
  const r = l.map(x => ({...x, f: falta(x)})).filter(x => x.f[1] > 0).sort((a, b) => a.f[0] - b.f[0] || a.d.localeCompare(b.d)); return r[0];
}
async function historia(el){
  const [D, TT, R] = await Promise.all([Boca.datos("historia"), Boca.datos("titulos"), Boca.datos("records"), copas(), Boca.cargar("js/camisetas-svg.js")]), H = D.hitos, T = TT.titulos;
  const cuando = h => { const f = h.fecha === String(h.anio) ? "" : Boca.mayuscula(h.fecha.replace(/ de \d{4}$/, "")); return f; };
  const golea = R.goleadas.items, inv = R.invictos.items.filter(x => x.partidos >= 30);
  el.innerHTML = `${Boca.cabeza({titulo: "Historia", volver: "#club", html: '<div class="clu-dia"></div>'})}
  <div class="cont"><section class="seccion"><h2>${H.length} momentos en ${Boca.anio() - H[0].anio} años</h2>
    <div class="clu-tiempo">${EPOCAS.map(([a, b, n, dib]) => { const l = H.filter(h => h.anio >= a && h.anio <= b), c = T.filter(t => t.anio >= a && t.anio <= b).length; return l.length ? `<details data-de="${a}"><summary>${dibujoE(dib)}<b>${a}</b><span class="clu-et"><strong>${esc(n)}</strong><small>${Boca.plural(l.length, "momento", "momentos")}, ${Boca.plural(c, "título", "títulos")}</small></span></summary><ol>${l.map((h, i) => `<li><b class="clu-anio${i && l[i - 1].anio === h.anio ? " rep" : ""}">${h.anio}</b>${cuando(h) ? `<span class="sub">${esc(cuando(h))}</span>` : ""}<h3>${esc(h.titulo)}</h3><p>${esc(h.texto)}</p>${ACLARA[h.titulo] || h.dudoso ? `<p class="aviso">${esc(ACLARA[h.titulo] || "Dato sin confirmar del todo.")}</p>` : ""}${Boca.fuente([h.fuente].concat(h.otras_fuentes || []).map(x => x && x.url || x))}</li>`).join("")}</ol></details>` : ""; }).join("")}</div><p class="fuente">Camisetas, copas y estadio: dibujos ilustrativos.</p></section></div>
  <div class="cont dos">
    <section class="seccion"><h2>Goleadas para el recuerdo</h2><ul class="clu-goleadas">${golea.map(g => `<li><b class="tanteo">${esc(g.resultado)}</b><div><strong>${esc(g.rival)}</strong><span>${Boca.fecha(g.fecha, "completa")}</span><span>${esc(g.hito.replace(/, según la nota.*$/, "").replace(/ \(con datos.*$/, ""))}${/hasta marzo de 2025/.test(g.hito) ? ", contando hasta marzo de 2025" : ""}</span></div></li>`).join("")}</ul>${Boca.fuente(golea.map(g => g.fuente))}</section>
    <section class="seccion"><h2>${inv[0].partidos} partidos sin perder, el invicto más largo</h2>${inv.map(x => `<div class="clu-invicto"><p><b class="cifra">${x.partidos}</b><span><strong>${esc(x.periodo.replace("-", " y "))}</strong><br>${esc(x.partidos === 40 ? "Los primeros 5 con García Cambón y el resto con Bianchi" : "Con " + x.dt.replace("Julio César ", "Julio "))}</span></p><i aria-hidden="true">${"<u></u>".repeat(x.partidos)}</i></div>`).join("")}<p class="sub">El de 40 es en torneos locales. Se cortó con un 0-4 contra Independiente.</p>${Boca.fuente(inv.map(x => x.fuente))}</section>
  </div>`;
  const pintar = () => { const x = efemerides(H, T); el.querySelector(".clu-dia").innerHTML = x ? `<p class="clu-dia-a" aria-hidden="true">${x.d.slice(0, 4)}</p><div><p class="t4">${x.f[0] ? `${x.f[0] === 1 ? "Mañana" : `En ${x.f[0]} días`} se cumplen` : "Hoy se cumplen"} ${Boca.plural(x.f[1], "año", "años")}</p><h2>${esc(x.t)}</h2><p><b>${Boca.mayuscula(Boca.fecha(x.d, "completa"))}.</b> ${esc(x.x)}</p></div>` : ""; return x; };
  const x = pintar(), E = $$(".clu-tiempo details", el); Boca.al("dia", pintar);
  if (innerWidth >= 860) (E.filter(d => x && +d.dataset.de <= +x.d.slice(0, 4)).pop() || E[E.length - 1]).open = true;
}

/* ---------- Camisetas ---------- */
const SPONSOR = {Parmalat: " (sin confirmar)", Quilmes: " (sin confirmar)"};
const PORQUE = {1905: "La cosió Manuela Farenga. El año es aproximado.", 1907: "Azul con una banda amarilla en diagonal. Las fuentes no dicen de qué hombro salía.", 1913: "La banda pasa a ser horizontal y queda para siempre. El año no está confirmado.", 1977: "La de la Libertadores 77 y 78. Que no llevara marca sale de una sola fuente.", 1982: "La última antes de los sponsors: en 1983 llegó Vinos Maravilla.", 1990: "Con el nombre de la fábrica de autos en el pecho.", 1994: "Hecha por Olan, una marca que duró poco en el club.", 1996: "Azul muy oscuro, con dos líneas blancas que bordean la franja.", 1998: "La del Apertura 98 y del invicto de 40 partidos.", 2003: "La de la Intercontinental ganada por penales en diciembre de 2003.", 2026: "Dos tonos de azul, Xeneize escrito en el cuello y el escudo con estrellas."};
async function camisetas(el){
  const [D] = await Promise.all([Boca.datos("historia"), Boca.cargar("js/camisetas-svg.js")]), C = D.camisetas, id = c => c.anios.slice(0, 4);
  el.innerHTML = `${Boca.cabeza({titulo: "Camisetas", volver: "#club"})}
  <div class="azul clu-ropero"><div class="cont"><div class="clu-riel" tabindex="0" role="group" aria-label="Camisetas, de la más vieja a la más nueva">${C.map((c, i) => `<div class="clu-percha" data-i="${i}">${CamisetaSVG(c)}</div>`).join("")}</div>
    <div class="clu-regla" role="group" aria-label="Elegir camiseta">${C.map((c, i) => `<button type="button" data-i="${i}">${CamisetaSVG(c)}${id(c)}</button>`).join("")}</div>
    <div class="clu-ficha" aria-live="polite"></div>
    <div class="clu-pasos azules"><button type="button" class="boton linea" data-p="-1">${icono("atras", "chico")}Anterior</button><button type="button" class="boton linea" data-p="1">Siguiente${icono("adelante", "chico")}</button></div>
    <p class="fuente">Dibujos ilustrativos. El cuello, el alto de la franja y el tono de azul no están confirmados. En años de cambio, el sponsor puede ser aproximado.</p></div></div>`;
  const riel = el.querySelector(".clu-riel"), P = $$(".clu-percha", riel), regla = el.querySelector(".clu-regla"), B = $$("button", regla), ficha = el.querySelector(".clu-ficha"); let k = -1, cuadro = 0, meta = -1;
  const poner = i => {
    if (i === k) return; k = i; const c = C[i];
    P.forEach((p, j) => p.classList.toggle("on", j === i)); B.forEach((b, j) => b.setAttribute("aria-pressed", j === i));
    regla.scrollTo({left: B[i].offsetLeft - (regla.clientWidth - B[i].offsetWidth) / 2, behavior: Boca.quieto() ? "auto" : "smooth"});
    const nota = id(c) === "1982" && D.camisetas_notas[0], f = [["Marca", c.marca && c.marca.replace("adidas", "Adidas")], ["Sponsor", c.sponsor_texto && c.sponsor_texto + (SPONSOR[c.sponsor_texto] || "")]].filter(x => x[1]);
    ficha.innerHTML = `<p class="clu-aca" aria-hidden="true">${id(c)}</p><h2>${esc(c.nombre)}</h2><p class="clu-porque">${esc(PORQUE[id(c)] || c.franja && c.franja.descripcion || "")}</p>${f.length ? `<dl class="clu-dl">${f.map(([a, b]) => `<div><dt>${a}</dt><dd>${esc(b)}</dd></div>`).join("")}</dl>` : ""}${nota ? `<div class="clu-antes"><h3>Antes del sponsor fijo</h3><p>${esc(nota.texto)}</p></div>` : ""}${Boca.fuente([c.fuente, c.fuente_diseno].concat(c.otras_fuentes || [], nota ? nota.fuente : []).filter(Boolean))}`;
  };
  const x = i => P[i].offsetLeft - (riel.clientWidth - P[i].offsetWidth) / 2;
  const cerca = () => { let b = 0, d = 1e9; P.forEach((_, i) => { const q = Math.abs(x(i) - riel.scrollLeft); if (q < d){ d = q; b = i; } }); return b; };
  const ir = (i, ya) => { i = Math.max(0, Math.min(C.length - 1, i)); poner(i); if (ya || Boca.quieto()) riel.scrollLeft = x(i); else { meta = i; riel.scrollTo({left: x(i), behavior: "smooth"}); } };
  riel.addEventListener("scroll", () => { if (!cuadro) cuadro = requestAnimationFrame(() => { cuadro = 0; const i = cerca(); if (meta >= 0){ if (i === meta) meta = -1; return; } poner(i); }); }, {passive: true});
  riel.addEventListener("pointerdown", () => { meta = -1; });
  riel.addEventListener("click", e => { const p = e.target.closest("[data-i]"); if (p) ir(+p.dataset.i); });
  riel.addEventListener("keydown", e => { const d = {ArrowRight: 1, ArrowLeft: -1}[e.key]; if (d){ e.preventDefault(); ir(k + d); } });
  regla.addEventListener("click", e => { const b = e.target.closest("[data-i]"); if (b) ir(+b.dataset.i); });
  el.querySelector(".clu-pasos").addEventListener("click", e => { const b = e.target.closest("[data-p]"); if (b){ const n = C.length, i = (k + +b.dataset.p + n) % n; ir(i, Math.abs(i - k) > 1); } });
  ir(C.length - 1, true); addEventListener("resize", () => { if (!el.hidden && k >= 0) riel.scrollLeft = x(k); });
}

/* ---------- Índice ---------- */
const CANCHA = '<svg class="clu-cancha" viewBox="0 0 200 130" aria-hidden="true"><path d="M16 112V60C16 30 40 10 72 10h56c32 0 56 20 56 50v52"/><path d="M30 112V62c0-24 19-38 44-38h52c25 0 44 14 44 38v50"/><path d="M44 112V66c0-18 14-28 32-28h48c18 0 32 10 32 28v46"/><path class="c" d="M60 104V56h80v48zM100 56v48M60 70h12v20H60M140 70h-12v20h12"/><circle class="c" cx="100" cy="80" r="10"/><path class="p" d="M12 120h176"/></svg>';
// El historial con fuente más los superclásicos que se jugaron después, igual que en clubhoy.js
function duelo(b){
  const n = Boca.jugados().filter(p => Boca.mismoClub(p.rival, "River") && p.d > (b.vigente_al || b.corte) && !/amistoso/i.test(p.torneo)), de = r => n.filter(p => p.res === r).length;
  return `<strong>Boca y River</strong><p class="clu-duelo"><b>${b.ganados + de("g")}</b><span>ganó Boca</span><b>${b.perdidos + de("p")}</b><span>ganó River</span></p><small>${b.empatados + de("e")} empates. Al ${Boca.fecha(n.length ? n[0].d : b.corte, "numero")}, el último que jugaron</small>`;
}
async function indice(el){
  const [TT, I, R, H] = await Promise.all([Boca.datos("titulos"), Boca.datos("idolos"), Boca.datos("records"), Boca.datos("historia"), Boca.cargar("js/camisetas-svg.js")]);
  const T = TT.titulos, u = T[T.length - 1], hr = R.historial_river, cami = ["1905", "1907", "1913", "1996", "2026"], fila = (h, ic, t, x) => `<a href="#club/${h}">${ic}<span><strong>${t}</strong><small>${x}</small></span>${icono("adelante", "chico")}</a>`;
  el.innerHTML = `<h1 class="oculto">Club</h1><div class="clu-mural">
    <a class="azul clu-m tit" href="#club/titulos"><div><b class="clu-gigante">${T.length}</b><strong>títulos</strong><p>El último, la ${esc(nombreT(u))}, el ${Boca.fecha(u.fecha_consagracion, "media")}.</p></div>${Club.escudo(T)}</a>
    <a class="clu-m ido" href="#club/idolos">${Club.filete(`<b class="clu-letra">Ídolos</b><p>${enumerar(["Palermo", "Riquelme", "Rojitas", "Rattín"].filter(n => I.idolos.some(i => apellidoDe(i.nombre) === n)).concat(`${I.idolos.length - 4} más`))}</p>`)}</a>
    <a class="clu-m his" href="#club/historia"><strong>Historia</strong><div class="clu-hilo" aria-hidden="true">${[...new Set(H.hitos.map(h => h.anio))].map(a => `<i style="left:${f1((a - H.hitos[0].anio) / (Boca.anio() - H.hitos[0].anio) * 100)}%;height:${H.hitos.filter(h => h.anio === a).length * 14 + 4}px"></i>`).join("")}</div><p><b>${H.hitos[0].anio}</b><span>${H.hitos.length} momentos</span><b>${Boca.anio()}</b></p></a>
    <a class="azul noche clu-m cam" href="#club/camisetas"><strong>Camisetas</strong><div>${cami.map(c => CamisetaSVG(c)).join("")}</div><p>De la blanca a rayas a la de hoy. Dibujos ilustrativos.</p></a>
    <a class="clu-m riv" href="#club/river">${duelo(hr)}</a>
    <a class="azul clu-m bom" href="#club/bombonera"><strong>La Bombonera</strong>${CANCHA}</a>
  </div>
  <div class="cont"><nav class="clu-mas" aria-label="Más del club">${fila("cancha", icono("entrada"), "Ir a la cancha", "Socios, entradas y cómo llegar")}${fila("hoy", icono("ancla"), "El club hoy", "La plata, las obras y qué viene")}${fila("mas", icono("camiseta"), "Más Boca", "Femenino, reserva y básquet")}${fila("juego", icono("juego"), "Juegos", "El jugador del día, trivia y pronósticos").replace("#club/juego", "#juego")}</nav>
  ${Boca.fuente([["Títulos", "https://www.elgrafico.com.ar/articulo/1038/47311/uno-por-uno-todos-los-titulos-de-la-historia-de-boca", "El Gráfico"], ["historial con River", hr.fuente, Boca.medio(hr.fuente)]])}</div>`;
  Boca.al("partidos", () => { el.querySelector(".clu-m.riv").innerHTML = duelo(hr); });
}

/* ---------- Registro ---------- */
const mias = {"": indice, titulos, idolos, historia, camisetas}, vueltas = {};
Boca.vista("club", {
  montar(el, sub){
    const fn = mias[sub];
    const cab = () => sub ? Boca.cabeza({titulo: TITULO[sub], volver: "#club"}) : "";
    const probar = () => { el.innerHTML = `${cab()}<div class="cont">${Boca.esqueleto(9)}</div>`; fn(el).then(v => { vueltas[sub] = v; }).catch(e => { console.error(e); el.innerHTML = `${cab()}<div class="cont">${Boca.vacio("No se pudo cargar. Fijate la conexión.")}<button type="button" class="boton linea">Probar de nuevo</button></div>`; el.querySelector("button.boton").addEventListener("click", probar); }); };
    probar();
  },
  ocultar(sub){ const v = vueltas[sub]; if (v && v.ocultar) v.ocultar(); }
});
})();
