// Portada: la camiseta con los días que faltan, los próximos partidos, el día de partido con la tribuna y lo que está pasando.
(function(){
"use strict";
const {esc} = Boca, D = document, $ = (s, r) => r.querySelector(s);
const min1 = t => String(t).replace(/^./, c => c.toLowerCase());

/* =====================================================================================
   LA TRIBUNA. Solo el día de partido. Gente dibujada una por una en seis capas, para que
   se vaya llenando y salte sin volver a dibujar todo; encima banderas, humo y papelitos.
   ===================================================================================== */
const azar = s => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const lienzo = (w, h) => { const c = D.createElement("canvas"); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const TAU = Math.PI * 2;
const bolas = {};
function bola(rgb){ // una bocanada de humo: muchas manchas suaves juntas
  if (bolas[rgb]) return bolas[rgb];
  const c = lienzo(192, 192), g = c.getContext("2d"), r = azar(rgb.length * 31 + rgb.charCodeAt(0));
  for (let i = 0; i < 26; i++){
    const a = r() * TAU, d = Math.sqrt(r()) * 58, x = 96 + Math.cos(a) * d, y = 96 + Math.sin(a) * d, R = 12 + r() * 24, m = g.createRadialGradient(x, y, 0, x, y, R);
    m.addColorStop(0, `rgba(${rgb},.17)`); m.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = m; g.fillRect(0, 0, 192, 192);
  }
  return bolas[rgb] = c;
}
function Tribuna(W, H, dpr, lleno){
  const r = azar(1905), ancha = W > 700, k = ancha ? 1.18 : 1, N = 6, comba = Math.min(W * .16, 118);
  const arco = x => -comba * Math.pow(Math.abs(x - W / 2) / (W / 2), 1.8);        // la bandeja se cierra hacia los costados
  const capa = () => { const c = lienzo(W * dpr, H * dpr), g = c.getContext("2d"); g.scale(dpr, dpr); return [c, g]; };
  const [fondo, gf] = capa(), [frente, gr] = capa(), grupos = Array.from({length: N}, capa);
  const cortes = ancha ? [.0, .42, 1.3] : [.0, .43, 1.3];
  gf.fillStyle = "#00103a"; gf.fillRect(0, 0, W, H);
  const PIEL = ["#f0c29b", "#dba77c", "#c48a5e", "#9a6640", "#f3cfae"], PELO = ["#1b1410", "#33231a", "#120f14", "#5a3b22"], ROPA = ["#0b3aa6", "#0a45b8", "#062c86", "#0a45b8", "#1450c8", "#ffc423", "#f4b813", "#e9eefb", "#001f63"];
  const tam = v => k * (8.5 + 17 * Math.pow(Math.max(0, v), 1.25));
  function hincha(g, x, y, s){
    const ropa = ROPA[r() * ROPA.length | 0], piel = PIEL[r() * PIEL.length | 0], w = s * .5, gesto = r();
    g.lineCap = "round"; g.strokeStyle = piel; g.lineWidth = s * .17;
    if (gesto < .42){ const b = s * (.75 + r() * .3), in1 = (r() - .5) * s * .4; g.beginPath(); g.moveTo(x - w * .82, y + s * .5); g.lineTo(x - w * .95 + in1, y - b * .72); if (gesto < .26){ g.moveTo(x + w * .82, y + s * .5); g.lineTo(x + w * .95 + in1, y - b * .72); } g.stroke(); }
    g.fillStyle = ropa; g.beginPath(); g.moveTo(x - w, y + s * 1.5); g.lineTo(x - w, y + s * .58); g.quadraticCurveTo(x - w, y + s * .32, x - w * .35, y + s * .28); g.lineTo(x + w * .35, y + s * .28); g.quadraticCurveTo(x + w, y + s * .32, x + w, y + s * .58); g.lineTo(x + w, y + s * 1.5); g.fill();
    if (ropa[1] === "0" && r() < .62){ g.fillStyle = "#ffc423"; g.fillRect(x - w, y + s * .62, w * 2, s * .3); }
    g.fillStyle = "rgba(0,8,44,.2)"; g.fillRect(x - w, y + s * .72, w * 2, s * .9); g.fillRect(x + w * .45, y + s * .5, w * .55, s);
    g.fillStyle = piel; g.beginPath(); g.arc(x, y, s * .29, 0, TAU); g.fill();
    const p = r(); g.fillStyle = p < .2 ? "#0a45b8" : p < .32 ? "#ffc423" : PELO[r() * 4 | 0]; g.beginPath(); g.arc(x, y - s * .05, s * .3, Math.PI * (p < .32 ? 1 : .95), Math.PI * (p < .32 ? 2 : 2.05)); g.fill();
  }
  for (let b = 0; b < cortes.length - 1; b++){
    const y0 = cortes[b] * H, y1 = cortes[b + 1] * H;
    let y = y0 + (b ? 24 * k : -6);
    while (y < y1 + comba){
      const v = y / H, s = tam(b ? v * .95 : v * 1.05);
      gf.strokeStyle = "rgba(120,160,255,.10)"; gf.lineWidth = 1.2; gf.beginPath(); for (let x = -10; x <= W + 10; x += 12) gf.lineTo(x, y + s * .9 + arco(x)); gf.stroke();
      for (let x = -s + r() * s; x < W + s; x += s * (.86 + r() * .2)){
        const px = x, py = y + arco(x) + (r() - .5) * s * .24; if (py > H + s || py < -s * 2) { r(); continue; }
        if (b === 0 && py > y1 + arco(x) + s * .2) continue;
        if (r() > lleno) continue;
        hincha(grupos[r() * N | 0][1], px, py, s);
      }
      y += s * .74;
    }
  }
  // Luz: dos torres arriba, los costados y el fondo caen a azul noche
  for (const [, g] of grupos){
    g.globalCompositeOperation = "source-atop"; g.setTransform(dpr, 0, 0, dpr, 0, 0);
    let m = g.createLinearGradient(0, 0, 0, H); m.addColorStop(0, "rgba(0,20,84,.62)"); m.addColorStop(.36, "rgba(0,24,92,.2)"); m.addColorStop(.46, "rgba(0,16,64,.5)"); m.addColorStop(.6, "rgba(0,24,92,.06)"); m.addColorStop(1, "rgba(0,16,64,.3)"); g.fillStyle = m; g.fillRect(0, 0, W, H);
    m = g.createRadialGradient(W / 2, H * .5, H * .12, W / 2, H * .5, Math.max(W * .72, H * .75)); m.addColorStop(0, "rgba(0,14,54,0)"); m.addColorStop(1, "rgba(0,14,60,.4)"); g.fillStyle = m; g.fillRect(0, 0, W, H);
  }
  // Baranda de la bandeja de arriba, con los trapos colgados
  const yb = cortes[1] * H, tira = (g, dy, alto, col) => { g.fillStyle = col; g.beginPath(); for (let x = -4; x <= W + 4; x += 8) g.lineTo(x, yb + dy + arco(x)); for (let x = W + 4; x >= -4; x -= 8) g.lineTo(x, yb + dy + alto + arco(x)); g.fill(); };
  for (let i = 0; i < 12; i++) tira(gr, 22 * k + i * 3, 3.4, `rgba(0,8,36,${(.6 - i * .048).toFixed(3)})`);
  tira(gr, 0, 22 * k, "#0a3aa0"); tira(gr, 0, 4 * k, "#ffc423"); tira(gr, 18 * k, 4 * k, "#001547");
  const trapo = (x, w, h) => { const y = x2 => yb + 3 * k + arco(x2), nP = 10; ["#062a80", "#ffc423", "#062a80"].forEach((c, i) => { gr.fillStyle = c; gr.beginPath(); for (let q = 0; q <= nP; q++){ const X = x + w * q / nP; gr.lineTo(X, y(X) + h * i / 3 + Math.sin(q * 1.3 + x) * 1.2); } for (let q = nP; q >= 0; q--){ const X = x + w * q / nP; gr.lineTo(X, y(X) + h * (i + 1) / 3 + Math.sin(q * 1.3 + x) * 1.2 + (i === 2 ? Math.sin(q * .9 + x) * 1.6 : .5)); } gr.fill(); });
    for (let q = 0; q < 5; q++){ const X = x + w * (q + .3) / 5; gr.fillStyle = q % 2 ? "rgba(0,0,30,.16)" : "rgba(255,255,255,.10)"; gr.fillRect(X, y(X), w * .07, h); } };
  const nT = ancha ? 9 : 4; for (let i = 0; i < nT; i++) trapo(W * (i + .22 + r() * .12) / nT, W / nT * (.4 + r() * .24), (30 + r() * 10) * k);
  // Tirantes: las tiras largas que bajan desde arriba
  const nTi = ancha ? 8 : 4;
  for (let i = 0; i < nTi; i++){
    const t = (i + .5) / nTi, x0 = W * (.5 + (t - .5) * .86), x1 = W * (.5 + (t - .5) * 1.18), a = (ancha ? 13 : 8.5) * k, hasta = yb + arco(x0) + 2;
    [["#0a3aa0", -1.5], ["#ffc423", -.5], ["#0a3aa0", .5]].forEach(([c, d]) => { gr.fillStyle = c; gr.beginPath(); const P = 12; for (let q = 0; q <= P; q++){ const y = hasta * q / P, w = a * (.6 + .4 * q / P); gr.lineTo(x0 + (x1 - x0) * q / P * .5 + d * w + Math.sin(q * .9 + i) * 1.6, y); } for (let q = P; q >= 0; q--){ const y = hasta * q / P, w = a * (.6 + .4 * q / P); gr.lineTo(x0 + (x1 - x0) * q / P * .5 + (d + 1) * w + Math.sin(q * .9 + i) * 1.6, y); } gr.fill(); });
  }
  gr.globalCompositeOperation = "source-atop"; { const m = gr.createLinearGradient(0, 0, 0, yb + 30); m.addColorStop(0, "rgba(0,14,56,.72)"); m.addColorStop(1, "rgba(0,14,56,.08)"); gr.fillStyle = m; gr.fillRect(0, 0, W, H); } gr.globalCompositeOperation = "source-over";

  /* --- lo que se mueve --- */
  const q = azar(77), papeles = [], humo = [], serp = [], COL = ["#fff", "#fff", "#ffc423", "#e8eefc", "#9dbcff", "#ffc423", "#2f6bff"];
  let t = 0, salto = 1, prox = 0;
  const banderas = (ancha ? [[.05, .63, 1.25], [.93, .60, 1.25], [.30, .80, 1], [.72, .78, 1.05]] : [[.02, .60, .92], [.98, .57, .92]]).map(([x, y, e], i) => ({x: x * W, y: y * H, e: e * k, f: i * 1.7, s: x > .5 ? -1 : 1}));
  const papel = (x, y, vx, vy) => { const z = q(); papeles.push({x, y, vx: vx ?? (q() - .5) * 40, vy: vy ?? 40 + q() * 40, z: .55 + z * z * 1.25, g: q() * TAU, vg: (q() - .5) * 7, f: q() * TAU, c: COL[q() * COL.length | 0]}); };
  const bocanada = (lado, x, y, fz = 1) => humo.push({x: x ?? W * (lado ? 1 : 0) + (lado ? -1 : 1) * q() * q() * W * .3, y: y ?? H * (.7 + q() * .3), vx: (lado ? -1 : 1) * (5 + q() * 20) * fz, vy: -(16 + q() * 26) * fz, r: (ancha ? 92 : 58) * (.7 + q() * .7), v: 1, e: 0, g: q() * TAU, vg: (q() - .5) * .25, c: (lado ? ["255,196,35", "255,222,120", "214,140,0", "255,196,35"] : ["40,100,255", "128,170,255", "6,44,150", "40,100,255"])[q() * 4 | 0]});
  const api = {
    W, H,
    tirar(x, y, n = 46){ for (let i = 0; i < n; i++){ const a = -Math.PI / 2 + (q() - .5) * 2.1, v = 130 + q() * 330; papel(x + (q() - .5) * 26, y, Math.cos(a) * v, Math.sin(a) * v); } salto = 1; },
    paso(dt){
      t += dt; prox -= dt; salto = Math.max(.34, salto - dt * .05);
      if (prox < 0){ prox = .16; if (humo.length < (ancha ? 46 : 34)) bocanada(q() < .5 ? 0 : 1); }
      const cupo = ancha ? 190 : 95; if (t > .5 && papeles.length < cupo) for (let i = 0; i < 2; i++) papel(q() * W, -14 - q() * 40);
      for (let i = humo.length - 1; i >= 0; i--){ const s = humo[i]; s.x += s.vx * dt; s.y += s.vy * dt; s.r += 11 * dt; s.g += s.vg * dt; s.e += dt; s.v -= dt * .085; if (s.v <= 0) humo.splice(i, 1); }
      for (let i = papeles.length - 1; i >= 0; i--){ const p = papeles[i]; p.f += dt * (2.6 + p.z); p.vy += ((58 + 44 * p.z) - p.vy) * dt * 1.7; p.vx *= 1 - dt * 1.1; p.x += (p.vx + Math.sin(p.f) * 26) * dt; p.y += p.vy * dt; p.g += p.vg * dt; if (p.y > H + 20) papeles.splice(i, 1); }
    },
    pintar(x){
      x.drawImage(fondo, 0, 0, W, H);
      for (let i = 0; i < N; i++){
        const a = Math.max(0, Math.min(1, (t - .15 - i * .34) / .5)); if (!a) continue;
        const e = 1 - Math.pow(1 - a, 3), sube = -Math.abs(Math.sin(t * 5.1 + (i % 3) * .75)) * 4.2 * k * salto; x.globalAlpha = e; x.drawImage(grupos[i][0], 0, sube + (1 - e) * 16, W, H);
      }
      x.globalAlpha = 1; x.drawImage(frente, 0, 0, W, H);
      for (const s of humo){ x.globalAlpha = Math.min(1, s.e * 1.1) * Math.min(1, s.v * 1.5) * .72; x.save(); x.translate(s.x, s.y); x.rotate(s.g); x.drawImage(bola(s.c), -s.r, -s.r, s.r * 2, s.r * 2); x.restore(); } x.globalAlpha = 1;
      for (const b of banderas) bandera(x, b);
      for (const p of papeles){ const c = Math.cos(p.f * 1.6); x.save(); x.translate(p.x, p.y); x.rotate(p.g); x.scale(1, c || .01); x.globalAlpha = p.z < .75 ? .7 : 1; x.fillStyle = p.c; const w = 4.4 * p.z * k, h = 7.4 * p.z * k; x.fillRect(-w / 2, -h / 2, w, h); if (c < 0){ x.fillStyle = "rgba(0,16,60,.28)"; x.fillRect(-w / 2, -h / 2, w, h); } x.restore(); }
      x.globalAlpha = 1;
    }
  };
  function bandera(x, b){
    const w = 104 * b.e, h = 68 * b.e, an = Math.sin(t * 1.25 + b.f) * .2; x.save(); x.translate(b.x, b.y); x.rotate(an + b.s * .16);
    x.strokeStyle = "#c9d2e6"; x.lineWidth = 2.6 * b.e; x.lineCap = "round"; x.beginPath(); x.moveTo(0, 78 * b.e); x.lineTo(0, -h - 5); x.stroke(); x.scale(b.s, 1);
    const e = 2, cw = Math.ceil(w * e), ch = Math.ceil((h + 24) * e), c = b.c || (b.c = lienzo(cw, ch)), g = c.getContext("2d"), al = h * e; g.clearRect(0, 0, cw, ch); // se dibuja derecha, por columnas enteras, y después se inclina: así no se ven las costuras
    for (let i = 0; i < cw; i += 2){
      const u = i / cw, fase = u * 6.2 - t * 5.2 + b.f, y = Math.round((12 + Math.sin(fase) * 7 * u * b.e) * e), sh = Math.cos(fase) * .26 * (.3 + u);
      g.fillStyle = "#0b3fb0"; g.fillRect(i, y, 2, al); g.fillStyle = "#ffc423"; g.fillRect(i, y + Math.round(al / 3), 2, Math.round(al / 3)); g.fillStyle = sh > 0 ? `rgba(255,255,255,${(sh * .5).toFixed(3)})` : `rgba(0,10,50,${(-sh * 1.5).toFixed(3)})`; g.fillRect(i, y, 2, al);
    } x.drawImage(c, 0, -h - 12, w, h + 24); x.restore();
  }
  return api;
}
// Ata la tribuna a un <canvas>: anda unos segundos, se va frenando hasta quedar como una foto, y vuelve cuando la tocan.
function ponerTribuna(cv, lleno){
  let tr = null, vivo = false, raf = 0, ant = 0, resta = 0, x = cv.getContext("2d"), aLaVista = true;
  const cuadro = ahora => {
    raf = 0; if (!vivo || !aLaVista || D.hidden) return; const dt = Math.min(.045, (ahora - ant) / 1e3 || .016); ant = ahora; resta -= dt;
    const freno = Math.max(0, Math.min(1, resta / 2.4)); tr.paso(dt * freno); tr.pintar(x); if (freno > 0) raf = requestAnimationFrame(cuadro);
  };
  const andar = s => { if (!tr || Boca.quieto()) return; resta = Math.max(resta, s); if (!raf && vivo){ ant = performance.now(); raf = requestAnimationFrame(cuadro); } };
  const medir = () => {
    const W = cv.clientWidth, H = cv.clientHeight; if (!W || !H || (tr && tr.W === W && Math.abs(tr.H - H) < 90)) return;
    const dpr = Math.min(2, devicePixelRatio || 1), nuevo = !tr; cv.width = W * dpr; cv.height = H * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0); tr = Tribuna(W, H, dpr, lleno);
    if (!nuevo || Boca.quieto()){ for (let i = 0; i < 170; i++) tr.paso(.04); tr.pintar(x); } else tr.pintar(x);
  };
  const ob = new IntersectionObserver(l => { aLaVista = l[l.length - 1].isIntersecting; if (aLaVista && resta > 0) andar(resta); }); ob.observe(cv);
  const alTam = () => { clearTimeout(alTam.t); alTam.t = setTimeout(medir, 160); };
  return {
    prender(){ if (vivo) return; vivo = true; medir(); addEventListener("resize", alTam); if (tr) andar(tr.yaAnduvo ? 3 : 15); if (tr) tr.yaAnduvo = true; },
    apagar(){ vivo = false; cancelAnimationFrame(raf); raf = 0; removeEventListener("resize", alTam); },
    tocar(e){ if (!tr) return; const b = cv.getBoundingClientRect(); if (Boca.quieto()) return; tr.tirar(e.clientX - b.left, e.clientY - b.top); andar(7); },
    soltar(){ this.apagar(); ob.disconnect(); }
  };
}

/* =====================================================================================
   LA PORTADA
   ===================================================================================== */
let raiz, elegido = null, tribuna = null, ahoraMismo = "";
const rivalDe = p => p.rival || p.r;
const eVivo = () => Boca.vivo.estado;
const conMarcador = () => ["vivo", "entretiempo", "final"].includes(eVivo().fase);
function proximos(){
  const l = Boca.pendientes().slice(0, 6), e = eVivo();
  if (e.p && e.fase !== "nada" && !l.some(p => p.d === e.p.d)) l.unshift(e.p);
  return l.slice(0, 5).map(p => e.p && e.p.d === p.d && e.utc ? {...p, utc: e.utc} : p);
}
// Qué se lee en la camiseta
function dorsal(p){
  const e = eVivo(), f = Boca.dias(Boca.hoy(), p.d);
  if (e.p && e.p.d === p.d && conMarcador()){
    const d = e.golesBoca - e.golesRival, dp = e.pen ? e.pen[0] - e.pen[1] : 0, r = Math.sign(d || dp), fin = e.fase === "final";
    return {nombre: r > 0 ? (fin ? "Ganó" : "Gana") : r < 0 ? (fin ? "Perdió" : "Pierde") : fin ? "Empató" : "Empata", numero: `${e.golesBoca}-${e.golesRival}`, alt: `Boca ${e.golesBoca}, ${rivalDe(p)} ${e.golesRival}`};
  }
  if (e.p && e.p.d === p.d && e.suspendido) return {nombre: "Hoy no", numero: "JUEGA", alt: `${e.suspendido}. Hoy no juega Boca`};
  if (f <= 0) return p.utc ? {nombre: "Hoy", numero: Boca.hora(p.utc), alt: `Hoy a las ${Boca.hora(p.utc)}`} : {nombre: "Hoy", numero: "BOCA", alt: "Hoy juega Boca"};
  return {nombre: f === 1 ? "Falta" : "Faltan", numero: f, pie: f === 1 ? "Día" : "Días", alt: f === 1 ? "Falta un día" : `Faltan ${f} días`};
}
function estampar(caja, o){ // la primera vez dibuja la camiseta; después cambia solo las letras, así la tela no parpadea
  const viejo = $(".camiseta-viva", caja), h = CamisetaViva(o); if (!viejo){ caja.innerHTML = h; return; }
  const t = D.createElement("template"); t.innerHTML = h; const id = $("pattern", viejo).id;
  viejo.querySelectorAll("text").forEach(x => x.remove()); t.content.querySelectorAll("text").forEach(x => { if (/^url/.test(x.getAttribute("fill"))) x.setAttribute("fill", `url(#${id})`); viejo.append(x); });
  viejo.setAttribute("aria-label", o.alt || "");
}
function sede(p){
  if (p.nota && !p.lugar) return p.nota.replace(/\.$/, "") + ".";
  const l = Boca.lugar(p); if (p.l === "L") return `En ${l === "La Bombonera" ? "la Bombonera" : l}.`;
  return l ? `${p.l === "V" ? "De visitante, en" : "En"} ${l}.` : p.l === "V" ? "De visitante." : "Sede a confirmar.";
}
function cuando(p){
  const e = eVivo(); if (e.p && e.p.d === p.d){
    if (e.suspendido) return `<b>${e.suspendido}</b> <span>Lo dice ESPN. La fecha nueva aparece acá cuando la carguen.</span>`;
    if (conMarcador()) return `<b>${e.fase === "vivo" ? '<i class="punto-vivo"></i>' : ""}${esc(Boca.vivo.texto())}</b>`;
    if (e.fase === "sin-datos") return `<b>${Boca.ahora() - new Date(e.utc) > 9e6 ? "Ya se jugó" : "Se está jugando"}</b> <span>No pude traer el marcador. Miralo en ESPN.</span>`;
  }
  if (!p.utc) return `<b>${esc(Boca.mayuscula(Boca.fecha(p.d)))}</b> <span>Horario a confirmar.</span>`;
  const tuya = Boca.horaTuya(p.utc), ms = new Date(p.utc) - Boca.ahora(), hh = Math.floor(ms / 36e5), mm = Math.max(1, Math.floor(ms / 6e4) % 60);
  if (Boca.dias(Boca.hoy(), p.d) <= 0) return `<b>${ms > 0 ? `Empieza en ${hh ? hh + " h " : ""}${mm} min` : "Está por empezar"}</b> <span>Hoy a las ${Boca.hora(p.utc)}${tuya ? ` (${tuya} en tu teléfono)` : ""}.</span>`;
  return `<b>${esc(Boca.mayuscula(Boca.fecha(p.d)))}, ${Boca.hora(p.utc)}</b>${tuya ? ` <span>${tuya} en tu teléfono.</span>` : ""}`;
}
function ajustarRival(){ // el nombre del rival ocupa la franja: el cuerpo más grande que entra en un renglón
  const h = raiz && $(".ini-rival", raiz); if (!h || !h.clientWidth) return; const s = $("span", h); s.style.fontSize = ""; const cs = getComputedStyle(h), hay = h.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), ancho = s.getBoundingClientRect().width;
  if (ancho > hay) s.style.fontSize = Math.floor(parseFloat(getComputedStyle(s).fontSize) * hay / ancho * 10) / 10 + "px";
}
function pintarPortada(){
  if (!raiz) return; const l = proximos(), por = $(".ini-portada", raiz); if (elegido && !l.some(p => p.d === elegido)) elegido = null;
  const p = l.find(x => x.d === elegido) || l[0], hoy = Boca.hoy(), e = eVivo(), esHoy = !!p && (p.d === hoy || (e.p && e.p.d === p.d && e.fase !== "nada"));
  if (!p){ // sin partidos por delante: la camiseta sola
    const post = Boca.postergados().length; ahoraMismo = "";
    estampar($(".ini-tela", raiz), {nombre: "Boca", numero: 12, alt: "Camiseta de Boca con el 12"});
    $(".ini-datos", raiz).innerHTML = `<p class="ini-torneo pc"><span>El próximo partido</span></p><h1 class="ini-rival"><span>Sin fecha</span></h1><div class="ini-cuando"><p><b>Todavía no hay partidos por delante</b></p><p>${post ? `Hay ${Boca.plural(post, "partido postergado", "partidos postergados")}. ` : ""}Cuando salga el fixture nuevo, aparece acá.</p></div>
      <div class="ini-botones"><a class="boton oro" href="#fixture/numeros">Cómo fue el año</a><a class="boton linea" href="#noticias">Noticias</a></div>`;
    $(".ini-tira", raiz).hidden = true; por.classList.remove("fiesta", "con-marcador"); if (tribuna){ tribuna.soltar(); tribuna = null; } ajustarRival(); return;
  }
  estampar($(".ini-tela", raiz), dorsal(p));
  const suyo = esHoy && !!e.p && e.p.d === p.d, no = suyo && !!e.suspendido, marcador = suyo && conMarcador(), ya = marcador || (suyo && e.fase === "sin-datos"), texto = cuando(p);
  const firma = JSON.stringify([p, ya, no, texto, suyo && [e.hayFormacion, e.autores, e.pen, e.link]]); por.classList.toggle("con-marcador", ya);
  if (firma !== ahoraMismo){
    ahoraMismo = firma; const form = suyo && e.hayFormacion && !no, espn = `<a class="boton ${form ? "linea" : "oro"}" href="${esc(e.link)}" target="_blank" rel="noopener">${e.fase === "final" ? "Verlo en ESPN" : "Seguilo en ESPN"}</a>`, verForm = `<button type="button" class="boton ${ya ? "oro" : "linea"}" data-abrir="formacion:${esc(p.d)}">${ya ? "Ver formación" : "Formación"}</button>`;
    const tele = !no && e.fase !== "final" && Boca.dias(Boca.hoy(), p.d) < 2 ? Boca.tele(p) : p.tv && !ya ? Boca.tele(p) : "";
    $(".ini-datos", raiz).innerHTML = `<p class="ini-torneo"><span>${esc(p.c)}, ${esc(min1(p.n))}</span></p>
      <h1 class="ini-rival"><span><i class="oculto">${p.l === "V" ? "Boca visita a " : "Boca contra "}</i>${esc(rivalDe(p))}</span></h1>
      <div class="ini-cuando"><p>${texto}</p>${marcador ? `${e.pen ? `<p>Penales: Boca ${e.pen[0]}, ${esc(e.rival)} ${e.pen[1]}</p>` : ""}${Boca.vivo.autores(e, "ini-goles")}` : no ? "" : `<p>${esc(sede(p))}</p>`}${tele ? `<p>${tele}</p>` : ""}</div>
      <div class="ini-botones${form && !ya ? " tres" : ""}">${ya ? (form ? verForm : "") + espn : `<a class="boton oro ini-agendar" href="${esc(Boca.CALENDARIO)}">${Boca.icono("calendario")}<span>Agendar<small>Todo el fixture, se actualiza solo</small></span></a>${form ? verForm : ""}`}<button type="button" class="boton linea ini-comp" data-ini="compartir" aria-label="Compartir este partido como imagen">${Boca.icono("compartir")}<span>Compartir</span></button></div>`;
    ajustarRival();
  }
  const tira = $(".ini-tira", raiz); tira.hidden = l.length < 2;
  const h = l.map(x => `<button type="button" data-dia="${esc(x.d)}" aria-pressed="${x === p}"><small>${e.p && e.p.d === x.d && conMarcador() ? `Hoy ${e.golesBoca}-${e.golesRival}` : e.p && e.p.d === x.d && e.suspendido ? "Sin fecha" : x.d === hoy ? "Hoy" : esc(Boca.fecha(x.d, "corta").replace(/^\S+ /, "").replace(/^(\d+)\/\d+$/, `$1 ${Boca.mesCorto(x.d)}`))}</small>${Boca.escudo(rivalDe(x))}<b>${esc(rivalDe(x))}</b><span>${esc(x.c.replace(/^(Copa|Recopa) Sudamericana$/, "$1").replace("Copa Argentina", "Copa Arg."))}</span></button>`).join("");
  if (tira._h !== h){ tira._h = h; tira.innerHTML = h; }
  // La fiesta es solo de hoy
  const fiesta = esHoy && !no; por.classList.toggle("fiesta", fiesta);
  if (fiesta && !tribuna){
    const f = p.utc ? (new Date(p.utc) - Boca.ahora()) / 36e5 : 21 - +Boca.hora(Boca.ahora()).slice(0, 2); // se va llenando a medida que se acerca la hora
    tribuna = ponerTribuna($(".ini-tribuna", raiz), f <= 1 ? 1 : Math.max(.55, 1 - (f - 1) * .045)); if (alaVista) tribuna.prender();
  } else if (!fiesta && tribuna){ tribuna.soltar(); tribuna = null; const v = $(".ini-tribuna", raiz), n = v.cloneNode(); v.replaceWith(n); }
  if (esHoy && e.fase === "final" && (e.golesBoca > e.golesRival || (e.pen && e.pen[0] > e.pen[1])) && Boca.leer("inicio-festejo") !== p.d && alaVista){ Boca.guardar("inicio-festejo", p.d); Boca.papelitos({desde: $(".ini-tela", raiz), cantidad: 180}); }
}
function elegir(d, sentido){
  if (!d) return; const l = proximos(), i = l.findIndex(p => p.d === d), a = Math.max(0, l.findIndex(p => p.d === (elegido || (l[0] || {}).d))); if (i < 0 || i === a) return;
  elegido = i ? d : null; pintarPortada();
  const b = $(`.ini-tira [data-dia="${d}"]`, raiz); if (b) b.scrollIntoView({block: "nearest", inline: "nearest"});
  const c = $(".ini-tela", raiz), s = sentido || (i > a ? 1 : -1);
  if (!Boca.quieto() && c.animate) c.animate([{transform: `translateX(${s * 26}%) rotateY(${s * -34}deg)`, opacity: 0}, {transform: "none", opacity: 1}], {duration: 330, easing: "cubic-bezier(.2,.8,.2,1)"});
}
// La tela responde al dedo: se arrastra de costado para pasar de partido, y en la compu sigue al mouse
function moverTela(caja){
  const t = $(".ini-tela", caja); let x0 = null, y0 = 0, dx = 0, lado = false;
  const girar = (x, y) => { t.style.transform = x === null ? "" : `rotateY(${x}deg) rotateX(${y}deg)`; };
  caja.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || Boca.quieto()) return; const b = caja.getBoundingClientRect(); girar(((e.clientX - b.left) / b.width - .5) * 16, ((e.clientY - b.top) / b.height - .5) * -9); });
  caja.addEventListener("pointerleave", () => girar(null));
  caja.addEventListener("touchstart", e => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; dx = 0; lado = false; }, {passive: true});
  caja.addEventListener("touchmove", e => { if (x0 === null) return; dx = e.touches[0].clientX - x0; if (!lado && Math.abs(e.touches[0].clientY - y0) > 12 && Math.abs(dx) < 14){ x0 = null; t.style.transform = ""; return; } if (Math.abs(dx) > 9) lado = true; if (lado && !Boca.quieto()) t.style.transform = `translateX(${dx * .5}px) rotateY(${Math.max(-24, Math.min(24, dx * .14))}deg)`; }, {passive: true});
  const fin = () => { if (x0 === null) return; x0 = null; t.style.transform = ""; if (Math.abs(dx) < 52) return; const l = proximos(), i = Math.max(0, l.findIndex(p => p.d === elegido)), n = l[i + (dx < 0 ? 1 : -1)]; if (n) elegir(n.d, dx < 0 ? 1 : -1); };
  caja.addEventListener("touchend", fin); caja.addEventListener("touchcancel", () => { x0 = null; t.style.transform = ""; });
}

/* ---------- El partido como imagen (1080 x 1350) ---------- */
const imagen = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
async function hacerImagen(p){
  const W = 1080, H = 1350, c = lienzo(W, H), x = c.getContext("2d"), o = dorsal(p), hoy = Boca.dias(Boca.hoy(), p.d) <= 0;
  await Promise.all([[800, 150], [900, 400], [600, 40]].map(([w, s]) => D.fonts.load(`${w} condensed ${s}px Archivo`, "BOCA 24").catch(() => 0)));
  const [tela, luz] = await Promise.all([imagen("img/camiseta.webp"), imagen("img/camiseta-luz.webp").catch(() => null)]);
  const letra = (g, t, peso, px, max) => { for (;;){ g.font = `${peso} condensed ${px}px Archivo, "Arial Narrow", sans-serif`; if (g.measureText(t).width <= max || px < 20) return px; px -= 2; } };
  x.fillStyle = hoy ? "#001547" : "#002a7a"; x.fillRect(0, 0, W, H);
  if (hoy){ const z = 2.4, tr = Tribuna(W / z, 1010 / z, z, 1); for (let i = 0; i < 170; i++) tr.paso(.04); x.save(); x.beginPath(); x.rect(0, 0, W, 940); x.clip(); x.scale(z, z); tr.pintar(x); x.restore(); }
  const by = 940, bh = 150; x.fillStyle = "#001547"; x.fillRect(0, by - 14, W, bh + 28); x.fillStyle = "#ffc423"; x.fillRect(0, by, W, bh); x.fillStyle = "#002a7a"; x.fillRect(0, by + bh + 14, W, H);
  const e = .83, X = (W - 1138 * e) / 2, Y = 22; x.save(); x.translate(X, Y); x.scale(e, e); if (hoy){ x.shadowColor = "rgba(0,8,40,.7)"; x.shadowBlur = 60; } x.drawImage(tela, 0, 0, 1138, 1100); x.shadowBlur = 0; x.textAlign = "center";
  const pone = (g, t, medio, peso, px, max) => { px = letra(g, t, peso, px, max); g.fillText(t, 569, medio + px * .343); };
  x.fillStyle = "#001547"; pone(x, o.nombre.toUpperCase(), 374, 800, 150, 620);
  const n = lienzo(1138, 1100), g = n.getContext("2d"); g.textAlign = "center"; g.fillStyle = "#ffc423"; const num = String(o.numero).toUpperCase();
  if (o.pie){ pone(g, num, 690, 900, 455, 620); pone(g, o.pie.toUpperCase(), 944, 800, 128, 560); } else pone(g, num, 752, 900, 610, 640);
  if (luz){ g.globalCompositeOperation = "source-in"; g.drawImage(luz, 180, 470, 780, 610); } x.drawImage(n, 0, 0); x.restore();
  x.textAlign = "center"; x.fillStyle = "#001547"; let t = rivalDe(p), px = letra(x, t, 900, 128, 960); x.fillText(t, W / 2, by + bh / 2 + px * .343);
  x.fillStyle = "#fff"; t = `${Boca.mayuscula(Boca.fecha(p.d))}${p.utc ? ", " + Boca.hora(p.utc) : ""}`; px = letra(x, t, 800, 74, 960); x.fillText(t, W / 2, 1204);
  x.fillStyle = "#c9d7f7"; t = `${p.c}, ${min1(p.n)}. ${sede(p)}`; px = letra(x, t, 600, 44, 960); x.fillText(t, W / 2, 1272);
  return new Promise((ok, mal) => c.toBlob(b => b ? ok(b) : mal(new Error("sin imagen")), "image/png"));
}
async function compartir(boton){
  const p = proximos().find(x => x.d === elegido) || proximos()[0]; if (!p) return; boton.disabled = true;
  const texto = `${Boca.cruce(p)}, ${Boca.fecha(p.d)}${p.utc ? " a las " + Boca.hora(p.utc) : ""}. ${p.c}, ${min1(p.n)}.`;
  try { await Boca.compartir({titulo: Boca.cruce(p), texto, archivo: await hacerImagen(p), nombre: `boca-${p.d}.png`}); } catch(e){ await Boca.compartir({titulo: Boca.cruce(p), texto}); }
  boton.disabled = false;
}

/* =====================================================================================
   LO DE ABAJO
   ===================================================================================== */
/* ---------- Desde tu última visita: se compara con lo que había la vez anterior ---------- */
const MEDIA_HORA = 18e5; let antes;
const foto = () => ({cuando: +Boca.ahora(), notas: NOTAS.map(n => n.t), ultimo: (Boca.ultimo() || {}).d || "", titulares: Boca.titulares().cuando || ""});
function marcarVisita(){
  const v = Boca.leer("inicio-visita", null), ya = +Boca.ahora();
  if (!v) antes = null; else antes = ya - v.visto > MEDIA_HORA ? v.foto : v.base; // si volvió enseguida, sigue mostrando lo mismo
  Boca.guardar("inicio-visita", {base: antes || null, foto: foto(), visto: ya});
}
function tocarVisita(){ const v = Boca.leer("inicio-visita", null); if (v) Boca.guardar("inicio-visita", {...v, foto: foto(), visto: +Boca.ahora()}); }
function visitaHTML(){
  if (!antes) return ""; const l = [], u = Boca.ultimo();
  if (u && u.d > (antes.ultimo || "")) l.push(`<li><button type="button" data-abrir="partido:${esc(u.d)}">${Boca.res(u.res)}<span><b>${esc(Boca.resultado(u))}</b><small>${esc(u.torneoTxt || u.torneo)}, ${esc(Boca.fecha(u.d, "media"))}</small></span></button></li>`);
  const nuevas = NOTAS.map((n, i) => [n, i]).filter(([n]) => !antes.notas.includes(n.t));
  nuevas.slice(0, 3).forEach(([n, i]) => l.push(`<li><button type="button" data-abrir="nota:${i}">${icoNota(n)}<span><b>${esc(n.t)}</b><small>${esc(n.est)}</small></span></button></li>`));
  const T = Boca.titulares(), desde = new Date(antes.cuando), nt = (T.notas || []).filter(n => n.f && new Date(n.f) > desde).length;
  if (nt) l.push(`<li><a href="#noticias">${Boca.icono("noticias")}<span><b>${Boca.plural(nt, "titular nuevo", "titulares nuevos")}</b><small>De los medios, juntados solos</small></span></a></li>`);
  if (!l.length) return "";
  return `<div class="cont"><section class="seccion ini-visita"><div class="cab"><h2>Desde tu última visita</h2><p class="sub">Entraste ${esc(Boca.hace(desde.toISOString()))}.${nuevas.length > 3 ? ` Hay ${nuevas.length} notas nuevas.` : ""}</p></div><ul>${l.join("")}</ul></section></div>`;
}
/* ---------- Lo que está pasando ---------- */
const ICO_CAT = {mercado: "cambio", club: "estadio", politica: "socio", polemica: "tarjeta", equipo: "camiseta"};
const icoNota = n => Boca.icono(ICO_CAT[n.cat] || "noticias");
function jugadorDe(t){ // el jugador del plantel que nombra el título. Si trae otro nombre de pila (Tiago Palacios), no es él
  let mejor = null, donde = 1e9;
  for (const j of Boca.jugadores()){
    const m = new RegExp(`(?:(\\S+)\\s)?${j.apellido.replace(/[^\p{L} ]/gu, ".")}(?!\\p{L})`, "u").exec(t); if (!m || m.index > donde) continue;
    const pila = m[1] || ""; if (/^\p{Lu}/u.test(pila) && !j.nombre.includes(pila) && !/^(Boca|A|De|Para)$/.test(pila)) continue; if (m[1] && /\p{L}$/u.test(t.slice(0, m.index))) continue;
    mejor = j; donde = m.index;
  }
  return mejor;
}
function prenda(n, grande){
  const j = jugadorDe(n.t); if (!j) return `<span class="ini-prenda icono-solo">${icoNota(n)}</span>`;
  return `<span class="ini-prenda" aria-hidden="true">${CamisetaViva({nombre: j.apellido, numero: j.n, chica: !grande, alt: ""})}</span>`;
}
function notasHTML(){
  const l = NOTAS.slice(0, 3); if (!l.length) return "";
  return `<section class="seccion ini-pasa"><div class="cab"><h2>Lo que está pasando</h2><a href="#noticias">Todas las noticias</a></div>
    <ul>${l.map((n, i) => `<li><button type="button" class="ini-nota" data-abrir="nota:${i}">${prenda(n, !i)}<span class="ini-nota-t"><b>${esc(n.t)}</b>${i ? "" : `<span class="ini-copete">${esc((n.x.match(/.*?\.(?= |$)|.+$/g) || []).slice(0, 2).map(t => t.trim()).join(" "))}</span>`}<span class="ini-pie"><span class="ini-est">${esc(n.est)}</span><small>${esc((n.s[0] || [""])[0])}, ${esc(n.f)}</small></span></span></button></li>`).join("")}</ul></section>`;
}
/* ---------- Último partido ---------- */
function ultimoHTML(){
  const u = Boca.ultimo(), e = eVivo(); if (!u) return "";
  if (e.p && e.p.d === u.d && e.fase === "final"){ const h = rachaHTML("h2"); return h ? `<section class="seccion ini-ultimo">${h}</section>` : ""; } // el resultado ya está arriba, en la camiseta
  const loc = u.l !== "V", eq = [["Boca", u.gf], [u.rival, u.gc]]; if (!loc) eq.reverse();
  const goles = u.corto || ((u.detalle || []).find(d => d[0] === "Goles") || [])[1] || "", ep = u.pen && u.pen[0] > u.pen[1], verbo = u.titulo ? "campeón" + (u.pen ? " por penales" : "") : u.pen ? `${ep ? "pasó" : "perdió"} por penales` : {g: "ganó", e: "empató", p: "perdió"}[u.res];
  return `<section class="seccion ini-ultimo"><div class="cab"><h2>El último: ${verbo}</h2><a href="#fixture/jugados">Todos los jugados</a></div>
    <button type="button" class="ini-tablero" data-abrir="partido:${esc(u.d)}" aria-label="${esc(Boca.resultado(u))}. Ver el partido">${eq.map(([n, g]) => `<span class="ini-eq">${Boca.escudo(n, "grande")}<b>${esc(n)}</b></span><strong>${g}</strong>`).join("")}</button>
    ${u.pen ? `<p class="t4">Penales: Boca ${u.pen[0]}, ${esc(u.rival)} ${u.pen[1]}</p>` : ""}
    <p>${goles ? (/^gol|: /i.test(goles) ? "" : "Goles: ") + Boca.texto(goles) + " " : ""}<span class="sub">${esc(u.torneoTxt || u.torneo)}, ${esc(Boca.fecha(u.d, "media"))}.</span></p>
    ${Boca.fuente((u.fuentes || []).slice(0, 2))}${rachaHTML()}</section>`;
}
function rachaHTML(h = "h3"){ // los últimos diez, del más viejo al más nuevo
  const l = Boca.jugados().slice(0, 10), b = Boca.balance(l); if (l.length < 10) return "";
  const t = b.g > 4 ? `Ganó ${b.g} de los últimos 10` : b.p < 3 ? `Perdió ${b.p} de los últimos 10` : `${b.g} ganados y ${b.p} perdidos en los últimos 10`;
  return `<div class="ini-racha"><${h}${h === "h3" ? ' class="t4"' : ""}>${t}</${h}>${Boca.graf.tira(l.slice().reverse())}<p class="sub">El más nuevo es el de la derecha. ${b.gf} goles a favor y ${b.gc} en contra.</p></div>`;
}
/* ---------- Un día como hoy ---------- */
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
function efemerides(H, T){
  const l = [], hoy = Boca.hoy(), a0 = +hoy.slice(0, 4);
  for (const h of H.hitos){ const m = /^(\d{1,2}) de (\p{L}+) de (\d{4})$/u.exec(h.fecha || ""); if (!m || h.dudoso) continue; const mes = MESES.indexOf(m[2].toLowerCase()) + 1; if (mes) l.push({d: `${m[3]}-${String(mes).padStart(2, "0")}-${m[1].padStart(2, "0")}`, titulo: h.titulo, texto: h.texto, fuente: h.fuentes || h.fuente, ir: "#club/historia"}); }
  for (const t of T.titulos){ if (!t.fecha_consagracion || t.dudoso || l.some(x => x.d === t.fecha_consagracion)) continue;
    l.push({d: t.fecha_consagracion, titulo: `Campeón: ${t.torneo}`, texto: `Es el título número ${t.n} de Boca.${t.rival_final ? ` Final contra ${t.rival_final}${t.resultado ? `: ${t.resultado}` : ""}.` : ""}${t.dt ? ` Técnico: ${t.dt}.` : ""}`, fuente: t.fuente, n: t.n}); }
  return l.map(x => { const [, m, d] = x.d.split("-"); let f = `${a0}-${m}-${d}`; if (f < hoy) f = `${a0 + 1}-${m}-${d}`; return {...x, falta: Boca.dias(hoy, f), anios: +f.slice(0, 4) - +x.d.slice(0, 4)}; }).filter(x => x.anios > 0).sort((a, b) => a.falta - b.falta || (b.ir ? 1 : 0) - (a.ir ? 1 : 0) || b.d.localeCompare(a.d));
}
function efemeHTML(H, T){ // hoy o mañana, a lo grande; si no, un título distinto cada día y el aniversario que viene en un renglón
  const l = efemerides(H, T); if (!l.length) return ""; const x = l[0], chico = x.falta > 1;
  if (chico){
    const T2 = T.titulos.filter(t => !t.dudoso && (t.rival_final || t.dt)), t = T2[Math.abs(Boca.dias("2026-01-01", Boca.hoy())) * 29 % T2.length], nom = t.torneo + (/\d{4}/.test(t.torneo) ? "" : " " + t.anio), v = Boca.plural(x.anios, "año", "años");
    return `<section class="ini-efeme chico"><div class="cont"><p class="ini-anio" aria-hidden="true">${t.anio}</p><div class="ini-efe-t"><h2>Uno de los ${Math.max(T.total, ...T.titulos.map(y => y.n))}: ${esc(nom)}</h2>
      <p>${t.rival_final ? `Final con ${esc(t.rival_final)}${t.resultado ? `: ${esc(t.resultado)}` : ""}. ` : ""}${t.dt ? `Técnico: ${esc(t.dt)}. ` : ""}<button type="button" data-abrir="titulo:${t.n}">Ver ese título</button></p>
      <p class="ini-efe-c">En ${x.falta} días se cumplen ${v}: ${esc(x.titulo.replace("Campeón: ", "campeón de "))}, ${esc(Boca.fecha(x.d, "completa"))}.</p></div></div></section>`;
  }
  const otros = l.slice(1).filter(y => y.falta === x.falta).slice(0, 3), anio = x.d.slice(0, 4), an = Boca.plural(x.anios, "año", "años");
  return `<section class="ini-efeme"><div class="cont"><p class="ini-anio" aria-hidden="true">${anio}</p><div class="ini-efe-t"><h2>${x.falta ? "Mañana hay aniversario" : "Un día como hoy"}</h2><p class="ini-efe-c">${x.falta ? `Se cumplen ${an}` : `Hace ${an}`}, el ${esc(Boca.fecha(x.d, "completa"))}</p>
    <h3>${esc(x.titulo)}</h3><p>${Boca.texto(x.texto)}</p>${otros.length ? `<p>El mismo día: ${otros.map(o => `${esc(o.titulo.replace("Campeón: ", ""))} (${o.d.slice(0, 4)})`).join(", ")}.</p>` : ""}
    <p class="ini-efe-ir">${x.ir ? `<a href="${x.ir}">Toda la historia</a>` : `<button type="button" data-abrir="titulo:${x.n}">Ver ese título</button>`}</p>${Boca.fuente([].concat(x.fuente).slice(0, 2))}</div></div></section>`;
}
/* ---------- El juego del día: una pregunta por día, armada con los títulos ---------- */
function preguntaDe(dia, T){
  const n = Math.abs(Boca.dias("2026-01-01", dia)), l = T.titulos.filter(t => t.tipo !== "liga" && t.rival_final && !t.dudoso && t.anio >= 1969); if (l.length < 6) return null;
  const t = l[(n * 17 + 5) % l.length], r = azar(n * 7919 + 13), otros = [...new Set(l.filter(x => (x.tipo === t.tipo) && !Boca.mismoClub(x.rival_final, t.rival_final)).map(x => x.rival_final))];
  const op = [t.rival_final]; while (op.length < 4 && otros.length) op.push(otros.splice(r() * otros.length | 0, 1)[0]);
  for (let i = op.length - 1; i > 0; i--){ const j = r() * (i + 1) | 0; [op[i], op[j]] = [op[j], op[i]]; }
  const a = (t.fecha_consagracion || "").slice(0, 4); return {t, op, bien: t.rival_final, texto: `¿Contra quién ganó Boca la ${t.torneo} ${t.anio}?`, aparte: a && +a !== t.anio ? `Se definió en ${a}.` : ""};
}
function juegoHTML(T){
  const dia = Boca.hoy(), p = preguntaDe(dia, T); if (!p) return ""; const g = Boca.leer("inicio-juego", {}), resp = g.dia === dia ? g.resp : null, racha = g.racha || 0, ok = resp === p.bien;
  return `<section class="seccion ini-juego"><div class="cab"><h2>La pregunta del día</h2><a href="#juego">El jugador del día y más juegos</a></div>
    <p class="t3">${esc(p.texto)}</p>${p.aparte ? `<p class="sub">${esc(p.aparte)}</p>` : ""}
    <div class="ini-op" role="group" aria-label="Respuestas">${p.op.map(o => `<button type="button" data-resp="${esc(o)}"${resp !== null ? " disabled" : ""} class="${resp === null ? "" : o === p.bien ? "bien" : o === resp ? "mal" : "no"}">${Boca.escudo(o)}<span>${esc(o)}</span>${resp === null ? "" : o === p.bien ? Boca.icono("listo") : o === resp ? Boca.icono("cerrar") : ""}</button>`).join("")}</div>
    ${resp === null ? "" : `<p role="status"><b>${ok ? (racha > 1 ? `¡Bien! Llevás ${racha} días seguidos.` : "¡Bien ahí!") : `Era ${esc(p.bien)}.`}</b> ${p.t.resultado ? esc(Boca.mayuscula(p.t.resultado)) + ". " : ""}Mañana hay otra.</p>${Boca.fuente(p.t.fuente)}`}</section>`;
}
function responder(o, T){
  const dia = Boca.hoy(), p = preguntaDe(dia, T), g = Boca.leer("inicio-juego", {}); if (!p || g.dia === dia) return; const ok = o === p.bien;
  Boca.guardar("inicio-juego", {dia, resp: o, racha: ok ? (g.dia === Boca.sumarDias(dia, -1) ? (g.racha || 0) : 0) + 1 : 0}); pintarFijo("juego", juegoHTML(T));
}
/* ---------- Los títulos del último año que salió campeón ---------- */
const CARDINAL = ["", "una", "dos", "tres", "cuatro", "cinco", "seis"];
const copaDe = p => /liga/i.test(p.titulo) || /Apertura|Clausura/.test(p.torneo) ? ["liga", "Liga"] : /Libertadores/.test(p.torneo) ? ["lib", "Libertadores"] : /^Copa Sudamericana/.test(p.torneo) ? ["sud", "Sudamericana"] : /Recopa/.test(p.torneo) ? ["recopa", "Recopa"] : /Intercontinental/.test(p.torneo) ? ["inter", "Intercontinental"] : ["nac", p.torneo];
function titulosHTML(T){
  const todos = Boca.jugados().filter(p => p.titulo); if (!todos.length) return ""; const anio = todos[0].d.slice(0, 4), l = todos.filter(p => p.d.slice(0, 4) === anio).reverse(), n = l.length;
  const dias = Boca.dias(l[0].d, l[n - 1].d);
  return `<section class="azul noche ini-copas"><div class="cont"><div class="ini-copas-t"><h2>${anio}: ${n > 1 ? `${CARDINAL[n] || n} vueltas olímpicas${dias < 60 ? ` en ${dias} días` : ""}` : "una vuelta olímpica"}</h2><p class="bajada">Boca llegó a ${T ? Math.max(T.total, ...T.titulos.map(t => t.n)) : 77} títulos. <a href="#club/titulos">Ver la vitrina</a></p></div>
    <ul style="--n:${n}">${l.map(p => { const [k, nom] = copaDe(p), t = T && T.titulos.find(x => x.fecha_consagracion === p.d); return `<li><button type="button" data-abrir="${t ? `titulo:${t.n}` : `partido:${p.d}`}"><img src="img/copas/${k}.webp" width="480" height="600" alt="" loading="lazy" decoding="async"><b>${esc(nom)}</b><span>${p.gf}-${p.gc} a ${esc(p.rival)}${p.pen ? ` (${p.pen.join("-")} por penales)` : ""}</span><small>${esc(Boca.fecha(p.d, "media"))}</small></button></li>`; }).join("")}</ul>
    ${Boca.fuente(l.flatMap(p => (p.fuentes || []).slice(0, 1).map(f => Array.isArray(f) ? [f[0], f[1]] : f)))}<p class="fuente">Las copas son un dibujo ilustrativo.</p></div></section>`;
}

/* ---------- Montaje ---------- */
let alaVista = false, HIST = null, TIT = null;
const pintarFijo = (k, h) => { const x = raiz && $(`[data-p="${k}"]`, raiz); if (x && x._h !== h){ x._h = h; x.innerHTML = h; x.hidden = !h; } };
function pintarCuerpo(){
  if (!raiz) return; pintarFijo("visita", visitaHTML()); pintarFijo("notas", notasHTML()); pintarFijo("ultimo", ultimoHTML()); pintarFijo("copas", titulosHTML(TIT));
  if (HIST && TIT) pintarFijo("efeme", efemeHTML(HIST, TIT)); if (TIT) pintarFijo("juego", juegoHTML(TIT));
}
Boca.vista("inicio", {
  montar(el){
    raiz = el; el.classList.add("ini");
    el.innerHTML = `<div class="azul ini-portada"><canvas class="ini-tribuna" aria-hidden="true"></canvas><div class="ini-marco">
        <div class="ini-camiseta"><div class="ini-tela"></div></div><div class="ini-datos"></div></div>
        <div class="ini-tira" role="group" aria-label="Los próximos partidos"></div></div>
      <div data-p="visita" hidden></div><div class="cont ini-dos"><div data-p="notas"></div><div data-p="ultimo"></div></div><div data-p="efeme" hidden></div><div class="cont" data-p="juego" hidden></div><div data-p="copas"></div>`;
    moverTela($(".ini-camiseta", el)); marcarVisita(); alaVista = true;
    pintarCuerpo();
    el.addEventListener("click", e => {
      const b = e.target.closest("[data-dia]"); if (b) return elegir(b.dataset.dia);
      const c = e.target.closest('[data-ini="compartir"]'); if (c) return compartir(c);
      const r = e.target.closest("[data-resp]"); if (r && TIT) return responder(r.dataset.resp, TIT);
      if (tribuna && e.target.closest(".ini-portada") && !e.target.closest("a,button")) tribuna.tocar(e);
    });
    addEventListener("resize", ajustarRival); if (D.fonts && D.fonts.ready) D.fonts.ready.then(ajustarRival);
    Boca.datos("titulos").then(t => { TIT = t; pintarCuerpo(); }).catch(() => {}); Boca.datos("historia").then(h => { HIST = h; pintarCuerpo(); }).catch(() => {});
  },
  mostrar(){ alaVista = true; pintarPortada(); ajustarRival(); if (tribuna) tribuna.prender(); },
  ocultar(){ alaVista = false; if (tribuna) tribuna.apagar(); }
});
Boca.al("partidos", () => { pintarPortada(); pintarCuerpo(); });
let faseAntes = ""; Boca.al("vivo", e => { pintarPortada(); if (e.fase !== faseAntes){ faseAntes = e.fase; pintarCuerpo(); } }); Boca.al("minuto", pintarPortada);
Boca.al("dia", () => { elegido = null; pintarPortada(); pintarCuerpo(); });
Boca.al("titulares", () => { if (raiz) pintarFijo("visita", visitaHTML()); });
D.addEventListener("visibilitychange", () => { if (!raiz) return; if (D.hidden) tocarVisita(); else if (tribuna && alaVista){ tribuna.apagar(); tribuna.prender(); } });
})();
