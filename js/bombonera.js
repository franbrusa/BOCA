// La Bombonera en 3D (#club/bombonera). three.js se pide recién al entrar. Todo el modelo sale de fórmulas: no hay archivos 3D.
// Datos reales: campo de 105 x 68, lados, cantidad de bandejas, capacidad y fechas (datos/historia.js). Alturas e inclinación, a ojo.
(function(){
"use strict";
const {esc, icono} = Boca, LADOS = ["norte", "oeste", "sur"], PLATEAS = 10, PALCOS = 11, CAMPO = 12, GENTE = 57200;

/* ---------- La forma: camino en D (norte, oeste, sur) y tres bandejas que se pisan ----------
   x crece hacia los palcos, z hacia el sur, y hacia arriba. Metros. d = distancia hacia afuera desde el borde de la cancha. */
const BANDEJAS = [
  {d: 0,    y: 1.7,  filas: 26, fondo: .62, sube: .36, piso: 0},
  {d: 12,   y: 13.4, filas: 24, fondo: .62, sube: .46},
  {d: 22.5, y: 28.2, filas: 25, fondo: .62, sube: .56}];
BANDEJAS.forEach(b => { b.d1 = b.d + .3 + b.filas * b.fondo; b.y1 = b.y + b.filas * b.sube; });
const AFUERA = BANDEJAS[2].d1, ALTO = BANDEJAS[2].y1, FIN = 44;
let camino_;
function camino(){
  if (camino_) return camino_;
  const cx = 4, a = 46, b = 60, n = 5, den = [];
  for (let i = 0; i < 80; i++) den.push([FIN - (FIN - cx) * i / 80, -b]);
  for (let i = 0; i <= 2400; i++){ const t = -Math.PI / 2 + Math.PI * i / 2400, c = Math.max(0, Math.cos(t)), s = Math.sin(t); den.push([cx - a * Math.pow(c, 2 / n), b * Math.sign(s) * Math.pow(Math.abs(s), 2 / n)]); }
  for (let i = 1; i <= 80; i++) den.push([cx + (FIN - cx) * i / 80, b]);
  const ac = [0]; for (let i = 1; i < den.length; i++) ac.push(ac[i - 1] + Math.hypot(den[i][0] - den[i - 1][0], den[i][1] - den[i - 1][1]));
  const L = ac[ac.length - 1], N = 168, p = []; let k = 0;
  for (let i = 0; i <= N; i++){ const s = L * i / N; while (k < ac.length - 2 && ac[k + 1] < s) k++; const f = (s - ac[k]) / (ac[k + 1] - ac[k] || 1); p.push([den[k][0] + (den[k + 1][0] - den[k][0]) * f, den[k][1] + (den[k + 1][1] - den[k][1]) * f]); }
  const nor = p.map((_, i) => { const A = p[Math.max(0, i - 1)], B = p[Math.min(N, i + 1)], dx = B[0] - A[0], dz = B[1] - A[1], l = Math.hypot(dx, dz); return [dz / l, -dx / l]; });
  // la normal tiene que apuntar hacia afuera
  nor.forEach((v, i) => { if (v[0] * (p[i][0] - 10) + v[1] * p[i][1] < 0){ v[0] *= -1; v[1] *= -1; } });
  nor[0] = [0, -1]; nor[N] = [0, 1];
  return camino_ = {L, N, p, nor};
}
// punto del camino: u de 0 a 1, corrido d metros hacia afuera
function punto(u, d){
  const c = camino(), q = Math.max(0, Math.min(1, u)) * c.N, i = Math.min(c.N - 1, Math.floor(q)), f = q - i;
  const nx = c.nor[i][0] + (c.nor[i + 1][0] - c.nor[i][0]) * f, nz = c.nor[i][1] + (c.nor[i + 1][1] - c.nor[i][1]) * f, l = Math.hypot(nx, nz);
  return {x: c.p[i][0] + (c.p[i + 1][0] - c.p[i][0]) * f + nx / l * d, z: c.p[i][1] + (c.p[i + 1][1] - c.p[i][1]) * f + nz / l * d, nx: nx / l, nz: nz / l};
}
const lado = nz => nz < -.7 ? 0 : nz > .7 ? 2 : 1;

/* ---------- Qué es cada sector: todo sale de historia.json ---------- */
const larga = d => { const m = /^(\d\d)\/(\d\d)\/(\d{4})$/.exec(d || ""); return m ? Boca.fecha(`${m[3]}-${m[2]}-${m[1]}`, "completa") : ""; };
const anioDe = d => String(d || "").slice(-4);
function sectores(H){
  const B = H.bombonera, o = B.obra, s = {}, tercera = `La tercera bandeja se abrió el ${larga(o.tercera_bandeja)}.`;
  s[1] = {n: "Popular norte", t: "La bandeja de abajo, detrás del arco que da a Casa Amarilla. Arriba tiene otras dos, que se le montan encima."};
  s[2] = {n: "Natalio Pescia", t: `La segunda bandeja norte, donde va La 12. Cuando se estrenó la cancha todavía faltaba: se abrió el ${larga(o.segunda_bandeja_norte)}.`};
  s[3] = {n: "Tercera bandeja norte", t: `Es el sector K. ${tercera}`};
  s[4] = {n: "Primera bandeja del lateral", t: "El lado curvo, enfrente de los palcos. Es la panza de la D."};
  s[5] = {n: "Segunda bandeja del lateral", t: "Enfrente de los palcos. Se pisa en parte con la de abajo: así entró tanta gente en un terreno muy chico."};
  s[6] = {n: "Tercera bandeja del lateral", t: `Lo más alto, enfrente de los palcos. ${tercera}`};
  s[7] = {n: "Popular sur", t: "La bandeja de abajo, detrás del otro arco. Arriba tiene otras dos."};
  s[8] = {n: "Segunda bandeja sur", t: "Detrás del arco sur, entre la popular y la tercera."};
  s[9] = {n: "Tercera bandeja sur", t: `Lo más alto detrás del arco sur. ${tercera}`};
  s[PLATEAS] = {n: "Plateas del lado recto", t: `La tribuna baja, delante de los palcos. Este lado se hizo de nuevo y se reinauguró el ${larga(o.lado_este_renovado)}.`};
  s[PALCOS] = {n: "Los palcos", t: `El lado recto de la D: un edificio angosto con los palcos apilados. El de ahora es del ${larga(o.lado_este_renovado)}.`};
  s[CAMPO] = {n: "El campo de juego", t: `${B.campo.largo_m} metros por ${B.campo.ancho_m}. Se estrenó el ${larga(o.inauguracion)}, con un 2 a 0 a San Lorenzo.`};
  return s;
}

/* ---------- Dibujo de respaldo, visto de arriba (si el teléfono no puede con el 3D) ---------- */
function planoSVG(S){
  const tira = (i0, i1, d0, d1) => { const c = camino(), A = [], B = []; for (let i = i0; i <= i1; i++){ const p = punto(i / c.N, d0), q = punto(i / c.N, d1); A.push(`${p.x.toFixed(1)} ${p.z.toFixed(1)}`); B.unshift(`${q.x.toFixed(1)} ${q.z.toFixed(1)}`); } return "M" + A.concat(B).join("L") + "Z"; };
  const c = camino(), cortes = [0]; for (let i = 1; i <= c.N; i++) if (lado(c.nor[i][1]) !== lado(c.nor[i - 1][1])) cortes.push(i); cortes.push(c.N);
  const tramo = [[0, 12], [12.4, 22.5], [22.9, AFUERA]], tono = ["#0a45b8", "#ffc423", "#0a45b8"];
  let sec = "", filas = "";
  for (let l = 0; l < 3; l++) for (let t = 0; t < 3; t++){ const id = l * 3 + t + 1; sec += `<path class="bom-s" tabindex="0" role="button" aria-label="${esc(S[id].n)}" data-sector="${id}" fill="${tono[t]}" d="${tira(cortes[l], cortes[l + 1], tramo[t][0], tramo[t][1])}"/>`; }
  for (let t = 0; t < 3; t++) for (let d = tramo[t][0] + 1.3; d < tramo[t][1] - .8; d += 1.5) filas += `<path d="${tira(0, c.N, d, d)}"/>`;
  let pasto = ""; for (let i = 0; i < 14; i += 2) pasto += `<rect x="-34" y="${-52.5 + i * 7.5}" width="68" height="7.5"/>`;
  return `<svg class="bom-plano" viewBox="-92 -106 160 212" role="group" aria-label="La Bombonera vista de arriba: una D con el lado recto a la derecha">
    ${sec}<g class="bom-filas">${filas}</g>
    <rect class="bom-s" tabindex="0" role="button" aria-label="${esc(S[PLATEAS].n)}" data-sector="${PLATEAS}" fill="#9dbcff" x="39" y="-60" width="8" height="120"/>
    <rect class="bom-s" tabindex="0" role="button" aria-label="${esc(S[PALCOS].n)}" data-sector="${PALCOS}" fill="#fff" x="47.5" y="-60" width="8" height="120"/>
    <g class="bom-s" tabindex="0" role="button" aria-label="${esc(S[CAMPO].n)}" data-sector="${CAMPO}"><rect x="-38" y="-56" width="75" height="112" rx="3" fill="#2c7a3d"/><g fill="#358a48">${pasto}</g>
    <g fill="none" stroke="#fff" stroke-width=".5"><rect x="-34" y="-52.5" width="68" height="105"/><path d="M-34 0H34"/><circle r="9.15"/><path d="M-20.2 -52.5v16.5h40.4v-16.5M-20.2 52.5v-16.5h40.4v16.5M-9.2 -52.5v5.5h18.4v-5.5M-9.2 52.5v-5.5h18.4v5.5"/></g></g></svg>`;
}

/* ====================================================================== El 3D */
const VISTAS = [["aire", "Aire"], ["popular", "Popular"], ["palco", "Palco"], ["cancha", "Campo"]];
const LUZ = `
uniform float uNoche, uSel, uSelK;
vec3 iluminar(vec3 c, float arriba, float dif, vec4 x){ // x: sol, reflector, sector, luz propia
  vec3 cieloT = vec3(.80,.80,.93), pisoT = vec3(.60,.53,.52), solC = vec3(.78,.60,.30);
  vec3 dia = c * (mix(pisoT, cieloT, arriba) + solC * dif * x.x);
  vec3 noc = c * (vec3(.10,.14,.27) * (.5 + .5 * arriba) + vec3(1.02,1.03,1.0) * x.y);
  vec3 r = mix(dia, noc, uNoche) + c * x.w * mix(.12, .95, uNoche);
  float mio = step(abs(uSel - x.z), .5);
  return r * mix(1., mix(.34, 1.2, mio), uSelK);
}
vec3 niebla(vec3 c, float d){ float k = 1. - exp(-max(0., d - 260.) * .0032); return mix(c, mix(vec3(.90,.68,.52), vec3(.035,.065,.16), uNoche), k); }`;

async function mundo(lienzo, caja, alTocar, alCambiar){
  await Boca.cargar("js/lib/three.min.js");
  if (document.fonts && document.fonts.load) await Promise.race([document.fonts.load('900 40px "Archivo"'), new Promise(r => setTimeout(r, 900))]);
  const T = window.THREE; T.ColorManagement.enabled = false;
  const R = new T.WebGLRenderer({canvas: lienzo, antialias: true, powerPreference: "high-performance"}); // si no hay WebGL tira un error y queda el plano
  R.outputColorSpace = T.LinearSRGBColorSpace; R.info.autoReset = true;
  const esc3 = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .25, 1400);
  const U = {uNoche: {value: 0}, uSel: {value: -1}, uSelK: {value: 0}, uT: {value: 0}, uSalto: {value: 0}, uFiesta: {value: 0}, uCam: {value: new T.Vector3()}};
  let azar = 12345; const rnd = () => (azar = (azar * 16807) % 2147483647) / 2147483647;
  const AZUL = [.02, .20, .56], NOCHE = [.02, .11, .32], ORO = [1, .77, .14], GRIS = [.55, .57, .63], BLANCO = [.94, .95, .98];
  const paso = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k];

  /* Sombra del sol, calculada una sola vez con un mapa de alturas */
  const SOL = new T.Vector3(-.80, .50, -.34).normalize(), HX = 134, HZ = 114, HW = 200, HH = 228, alt = new Float32Array(HW * HH);
  { const c = camino(); for (let i = 0; i <= c.N * 4; i++) for (let d = 0; d <= AFUERA; d += .5){ const p = punto(i / c.N / 4, d); let y = 0; BANDEJAS.forEach(b => { if (d >= b.d && d <= b.d1) y = Math.max(y, b.y + (d - b.d) / b.fondo * b.sube); }); const X = Math.round(p.x + HX), Z = Math.round(p.z + HZ); if (X >= 0 && X < HW && Z >= 0 && Z < HH) alt[Z * HW + X] = Math.max(alt[Z * HW + X], y); }
    for (let z = -61; z <= 61; z++) for (let x = 46; x <= 55; x++) alt[(z + HZ) * HW + x + HX] = 23; }
  function sol(x, y, z){
    let luz = 0;
    for (let k = -1; k <= 1; k++){ const sy = SOL.y + k * .03; let libre = 1; for (let t = 2.2; t < 110; t += 1.5 + t * .03){ const Y = y + sy * t + .4; if (Y > ALTO + 1) break; const X = Math.round(x + SOL.x * t + HX), Z = Math.round(z + SOL.z * t + HZ); if (X < 0 || Z < 0 || X >= HW || Z >= HH) break; if (alt[Z * HW + X] > Y){ libre = 0; break; } } luz += libre / 3; }
    return luz;
  }

  /* Un juntador de caras: todo lo quieto termina en una sola malla */
  class Malla{
    constructor(){ this.p = []; this.n = []; this.c = []; this.x = []; this.uv = []; this.i = []; }
    cara(a, b, c, d, col, o = {}){ // o: {ao, sec, foco, emi, cols, uv, fuera}
      const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = d[0] - a[0], vy = d[1] - a[1], vz = d[2] - a[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
      const k = this.p.length / 3, dentro = o.foco == null ? .72 : o.foco;
      [a, b, c, d].forEach((q, j) => { this.p.push(q[0], q[1], q[2]); this.n.push(nx, ny, nz); const m = o.ao ? (Array.isArray(o.ao) ? o.ao[j] : o.ao) : 1; this.c.push(col[0] * m, col[1] * m, col[2] * m); this.x.push(o.sinSol ? 0 : sol(q[0] + nx * .3, q[1], q[2] + nz * .3), dentro, o.sec || 0, o.emi || 0); if (o.uv) this.uv.push(o.uv[j][0], o.uv[j][1]); else this.uv.push(0, 0); });
      this.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
    }
    caja(x0, y0, z0, x1, y1, z1, col, o = {}){
      const A = [x0, y0, z0], B = [x1, y0, z0], C = [x1, y0, z1], D = [x0, y0, z1], E = [x0, y1, z0], F = [x1, y1, z0], G = [x1, y1, z1], H = [x0, y1, z1];
      this.cara(E, H, G, F, o.techo || col, o); this.cara(D, C, G, H, col, o); this.cara(B, A, E, F, col, o); this.cara(C, B, F, G, col, o); this.cara(A, D, H, E, col, o); if (!o.sinPiso) this.cara(A, B, C, D, col, {...o, ao: .5});
    }
    malla(mat){
      const g = new T.BufferGeometry(), at = (n, v, t) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(v), t));
      at("position", this.p, 3); at("normal", this.n, 3); at("color", this.c, 3); at("extra", this.x, 4); at("uv", this.uv, 2);
      g.setIndex(new T.BufferAttribute(new Uint32Array(this.i), 1)); const m = new T.Mesh(g, mat); m.matrixAutoUpdate = false; m.frustumCulled = false; esc3.add(m); return m;
    }
  }
  const solU = `const vec3 SOL = vec3(${SOL.x.toFixed(4)},${SOL.y.toFixed(4)},${SOL.z.toFixed(4)});`;
  const matSolido = (o = {}) => new T.ShaderMaterial({uniforms: {...U, map: {value: o.map || null}}, side: T.DoubleSide, transparent: !!o.corte, defines: {...(o.map ? {MAPA: 1} : {}), ...(o.onda ? {ONDA: 1} : {}), ...(o.corte ? {CORTE: 1} : {})},
    vertexShader: `attribute vec3 color; attribute vec4 extra; varying vec3 vC; varying vec2 vU; varying float vD; ${solU} ${LUZ} uniform float uT, uSalto;
      void main(){ vec3 p = position; vec3 n = normal; float ad = 1.;
      #ifdef ONDA
        float k = uv.x; p.y += sin(uT * 5. - k * 7. + position.x * .3 + position.z) * .55 * k - k * k * .5; p.x += cos(uT * 4. - k * 6. + position.z) * .7 * k; ad = .82 + .3 * sin(uT * 5. - k * 7. + position.x * .3 + position.z);
      #endif
      p.y += uSalto * .07 * sin(uT * 13.8) * step(5., p.y) * step(.5, extra.z) * step(extra.z, 9.5);
      vC = iluminar(color, n.y * .5 + .5, max(0., abs(dot(n, SOL))) * step(-.05, dot(n, SOL)) + .12, extra) * ad;
      vU = uv; vec4 m = modelViewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `varying vec3 vC; varying vec2 vU; varying float vD; uniform sampler2D map; ${LUZ}
      void main(){ vec4 c = vec4(vC, 1.);
      #ifdef MAPA
        vec4 t = texture2D(map, vU); c *= t;
      #endif
      #ifdef CORTE
        if (c.a < .02) discard;
      #endif
      gl_FragColor = vec4(niebla(c.rgb, vD), c.a); }`});

  /* Tribunas */
  const M = new Malla(), c = camino(), N = c.N, pasillos = []; for (let s = 7; s < c.L - 3; s += 13.2) pasillos.push(s / c.L);
  const V = (u, d, y) => { const p = punto(u, d); return [p.x, y, p.z]; };
  const anillo = (d0, y0, d1, y1, col, o = {}) => { for (let i = 0; i < N; i++){ const a = i / N, b = (i + 1) / N, s = o.sec == null ? 0 : lado(c.nor[i][1]) * 3 + o.sec; M.cara(V(b, d0, y0), V(a, d0, y0), V(a, d1, y1), V(b, d1, y1), typeof col === "function" ? col(i) : col, {...o, sec: s}); } };
  BANDEJAS.forEach((b, k) => {
    const sec = k + 1, techo = BANDEJAS[k + 1], frente = b.d + .3, bajo = k ? b.y - 1.5 : 0, aoD = d => techo ? 1 - .5 * paso(techo.d - 2, techo.d + 4, d) : 1;
    // frente: la baranda pintada, con la franja de la camiseta
    if (k){ anillo(b.d, bajo, b.d, b.y - .75, AZUL, {sec}); anillo(b.d, b.y - .75, b.d, b.y + .1, ORO, {sec}); anillo(b.d, b.y + .1, b.d, b.y + .95, AZUL, {sec}); }
    else { anillo(b.d, 0, b.d, 1.7, AZUL, {sec}); anillo(b.d, 1.7, b.d, 2.1, ORO, {sec}); anillo(b.d, 2.1, b.d, 2.6, AZUL, {sec}); }
    anillo(b.d, b.y + .95, frente, b.y + .95, ORO, {sec}); anillo(frente, b.y + .95, frente, b.y, NOCHE, {sec});
    for (let f = 0; f < b.filas; f++){
      const d = frente + f * b.fondo, y = b.y + f * b.sube, ao = aoD(d), col = k === 0 ? [.50, .53, .61] : f % 8 < 6 ? [.10, .27, .62] : [.86, .68, .20];
      if (f) anillo(d, y - b.sube, d, y, mul(col, .62 * ao), {sec}); anillo(d, y, d + b.fondo, y, mul(col, ao), {sec});
    }
    // pared de atrás, revés y panza de la bandeja
    anillo(b.d1, b.y1 - b.sube, b.d1, b.y1 + 1.1, mul(k === 2 ? AZUL : [.16, .2, .32], k === 2 ? 1 : .7), {sec, foco: .3});
    if (k){ anillo(b.d1 + .3, b.y1 + 1.1, b.d1 + .3, b.y1 - 2.2, i => i % 4 < 3 ? AZUL : ORO, {sec, foco: .16}); anillo(b.d1, b.y1 + 1.1, b.d1 + .3, b.y1 + 1.1, ORO, {sec}); anillo(b.d1 + .3, b.y1 - 2.2, b.d, bajo, [.30, .32, .40], {sec, foco: .2}); }
    // tapas en las dos puntas
    [0, 1].forEach(u => { for (let f = 0; f < b.filas; f++){ const d = frente + f * b.fondo, y = b.y + f * b.sube, base = q => k ? bajo + (q - b.d) / (b.d1 - b.d) * (b.y1 - 2.2 - bajo) : 0; M.cara(V(u, d, base(d)), V(u, d + b.fondo, base(d + b.fondo)), V(u, d + b.fondo, y + .5), V(u, d, y + .5), f % 6 < 3 ? AZUL : ORO, {sec: (u ? 6 : 0) + sec, foco: .5}); } });
    // bocas de salida
    b.bocas = []; pasillos.forEach((u, j) => { if (j % 2 !== k % 2) return; b.bocas.push(u); const f0 = 9, f1 = 14, an = .95 / c.L, d0 = frente + f0 * b.fondo, y0 = b.y + f0 * b.sube, s = lado(punto(u, 0).nz) * 3 + sec, y1 = b.y + f1 * b.sube;
      M.cara(V(u - an, d0, y0), V(u + an, d0, y0), V(u + an, d0, y1), V(u - an, d0, y1), [.10, .12, .20], {sec: s, foco: .25});
      M.cara(V(u - an, d0, y1), V(u + an, d0, y1), V(u + an, d0 + 3.1, y1), V(u - an, d0 + 3.1, y1), [.42, .47, .62], {sec: s}); });
  });
  // la fachada: pilares de oro sobre azul y pasillos abiertos
  { const D = AFUERA - 4.5, pisos = [[0, 3.6, 1], [3.6, 5, 0], [5, 9, 2], [9, 10.6, 0], [10.6, 14.6, 2], [14.6, 16.2, 0], [16.2, 20.2, 2], [20.2, 21.8, 0], [21.8, 25.8, 2], [25.8, 27.4, 0], [27.4, 31, 2], [31, 37.8, 0]];
    pisos.forEach(([a, b, t]) => anillo(D, b, D, a, i => i % 6 === 0 ? ORO : t === 2 ? [.05, .07, .15] : t === 1 ? NOCHE : AZUL, {foco: .15}));
    pasillos.forEach(u => { const p = punto(u, D + .1), q = punto(u, AFUERA + .2); M.cara([p.x - p.nz * .4, 18, p.z + p.nx * .4], [p.x + p.nz * .4, 18, p.z - p.nx * .4], [q.x + p.nz * .4, ALTO - 2, q.z - p.nx * .4], [q.x - p.nz * .4, ALTO - 2, q.z + p.nx * .4], ORO, {foco: .15}); }); }

  // el costado de las dos puntas, hasta el piso
  [0, 1].forEach(u => { const b1 = BANDEJAS[1], b2 = BANDEJAS[2], a = BANDEJAS[0].d1, D = AFUERA - 4.5, ba = (b, d) => b.y - 1.5 + (d - b.d) / (b.d1 - b.d) * (b.y1 - 2.2 - b.y + 1.5), o = {foco: .22}; M.cara(V(u, a, 0), V(u, b1.d1, 0), V(u, b1.d1, ba(b1, b1.d1)), V(u, a, ba(b1, a)), NOCHE, o); M.cara(V(u, b1.d1, 0), V(u, D, 0), V(u, D, ba(b2, D)), V(u, b1.d1, ba(b2, b1.d1)), AZUL, o); });

  /* El lado recto: plateas abajo y el edificio de palcos */
  const PX = 38.6, PZ = 59, pisosP = [8.2, 11.9, 15.6, 19.3];
  M.caja(PX - .3, 0, -PZ, PX, 1.9, PZ, AZUL, {sec: PLATEAS}); M.caja(PX - .34, 1.35, -PZ, PX + .04, 1.7, PZ, ORO, {sec: PLATEAS});
  for (let f = 0; f < 11; f++) M.caja(PX + f * .75, 0, -PZ, PX + (f + 1) * .75, 1.2 + f * .44, PZ, f % 4 < 3 ? [.10, .27, .62] : [.86, .68, .20], {sec: PLATEAS, sinPiso: true});
  M.caja(49.5, 0, -PZ - 2, 55.5, 23.4, PZ + 2, mul(AZUL, .9), {sec: PALCOS, foco: .3}); M.caja(46.9, 0, -PZ, 49.5, 6.4, PZ, NOCHE, {sec: PALCOS});
  pisosP.forEach((y, k) => {
    M.caja(46.6, y - .55, -PZ - 1, 50, y, PZ + 1, BLANCO, {sec: PALCOS}); M.caja(46.5, y, -PZ - 1, 46.7, y + .95, PZ + 1, k % 2 ? AZUL : ORO, {sec: PALCOS});
    for (let j = 0; j < 24; j++){ const z = -PZ + j * PZ / 12, an = PZ / 12; M.caja(46.7, y, z - .12, 49.6, y + 3.1, z + .12, [.82, .85, .92], {sec: PALCOS, foco: .55}); const e = .35 + .65 * rnd(); M.cara([49.4, y + .1, z + an - .3], [49.4, y + .1, z + .3], [49.4, y + 2.8, z + .3], [49.4, y + 2.8, z + an - .3], [.92 * e, .74 * e, .46 * e], {sec: PALCOS, foco: .3, emi: .9}); }
  });
  M.caja(45.4, 23, -PZ - 2.4, 56, 23.8, PZ + 2.4, AZUL, {sec: PALCOS, foco: .5, techo: [.42, .46, .56]}); M.caja(45.3, 23.2, -PZ - 2.5, 45.45, 23.55, PZ + 2.5, ORO, {sec: PALCOS});
  [4.2, 8.6, 13, 17.4].forEach(y => { for (let j = 0; j < 30; j++) M.cara([55.6, y, -58.6 + j * 4], [55.6, y, -61 + j * 4], [55.6, y + 2, -61 + j * 4], [55.6, y + 2, -58.6 + j * 4], rnd() < .4 ? [.75, .62, .40] : [.16, .24, .42], {sec: PALCOS, foco: .1, emi: .45}); });
  for (let j = 0; j < 9; j++) M.caja(55.5, 2, -56 + j * 13, 55.9, 21, -51 + j * 13, j % 2 ? ORO : BLANCO, {foco: .2}); // paños de color en la pared de la calle

  /* Torres de luz */
  const focos = [], TORRES = [.1, .335, .665, .9];
  TORRES.forEach(u => { const p = punto(u, AFUERA - .6), y = ALTO + 15, tx = -p.nz, tz = p.nx;
    [-1.6, 1.6].forEach(k => M.caja(p.x + tx * k - .22, ALTO - 1, p.z + tz * k - .22, p.x + tx * k + .22, y, p.z + tz * k + .22, [.5, .54, .63], {foco: .35}));
    for (let q = 0; q < 5; q++) M.caja(p.x - 1.7 * Math.abs(tx) - .1, ALTO + 1 + q * 2.6, p.z - 1.7 * Math.abs(tz) - .1, p.x + 1.7 * Math.abs(tx) + .1, ALTO + 1.2 + q * 2.6, p.z + 1.7 * Math.abs(tz) + .1, [.5, .54, .63], {foco: .35});
    const e = (a, b, k = 0) => [p.x + tx * a - p.nx * (.5 + k), y + b, p.z + tz * a - p.nz * (.5 + k)];
    M.cara(e(-4.6, -.4), e(4.6, -.4), e(4.6, 4.8), e(-4.6, 4.8), [.13, .15, .22], {foco: .3});
    for (let a = 0; a < 6; a++) for (let b = 0; b < 3; b++){ const A = -4.2 + a * 1.45, B = -.1 + b * 1.62; M.cara(e(A, B, .1), e(A + 1.15, B, .1), e(A + 1.15, B + 1.3, .1), e(A, B + 1.3, .1), [1, .98, .9], {foco: .5, emi: 1}); }
    focos.push([p.x - p.nx, y + 2.2, p.z - p.nz, 24]); });
  for (let j = 0; j < 8; j++){ const z = -52.5 + j * 15; M.caja(45.2, 24, z - 1.6, 45.6, 25.6, z + 1.6, [.13, .15, .22], {foco: .4}); M.cara([45.1, 24.15, z + 1.45], [45.1, 24.15, z - 1.45], [45.1, 25.45, z - 1.45], [45.1, 25.45, z + 1.45], [1, .98, .9], {foco: .5, emi: 1}); focos.push([44.8, 24.8, z, 8]); }

  /* Arcos, banderines y carteles bajos */
  const palo = (a, b, r) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]]; M.caja(Math.min(a[0], b[0]) - r, Math.min(a[1], b[1]) - (d[1] ? 0 : r), Math.min(a[2], b[2]) - r, Math.max(a[0], b[0]) + r, Math.max(a[1], b[1]) + (d[1] ? 0 : r), Math.max(a[2], b[2]) + r, [1, 1, 1], {sec: CAMPO, foco: 1}); };
  [-1, 1].forEach(s => { const z = s * 52.5; palo([-3.66, 0, z], [-3.66, 2.44, z], .07); palo([3.66, 0, z], [3.66, 2.44, z], .07); palo([-3.66, 2.44, z], [3.66, 2.44, z], .07);
    [-34, 34].forEach(x => { M.caja(x - .03, 0, z - .03, x + .03, 1.6, z + .03, ORO, {sec: CAMPO}); M.cara([x, 1.15, z], [x + .5, 1.15, z], [x + .5, 1.6, z], [x, 1.6, z], ORO, {sec: CAMPO}); }); });
  for (let z = -49; z < 49; z += 7) M.caja(-37.4, 0, z, -37.2, .9, z + 6.8, Math.round(z / 7) % 2 ? AZUL : ORO, {sec: CAMPO, foco: .9});
  [-1, 1].forEach(s => { for (let x = -28; x < 28; x += 7) M.caja(x, 0, s * 56.6, x + 6.8, .9, s * 56.8, Math.round(x / 7) % 2 ? AZUL : ORO, {sec: CAMPO, foco: .9}); });

  /* El barrio: manzanas bajas alrededor */
  { const tonos = [[.62, .56, .52], [.55, .52, .55], [.70, .62, .52], [.48, .50, .58], [.66, .48, .42], [.45, .55, .62], [.72, .68, .60]];
    for (let mx = -5; mx <= 5; mx++) for (let mz = -5; mz <= 5; mz++){ const X = mx * 96 - 16, Z = mz * 104; 
      for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++){ if (rnd() < .1) continue; const x = X - 38 + a * 26, z = Z - 42 + b * 28; if (x > -122 && x < 70 && z > -132 && z < 112) continue; const h = 4 + rnd() * rnd() * 12, t = tonos[Math.floor(rnd() * 7)]; M.caja(x, 0, z, x + 24 - rnd() * 6, h, z + 26 - rnd() * 7, mul(t, .86), {foco: .05, sinSol: true, sinPiso: true, techo: mul(t, 1.12)}); } } }
  M.malla(matSolido());

  /* Piso y campo */
  const lienzo2 = (w, h) => { const k = document.createElement("canvas"); k.width = w; k.height = h; return [k, k.getContext("2d")]; };
  const textura = (k, o = {}) => { const t = new T.CanvasTexture(k); t.colorSpace = T.LinearSRGBColorSpace; t.anisotropy = Math.min(8, R.capabilities.getMaxAnisotropy()); t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; Object.assign(t, o); return t; };
  { const G = new Malla(); G.cara([-900, -.12, 900], [900, -.12, 900], [900, -.12, -900], [-900, -.12, -900], [.50, .49, .53], {foco: .05, sinSol: true}); G.cara([-46, -.04, 64], [47, -.04, 64], [47, -.04, -64], [-46, -.04, -64], [.40, .42, .48], {foco: .8, sec: CAMPO}); G.malla(matSolido());
    const E = 12, W = 74 * E, H = 111 * E, [k, x] = lienzo2(W, H), m = v => v * E, L = (X, Z) => [m(X + 37), m(Z + 55.5)];
    for (let i = -1; i < 15; i++){ x.fillStyle = i % 2 ? "#37933f" : "#2b7e36"; const [, y] = L(0, -52.5 + i * 7.5); x.fillRect(0, y, W, m(7.5) + 1); }
    for (let i = 0; i < 26000; i++){ x.fillStyle = rnd() < .5 ? "rgba(10,60,10,.13)" : "rgba(170,220,110,.09)"; x.fillRect(rnd() * W, rnd() * H, 2, 5); }
    x.strokeStyle = x.fillStyle = "#f6faf4"; x.lineWidth = m(.17);
    const rect = (a, b, w, h) => { const q = L(a, b); x.strokeRect(q[0], q[1], m(w), m(h)); }, arco = (a, b, r, i, f) => { x.beginPath(); x.arc(...L(a, b), m(r), i, f); x.stroke(); }, pto = (a, b) => { x.beginPath(); x.arc(...L(a, b), m(.22), 0, 7); x.fill(); };
    rect(-34, -52.5, 68, 105); x.beginPath(); x.moveTo(...L(-34, 0)); x.lineTo(...L(34, 0)); x.stroke(); arco(0, 0, 9.15, 0, 7); pto(0, 0);
    const an = Math.asin(5.5 / 9.15);
    [-1, 1].forEach(s => { rect(-20.16, s < 0 ? -52.5 : 36, 40.32, 16.5); rect(-9.16, s < 0 ? -52.5 : 47, 18.32, 5.5); pto(0, s * 41.5); s < 0 ? arco(0, -41.5, 9.15, an, Math.PI - an) : arco(0, 41.5, 9.15, Math.PI + an, -an); [-34, 34].forEach(X => { const i = s < 0 ? (X < 0 ? 0 : Math.PI / 2) : (X < 0 ? -Math.PI / 2 : Math.PI); arco(X, s * 52.5, 1, i, i + Math.PI / 2); }); });
    const P = new Malla(), pa = 2; for (let X = -37; X < 37; X += pa) for (let Z = -55.5; Z < 55.4; Z += 111 / 54){ const u = (X + 37) / 74, v = 1 - (Z + 55.5) / 111, u1 = u + pa / 74, v1 = v - 1 / 54, z1 = Z + 111 / 54; P.cara([X, 0, z1], [X + pa, 0, z1], [X + pa, 0, Z], [X, 0, Z], [1.03, 1.03, 1.03], {sec: CAMPO, foco: .98, uv: [[u, v1], [u1, v1], [u1, v], [u, v]]}); }
    P.malla(matSolido({map: textura(k)}));
    // redes
    const [r, ry] = lienzo2(128, 128); ry.strokeStyle = "rgba(255,255,255,.95)"; ry.lineWidth = 7; ry.strokeRect(0, 0, 128, 128); const tr = textura(r, {wrapS: T.RepeatWrapping, wrapT: T.RepeatWrapping}), Q = new Malla();
    [-1, 1].forEach(s => { const z = s * 52.5, z1 = s * 54.6, o = (w, h) => ({sec: CAMPO, foco: .8, uv: [[0, 0], [w * 6, 0], [w * 6, h * 6], [0, h * 6]]}), b = [.95, .95, .95];
      Q.cara([-3.66, 0, z1], [3.66, 0, z1], [3.66, 2.3, z1], [-3.66, 2.3, z1], b, o(7.3, 2.3)); Q.cara([-3.66, 2.3, z1], [3.66, 2.3, z1], [3.66, 2.44, z], [-3.66, 2.44, z], b, o(7.3, 2.1)); [-3.66, 3.66].forEach(X => Q.cara([X, 0, z], [X, 0, z1], [X, 2.3, z1], [X, 2.44, z], b, o(2.1, 2.4))); });
    const mr = matSolido({map: tr, corte: true}); mr.depthWrite = false; Q.malla(mr).renderOrder = 4; }

  /* La gente: un hincha por lugar, en una sola tanda */
  const G = [], poner = (x, y, z, sec, ao, foco) => G.push([x, y, z, sec, ao, foco]);
  for (let f = 0; f < 11; f++) for (let z = -PZ + .4; z < PZ - .3; z += .56) if (Math.abs(((z + PZ) % 14.75) - 7.4) > .6) poner(PX + (f + .5) * .75, 1.2 + f * .44, z + (rnd() - .5) * .14, PLATEAS, 1, .78);
  pisosP.forEach(y => [47.2, 48.1].forEach(x => { for (let z = -PZ + .6; z < PZ - .4; z += .95) if (rnd() < .86) poner(x, y, z + (rnd() - .5) * .3, PALCOS, .9, .62); }));
  { const lugares = [], filas = [];
    BANDEJAS.forEach((b, k) => { for (let f = 0; f < b.filas; f++){ const d = b.d + .3 + (f + .55) * b.fondo, ac = [0]; let a = punto(0, d); for (let i = 1; i <= N; i++){ const q = punto(i / N, d); ac.push(ac[i - 1] + Math.hypot(q.x - a.x, q.z - a.z)); a = q; } filas.push({b, k, f, d, ac}); } });
    const libre = (F, u) => { const m = F.ac[N]; for (const p of pasillos) if (Math.abs(p - u) * m < .55) return false; if (F.f > 7 && F.f < 14) for (const p of F.b.bocas) if (Math.abs(p - u) * m < 1.35) return false; return true; };
    let largo = 0; filas.forEach(F => { for (let i = 0; i < 1200; i++) if (libre(F, (i + .5) / 1200)) largo += F.ac[N] / 1200; });
    const faltan = GENTE - G.length, sep = largo / (faltan * 1.012);
    filas.forEach(F => { let i = 0; const tope = BANDEJAS[F.k + 1]; for (let s = .3 + rnd() * .3; s < F.ac[N] - .25; s += sep){ while (i < N - 1 && F.ac[i + 1] < s) i++; const u = (i + (s - F.ac[i]) / (F.ac[i + 1] - F.ac[i])) / N; if (!libre(F, u)) continue; const p = punto(u, F.d + (rnd() - .5) * .22), ao = tope ? 1 - .5 * paso(tope.d - 2, tope.d + 4, F.d) : 1; lugares.push([p.x, F.b.y + F.f * F.b.sube, p.z, lado(p.nz) * 3 + F.k + 1, ao, .80 - .10 * F.k]); } });
    for (let i = lugares.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [lugares[i], lugares[j]] = [lugares[j], lugares[i]]; }
    G.push(...lugares.slice(0, faltan)); for (let i = G.length - 1; i > 0; i--){ const j = Math.floor(rnd() * (i + 1)); [G[i], G[j]] = [G[j], G[i]]; } }
  const figuras = () => { // máscara: rojo camiseta, verde franja, azul piel, negro el resto
    const [k, x] = lienzo2(512, 256); x.lineCap = "round"; x.lineJoin = "round";
    const hincha = (cx, cy, bi, bd, extra) => { x.save(); x.translate(cx * 64, cy * 128); x.beginPath(); x.rect(0, 0, 64, 128); x.clip();
      const brazo = (s, [a, b]) => { const h = [32 + s * 11, 52], q = [h[0] + s * Math.sin(a) * 15, h[1] + Math.cos(a) * 15], m = [q[0] + s * Math.sin(b) * 14, q[1] + Math.cos(b) * 14]; x.lineWidth = 6.5; x.strokeStyle = "#00f"; x.beginPath(); x.moveTo(...h); x.lineTo(...q); x.lineTo(...m); x.stroke(); x.lineWidth = 9; x.strokeStyle = "#f00"; x.beginPath(); x.moveTo(...h); x.lineTo(h[0] + (q[0] - h[0]) * .7, h[1] + (q[1] - h[1]) * .7); x.stroke(); return m; };
      x.fillStyle = "#000"; x.fillRect(22, 76, 9, 50); x.fillRect(33, 76, 9, 50); x.fillStyle = "#f00"; x.beginPath(); x.roundRect ? x.roundRect(19, 45, 26, 37, 6) : x.rect(19, 45, 26, 37); x.fill(); x.fillStyle = "#0f0"; x.fillRect(19, 57, 26, 10);
      x.fillStyle = "#00f"; x.fillRect(28, 38, 8, 9); x.beginPath(); x.ellipse(32, 32, 7.5, 9, 0, 0, 7); x.fill(); x.fillStyle = "#000"; x.beginPath(); x.ellipse(32, 27.5, 8.2, 6.5, 0, Math.PI, 7); x.fill();
      const i = brazo(-1, bi), d = brazo(1, bd); if (extra){ x.lineWidth = 7; x.strokeStyle = "#0f0"; x.beginPath(); x.moveTo(...i); x.quadraticCurveTo(32, i[1] + 5, ...d); x.stroke(); } x.restore(); };
    const ab = [.15, .1], cad = [.5, -1.2], ar = [2.7, 3], v = [2.4, 2.8], me = [1.9, 2.9];
    [[ab, ab], [cad, cad], [ab, cad], [[.3, 2.2], [.3, 2.2]], [cad, me], [ab, ab], [[.4, -.5], ab], [me, cad]].forEach((p, i) => hincha(i, 0, ...p));
    [[ar, ar], [v, v], [me, ar], [ar, [.4, .2]], [v, v, 1], [ar, v], [me, me, 1], [ar, ar]].forEach((p, i) => hincha(i, 1, ...p));
    return textura(k, {flipY: false}); };
  const gente = new T.InstancedBufferGeometry(); gente.setAttribute("position", new T.BufferAttribute(new Float32Array([-.5, 0, 0, .5, 0, 0, .5, 1, 0, -.5, 1, 0]), 3)); gente.setIndex([0, 1, 2, 0, 2, 3]);
  { const a = new Float32Array(G.length * 3), b = new Float32Array(G.length * 4), s = new Float32Array(G.length * 2);
    G.forEach((g, i) => { a.set([g[0], g[1], g[2]], i * 3); b.set([sol(g[0], g[1] + 1, g[2]) * g[4], g[5] * g[4], g[3], g[4]], i * 4); s.set([rnd(), rnd()], i * 2); });
    gente.setAttribute("lugar", new T.InstancedBufferAttribute(a, 3)); gente.setAttribute("extra", new T.InstancedBufferAttribute(b, 4)); gente.setAttribute("suerte", new T.InstancedBufferAttribute(s, 2)); gente.instanceCount = G.length; }
  const matGente = new T.ShaderMaterial({uniforms: {...U, map: {value: figuras()}}, alphaToCoverage: true, blending: 5, blendEquation: 100, blendSrc: 201, blendDst: 200, blendSrcAlpha: 200, blendDstAlpha: 201, // mezcla propia: el color se reemplaza y la opacidad del lienzo queda en 1
    vertexShader: `attribute vec3 lugar; attribute vec4 extra; attribute vec2 suerte; varying vec2 vU; varying vec3 vCam, vFra, vPiel, vRopa; varying float vD, vNuca; ${LUZ}
      uniform float uT, uSalto; uniform vec3 uCam;
      void main(){
        float r = suerte.x, q = suerte.y, mancha = sin(lugar.x * .21 + lugar.y * .5) * sin(lugar.z * .17 - lugar.y * .3) + .5 * sin(lugar.z * .4 + lugar.x * .33); // la gente se junta en manchones azules y de oro
        float k = clamp(r + mancha * .20, 0., 1.);
        vec3 azul = vec3(.02,.21,.66), oro = vec3(1.,.77,.10), cam = azul, fra = oro;
        if (k > .56){ cam = oro; fra = k > .72 ? vec3(.02,.21,.66) : oro * .97; } if (r > .93){ cam = vec3(.93,.94,.97); fra = cam; } if (r > .965){ cam = vec3(.10,.13,.24); fra = cam; }
        float t = fract(q * 7.31); vec3 piel = mix(vec3(.93,.72,.56), vec3(.58,.38,.27), t * t);
        float luz = .86 + .28 * fract(r * 13.7); vec4 x = vec4(extra.x, extra.y, extra.z, 0.);
        vCam = iluminar(cam * luz, .75 * extra.w, .72, x); vFra = iluminar(fra * luz, .75 * extra.w, .72, x); vPiel = iluminar(piel, .7 * extra.w, .72, x); vRopa = iluminar(vec3(.09,.10,.16), .6, .6, x);
        float fila = step(fract(r * 3.7 + q), uSalto * 1.25 + .06), pose = floor(q * 8.);
        vU = vec2((pose + position.x + .5) / 8., (fila + 1. - position.y) / 2.);
        vec3 p = lugar; float ola = (lugar.x + lugar.z * .6) * .05, baile = abs(sin(uT * 6.9 + ola + q * .9));
        p.y += uSalto * baile * (.38 + .3 * r) * step(.12, r) * (extra.z > 10.5 ? .35 : 1.);
        vec3 ver = uCam - p; vNuca = step(dot(normalize(vec2(-4. - p.x, -p.z)), normalize(ver.xz)), -.15); float dist = length(ver); ver.y *= .55; vec3 z = normalize(ver), h = normalize(cross(vec3(0.,1.,0.), z)), a = normalize(mix(vec3(0.,1.,0.), cross(z, h), .8));
        float tam = (.93 + .16 * fract(r * 5.3)) * smoothstep(1.5, 2.1, dist);
        p += h * position.x * 1.06 * tam + a * position.y * 2.12 * tam;
        vFra = mix(vFra, vCam, smoothstep(50., 150., dist)); // de lejos, azul y oro mezclados darían verde
        vec4 m = modelViewMatrix * vec4(p, 1.); vD = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vU; varying vec3 vCam, vFra, vPiel, vRopa; varying float vD, vNuca; ${LUZ}
      void main(){ vec4 t = texture2D(map, vU); float a = clamp((t.a - .5) / max(fwidth(t.a), .05) + .5 + .12, 0., 1.); if (a < .3) discard;
        vec3 q = t.rgb; vec2 l = vec2(fract(vU.x * 8.) * 64., fract(vU.y * 2.) * 128.); q.b *= 1. - vNuca * step(abs(l.x - 32.), 9.) * step(20., l.y) * step(l.y, 39.); float resto = clamp(1. - q.r - q.g - q.b, 0., 1.);
        gl_FragColor = vec4(niebla(vCam * q.r + vFra * q.g + vPiel * q.b + mix(vRopa, vCam * .82, .8 * smoothstep(45., 190., vD)) * resto, vD), a); }`});
  const mg = new T.Mesh(gente, matGente); mg.frustumCulled = false; esc3.add(mg);

  /* Trapos en las barandas, tiras largas en las populares y banderas */
  { const textos = ["BOCA", "LA BOCA", "DALE BOCA", "AZUL Y ORO", "XENEIZES", "CASA AMARILLA", "JUGADOR Nº 12", "BOCA"], [k, x] = lienzo2(1024, 1024);
    textos.forEach((t, i) => { const y = i * 128, o = i % 3 === 1; x.fillStyle = o ? "#ffc423" : i % 3 ? "#f4f6fb" : "#07348f"; x.fillRect(0, y, 1024, 128); x.fillStyle = o ? "#07348f" : "#ffc423"; if (!o){ x.fillRect(0, y, 1024, 15); x.fillRect(0, y + 113, 1024, 15); } x.fillStyle = i % 3 ? "#07348f" : "#ffc423"; x.font = '900 96px "Archivo", "Arial Black", sans-serif'; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(t, 512, y + 68, 940); });
    const Q = new Malla(); let n = 0;
    BANDEJAS.forEach((b, j) => { for (let u = .03 + j * .02; u < .97; u += 17 / c.L + rnd() * .035){ const w = (j ? 9 : 7.5) / c.L, y1 = b.y + .9, y0 = y1 - (j ? 1.75 : 1.6), q = n++ % 8, s = lado(punto(u, 0).nz) * 3 + j + 1; for (let i = 0; i < 6; i++){ const a = u + w * i / 6, e = u + w * (i + 1) / 6, V0 = 1 - (q + 1) / 8 + .001, V1 = 1 - q / 8 - .001, f = i / 6, g = (i + 1) / 6; // el camino va de norte a sur por el oeste: visto de adentro, u crece hacia la izquierda
        const p = (U1, y) => { const z = punto(U1, b.d - .12); return [z.x, y, z.z]; }; Q.cara(p(a, y0), p(e, y0), p(e, y1), p(a, y1), [1, 1, 1], {sec: s, uv: [[1 - f, V0], [1 - g, V0], [1 - g, V1], [1 - f, V1]]}); } } });
    Q.malla(matSolido({map: textura(k)}));
    const Z = new Malla();
    [[1, .045, .30], [1, .70, .955], [2, .06, .28], [2, .72, .94]].forEach(([j, a, z]) => { const b = BANDEJAS[j]; for (let u = a; u < z; u += 9.2 / c.L){ const w = .62 / c.L; if (pasillos.some(p => Math.abs(p - u - w) * c.L < 1.2)) continue; for (let f = 1; f < b.filas - 1; f += 2){ const d = b.d + .3 + f * b.fondo, y = b.y + f * b.sube + 2.05 + .1 * Math.sin(f * 1.7 + u * 90), y1 = y + 2 * b.sube, s = lado(punto(u, 0).nz) * 3 + j + 1; [[0, 1, AZUL], [1, 2, ORO], [2, 3, AZUL]].forEach(([p, q, col]) => Z.cara(V(u + w * q * .8, d, y), V(u + w * p * .8, d, y), V(u + w * p * .8, d + 2 * b.fondo, y1), V(u + w * q * .8, d + 2 * b.fondo, y1), col, {sec: s, foco: .85})); } } });
    Z.malla(matSolido());
    const F = new Malla(); // banderas al viento, con palo
    for (let i = 0; i < 40; i++){ const u = i < 16 ? .03 + rnd() * .27 : i < 30 ? .70 + rnd() * .27 : .32 + rnd() * .36, j = Math.floor(rnd() * 3), b = BANDEJAS[j], f = 3 + Math.floor(rnd() * (j < 2 ? 12 : 18)), p = punto(u, b.d + f * b.fondo), y = b.y + f * b.sube, s = lado(p.nz) * 3 + j + 1; if (j < 2 && Math.abs(u - .128) * c.L < 17) continue; const tx = p.nz, tz = -p.nx, A = 5.2, Hh = 3;
      F.caja(p.x - .04, y + 1, p.z - .04, p.x + .04, y + 7.4, p.z + .04, BLANCO, {sec: s});
      for (let q = 0; q < 6; q++) for (let r = 0; r < 3; r++){ const X = k => p.x + tx * A * k / 6, ZZ = k => p.z + tz * A * k / 6, y0 = y + 7.3 - (r + 1) * Hh / 3, y1 = y0 + Hh / 3; F.cara([X(q), y0, ZZ(q)], [X(q + 1), y0, ZZ(q + 1)], [X(q + 1), y1, ZZ(q + 1)], [X(q), y1, ZZ(q)], (i % 4 === 3 ? r !== 1 : r === 1) ? ORO : AZUL, {sec: s, foco: .9, uv: [[q / 6, 0], [(q + 1) / 6, 0], [(q + 1) / 6, 1], [q / 6, 1]]}); } }
    F.malla(matSolido({onda: true})); }

  /* Cielo */
  { const m = new T.Mesh(new T.SphereGeometry(1100, 32, 20), new T.ShaderMaterial({uniforms: U, side: T.BackSide, depthWrite: false, vertexShader: `varying vec3 vP; void main(){ vP = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p; }`,
      fragmentShader: `precision highp float; varying vec3 vP; uniform float uNoche; ${solU}
        float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }
        float r(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f); return mix(mix(h(i), h(i+vec2(1,0)), f.x), mix(h(i+vec2(0,1)), h(i+vec2(1,1)), f.x), f.y); }
        void main(){ vec3 d = normalize(vP); float y = max(d.y, 0.); vec3 s = normalize(vec3(SOL.x, .13, SOL.z)); float al = max(dot(d, s), 0.);
          vec3 t = mix(vec3(1.,.73,.42), vec3(.93,.66,.60), smoothstep(0., .14, y)); t = mix(t, vec3(.47,.56,.84), smoothstep(.08, .36, y)); t = mix(t, vec3(.10,.26,.62), smoothstep(.3, .95, y));
          t += vec3(1.,.72,.30) * (pow(al, 6.) * .32 + pow(al, 60.) * .5); t = mix(t, vec3(1.,.95,.78), smoothstep(.9988, .9993, al));
          vec2 q = d.xz / (y + .16); float n = r(q * 1.3) * .5 + r(q * vec2(2.6, 4.) + 3.) * .3 + r(q * 7. + 9.) * .2; float nu = smoothstep(.52, .82, n) * smoothstep(.02, .16, y);
          t = mix(t, mix(vec3(.98,.70,.52), vec3(1.,.86,.62), al), nu * .62);
          vec3 k = mix(vec3(.10,.15,.33), vec3(.022,.05,.15), smoothstep(0., .28, y)); k = mix(k, vec3(.008,.02,.075), smoothstep(.25, .9, y)); k = mix(k, vec3(.07,.10,.21), nu * .35);
          vec2 e = vec2(atan(d.z, d.x) * 95., asin(clamp(d.y, -1., 1.)) * 110.); float b = h(floor(e)); vec2 f = fract(e) - .5; k += vec3(.85,.9,1.) * step(.985, b) * smoothstep(.17, .0, length(f)) * (b - .985) * 66. * smoothstep(.05, .3, y) * (1. - nu);
          vec3 c = mix(t, k, uNoche); vec3 nb = mix(vec3(.90,.68,.52), vec3(.035,.065,.16), uNoche); c = mix(nb, c, smoothstep(-.02, .045, d.y)); gl_FragColor = vec4(c + (h(gl_FragCoord.xy) - .5) / 200., 1.); }`})); m.frustumCulled = false; m.renderOrder = -10; esc3.add(m); }

  /* Resplandor de los reflectores y luces de la calle */
  { const g = new T.InstancedBufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]);
    const l = focos.map(f => [...f, 0]); for (let a = -5; a <= 5; a++) for (let b = -26; b <= 26; b++) [[a * 96 + 32, b * 20], [b * 20 - 16, a * 104 + 52]].forEach(([x, z]) => { if (Math.abs(x + 15) < 78 && Math.abs(z) < 104 || rnd() < .25) return; l.push([x, 6, z, 3.2, 1]); });
    const a = new Float32Array(l.length * 4), t = new Float32Array(l.length); l.forEach((f, i) => { a.set(f.slice(0, 4), i * 4); t[i] = f[4]; }); g.setAttribute("foco", new T.InstancedBufferAttribute(a, 4)); g.setAttribute("calle", new T.InstancedBufferAttribute(t, 1)); g.instanceCount = l.length;
    const m = new T.Mesh(g, new T.ShaderMaterial({uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending, vertexShader: `attribute vec4 foco; attribute float calle; varying vec2 v; varying float vK; varying vec3 vC; uniform float uNoche, uSelK; void main(){ v = position.xy; vec4 m = modelViewMatrix * vec4(foco.xyz, 1.); m.z += foco.w * .4 * (1. - calle); m.xy += position.xy * foco.w * (.55 + .45 * uNoche); vK = mix(.22 * (1. - calle), mix(.95, .8, calle), uNoche) * (1. - .5 * uSelK) * smoothstep(3., 30., -m.z); vC = mix(vec3(.86,.93,1.), vec3(1.,.66,.28), calle); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec2 v; varying float vK; varying vec3 vC; void main(){ float r = length(v); float a = pow(max(0., 1. - r), 3.) * .8 + pow(max(0., 1. - r * 3.4), 2.) * .9 + max(0., 1. - abs(v.y) * 26.) * max(0., 1. - abs(v.x)) * .28; gl_FragColor = vec4(vC * a * vK, 1.); }`})); m.frustumCulled = false; m.renderOrder = 6; esc3.add(m); }

  /* Papelitos */
  const pap = new T.InstancedBufferGeometry(); let papel;
  { pap.setAttribute("position", new T.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3)); pap.setIndex([0, 1, 2, 0, 2, 3]); const n = 4200, a = new Float32Array(n * 4);
    for (let i = 0; i < n; i++){ const u = rnd(), d = rnd() < .8 ? -6 + rnd() * 34 : -34 * rnd(), p = punto(u, d); a.set([p.x, 18 + rnd() * 42, p.z, rnd()], i * 4); } pap.setAttribute("foco", new T.InstancedBufferAttribute(a, 4)); pap.instanceCount = n;
    papel = new T.Mesh(pap, new T.ShaderMaterial({uniforms: U, side: T.DoubleSide, transparent: true, vertexShader: `attribute vec4 foco; varying vec3 vC; uniform float uT, uFiesta, uNoche;
      void main(){ float s = foco.w, t = uT * (2.2 + 2. * fract(s * 7.)); vec3 p = foco.xyz; p.y = mod(p.y - t, 46.) + 2.; p.x += sin(t * .8 + s * 40.) * 1.4; p.z += cos(t * .7 + s * 60.) * 1.4;
        vec4 m = modelViewMatrix * vec4(p, 1.); float g = t * 3. + s * 30.; vec2 q = position.xy * vec2(1., .25 + .75 * abs(cos(g))); q = mat2(cos(s * 9.), sin(s * 9.), -sin(s * 9.), cos(s * 9.)) * q;
        m.xy += q * max(.17, -m.z * .0042) * step(s, uFiesta * 1.05) * smoothstep(1., 4., -m.z); float k = fract(s * 91.); vC = (k < .6 ? vec3(1.) : k < .8 ? vec3(1.,.78,.16) : vec3(.18,.42,.95)) * (.72 + .3 * abs(cos(g))); gl_Position = projectionMatrix * m; }`,
      fragmentShader: `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.); }`})); papel.frustumCulled = false; papel.visible = false; esc3.add(papel); }

  /* Superficie simple para saber qué se tocó */
  let toque; const secDe = [];
  { const p = [], tri = (a, b, d, s) => { p.push(...a, ...b, ...d); secDe.push(s); }, cua = (a, b, d, e, s) => { tri(a, b, d, s); tri(a, d, e, s); }, K = 84;
    BANDEJAS.forEach((b, j) => { for (let i = 0; i < K; i++){ const a = i / K, e = (i + 1) / K, s = lado(punto((a + e) / 2, 0).nz) * 3 + j + 1, bajo = j ? b.y - 1.5 : 0; cua(V(a, b.d, bajo), V(e, b.d, bajo), V(e, b.d, b.y + 1.5), V(a, b.d, b.y + 1.5), s); cua(V(a, b.d, b.y + 1.5), V(e, b.d, b.y + 1.5), V(e, b.d1, b.y1 + 1.5), V(a, b.d1, b.y1 + 1.5), s); cua(V(a, b.d1, b.y1 + 1.5), V(e, b.d1, b.y1 + 1.5), V(e, b.d1, j ? b.y1 - 9 : 0), V(a, b.d1, j ? b.y1 - 9 : 0), s); } });
    cua([PX, 0, -PZ], [PX, 0, PZ], [PX, 2.6, PZ], [PX, 2.6, -PZ], PLATEAS); cua([PX, 2.6, -PZ], [PX, 2.6, PZ], [46.8, 7.4, PZ], [46.8, 7.4, -PZ], PLATEAS);
    [[46.6, 6.4], [55.6, 0]].forEach(([x, y]) => cua([x, y, -61], [x, y, 61], [x, 23.6, 61], [x, 23.6, -61], PALCOS)); cua([46, 23.6, -61], [46, 23.6, 61], [55.6, 23.6, 61], [55.6, 23.6, -61], PALCOS);
    cua([-40, 0, -58], [40, 0, -58], [40, 0, 58], [-40, 0, 58], CAMPO);
    const g = new T.BufferGeometry(); g.setAttribute("position", new T.BufferAttribute(new Float32Array(p), 3)); toque = new T.Mesh(g, new T.MeshBasicMaterial({side: T.DoubleSide})); }
  const rayo = new T.Raycaster();

  /* ---------- Cámara ---------- */
  const V3 = (x, y, z) => new T.Vector3(x, y, z), grados = Math.PI / 180; let ancho = 1, alto = 1, vista = "aire", orbita = true;
  const orb = {az: 0, el: .7, dist: 240, c: V3(-13, 6, 2)}, mira = {p: V3(0, 2, 0), yaw: 0, pit: 0, fov: 60}; let fov = 45;
  const parado = () => ancho < alto * 1.05;
  function destino(n){ // {orbita, p, yaw, pit, fov, az, el, dist}
    const v = parado(), dirA = (p, x, y, z) => ({yaw: Math.atan2(-(x - p.x), -(z - p.z)), pit: Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z))});
    if (n === "popular"){ const q = punto(.128, BANDEJAS[1].d + 8.2), p = V3(q.x, BANDEJAS[1].y + 12 * BANDEJAS[1].sube + 2.25, q.z); return {p, ...dirA(p, -4, 4, 6), fov: v ? 74 : 62}; }
    if (n === "palco"){ const p = V3(47.7, 17.55, v ? 12.3 : 2.46); return {p, ...dirA(p, -40, v ? 17 : 14, -8), fov: v ? 80 : 66}; }
    if (n === "cancha"){ const p = V3(3, 1.75, 2); return {p, ...dirA(p, -30, 13.5, -22), fov: v ? 80 : 66}; }
    return v ? {orbita: 1, az: 27 * grados, el: 41 * grados, dist: 276, fov: 46} : {orbita: 1, az: 64 * grados, el: 33 * grados, dist: Math.max(222, 222 * 1.75 * alto / ancho), fov: 40};
  }
  const posOrb = o => V3(orb.c.x + Math.sin(o.az) * Math.cos(o.el) * o.dist, orb.c.y + Math.sin(o.el) * o.dist, orb.c.z + Math.cos(o.az) * Math.cos(o.el) * o.dist);
  const giro = (yaw, pit) => { const q = new T.Quaternion(), a = new T.Quaternion(); q.setFromAxisAngle(V3(0, 1, 0), yaw); a.setFromAxisAngle(V3(1, 0, 0), pit); return q.multiply(a); };
  const miraOrb = (p) => { const d = orb.c.clone().sub(p); return giro(Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))); };
  const estado = d => d.orbita ? {p: posOrb(d), q: miraOrb(posOrb(d)), fov: d.fov} : {p: d.p.clone(), q: giro(d.yaw, d.pit), fov: d.fov};
  const ahora_ = () => ({p: cam.position.clone(), q: cam.quaternion.clone(), fov});
  let vuelo = null;
  const fijar = d => { orbita = !!d.orbita; fov = d.fov; if (orbita) Object.assign(orb, {az: d.az, el: d.el, dist: d.dist}); else { mira.p.copy(d.p); mira.yaw = d.yaw; mira.pit = d.pit; } };
  function volar(d, seg){
    const A = ahora_(), B = estado(d); if (Boca.quieto() || !seg){ fijar(d); vuelo = null; return pedir(); }
    const alza = A.p.distanceTo(B.p) > 30 ? Math.max(A.p.y, B.p.y, 58) : (A.p.y + B.p.y) / 2, medio = V3((A.p.x + B.p.x) / 4 - 4, alza, (A.p.z + B.p.z) / 4); if (A.p.distanceTo(B.p) <= 30) medio.copy(A.p).lerp(B.p, .5);
    vuelo = {A, B, medio, d, t: 0, seg, largo: A.p.distanceTo(B.p) > 30}; inercia[0] = inercia[1] = 0; pedir();
  }
  function ver(n, seg = 1.9){ vista = n; volar(destino(n), seg); }
  // al tocar un sector de la lista: se lo mira desde arriba del campo
  function enfocar(s){ let x, y, z; if (s === CAMPO) return ver("aire"); if (s === PLATEAS || s === PALCOS){ x = 48; y = 11; z = 0; } else { const l = Math.floor((s - 1) / 3), b = BANDEJAS[(s - 1) % 3], p = punto([.14, .5, .86][l], b.d + 6); x = p.x; y = b.y + 6; z = p.z; }
    const v = parado(), k = v ? .95 : .55, p = s >= PLATEAS ? V3(-30, 30, 0) : V3(x > 0 ? 6 : 6 - x * .2, y + 13, Math.abs(z) > 20 ? -z * k * .45 : 0); vista = ""; volar({p, yaw: Math.atan2(-(x - p.x), -(z - p.z)), pit: Math.atan2(y - p.y, Math.hypot(x - p.x, z - p.z)), fov: v ? 66 : 52}, 1.5); }

  /* ---------- Dibujar solo cuando hace falta ---------- */
  let cuadro = 0, antes = 0, visible = true, muerto = false, noche = 0, nocheA = 0, selA = -1, latido = 0, ratio = Math.min(2, window.devicePixelRatio || 1), malos = 0, buenos = 0; const inercia = [0, 0], dedos = new Map();
  const pedir = () => { if (!cuadro && visible && !muerto) cuadro = requestAnimationFrame(pintar); };
  function pintar(ms){
    cuadro = 0; let dt = antes ? Math.min(.05, (ms - antes) / 1000) : 1 / 60; const real = antes ? ms - antes : 16; let sigue = false;
    if (vuelo){ vuelo.t = Math.min(1, vuelo.t + dt / vuelo.seg); const x = vuelo.t, e = x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, i = 1 - e; cam.position.set(0, 0, 0).addScaledVector(vuelo.A.p, i * i).addScaledVector(vuelo.medio, 2 * i * e).addScaledVector(vuelo.B.p, e * e); cam.quaternion.slerpQuaternions(vuelo.A.q, vuelo.B.q, e); if (vuelo.largo && cam.position.y > 14) cam.quaternion.slerp(miraOrb(cam.position), Math.sin(Math.PI * e) * .92); fov = vuelo.A.fov + (vuelo.B.fov - vuelo.A.fov) * e; if (x >= 1){ fijar(vuelo.d); vuelo = null; } sigue = true; }
    if (!vuelo){
      if (!dedos.size && (Math.abs(inercia[0]) > .0004 || Math.abs(inercia[1]) > .0004)){ girar(inercia[0], inercia[1]); const f = Math.pow(.93, dt * 60); inercia[0] *= f; inercia[1] *= f; sigue = true; }
      if (orbita){ cam.position.copy(posOrb(orb)); cam.quaternion.copy(miraOrb(cam.position)); } else { cam.position.copy(mira.p); cam.quaternion.copy(giro(mira.yaw, mira.pit)); }
    }
    if (noche !== nocheA){ noche += Math.sign(nocheA - noche) * Math.min(Math.abs(nocheA - noche), Boca.quieto() ? 1 : dt * 1.4); sigue = true; } U.uNoche.value = noche * noche * (3 - 2 * noche);
    { const m = selA >= 0 ? 1 : 0, k = U.uSelK.value; if (k !== m){ U.uSelK.value = k + Math.sign(m - k) * Math.min(Math.abs(m - k), Boca.quieto() ? 1 : dt * 5); sigue = true; } if (selA >= 0) U.uSel.value = selA; }
    if (latido > 0){ latido -= dt; const s = Math.max(0, Math.min(1, (LATE - latido) / .9, latido / 1.6)); if (Boca.quieto()){ U.uSalto.value = 0; } else { U.uT.value += dt; U.uSalto.value = s; U.uFiesta.value = s; if (!orbita && !vuelo) cam.position.y += s * .045 * Math.sin(U.uT.value * 13.8); } papel.visible = U.uFiesta.value > .01; if (latido <= 0){ U.uSalto.value = U.uFiesta.value = 0; papel.visible = false; alCambiar("quieta"); } sigue = true; }
    U.uCam.value.copy(cam.position); cam.fov = fov; cam.updateProjectionMatrix(); R.render(esc3, cam);
    // si el teléfono no llega, primero baja la definición y recién al final la cantidad de gente
    if (sigue && !api.fija && real < 400){ if (real > 25) malos++; else buenos++; if (malos + buenos > 45){ if (malos > 28){ if (ratio > 1.25){ ratio = Math.max(1.25, ratio - .35); medir(true); } else if (gente.instanceCount > 30000) { gente.instanceCount = Math.round(gente.instanceCount * .7); alCambiar("menos"); } } malos = buenos = 0; } }
    antes = sigue ? ms : 0; if (sigue || dedos.size) pedir();
  }
  const LATE = 11;
  function medir(fuerza){ const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h || (!fuerza && w === ancho && h === alto)) return; const era = parado(), primera = ancho === 1; ancho = w; alto = h; R.setPixelRatio(ratio); R.setSize(w, h, false); cam.aspect = w / h; if (!primera && era !== parado() && vista) fijar(destino(vista)); pedir(); }
  const mirador = new ResizeObserver(() => medir()); mirador.observe(caja);
  const ojo = new IntersectionObserver(e => { visible = e[0].isIntersecting && !dormida; if (visible) pedir(); else { cancelAnimationFrame(cuadro); cuadro = 0; antes = 0; } }); ojo.observe(caja); let dormida = false;

  /* ---------- Dedos, mouse y teclado ---------- */
  function girar(dx, dy){ if (orbita){ orb.az -= dx; orb.el = Math.max(.14, Math.min(1.5, orb.el + dy)); } else { mira.yaw += dx * fov / 62; mira.pit = Math.max(-1.1, Math.min(1.15, mira.pit + dy * fov / 62)); } }
  function acercar(k){ if (vuelo) return; if (orbita) orb.dist = Math.max(105, Math.min(400, orb.dist / k)); else fov = Math.max(24, Math.min(92, fov / k)); pedir(); }
  let movido = 0, pellizco = 0, ultimo = 0, tomado = false;
  const sep = () => { const [a, b] = [...dedos.values()]; return Math.hypot(a.x - b.x, a.y - b.y); };
  lienzo.addEventListener("pointerdown", e => { if (e.button) return; try { lienzo.setPointerCapture(e.pointerId); } catch(_){} dedos.set(e.pointerId, {x: e.clientX, y: e.clientY}); if (dedos.size === 1){ movido = 0; inercia[0] = inercia[1] = 0; } if (dedos.size === 2){ pellizco = sep(); movido = 99; } tomado = true; pedir(); });
  lienzo.addEventListener("pointermove", e => { const d = dedos.get(e.pointerId); if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; movido += Math.abs(dx) + Math.abs(dy); if (vuelo || movido < 7) return;
    if (dedos.size === 1){ const k = 2.6 / Math.min(ancho, alto * 1.4); girar(dx * k, dy * k); const t = e.timeStamp - ultimo; if (t < 60){ inercia[0] = inercia[0] * .4 + dx * k * .6; inercia[1] = inercia[1] * .4 + dy * k * .6; } ultimo = e.timeStamp; } else if (dedos.size === 2){ const s = sep(); if (pellizco) acercar(s / pellizco); pellizco = s; } pedir(); });
  const suelta = e => { if (!dedos.delete(e.pointerId)) return; pellizco = 0; if (dedos.size) return; if (e.timeStamp - ultimo > 70 || Boca.quieto()) inercia[0] = inercia[1] = 0; if (movido < 7 && e.type === "pointerup" && !vuelo) tocar(e.clientX, e.clientY); pedir(); };
  ["pointerup", "pointercancel"].forEach(t => lienzo.addEventListener(t, suelta)); lienzo.addEventListener("pointerleave", () => { if (!dedos.size) tomado = false; });
  lienzo.addEventListener("wheel", e => { if (!(e.ctrlKey || e.metaKey || tomado)) return; e.preventDefault(); acercar(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))); }, {passive: false});
  // Con el teléfono acostado el dibujo ocupa casi todo: un dedo hacia arriba o abajo mueve la página (touch-action:pan-y en el css)
  const acostado = matchMedia("(orientation:landscape) and (max-height:500px)");
  ["gesturestart", "touchmove"].forEach(t => lienzo.addEventListener(t, e => { if (t === "touchmove" && e.touches.length === 1 && acostado.matches) return; e.preventDefault(); }, {passive: false}));
  lienzo.addEventListener("keydown", e => { const k = {ArrowLeft: [.12, 0], ArrowRight: [-.12, 0], ArrowUp: [0, .08], ArrowDown: [0, -.08]}[e.key]; if (k){ e.preventDefault(); girar(k[0], k[1]); pedir(); } else if (e.key === "+" || e.key === "=") acercar(1.15); else if (e.key === "-") acercar(1 / 1.15); });
  function tocar(px, py){ const r = lienzo.getBoundingClientRect(); cam.updateMatrixWorld(); rayo.setFromCamera(new T.Vector2((px - r.left) / r.width * 2 - 1, 1 - (py - r.top) / r.height * 2), cam); const h = rayo.intersectObject(toque, false).find(q => q.distance > 3.5); alTocar(h ? secDe[h.faceIndex] : 0); }

  const api = {ver, enfocar, acercar, elegir(s){ selA = s || -1; pedir(); }, noche(v, ya){ nocheA = v ? 1 : 0; if (ya) noche = nocheA; pedir(); }, latir(){ latido = LATE; pedir(); }, frenar(){ latido = Math.min(latido, 1.6); pedir(); }, dormir(v){ dormida = v; if (v){ visible = false; latido = 0; U.uSalto.value = U.uFiesta.value = 0; papel.visible = false; cancelAnimationFrame(cuadro); cuadro = 0; antes = 0; dedos.clear(); } else { visible = true; medir(); pedir(); } }, fija: false, info: () => ({llamadas: R.info.render.calls, triangulos: R.info.render.triangles, gente: gente.instanceCount, ratio, cuadros: R.info.render.frame, dist: orb.dist, fov, az: orb.az}), gente: () => gente.instanceCount, foto(w, h, o){ ancho = w; alto = h; R.setPixelRatio(1); R.setSize(w, h, false); cam.aspect = w / h; const d = {...destino("aire"), ...o}; fijar(d); vuelo = null; cam.position.copy(posOrb(orb)); cam.quaternion.copy(miraOrb(cam.position)); cam.fov = d.fov; cam.updateProjectionMatrix(); U.uCam.value.copy(cam.position); U.uNoche.value = o.noche || 0; R.render(esc3, cam); return lienzo.toDataURL("image/png"); }};
  lienzo.addEventListener("webglcontextrestored", () => pedir());
  medir(); const d0 = destino("aire"); fijar(Boca.quieto() ? d0 : {...d0, az: d0.az - .75, el: d0.el + .28, dist: d0.dist * 1.25}); cam.position.copy(posOrb(orb)); cam.quaternion.copy(miraOrb(cam.position));
  if (!Boca.quieto()) vuelo = {A: ahora_(), B: estado(d0), medio: posOrb({az: d0.az - .36, el: d0.el + .15, dist: d0.dist * 1.14}), d: d0, t: 0, seg: 2.2};
  return api;
}

/* ====================================================================== La pantalla */
let el, M = null, S = null, sel = 0, esNoche = false, aca = false;
const q = s => el.querySelector(s);

function elegir(s, volar){
  sel = s && S[s] ? s : 0; const p = q(".bom-ficha");
  if (sel){ p.innerHTML = `<div><h2 class="t3">${esc(S[sel].n)}</h2><p>${esc(S[sel].t)}</p></div><button type="button" class="boton-icono" aria-label="Cerrar">${icono("cerrar")}</button>`; p.hidden = false; } else p.hidden = true;
  q(".bom-pista").hidden = true;
  el.querySelectorAll(".bom-s").forEach(x => x.classList.toggle("si", +x.dataset.sector === sel));
  if (M){ M.elegir(sel); if (volar && sel){ M.enfocar(sel); marcar(sel === CAMPO ? "aire" : ""); } }
}
const marcar = v => el.querySelectorAll(".bom-vistas .chip").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.v === v)));
function ponerNoche(v, ya){ esNoche = v; const b = q(".bom-hora"); b.innerHTML = `${icono(v ? "sol" : "luna", "chico")}${v ? "De tarde" : "De noche"}`; if (M) M.noche(v, ya); }
function botonLate(v){ const b = q(".bom-late"); b.setAttribute("aria-pressed", String(v)); b.textContent = v ? "Parar" : "Que lata"; }

function pagina(H){
  const B = H.bombonera, o = B.obra, cap = B.capacidad, fj = s => larga(s);
  const pasos = [
    [anioDe(o.piedra_fundamental), "La piedra fundamental", `Se pone el ${fj(o.piedra_fundamental)}. La obra arranca el ${fj(o.inicio)}, a cargo de ${o.constructora}.`, 0],
    [anioDe(o.inauguracion), "Se inaugura", `El ${fj(o.inauguracion)}, con un 2 a 0 a San Lorenzo.`, CAMPO],
    [anioDe(o.segunda_bandeja_norte), "La segunda bandeja norte", "Faltaba el día del estreno. Hoy se llama Natalio Pescia.", 2],
    [anioDe(o.tercera_bandeja), "La tercera bandeja y las luces", "Se había empezado en 1951. También se estrena la iluminación artificial.", 6],
    [anioDe(o.lado_este_renovado), "Los palcos de ahora", "Se hace de nuevo el lado recto, con plateas y palcos. Rómulo Macció y Pérez Celis pintan los murales de afuera.", PALCOS]];
  const aut = B.autores.map(a => `${a.nombre} (${a.rol})`), otras = cap.versiones.filter(v => v.valor !== cap.mostrar);
  return `<div class="cont dos bom-datos">
    <section class="seccion"><h2>Entran ${Boca.numero(cap.mostrar)} personas</h2><p class="bajada bom-cuantos">Es el máximo que anunció el club en 2022. En el dibujo están todos: ${Boca.numero(GENTE)} hinchas, uno por lugar.</p>
      <div>
        <details class="desplegable"><summary>Por qué late</summary><p>${esc(B.por_que_late.texto)}</p></details>
        <details class="desplegable"><summary>Por qué tiene forma de D</summary><p>El terreno era muy chico. Tres lados se resolvieron con bandejas curvas que se pisan en parte, y el cuarto quedó recto y más bajo.</p></details>
        <details class="desplegable"><summary>Quiénes la hicieron</summary><p>${esc(aut.slice(0, -1).join(", ") + " y " + aut[aut.length - 1])}. El apodo se le atribuye a Sulčič, por el parecido con una caja de bombones.</p></details>
        <details class="desplegable"><summary>Otras cuentas de la capacidad</summary><ul class="pares">${otras.map(v => `<li><b>${Boca.numero(v.valor)}</b><span>${esc(v.detalle)}.</span></li>`).join("")}</ul></details>
        <details class="desplegable"><summary>Dónde queda</summary><p>${esc(B.direccion)}. La rodean ${esc(B.calles_linderas.texto)}. <a href="#club/cancha">Cómo ir a la cancha</a></p></details>
      </div></section>
    <section class="seccion"><h2>Se hizo por partes</h2><ol class="pares bom-pasos">${pasos.map(p => `<li><b>${p[0]}</b><div><h3 class="t4">${esc(p[1])}</h3><p>${esc(p[2])}</p>${p[3] ? `<button type="button" class="bom-ir" data-sector="${p[3]}">Ver en el dibujo</button>` : ""}</div></li>`).join("")}</ol></section>
    <section class="seccion todo"><p class="fuente">El 3D es un dibujo ilustrativo: la forma, los lados, las bandejas y las medidas del campo salen de las fuentes; las alturas, la inclinación y los colores van a ojo. Que el lado recto sea el este es una deducción.</p>
      ${Boca.fuente([B.forma.fuente, B.forma.otras_fuentes[0], cap.versiones[0].otras_fuentes[0]])}</section></div>`;
}

async function montar(caja){
  el = caja; esNoche = Boca.tema() === "oscuro";
  el.innerHTML = `<section class="azul noche bom-escena"><div class="bom-tapa" aria-hidden="true"></div><canvas class="bom-lienzo" tabindex="0" role="img" aria-label="La Bombonera en 3D. Se gira con las flechas y se acerca con más y menos."></canvas>
      <header class="bom-titulo"><a class="volver" href="#club">${icono("atras", "chico")}Club</a><h1>La Bombonera</h1></header>
      <div class="bom-zoom"><button type="button" class="boton-icono" data-z="1.25" aria-label="Acercar">${icono("mas")}</button><button type="button" class="boton-icono" data-z=".8" aria-label="Alejar">${icono("menos")}</button></div>
      <p class="bom-pista" role="status">Armando la cancha…</p><div class="bom-ficha" aria-live="polite" hidden></div></section>
    <div class="azul noche bom-mandos"><div class="cont"><div class="bom-vistas" role="group" aria-label="Desde dónde mirar">${VISTAS.map(([v, t], i) => `<button type="button" class="chip" data-v="${v}" aria-pressed="${!i}">${t}</button>`).join("")}</div>
      <div class="bom-botones"><button type="button" class="boton oro bom-late" aria-pressed="false">Que lata</button><button type="button" class="boton linea bom-hora"></button></div><p class="bom-aviso">Dibujo ilustrativo. Las alturas van a ojo.</p></div></div>
    <div class="bom-abajo">${Boca.esqueleto(4)}</div>`;
  ponerNoche(esNoche);
  el.addEventListener("click", e => {
    const b = e.target.closest("button, .bom-s"); if (!b) return;
    if (b.dataset.v){ elegir(0); marcar(b.dataset.v); if (M) M.ver(b.dataset.v); }
    else if (b.dataset.z){ if (M) M.acercar(+b.dataset.z); }
    else if (b.classList.contains("bom-late")){ const v = b.getAttribute("aria-pressed") !== "true"; if (!M) return; if (v){ if (sel) elegir(0); M.latir(); if (Boca.quieto()) Boca.cartel("Tenés el movimiento reducido: la gente se queda quieta"); else botonLate(true); } else { M.frenar(); botonLate(false); } }
    else if (b.classList.contains("bom-hora")) ponerNoche(!esNoche);
    else if (b.closest(".bom-ficha")) elegir(0);
    else if (b.dataset.sector){ elegir(+b.dataset.sector, true); if (b.classList.contains("bom-ir")) scrollTo({top: 0, behavior: Boca.quieto() ? "auto" : "smooth"}); }
  });
  el.addEventListener("keydown", e => { if (e.target.closest(".bom-s") && (e.key === "Enter" || e.key === " ")){ e.preventDefault(); elegir(+e.target.closest(".bom-s").dataset.sector); } else if (e.key === "Escape" && sel) elegir(0); });
  let H; try { H = await Boca.datos("historia"); } catch(e){ q(".bom-abajo").innerHTML = `<div class="cont">${Boca.vacio("No se pudieron traer los datos de la cancha. Probá recargar.")}</div>`; }
  if (H){ S = sectores(H); q(".bom-abajo").innerHTML = pagina(H); } else S = {};
  await new Promise(r => setTimeout(r, 60)); // que se vea la pantalla antes de armar el 3D
  try {
    M = await mundo(q(".bom-lienzo"), q(".bom-escena"), s => elegir(s === sel ? 0 : s), c => { if (c === "quieta") botonLate(false); else { const t = q(".bom-cuantos"); if (t) t.textContent = `Es el máximo que anunció el club en 2022. En el dibujo hay ${Boca.numero(M.gente())} hinchas, para que ande bien en este teléfono.`; } });
    M.noche(esNoche, true); el.classList.add("bom-lista"); setTimeout(() => { const t = q(".bom-tapa"); if (t) t.remove(); }, 700); q(".bom-pista").textContent = "Girala, acercala y tocá una tribuna para saber qué es."; if (!aca) M.dormir(true);
  } catch(e){
    console.warn("Bombonera sin 3D:", e && e.message); M = null; el.classList.add("bom-sin3d");
    q(".bom-lienzo").remove(); q(".bom-zoom").remove(); q(".bom-tapa").remove(); q(".bom-vistas").remove(); q(".bom-botones").remove(); q(".bom-aviso").textContent = "Dibujo ilustrativo, visto de arriba. Este teléfono no pudo mostrar la versión en 3D."; const c = q(".bom-cuantos"); if (c) c.remove();
    if (H){ q(".bom-titulo").insertAdjacentHTML("afterend", planoSVG(S)); q(".bom-pista").textContent = "Tocá una tribuna para saber qué es."; } else q(".bom-pista").hidden = true;
  }
}
const vista = {titulo: "La Bombonera", montar, mostrar(){ aca = true; if (M) M.dormir(false); }, ocultar(){ aca = false; if (M){ M.dormir(true); botonLate(false); } }, mundo: () => M};
Boca.vista("club/bombonera", vista);
Boca.al("tema", t => { if (el && q(".bom-hora")) ponerNoche(t === "oscuro"); });
})();
