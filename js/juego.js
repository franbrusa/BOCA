// Juegos: el jugador del día, ¿Quién es?, trivia, pronósticos y mi cancha. Todo queda guardado en el teléfono.
// Otras partes pueden abrir: data-abrir="juego:trivia" · "juego:quien" · "juego:cancha" · "juego:copia"
(function(){
"use strict";
const {esc, icono} = Boca;
const mezclar = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const lista = t => String(t).split("; ").join(", ").replace(/, ([^,]*)$/, " y $1"); // "1998-2001, 2002-2003 y 2005-2010"
const sin = t => Boca.sinTilde(t).trim();
const conMouse = () => matchMedia("(hover:hover) and (pointer:fine)").matches;
const anioDe = d => +d.slice(0, 4);
const num = v => { v = Math.floor(+v); return v >= 0 && v <= 99 ? v : null; };
const guardar = (k, v) => { const ok = Boca.guardar(k, v); if (!ok) Boca.cartel("No se pudo guardar: el teléfono no tiene lugar."); else if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); return ok; };
let raiz = null;
const $ = s => raiz && raiz.querySelector(s);

/* ============================ 1. El jugador del día ============================ */
const INTENTOS = 6;
const azar = t => { let h = 2166136261; for (const c of t){ h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; return h >>> 0; };
// Un orden fijo para cada vuelta: nadie se repite hasta que pasaron todos
function turno(lista, n){
  const largo = lista.length, orden = v => lista.slice().sort((a, b) => azar(a.clave + "|" + v) - azar(b.clave + "|" + v));
  const v = Math.floor(n / largo), o = orden(v);
  if (largo > 1 && v && o[0] === orden(v - 1)[largo - 1]) o.push(o.shift());
  return o[n % largo];
}
function completar(pistas, apellido){
  const letras = apellido.replace(/\s/g, "").length;
  const extra = [["Largo", `El apellido tiene ${letras} letras`], ["Inicial", `El apellido empieza con ${apellido[0].toUpperCase()}`]];
  return pistas.length < INTENTOS - 2 ? null : pistas.concat(extra.slice(Math.max(0, 2 - (INTENTOS - pistas.length)))).slice(0, INTENTOS);
}
function delPlantel(T){
  return Boca.jugadores().map(j => {
    const t = ((T && T.plantel) || []).find(x => x.numero === j.n && sin(x.nombre) === sin(j.nombre)) || {}, a = t.temporada_2026, club = t.ultimo_club_previo;
    const pistas = completar([
      a && a.pj && ["En 2026", `${Boca.plural(a.pj, "partido", "partidos")}, ${a.goles ? Boca.plural(a.goles, "gol", "goles") : "sin goles"}`],
      ["Puesto", Boca.PUESTOS[j.puesto][0]],
      j.edad && ["Edad", `${j.edad} años`],
      club ? ["Antes", /inferiores/i.test(club) ? "Salió de las inferiores de Boca" : `Jugaba en ${club}`] : j.dato && ["Un dato", j.dato],
      j.pais && ["País", j.pais],
      ["Camiseta", `Usa la ${j.n}`]
    ].filter(Boolean), j.apellido);
    return pistas && {clave: "p" + j.n + sin(j.apellido), nombre: j.nombre, apellido: j.apellido, n: j.n, abre: "jugador:" + j.n, pistas};
  }).filter(Boolean);
}
function deIdolos(I){
  return ((I && I.idolos) || []).filter(i => i.rol !== "DT").map(i => {
    const duda = i.dudoso_campos || [], ap = Boca.apellido(i.nombre), goles = i.goles_texto || i.goles;
    const pistas = completar([
      i.partidos && !duda.includes("partidos") && ["En Boca", `${i.partidos} partidos${goles ? ` y ${goles} goles` : ""}`],
      (i.titulos_texto || (i.titulos && !duda.includes("titulos"))) && ["Títulos", i.titulos_texto || Boca.plural(i.titulos, "título", "títulos") + " en el club"],
      i.puesto && ["Puesto", i.puesto],
      i.epoca && !duda.includes("epoca") && ["Años", lista(i.epoca)],
      i.frase && !sin(i.frase).includes(sin(ap)) && !(i.partidos && i.frase.includes(i.partidos)) && ["Un dato", i.frase],
      i.apodo && ["Apodo", i.apodo]
    ].filter(Boolean), ap);
    return pistas && {clave: "i" + sin(i.nombre), nombre: i.nombre, apellido: ap, idolo: true, abre: "idolo:" + i.nombre, pistas};
  }).filter(Boolean);
}
const D = {hoy: null, tapado: null, candidatos: [], estado: null, T: null, I: null, R: null};
const vacias = () => ({jugados: 0, ganados: 0, racha: 0, mejor: 0, ultimo: "", en: [0, 0, 0, 0, 0, 0]});
const cuentas = () => ({...vacias(), ...Boca.leer("juego-dia-cuentas", {})});
const rachaDia = () => { const c = cuentas(); return c.ultimo && Boca.dias(c.ultimo, Boca.hoy()) <= 1 ? c.racha : 0; };
function elegirDia(){
  const d = Boca.hoy(), n = Boca.dias("2026-12-01", d), pos = Math.max(0, n), P1 = delPlantel(D.T), I1 = deIdolos(D.I);
  // dos días del plantel y uno de ídolos
  const toca = pos % 3 === 2 && I1.length ? turno(I1, Math.floor(pos / 3)) : P1.length ? turno(P1, pos - Math.floor(pos / 3)) : null;
  const g = Boca.leer("juego-dia", null);
  let quien = toca;
  if (g && g.d === d && Array.isArray(g.intentos)){ const x = P1.concat(I1).find(y => y.clave === g.clave); if (x){ quien = x; D.estado = g; } else D.estado = null; } else D.estado = null;
  D.hoy = d; D.tapado = quien;
  if (!quien) return;
  if (!D.estado) D.estado = {d, clave: quien.clave, intentos: [], fin: ""};
  if (!quien.idolo) D.candidatos = Boca.jugadores().map(j => j.nombre);
  else D.candidatos = [...new Set([...D.I.idolos.filter(i => i.rol !== "DT"), ...(D.I.otros || [])].map(i => i.nombre).concat(D.R ? [...D.R.goleadores.items, ...D.R.mas_partidos.items, ...D.R.titulos_jugador.items].map(x => x.jugador) : []))];
}
const cuadros = (e, ancho) => `<div class="jue-cuadros" role="img" aria-label="${e.fin === "si" ? `Lo sacaste en ${e.intentos.length} de ${INTENTOS}` : `Usaste ${e.intentos.length} de ${INTENTOS} intentos`}">${Array.from({length: INTENTOS}, (_, i) => `<i class="${i < e.intentos.length ? (e.fin === "si" && i === e.intentos.length - 1 ? "oro" : "ya") : i === e.intentos.length && !e.fin ? "ahora" : ""}"></i>`).join("")}</div>`;
async function prenderDia(){
  const caja = $(".jue-dia"); if (!caja) return;
  caja.innerHTML = Boca.esqueleto(5);
  const [T, I, R] = await Promise.all(["temporada", "idolos", "records"].map(n => Boca.datos(n).catch(() => null)));
  D.T = T; D.I = I; D.R = R; armarDia();
}
function armarDia(){
  const caja = $(".jue-dia"); if (!caja) return;
  elegirDia();
  if (!D.tapado){ caja.innerHTML = `<p class="sub">No se pudo armar el juego de hoy. Probá de nuevo con conexión.</p>`; return; }
  caja.innerHTML = `<div class="jue-tela"></div><div class="jue-lado">
    <div class="jue-tit"><h2></h2><p class="sub"></p></div><div class="jue-cuadros-caja"></div><ol class="jue-pistas" aria-live="polite"></ol><p class="jue-fallos sub"></p>
    <form class="jue-forma" autocomplete="off"><label class="oculto" for="jue-nombre">Escribí el apellido</label>
      <div class="jue-campo"><input class="campo" id="jue-nombre" type="text" placeholder="Escribí el apellido" autocapitalize="words" autocorrect="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-expanded="false" aria-controls="jue-suge" aria-autocomplete="list"><ul class="jue-suge" id="jue-suge" role="listbox" aria-label="Nombres" hidden></ul></div>
      <button type="button" class="boton linea" data-paso>Otra pista</button></form>
    <div class="jue-final"></div></div>`;
  const campo = caja.querySelector("#jue-nombre"), sug = caja.querySelector(".jue-suge"); let activo = 0, ops = [];
  const pintarSug = () => {
    const t = sin(campo.value), usados = D.estado.intentos.filter(Boolean);
    ops = t ? D.candidatos.filter(n => !usados.includes(n) && sin(n).split(/\s+/).some((p, i, a) => a.slice(i).join(" ").startsWith(t))).sort((a, b) => sin(Boca.apellido(b)).startsWith(t) - sin(Boca.apellido(a)).startsWith(t) || a.localeCompare(b)).slice(0, 5) : [];
    activo = Math.min(activo, Math.max(0, ops.length - 1));
    sug.innerHTML = ops.map((n, i) => `<li role="option" id="jue-op-${i}" aria-selected="${i === activo}" data-nombre="${esc(n)}">${esc(n)}</li>`).join("") || (t ? `<li class="nada" aria-disabled="true">No hay nadie con ese nombre en la lista</li>` : "");
    sug.hidden = !t; campo.setAttribute("aria-expanded", !!t); ops.length ? campo.setAttribute("aria-activedescendant", "jue-op-" + activo) : campo.removeAttribute("aria-activedescendant");
  };
  const cerrarSug = () => { sug.hidden = true; campo.setAttribute("aria-expanded", "false"); campo.removeAttribute("aria-activedescendant"); };
  const decir = n => { campo.value = ""; ops = []; cerrarSug(); probar(n); };
  campo.addEventListener("input", () => { activo = 0; pintarSug(); });
  campo.addEventListener("focus", () => { if (campo.value) pintarSug(); if (!conMouse()) setTimeout(() => { if (document.activeElement === campo) campo.scrollIntoView({block: "start"}); }, 320); });
  campo.addEventListener("blur", () => setTimeout(cerrarSug, 150));
  campo.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){ if (!ops.length) return; e.preventDefault(); activo = (activo + (e.key === "ArrowDown" ? 1 : -1) + ops.length) % ops.length; pintarSug(); }
    if (e.key === "Escape") cerrarSug();
  });
  sug.addEventListener("pointerdown", e => e.preventDefault()); // no pierde el foco antes del toque
  sug.addEventListener("click", e => { const li = e.target.closest("[data-nombre]"); if (li) decir(li.dataset.nombre); });
  caja.querySelector("form").addEventListener("submit", e => { e.preventDefault(); if (ops[activo]) decir(ops[activo]); });
  caja.querySelector("[data-paso]").addEventListener("click", () => probar(""));
  pintarDia();
}
function probar(nombre){
  const e = D.estado, q = D.tapado; if (e.fin || Boca.hoy() !== e.d){ if (Boca.hoy() !== e.d) armarDia(); return; }
  e.intentos.push(nombre);
  if (nombre && sin(nombre) === sin(q.nombre)) e.fin = "si"; else if (e.intentos.length >= INTENTOS) e.fin = "no";
  if (e.fin){
    const c = cuentas(), n = e.intentos.length; c.jugados++;
    if (e.fin === "si"){ c.ganados++; c.racha = c.ultimo && Boca.dias(c.ultimo, e.d) === 1 ? c.racha + 1 : 1; c.mejor = Math.max(c.mejor, c.racha); c.ultimo = e.d; c.en = c.en.slice(); c.en[n - 1]++; } else { c.racha = 0; c.ultimo = ""; }
    guardar("juego-dia-cuentas", c);
  }
  guardar("juego-dia", e); pintarDia(true, nombre);
}
function pintarDia(nuevo, dicho){
  const caja = $(".jue-dia"), e = D.estado, q = D.tapado; if (!caja || !q || !caja.querySelector(".jue-tela")) return;
  const tela = caja.querySelector(".jue-tela"), n = e.intentos.length, quedan = INTENTOS - n, c = cuentas();
  const nueva = e.fin ? Boca.camiseta(q.apellido, q.n ?? "", {alt: `${q.nombre}${q.n ? ", camiseta " + q.n : ""}`}) : Boca.camiseta("¿Quién?", "?", {alt: "Camiseta con un signo de pregunta"});
  if (tela.dataset.ver !== (e.fin || "no-fin")){ tela.innerHTML = nueva; tela.dataset.ver = e.fin || "no-fin"; if (nuevo && e.fin && !Boca.quieto()) tela.firstElementChild.classList.add("jue-gira"); }
  caja.classList.toggle("listo", !!e.fin);
  caja.querySelector(".jue-tit").innerHTML = e.fin
    ? `<h2>${e.fin === "si" ? (n === 1 ? "A la primera" : `Lo sacaste con ${n} pistas`) : `Era ${esc(q.nombre)}`}</h2><p class="sub">${e.fin === "si" ? esc(q.nombre) + ". " : ""}Mañana hay otro.</p>`
    : `<h2>${q.idolo ? "Hoy toca un ídolo" : "Hoy toca uno del plantel"}</h2><p class="sub">${quedan === 1 ? "Es el último intento." : `Te quedan ${quedan} intentos. Cada error te da otra pista.`}</p>`;
  caja.querySelector(".jue-cuadros-caja").innerHTML = cuadros(e);
  const ver = e.fin ? q.pistas : q.pistas.slice(0, n + 1);
  caja.querySelector(".jue-pistas").innerHTML = ver.map((p, i) => `<li${!e.fin && i === n ? ' class="ultima"' : ""}><span>${esc(p[0])}</span><b>${esc(p[1])}</b></li>`).join("");
  const mal = e.intentos.filter(x => x && sin(x) !== sin(q.nombre)); caja.querySelector(".jue-fallos").innerHTML = mal.length ? `${e.fin ? "Dijiste" : "No es"} ${mal.map(x => `<s>${esc(x)}</s>`).join(", ")}.` : ""; caja.querySelector(".jue-fallos").hidden = !mal.length;
  caja.querySelector("form").hidden = !!e.fin; caja.querySelector("[data-paso]").textContent = quedan === 1 ? "Me rindo" : "Otra pista";
  const fin = caja.querySelector(".jue-final"); fin.hidden = !e.fin;
  if (e.fin) fin.innerHTML = `<div class="botones"><button type="button" class="boton oro" data-comparte>${icono("compartir", "chico")}Compartir</button><button type="button" class="boton linea" data-abrir="${esc(q.abre)}">Ver su ficha</button></div>
    <ul class="jue-cuentas"><li><b>${rachaDia()}</b><span>${rachaDia() === 1 ? "día seguido" : "días seguidos"}</span></li><li><b>${c.mejor}</b><span>tu mejor racha</span></li><li><b>${c.ganados}</b><span>de ${c.jugados} acertados</span></li></ul>`;
  if (nuevo && e.fin === "si") Boca.papelitos({desde: tela, cantidad: 70});
  if (nuevo && dicho && !e.fin) Boca.cartel(quedan === 1 ? "No es. Te queda uno." : "No es. Ahí va otra pista.");
}
function compartirDia(){
  const e = D.estado, n = e.intentos.length, r = rachaDia();
  const tira = Array.from({length: n}, (_, i) => e.fin === "si" && i === n - 1 ? "🟨" : "🟦").join("");
  Boca.compartir({titulo: "El jugador del día de Boca", texto: `Boca, el jugador del día (${Boca.fecha(e.d, "chica")})\n${e.fin === "si" ? (n === 1 ? "Lo saqué a la primera" : `Lo saqué con ${n} pistas de ${INTENTOS}`) : "Hoy no lo saqué"}\n${tira}${r > 1 ? `\n${r} días seguidos` : ""}`, url: Boca.WEB + "#juego"});
}

/* ============================ Rondas de preguntas (¿Quién es? y trivia) ============================ */
// o: {hoja, preguntas:[{arriba, texto, ops:[texto], bien:texto, despues:html}], columnas, alResponder(p, ok), alFinal(aciertos, respuestas), devuelve html}
function ronda(o){
  const c = o.donde, marcas = []; let i = 0;
  const cuadritos = () => `<div class="jue-avance" role="img" aria-label="Pregunta ${Math.min(i + 1, o.preguntas.length)} de ${o.preguntas.length}">${o.preguntas.map((_, k) => `<i class="${k < marcas.length ? (marcas[k] ? "si" : "no") : k === i ? "ahora" : ""}"></i>`).join("")}</div>`;
  const pregunta = () => {
    const p = o.preguntas[i];
    c.innerHTML = `${cuadritos()}${p.arriba || ""}<h3 class="jue-preg" tabindex="-1">${esc(p.texto)}</h3><div class="jue-ops${o.columnas ? " dos-col" : ""}">${p.ops.map((t, k) => `<button type="button" class="jue-op" data-k="${k}"><span>${esc(t)}</span></button>`).join("")}</div><div class="jue-despues" aria-live="polite"></div>`;
    c.scrollTop = 0; if (p.alMostrar) p.alMostrar(c);
    if (i || conMouse()) c.querySelector(".jue-preg").focus({preventScroll: true});
  };
  const responder = k => {
    const p = o.preguntas[i]; if (marcas.length > i || p.ops[k] === undefined) return;
    const ok = p.ops[k] === p.bien; marcas.push(ok); if (o.alResponder) o.alResponder(p, ok);
    c.querySelector(".jue-avance").outerHTML = cuadritos();
    c.querySelectorAll(".jue-op").forEach((b, j) => { b.disabled = true; const bien = p.ops[j] === p.bien; if (bien){ b.classList.add("bien"); b.insertAdjacentHTML("beforeend", icono("listo", "chico") + '<span class="oculto">Correcta</span>'); } else if (j === k){ b.classList.add("mal"); b.insertAdjacentHTML("beforeend", icono("cerrar", "chico") + '<span class="oculto">Tu respuesta, incorrecta</span>'); } });
    c.querySelector(".jue-despues").innerHTML = `<div class="jue-porque">${typeof p.despues === "function" ? p.despues(ok) : p.despues}</div><button type="button" class="boton ancho" data-sigue>${i + 1 < o.preguntas.length ? "Siguiente" : "Ver cómo te fue"}</button>`;
    const s = c.querySelector("[data-sigue]"); s.focus({preventScroll: true}); s.scrollIntoView({block: "nearest", behavior: Boca.quieto() ? "auto" : "smooth"});
  };
  c.onclick = e => {
    const op = e.target.closest(".jue-op"); if (op && !op.disabled){ responder(+op.dataset.k); return; }
    if (e.target.closest("[data-sigue]")){ i++; if (i < o.preguntas.length) pregunta(); else { const n = marcas.filter(Boolean).length; c.innerHTML = `${cuadritos()}${o.alFinal(n, marcas)}`; c.scrollTop = 0; } return; }
    if (e.target.closest("[data-otra]")) o.otra();
  };
  c.onkeydown = e => { if (/^[1-4]$/.test(e.key) && !e.metaKey && !e.ctrlKey && i < o.preguntas.length){ e.preventDefault(); responder(+e.key - 1); } };
  pregunta();
}
const veredicto = (n, de) => n === de ? "Perfecto" : n >= de * .8 ? "Sos de los que saben" : n >= de * .5 ? "Bien ahí" : n ? "Hay que repasar" : "Hoy no salió una";
const final = (n, de, record, extra) => `<div class="jue-fin"><p class="jue-puntos"><b>${n}</b><span>de ${de}</span></p><div><h3>${veredicto(n, de)}</h3><p class="sub">${record}</p></div></div>${extra || ""}<button type="button" class="boton ancho" data-otra>Jugar otra vez</button>`;
function anotarRecord(clave, n){ const r = Boca.leer(clave, {record: 0, rondas: 0}), antes = r.record || 0; guardar(clave, {record: Math.max(antes, n), rondas: (r.rondas || 0) + 1}); pintarFilas(); return antes ? (n > antes ? `Nuevo récord. Antes tenías ${antes}.` : n === antes ? `Igualaste tu récord.` : `Tu récord es ${antes}.`) : "Queda como tu primer récord."; }

/* ============================ 2. ¿Quién es? ============================ */
function abrirQuien(modo){
  const h = Boca.hoja({titulo: "¿Quién es?", html: `<div class="segmentos" role="group" aria-label="Cómo jugar"><button type="button" data-v="cara" aria-pressed="true">Por la cara</button><button type="button" data-v="numero" aria-pressed="false">Por el número</button></div><div class="jue-ronda"></div>`, clase: "jue-hoja"});
  const seg = h.cuerpo.querySelector(".segmentos"), donde = h.cuerpo.querySelector(".jue-ronda");
  const jugar = m => {
    const todos = Boca.jugadores(), posibles = m === "cara" ? todos.filter(j => j.foto) : todos, costaron = Boca.leer("juego-quien-fallas", []);
    if (posibles.length < 4){ donde.innerHTML = Boca.vacio("No hay jugadores cargados para jugar."); return; }
    // Los que te costaron vuelven más seguido
    const repaso = mezclar(posibles.filter(j => costaron.includes(j.n))).slice(0, 3), resto = mezclar(posibles.filter(j => !repaso.includes(j))), van = mezclar(repaso.concat(resto).slice(0, 10)), fallo = [];
    ronda({donde, columnas: true, otra: () => jugar(m), preguntas: van.map(j => {
      const mismos = todos.filter(x => x !== j && x.puesto === j.puesto), ops = mezclar([j, ...mezclar(mismos.length >= 3 ? mismos : todos.filter(x => x !== j)).slice(0, 3)]);
      const camiseta = `<div class="jue-tela-chica">${Boca.camiseta("", j.n, {alt: "Camiseta número " + j.n})}</div>`;
      return {j, texto: `${Boca.PUESTOS[j.puesto][0]}${j.pais ? ", " + j.pais : ""}${j.edad ? `, ${j.edad} años` : ""}`, ops: ops.map(x => x.nombre), bien: j.nombre,
        arriba: m === "cara" ? `<div class="jue-foto"><img src="${esc(j.foto)}" alt="Foto del jugador" width="150" height="150"></div>` : camiseta,
        // Sin foto (sin conexión), se juega con el número
        alMostrar: c => { const im = c.querySelector(".jue-foto img"); if (im) im.onerror = () => { im.parentNode.outerHTML = camiseta; }; },
        despues: `<p><strong>${esc(j.nombre)}</strong> usa la ${j.n}.${j.dato ? ` ${esc(j.dato)}.` : ""}</p><button type="button" class="jue-link" data-abrir="jugador:${j.n}">Ver su ficha</button>`};
    }), alResponder: (p, ok) => {
      if (!ok) fallo.push(p.j); const l = Boca.leer("juego-quien-fallas", []).filter(n => n !== p.j.n); if (!ok) l.push(p.j.n); Boca.guardar("juego-quien-fallas", l.slice(-15));
    }, alFinal: n => {
      const rec = van.length === 10 ? anotarRecord("juego-quien-" + m, n) : "";
      if (n === van.length) Boca.papelitos({desde: donde, cantidad: 70});
      return final(n, van.length, rec, fallo.length ? `<div class="jue-costaron"><h4 class="t4">Los que te costaron</h4><ul>${fallo.map(j => `<li><button type="button" data-abrir="jugador:${j.n}">${Boca.cara(j, 48)}<span>${esc(j.nombre)}</span></button></li>`).join("")}</ul></div>` : "");
    }});
  };
  Boca.elegir(seg, jugar);
  if (modo === "numero") seg.querySelector('[data-v="numero"]').click(); else jugar("cara");
}

/* ============================ 3. Trivia: las preguntas se arman con los datos verificados ============================ */
const cuatro = (bien, otras) => { const l = [...new Set(otras.filter(x => x !== bien && x !== undefined && x !== ""))]; return l.length < 3 ? null : mezclar([bien, ...mezclar(l).slice(0, 3)]); };
const cerca = (n, saltos) => saltos.map(s => n + s).filter(x => x > 0);
const enOrden = l => l && l.slice().sort((a, b) => parseFloat(a) - parseFloat(b));
const el = t => /^(Copa|Recopa|Supercopa|Superliga|Liga)/.test(t) ? "la" : "el";
const del = t => el(t) === "el" ? "del" : "de la";
const conArt = (t, a) => `${a ? a + " " : ""}${t}`;
function banco({T, I, R, H}){
  const b = [], poner = (tema, tipo, clave, q) => { if (q && q.ops) b.push({tema, tipo, clave: tipo + "|" + clave, ...q}); };
  const fecha = d => Boca.fecha(d, "completa");
  if (T){
    const l = T.titulos.filter(t => !t.dudoso), tit = t => /\d{4}/.test(t.torneo) ? t.torneo : !t.fecha_consagracion || anioDe(t.fecha_consagracion) === t.anio ? `${t.torneo} de ${t.anio}` : `${t.torneo}, edición ${(/Edición (\d{4}-\d\d)/.exec(t.nota || "") || ["", t.anio])[1]}`;
    const cuento = t => [t.rival_final && `Le ganó la final a ${esc(t.rival_final)}${t.resultado ? `: ${esc(t.resultado)}` : ""}.`, t.fecha_consagracion && `Se consagró el ${fecha(t.fecha_consagracion)}${t.dt && !/técnico sí/.test(t.nota || "") ? `, con ${esc(t.dt.split(", ").join(" y "))} de técnico` : ""}.`].filter(Boolean).join(" ");
    const modernos = l.filter(t => t.anio >= 1960), finales = modernos.filter(t => t.rival_final), nota = t => [t.fuente, ...(t.fuentes || []).slice(0, 1)].map(x => typeof x === "string" ? x : x.url);
    finales.forEach(t => {
      const mismo = finales.filter(x => x.tipo === t.tipo && x !== t).map(x => x.rival_final);
      poner("titulos", "rival", t.n, {texto: `¿A quién le ganó Boca la final ${conArt(tit(t), del(t.torneo))}?`, ops: cuatro(t.rival_final, mismo), bien: t.rival_final, despues: cuento(t), fuente: nota(t)});
      if (t.fecha_consagracion && anioDe(t.fecha_consagracion) === t.anio && t.tipo === "internacional" && l.filter(x => x.torneo === t.torneo && x.rival_final === t.rival_final).length === 1){
        const ya = l.filter(x => x.torneo === t.torneo).map(x => x.anio), otros = cerca(t.anio, [-4, -3, -2, -1, 1, 2, 3, 4]).filter(a => !ya.includes(a) && a <= Boca.anio());
        poner("titulos", "anio", t.n, {texto: `¿En qué año ganó Boca ${conArt(t.torneo, el(t.torneo))} contra ${t.rival_final}?`, ops: enOrden(cuatro(String(t.anio), otros.map(String))), bien: String(t.anio), despues: cuento(t), fuente: nota(t)});
      }
    });
    const dts = [...new Set(modernos.filter(t => t.dt && !t.dt.includes(",")).map(t => t.dt))];
    modernos.filter(t => t.dt && !t.dt.includes(",") && !/técnico sí/.test(t.nota || "")).forEach(t => {
      const lejos = d => Math.min(...modernos.filter(x => x.dt === d).map(x => Math.abs(x.anio - t.anio)));
      poner("titulos", "dt", t.n, {texto: `¿Quién era el técnico cuando Boca ganó ${conArt(tit(t), el(t.torneo))}?`, ops: cuatro(t.dt, dts.filter(d => d !== t.dt).sort((x, y) => lejos(x) - lejos(y)).slice(0, 6)), bien: t.dt, despues: cuento(t), fuente: nota(t)});
    });
    ["Copa Libertadores", "Copa Intercontinental", "Copa Sudamericana", "Recopa Sudamericana", "Copa Argentina"].forEach(c => {
      const g = l.filter(t => t.torneo === c); if (!g.length) return; const n = g.length;
      poner("titulos", "cuantas", c, {texto: `¿Cuántas veces ganó Boca ${conArt(c, el(c))}?`, ops: enOrden(cuatro(String(n), cerca(n, [-2, -1, 1, 2, 3]).map(String))), bien: String(n), despues: `${n === 1 ? "Una" : n} veces, por año de edición: ${g.map(t => t.anio).join(", ").replace(/, (\d+)$/, " y $1")}.`, fuente: T.fuentes.slice(0, 1), corte: T.actualizado});
    });
    poner("titulos", "total", "77", {texto: "¿Cuántos títulos oficiales tiene Boca?", ops: enOrden(cuatro(String(T.total), [-9, -5, -3, 4, 6].map(x => String(T.total + x)))), bien: String(T.total), despues: `Son ${T.totales.nacionales} nacionales y ${T.totales.internacionales} internacionales.`, fuente: T.fuentes.slice(0, 1), corte: T.actualizado});
    const dec = {}; l.forEach(t => { const k = Math.floor(t.anio / 10) * 10; dec[k] = (dec[k] || 0) + 1; });
    const od = Object.entries(dec).sort((x, y) => y[1] - x[1]), sig = od.filter(x => x[1] === od[1][1]).map(x => x[0]);
    if (od[0][1] > od[1][1]) poner("titulos", "decada", "1", {texto: "¿En qué década ganó más títulos Boca?", ops: enOrden(mezclar(od.slice(0, 4).map(x => "Años " + x[0]))), bien: "Años " + od[0][0], despues: `Ganó ${od[0][1]}. ${sig.length > 1 ? `Le siguen las de ${sig.join(", ").replace(/, (\d+)$/, " y $1")}` : `La que sigue es la de ${sig[0]}`}, con ${od[1][1]}.`, fuente: T.fuentes.slice(0, 1)});
  }
  if (I){
    const l = I.idolos, urls = (i, que) => { const f = i.fuentes.filter(x => new RegExp(que).test(sin(x.datos || ""))); return (f.length ? f : i.fuentes).slice(0, 2).map(x => x.url); };
    l.filter(i => i.apodo && !sin(i.nombre).split(" ").some(x => x.slice(0, 4) === sin(i.apodo).slice(0, 4))).forEach(i => poner("idolos", "apodo", i.nombre, {texto: `¿A quién le dicen «${i.apodo}»?`, ops: cuatro(i.nombre, l.filter(x => x !== i && x.rol === i.rol && x.nombre !== i.nombre).map(x => x.nombre).concat(i.rol === "DT" ? ["Carlos Bianchi", "Silvio Marzolini", "Miguel Russo"] : [])), bien: i.nombre, despues: esc(i.frase), fuente: urls(i, "apodo")}));
    l.filter(i => i.epoca && !(i.dudoso_campos || []).includes("epoca") && i.rol !== "DT").forEach(i => { const f = lista; poner("idolos", "epoca", i.nombre, {texto: `¿En qué años jugó ${i.nombre} en Boca?`, ops: enOrden(cuatro(f(i.epoca), l.filter(x => x.rol !== "DT" && x.epoca && x.epoca.split("-")[0] !== i.epoca.split("-")[0]).map(x => f(x.epoca)))), bien: f(i.epoca), despues: esc(i.frase), fuente: urls(i, "epoca")}); });
  }
  if (R){
    const g = R.goleadores.items.filter(x => !x.texto && !x.dudoso), pj = R.mas_partidos.items.filter(x => !x.dudoso);
    const mayor = (tipo, lista, k, frase, corte) => { // cuatro al azar: quién tiene más
      for (let i = 0; i < 4; i++){ const c = mezclar(lista).slice(0, 4).sort((a, b) => b[k] - a[k]); if (c.length < 4 || c[0][k] === c[1][k]) continue;
        poner("records", tipo, c[0].jugador, {texto: frase, ops: mezclar(c.map(x => x.jugador)), bien: c[0].jugador, despues: c.map((x, j) => `${j ? "" : "<strong>"}${esc(x.jugador)}, ${x[k]}${j ? "" : "</strong>"}`).join("; ") + ".", fuente: [c[0].fuente], corte}); }
    };
    mayor("mas-goles", g, "goles", "De estos cuatro, ¿quién hizo más goles en Boca?", R.goleadores.corte);
    mayor("mas-partidos", pj, "partidos", "De estos cuatro, ¿quién jugó más partidos en Boca?", R.mas_partidos.corte);
    g.slice(0, 6).forEach(x => poner("records", "goles", x.jugador, {texto: `¿Cuántos goles hizo ${x.jugador} en Boca?`, ops: enOrden(cuatro(String(x.goles), cerca(x.goles, [-61, -38, -22, 19, 35, 54]).map(String))), bien: String(x.goles), despues: `Los hizo en ${x.partidos} partidos. ${x.puesto === 1 ? "Es el máximo goleador" : `Es el ${x.puesto}.º goleador`} de la historia del club.`, fuente: [x.fuente], corte: R.goleadores.corte}));
    const tj = R.titulos_jugador.items[0];
    if (tj) poner("records", "mas-titulos", "1", {texto: "¿Qué jugador ganó más títulos con Boca?", ops: cuatro(tj.jugador, R.titulos_jugador.items.slice(1, 5).map(x => x.jugador)), bien: tj.jugador, despues: `Ganó ${tj.titulos}${tj.detalle ? `: ${esc(tj.detalle)}` : ""}.`, fuente: [tj.fuente], corte: R.titulos_jugador.corte});
    const td = R.titulos_dt.items;
    if (td[0] && td[1] && td[0].titulos > td[1].titulos) poner("records", "mas-titulos-dt", "1", {texto: "¿Qué técnico ganó más títulos con Boca?", ops: cuatro(td[0].dt, td.slice(1, 5).map(x => x.dt)), bien: td[0].dt, despues: `Ganó ${td[0].titulos}: ${esc(td[0].detalle)}.`, fuente: [td[0].fuente], corte: R.titulos_dt.corte});
    R.goleadas.items.forEach(x => poner("records", "goleada", x.rival, {texto: `¿A quién le ganó Boca ${x.resultado.replace("-", " a ")} en ${anioDe(x.fecha)}?`, ops: cuatro(x.rival, R.goleadas.items.map(y => y.rival).concat("Independiente", "Racing")), bien: x.rival, despues: `Fue el ${fecha(x.fecha)}.${/^La mayor/.test(x.hito) ? ` ${esc(x.hito)}.` : ""}`, fuente: [x.fuente]}));
    const inv = R.invictos.items[0];
    if (inv) poner("records", "invicto", "1", {texto: `¿Cuántos partidos seguidos sin perder estuvo el Boca de ${inv.periodo}?`, ops: enOrden(cuatro(String(inv.partidos), cerca(inv.partidos, [-14, -9, -4, 5, 11]).map(String))), bien: String(inv.partidos), despues: esc(inv.detalle || ""), fuente: [inv.fuente]});
    const h = R.historial_river, dif = h.ganados - h.perdidos;
    if (dif > 0) poner("river", "ventaja", "1", {texto: "¿Por cuántos partidos le gana Boca a River en el historial oficial?", ops: enOrden(cuatro(String(dif), cerca(dif, [-5, -3, -2, 4, 6, 9]).map(String))), bien: String(dif), despues: `En ${h.jugados} partidos ganó ${h.ganados}, empató ${h.empatados} y perdió ${h.perdidos}.`, fuente: [h.fuente], corte: h.corte});
    const sc = R.ultimos_superclasicos.items.filter(x => !x.dudoso && x.goles_local !== undefined), res = x => { const bl = x.local === "Boca", a = bl ? x.goles_local : x.goles_visitante, c = bl ? x.goles_visitante : x.goles_local; return a > c ? `Ganó Boca ${a} a ${c}` : a < c ? `Ganó River ${c} a ${a}` : `Empataron ${a} a ${c}`; };
    sc.slice(0, 10).forEach(x => poner("river", "superclasico", x.fecha, {texto: `¿Cómo terminó el superclásico del ${fecha(x.fecha)}?`, ops: cuatro(res(x), sc.map(res).concat("Ganó Boca 3 a 1")), bien: res(x), despues: `${esc(x.torneo)}${x.estadio ? `, en ${/^La /.test(x.estadio) ? "la Bombonera" : x.estadio === "Monumental" ? "el Monumental" : esc(x.estadio)}` : ""}.${x.gol_boca ? ` El gol fue de ${esc(x.gol_boca)}.` : ""}${/por penales/.test(x.nota || "") ? ` ${esc(x.nota)}` : ""}`, fuente: [x.fuente]}));
  }
  if (H){
    const l = H.hitos.filter(h => !h.dudoso), cuando = f => /^\d{4}$/.test(f) ? "en " + f : /^\d+ de/.test(f) ? "el " + f : / y | a /.test(f) ? "" : "en " + f.toLowerCase();
    l.forEach(h => { const c = cuando(h.fecha); if (c) poner("historia", "que-paso", h.titulo, {texto: `¿Qué pasó ${c}?`, ops: cuatro(h.titulo, l.filter(x => x.anio !== h.anio).sort((x, y) => Math.abs(x.anio - h.anio) - Math.abs(y.anio - h.anio)).slice(0, 8).map(x => x.titulo)), bien: h.titulo, despues: esc(h.texto), fuente: [h.fuente]}); });
    for (let i = 0; i < 8; i++){ const c = mezclar(l).filter((x, k, a) => a.findIndex(y => Math.abs(y.anio - x.anio) < 5) === k).slice(0, 4).sort((x, y) => x.anio - y.anio); if (c.length === 4) poner("historia", "primero", c[0].titulo, {texto: "¿Qué pasó primero?", ops: mezclar(c.map(x => x.titulo)), bien: c[0].titulo, despues: c.map(x => `${esc(x.titulo)}, ${x.anio}`).join(". ") + ".", fuente: c.map(x => x.fuente)}); }
    const sp = H.camisetas.filter(c => c.sponsor_texto && !c.dudoso);
    sp.forEach(c => poner("historia", "sponsor", c.anios, {texto: `¿Qué decía en el pecho la camiseta de ${c.anios}?`, ops: cuatro(c.sponsor_texto, sp.map(x => x.sponsor_texto)), bien: c.sponsor_texto, despues: `${esc(c.nombre)}${c.marca ? `. La hacía ${esc(c.marca)}` : ""}.`, fuente: [c.fuente]}));
  }
  const t = Boca.temporada(Boca.anioConPartidos());
  t.lista.filter(p => p.titulo || p.fase === "Semifinal").forEach(p => { const r = x => { const v = x.l === "V" ? [x.rival, x.gc, "Boca", x.gf] : ["Boca", x.gf, x.rival, x.gc]; return `${v[0]} ${v[1]}, ${v[2]} ${v[3]}`; }, con = (a, c) => r({...p, gf: a, gc: c}); poner("titulos", "partido", p.d, {texto: `¿Cómo salieron ${Boca.cruce(p)} el ${fecha(p.d)}?`, ops: cuatro(r(p), [[1, 0], [2, 0], [0, 2], [2, 1], [3, 0], [1, 1]].filter(([a, c]) => !p.pen || a !== c).map(([a, c]) => con(a, c))), bien: r(p), despues: `${esc(p.torneoTxt)}.${p.detalle.filter(x => x[0] === "Goles").map(x => " " + Boca.texto(x[1])).join("")}`, fuente: p.fuentes}); });
  return b;
}
const TEMAS = [["todo", "Todo"], ["titulos", "Títulos"], ["idolos", "Ídolos"], ["river", "River"], ["records", "Récords"], ["historia", "Historia"]];
function sacarDiez(b, tema){
  const vistas = Boca.leer("juego-trivia-vistas", []), l = mezclar(tema === "todo" ? b : b.filter(q => q.tema === tema)).sort((x, y) => vistas.indexOf(x.clave) - vistas.indexOf(y.clave)); // las nunca vistas primero
  const van = [], tipos = {}, temas = {}, claves = new Set();
  for (const [topeTipo, topeTema] of [[1, 3], [2, 3], [3, 10], [10, 10]]) for (const q of l){
    if (van.length >= 10) break;
    if (claves.has(q.clave) || (tipos[q.tipo] || 0) >= topeTipo || (temas[q.tema] || 0) >= topeTema) continue;
    van.push(q); claves.add(q.clave); tipos[q.tipo] = (tipos[q.tipo] || 0) + 1; temas[q.tema] = (temas[q.tema] || 0) + 1;
  }
  return mezclar(van);
}
async function abrirTrivia(){
  const h = Boca.hoja({titulo: "Trivia de Boca", html: `${Boca.chips(TEMAS, "todo", "Tema")}<div class="jue-ronda">${Boca.esqueleto()}</div>`, clase: "jue-hoja"});
  const donde = h.cuerpo.querySelector(".jue-ronda"), chips = h.cuerpo.querySelector(".chips"); let tema = "todo";
  const [T, I, R, H] = await Promise.all(["titulos", "idolos", "records", "historia"].map(n => Boca.datos(n).catch(() => null)));
  if (!h.abierta()) return;
  const jugar = () => {
    chips.hidden = false;
    const van = sacarDiez(banco({T, I, R, H}), tema);
    if (van.length < 5){ donde.innerHTML = Boca.vacio("No se pudieron cargar las preguntas. Probá con conexión."); return; }
    ronda({donde, otra: jugar, preguntas: van.map(q => ({...q, despues: ok => `<p><strong>${ok ? "Correcto." : `Era ${esc(q.bien)}.`}</strong> ${q.despues}</p>${Boca.fuente(q.fuente, q.corte ? "al " + Boca.fecha(q.corte, "numero") : "")}`})),
      alResponder: q => { chips.hidden = true; const v = Boca.leer("juego-trivia-vistas", []).filter(x => x !== q.clave); v.push(q.clave); Boca.guardar("juego-trivia-vistas", v.slice(-160)); },
      alFinal: n => { chips.hidden = false; if (n === van.length) Boca.papelitos({desde: donde, cantidad: 70}); const nom = TEMAS.find(x => x[0] === tema)[1]; const r = van.length === 10 ? anotarRecord("juego-trivia-" + tema, n) : ""; return final(n, van.length, `${tema === "todo" ? "" : `Tema: ${nom.toLowerCase().replace("river", "River")}. `}${r}`, `<button type="button" class="boton linea ancho" data-reta="${n}">${icono("compartir", "chico")}Desafiar a alguien</button>`); }});
  };
  donde.addEventListener("click", e => { const b = e.target.closest("[data-reta]"); if (b) Boca.compartir({titulo: "Trivia de Boca", texto: `Saqué ${b.dataset.reta} de 10 en la trivia de Boca. ¿Cuánto sacás vos?`, url: Boca.WEB + "#juego"}); });
  Boca.elegir(chips, v => { tema = v; jugar(); }); jugar();
}

/* ============================ 4. Mis pronósticos ============================ */
const clavePro = p => [p.c, p.n, p.r, p.l].map(sin).join("|");
const pronos = () => { const o = Boca.leer("juego-pronosticos", {}); return o && typeof o === "object" && !Array.isArray(o) ? o : {}; };
const puntosPro = p => p.gf === undefined ? null : p.b === p.gf && p.v === p.gc ? 3 : Math.sign(p.b - p.v) === Math.sign(p.gf - p.gc) ? 1 : 0;
// Busca el resultado de cada pronóstico entre los jugados (JUGADOS y ESPN). La fecha puede haberse corrido.
function resolver(){
  const o = pronos(), j = Boca.jugados(); let cambio = false; const nuevos = [];
  for (const k in o){
    const p = o[k], c = j.filter(x => x.torneo === p.c && x.l === p.l && Boca.mismoClub(x.rival, p.r) && Math.abs(Boca.dias(x.d, p.d)) <= 40).sort((x, y) => Math.abs(Boca.dias(x.d, p.d)) - Math.abs(Boca.dias(y.d, p.d)))[0];
    // Ida y vuelta de una misma serie: el partido tiene que quedar más cerca de este pronóstico que de otro igual
    if (!c || (p.gf === c.gf && p.gc === c.gc && p.jd === c.d)) continue;
    if (p.gf === undefined) nuevos.push(k);
    Object.assign(p, {gf: c.gf, gc: c.gc, jd: c.d}); cambio = true;
  }
  if (cambio) Boca.guardar("juego-pronosticos", o);
  return nuevos.map(k => o[k]);
}
let borrador = null, cerrado = null;
function empezo(p){
  const v = Boca.vivo && Boca.vivo.estado, hoy = Boca.hoy();
  if (p.utc && new Date(p.utc) <= Boca.ahora()) return true;
  if (p.d < hoy) return true;
  return !!(p.d === hoy && v && (/^(vivo|entretiempo|final)$/.test(v.fase) || (v.utc && new Date(v.utc) <= Boca.ahora())));
}
const doble = (a, b) => `${a}-${b}`; // Boca primero, como en el resto de la app
const textoPuntos = n => n === 3 ? "Exacto: 3 puntos" : n === 1 ? "Acertaste cómo salía: 1 punto" : "Esta vez no: 0 puntos";
function pintarPro(){
  const caja = $(".jue-pro"); if (!caja) return;
  const nuevos = resolver(), o = pronos(), p = Boca.proximo(), hechos = Object.values(o).filter(x => x.gf !== undefined).sort((a, b) => (a.jd || a.d) < (b.jd || b.d) ? 1 : -1);
  const puntos = hechos.reduce((s, x) => s + puntosPro(x), 0), justos = hechos.filter(x => puntosPro(x) === 3).length;
  const esperan = Object.values(o).filter(x => x.gf === undefined && x.d < Boca.hoy() && Boca.dias(x.d, Boca.hoy()) <= 40);
  let h = "";
  if (p){
    const k = clavePro(p), g = o[k], cer = cerrado = empezo(p);
    if (!borrador || borrador.k !== k) borrador = {k, b: g ? g.b : 0, v: g ? g.v : 0};
    const listo = g && g.b === borrador.b && g.v === borrador.v, cual = p.l === "V" ? ["v", "b"] : ["b", "v"], nom = {b: "Boca", v: p.r};
    h += `<div class="cab"><h2>${cer ? (g ? "Tu pronóstico ya está jugado" : "Este ya empezó") : `¿Cómo sale con ${esc(p.r)}?`}</h2><p class="sub">${esc(Boca.mayuscula(Boca.fecha(p.d)))}${p.utc ? `, ${Boca.hora(p.utc)}` : ""}. ${esc(p.c)}, ${esc(p.n.toLowerCase())}.</p></div>`;
    if (cer && !g) h += `<p class="sub">No llegaste a poner un resultado. Cuando termine se abre el siguiente.</p>`;
    else {
      h += `<div class="jue-marcador${cer ? " cerrado" : ""}">${cual.map(q => `<div class="jue-eq">${Boca.escudo(q === "b" ? "Boca" : p.r, "grande")}<b>${esc(nom[q])}</b>${cer ? `<output class="jue-gol">${g[q]}</output>` : `<div class="jue-mueve"><button type="button" class="boton-icono" data-gol="${q}-1" aria-label="Un gol menos de ${esc(nom[q])}"${borrador[q] <= 0 ? " disabled" : ""}>${icono("menos")}</button><output class="jue-gol" aria-label="Goles de ${esc(nom[q])}">${borrador[q]}</output><button type="button" class="boton-icono" data-gol="${q}+1" aria-label="Un gol más de ${esc(nom[q])}"${borrador[q] >= 15 ? " disabled" : ""}>${icono("mas")}</button></div>`}</div>`).join('<i aria-hidden="true"></i>')}</div>`;
      if (!cer) h += `<button type="button" class="boton ancho" data-guarda${listo ? " disabled" : ""}>${listo ? `${icono("listo", "chico")}Guardado` : g ? "Cambiar mi pronóstico" : "Guardar mi pronóstico"}</button><p class="sub">${listo ? "Lo podés cambiar hasta que empiece." : "Exacto vale 3 puntos. Acertar si gana, empata o pierde vale 1. Los penales no cuentan."}</p>`;
    }
  } else h += `<div class="cab"><h2>Tus pronósticos</h2></div>${Boca.vacio("No quedan partidos cargados. Cuando haya fixture nuevo, volvés a jugar.")}`;
  if (esperan.length) h += `<p class="aviso">${esperan.map(x => `Dijiste ${doble(x.b, x.v)} con ${esc(x.r)} y todavía no llegó el resultado.`).join(" ")}</p>`;
  if (hechos.length) h += `<p class="jue-suma"><b>${puntos}</b><span>${puntos === 1 ? "punto" : "puntos"} en ${Boca.plural(hechos.length, "partido", "partidos")}${justos ? `, con ${Boca.plural(justos, "resultado exacto", "resultados exactos")}` : ""}</span></p>
    <div><ul class="jue-hechos">${hechos.slice(0, 3).map(filaPro).join("")}</ul>${hechos.length > 3 ? `<details class="desplegable"><summary>Ver ${hechos.length - 3} más</summary><ul class="jue-hechos">${hechos.slice(3).map(filaPro).join("")}</ul></details>` : ""}</div>`;
  caja.innerHTML = h;
  if (nuevos.length && !raiz.hidden){ const n = puntosPro(nuevos[nuevos.length - 1]); Boca.cartel(textoPuntos(n)); if (n === 3) Boca.papelitos({desde: caja, cantidad: 110}); }
}
const filaPro = x => { const n = puntosPro(x); return `<li>${Boca.escudo(x.r)}<div><strong>${esc(x.r)}</strong><span>Dijiste ${doble(x.b, x.v)}, salió ${doble(x.gf, x.gc)}</span></div><b class="jue-pt p${n}" aria-label="${Boca.plural(n, "punto", "puntos")}">${n ? "+" + n : "0"}</b></li>`; };
function tocarPro(b){
  const p = Boca.proximo(); if (!p) return;
  if (b.dataset.gol){ const q = b.dataset.gol[0], m = +b.dataset.gol.slice(1), cual = b.dataset.gol; borrador[q] = Math.max(0, Math.min(15, borrador[q] + m)); pintarPro(); const n = $(`[data-gol="${cual}"]`); if (n) (n.disabled ? $(`[data-gol="${q}${m > 0 ? "-" : "+"}1"]`) : n).focus({preventScroll: true}); return; }
  if (empezo(p)){ pintarPro(); Boca.cartel("El partido ya empezó."); return; }
  const o = pronos(); o[clavePro(p)] = {d: p.d, c: p.c, n: p.n, r: p.r, l: p.l, b: borrador.b, v: borrador.v, puesto: Boca.ahora().toISOString()};
  if (guardar("juego-pronosticos", o)) Boca.cartel(`Anotado: Boca ${borrador.b}, ${p.r} ${borrador.v}`); pintarPro();
}

/* ============================ 5. Mi cancha ============================ */
const idFui = p => p.d + "|" + sin(p.rival);
const fui = () => { const l = Boca.leer("juego-cancha", []); return Array.isArray(l) ? l.filter(p => p && p.d && p.rival) : []; };
const ponerFui = l => { l.sort((a, b) => a.d < b.d ? 1 : -1); const ok = guardar("juego-cancha", l); pintarCancha(); return ok; };
const resGoles = (a, b) => a > b ? "g" : a < b ? "p" : "e";
const deJugado = p => ({d: p.d, rival: p.rival, l: p.l, gf: p.gf, gc: p.gc, res: p.res, torneo: p.torneo, fase: p.fase, estadio: Boca.lugar(p), titulo: p.titulo, pen: p.pen, nota: ""});
const filaFui = p => Boca.fila({...p, torneoTxt: `${p.torneo ? p.torneo + ", " : ""}${anioDe(p.d)}${p.nota ? ". " + p.nota : ""}`}, {mes: true}).replace(/data-abrir="partido:[^"]*"/, `data-abrir="juego:fui:${esc(idFui(p))}"`);
function pintarCancha(){
  const caja = $(".jue-cancha"); if (!caja) return;
  const l = fui();
  if (!l.length){ caja.innerHTML = `<div class="cab"><h2>¿A cuáles fuiste?</h2></div><p class="bajada">Marcá los partidos que viste en la cancha y sabés cómo le va a Boca cuando vas vos.</p><div class="botones"><button type="button" class="boton" data-abrir="juego:cancha">${icono("mas", "chico")}Anotar un partido</button></div>`; return; }
  const b = Boca.balance(l), r = Boca.racha(l);
  const tit = b.pj === 1 ? `Fuiste una vez y Boca ${{g: "ganó", e: "empató", p: "perdió"}[l[0].res]}` : b.p === 0 ? `Con vos en la cancha, Boca no perdió nunca` : `Con vos en la cancha, Boca ganó ${b.g} de ${b.pj}`;
  // Contra el año entero: solo con los partidos de ese año que tiene la app
  const a = Boca.anioConPartidos(), t = Boca.temporada(a), mios = l.filter(p => anioDe(p.d) === a && t.lista.some(x => x.d === p.d)), bm = Boca.balance(mios);
  const datos = [`Hizo ${Boca.plural(b.gf, "gol", "goles")} y recibió ${b.gc}.`, r.invicto >= 3 && r.invicto < b.pj ? `Van ${r.invicto} seguidos sin perder.` : "", mios.length >= 3 ? `En ${a}, con vos sacó el ${Boca.numero(bm.efectividad)}% de los puntos; en todo el año, el ${Boca.numero(t.balance.efectividad)}%.` : ""].filter(Boolean).join(" ");
  caja.innerHTML = `<div class="cab"><h2>${tit}</h2></div>${b.pj > 1 ? `${Boca.graf.resultados(b)}${Boca.graf.leyenda()}` : ""}<p class="bajada">${datos}</p><div>${l.slice(0, 3).map(filaFui).join("")}${l.length > 3 ? `<details class="desplegable"><summary>Ver ${l.length - 3} más</summary><div>${l.slice(3).map(filaFui).join("")}</div></details>` : ""}</div><div class="botones"><button type="button" class="boton" data-abrir="juego:cancha">${icono("mas", "chico")}Anotar otro</button></div>`;
}
function abrirCancha(){
  const h = Boca.hoja({titulo: "¿A cuáles fuiste?", clase: "jue-hoja", html: `<div class="segmentos" role="group" aria-label="Cómo anotar"><button type="button" data-v="lista" aria-pressed="true">De la lista</button><button type="button" data-v="otro" aria-pressed="false">Uno más viejo</button></div><div class="jue-cuerpo"></div>`});
  const c = h.cuerpo.querySelector(".jue-cuerpo"); let cond = "L";
  const lista = () => {
    c.innerHTML = `${Boca.chips([["L", "De local"], ["V", "De visitante"], ["N", "Neutral"], ["todos", "Todos"]], cond, "Dónde se jugó")}<div class="jue-marcar"></div>`;
    const pinta = () => { const ya = new Set(fui().map(p => p.d)); const l = Boca.jugados().filter(p => cond === "todos" || p.l === cond); c.querySelector(".jue-marcar").innerHTML = l.map(p => `<label><input type="checkbox" value="${p.d}"${ya.has(p.d) ? " checked" : ""}><i aria-hidden="true">${icono("listo", "chico")}</i><span><strong>${esc(p.rival)}</strong><small>${Boca.fecha(p.d, "numero")}. ${esc(p.torneo)}</small></span><span class="tanteo">${p.gf}-${p.gc}</span>${Boca.res(p.res)}</label>`).join("") || Boca.vacio("Todavía no hay partidos de estos."); };
    Boca.elegir(c.querySelector(".chips"), v => { cond = v; pinta(); });
    c.querySelector(".jue-marcar").addEventListener("change", e => { const d = e.target.value, l = fui().filter(p => p.d !== d); if (e.target.checked){ const p = Boca.jugados().find(x => x.d === d); if (p) l.push(deJugado(p)); } ponerFui(l); });
    pinta();
  };
  const otro = () => {
    const rivales = [...new Set([...Boca.jugados().map(p => p.rival), ...Boca.fixture().map(p => p.r)])].sort((x, y) => x.localeCompare(y));
    c.innerHTML = `<form class="jue-viejo" novalidate>
      <label>Fecha<input class="campo" type="date" name="d" min="1913-01-01" max="${Boca.hoy()}" required></label>
      <label>Rival<input class="campo" name="rival" list="jue-rivales" maxlength="40" autocomplete="off" placeholder="River" required></label><datalist id="jue-rivales">${rivales.map(r => `<option value="${esc(r)}">`).join("")}</datalist>
      <div class="jue-par"><label>Goles de Boca<input class="campo" name="gf" inputmode="numeric" pattern="[0-9]*" maxlength="2" required></label><label>Goles del rival<input class="campo" name="gc" inputmode="numeric" pattern="[0-9]*" maxlength="2" required></label></div>
      <label>Dónde<select class="campo" name="l"><option value="L">En la Bombonera, de local</option><option value="V">De visitante</option><option value="N">En cancha neutral</option></select></label>
      <label>Torneo, si te acordás<input class="campo" name="torneo" maxlength="50" autocomplete="off"></label>
      <label>Algo para recordar<input class="campo" name="nota" maxlength="140" autocomplete="off" placeholder="Con quién fuiste, dónde estabas"></label>
      <p class="jue-error" role="alert" hidden></p><button type="submit" class="boton ancho">Anotarlo</button></form>`;
    c.querySelector("form").addEventListener("submit", e => {
      e.preventDefault(); const f = e.target, v = n => f.elements[n].value.trim(), gf = v("gf") === "" ? null : num(v("gf")), gc = v("gc") === "" ? null : num(v("gc")), er = c.querySelector(".jue-error");
      const mal = !/^\d{4}-\d\d-\d\d$/.test(v("d")) ? ["d", "Falta la fecha."] : v("d") > Boca.hoy() ? ["d", "Esa fecha todavía no llegó."] : !v("rival") ? ["rival", "Falta el rival."] : gf === null ? ["gf", "Falta cuántos goles hizo Boca."] : gc === null ? ["gc", "Falta cuántos goles hizo el rival."] : null;
      er.hidden = !mal; if (mal){ er.textContent = mal[1]; f.elements[mal[0]].focus(); return; }
      const p = {d: v("d"), rival: v("rival"), l: v("l"), gf, gc, res: resGoles(gf, gc), torneo: v("torneo"), nota: v("nota"), estadio: v("l") === "L" ? "La Bombonera" : "", mio: true};
      const l = fui(); if (l.some(x => x.d === p.d)){ er.hidden = false; er.textContent = "Ese día ya lo tenés anotado."; return; }
      l.push(p); if (ponerFui(l)){ Boca.cartel("Anotado"); h.cerrar(); }
    });
  };
  Boca.elegir(h.cuerpo.querySelector(".segmentos"), v => v === "lista" ? lista() : otro()); lista();
}
function abrirFui(id){
  const p = fui().find(x => idFui(x) === id); if (!p) return;
  const enApp = Boca.jugados().some(x => x.d === p.d);
  const h = Boca.hoja({titulo: Boca.resultado(p), html: `<p class="bajada">${esc(Boca.mayuscula(Boca.fecha(p.d)))} de ${anioDe(p.d)}. ${esc([p.torneo, p.fase && p.fase.toLowerCase()].filter(Boolean).join(", "))}${p.torneo ? "." : ""}</p>
    <label class="jue-nota">Algo para recordar<textarea class="campo" rows="3" maxlength="140" placeholder="Con quién fuiste, dónde estabas">${esc(p.nota || "")}</textarea></label>
    <div class="botones"><button type="button" class="boton" data-ok>Guardar</button>${enApp ? `<button type="button" class="boton linea" data-abrir="partido:${esc(p.d)}">Ver el partido</button>` : ""}<button type="button" class="boton linea" data-quita>Quitar de mi lista</button></div>`});
  h.cuerpo.addEventListener("click", e => {
    if (e.target.closest("[data-ok]")){ const l = fui(), x = l.find(y => idFui(y) === id); if (x) x.nota = h.cuerpo.querySelector("textarea").value.trim(); if (ponerFui(l)) Boca.cartel("Guardado"); h.cerrar(); }
    if (e.target.closest("[data-quita]")){ ponerFui(fui().filter(y => idFui(y) !== id)); Boca.cartel("Lo saqué de tu lista"); h.cerrar(); }
  });
}

/* ============================ Copia de seguridad ============================ */
const RECORDS = ["juego-quien-cara", "juego-quien-numero", ...TEMAS.map(t => "juego-trivia-" + t[0])];
async function exportar(){
  const j = {app: "boca", version: 1, hecha: Boca.ahora().toISOString(), cancha: fui(), pronosticos: pronos(), dia: Boca.leer("juego-dia", null), cuentas: cuentas(), records: Object.fromEntries(RECORDS.map(k => [k, Boca.leer(k, null)]).filter(x => x[1]))};
  const txt = JSON.stringify(j, null, 1), nombre = `boca-copia-${Boca.hoy()}`;
  const hecho = () => { Boca.guardar("juego-copia", Boca.hoy()); pintarCopia(); };
  for (const [ext, tipo] of [["json", "application/json"], ["txt", "text/plain"]]){
    const f = new File([txt], `${nombre}.${ext}`, {type: tipo});
    if (!conMouse() && navigator.canShare && navigator.canShare({files: [f]})) try { await navigator.share({files: [f]}); hecho(); return; } catch(e){ if (e && e.name === "AbortError") return; break; }
  }
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([txt], {type: "application/json"})); a.download = nombre + ".json"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4);
  Boca.cartel("Copia guardada en Descargas"); hecho();
}
// Lo de afuera se revisa campo por campo: solo entra lo que tiene la forma justa
const corta = (t, n) => typeof t === "string" ? t.slice(0, n) : "", esDia = d => /^\d{4}-\d\d-\d\d$/.test(d) && !isNaN(Date.parse(d)), entero = n => Number.isInteger(n) && n >= 0 && n < 1e5 ? n : 0;
function limpiarCopia(j){
  if (!j || j.app !== "boca" || j.version !== 1) return null;
  const cancha = (Array.isArray(j.cancha) ? j.cancha : []).filter(p => p && esDia(p.d) && typeof p.rival === "string" && p.rival.trim() && num(p.gf) !== null && num(p.gc) !== null).slice(0, 3000).map(p => ({d: p.d, rival: corta(p.rival, 60), l: /^[LVN]$/.test(p.l) ? p.l : "L", gf: num(p.gf), gc: num(p.gc), res: resGoles(num(p.gf), num(p.gc)), torneo: corta(p.torneo, 60), fase: corta(p.fase, 60), estadio: corta(p.estadio, 90), titulo: corta(p.titulo, 60), pen: Array.isArray(p.pen) && p.pen.length === 2 && p.pen.every(x => num(x) !== null) ? p.pen.map(num) : null, nota: corta(p.nota, 140), ...(p.mio ? {mio: true} : {})}));
  const pro = {}; Object.values(j.pronosticos && typeof j.pronosticos === "object" ? j.pronosticos : {}).slice(0, 2000).forEach(p => { if (!p || !esDia(p.d) || num(p.b) === null || num(p.v) === null || ![p.c, p.n, p.r].every(x => typeof x === "string")) return; const q = {d: p.d, c: corta(p.c, 60), n: corta(p.n, 60), r: corta(p.r, 60), l: /^[LVN]$/.test(p.l) ? p.l : "L", b: num(p.b), v: num(p.v), puesto: corta(p.puesto, 30)}; if (num(p.gf) !== null && num(p.gc) !== null && esDia(p.jd)) Object.assign(q, {gf: num(p.gf), gc: num(p.gc), jd: p.jd}); pro[clavePro(q)] = q; });
  const c = j.cuentas || {}, cu = {jugados: entero(c.jugados), ganados: entero(c.ganados), racha: entero(c.racha), mejor: entero(c.mejor), ultimo: esDia(c.ultimo) ? c.ultimo : "", en: Array.from({length: 6}, (_, i) => entero(c.en && c.en[i]))};
  const rec = {}; RECORDS.forEach(k => { const r = j.records && j.records[k]; if (r) rec[k] = {record: Math.min(10, entero(r.record)), rondas: entero(r.rondas)}; });
  const d = j.dia, dia = d && esDia(d.d) && typeof d.clave === "string" && Array.isArray(d.intentos) && d.intentos.length <= INTENTOS && d.intentos.every(x => typeof x === "string") ? {d: d.d, clave: corta(d.clave, 60), intentos: d.intentos.map(x => corta(x, 60)), fin: d.fin === "si" || d.fin === "no" ? d.fin : ""} : null;
  return {cancha, pro, cu, rec, dia};
}
async function importar(f){
  let j = null; try { if (f.size < 5e6) j = limpiarCopia(JSON.parse(await f.text())); } catch(e){}
  if (!j){ Boca.cartel("Ese archivo no es una copia de esta app."); return; }
  // Suma sin borrar: lo que ya está en este teléfono manda
  const l = fui(), dias = new Set(l.map(p => p.d)), nuevos = j.cancha.filter(p => !dias.has(p.d) && dias.add(p.d)), o = pronos(), prev = Object.keys(o).length;
  guardar("juego-pronosticos", {...j.pro, ...o}); const np = Object.keys(pronos()).length - prev;
  if (j.cu.jugados > cuentas().jugados){ guardar("juego-dia-cuentas", j.cu); if (j.dia && j.dia.d === Boca.hoy()) guardar("juego-dia", j.dia); }
  for (const k in j.rec){ const r = Boca.leer(k, {record: 0, rondas: 0}); guardar(k, {record: Math.max(r.record || 0, j.rec[k].record), rondas: Math.max(r.rondas || 0, j.rec[k].rondas)}); }
  ponerFui(l.concat(nuevos)); borrador = null; pintarPro(); pintarFilas(); if (D.tapado) armarDia();
  Boca.cartel(nuevos.length || np ? `Listo: sumé ${[nuevos.length && Boca.plural(nuevos.length, "partido", "partidos"), np && Boca.plural(np, "pronóstico", "pronósticos")].filter(Boolean).join(" y ")}` : "Listo. Ya tenías todo.");
}
function pintarCopia(){
  const c = $(".jue-copia"); if (!c) return; const u = Boca.leer("juego-copia", "");
  c.innerHTML = `<h3>No pierdas lo tuyo</h3><p class="sub">Tus partidos, pronósticos y récords viven solo en este aparato. Bajá una copia y sumala en otro, o acá si cambiás de teléfono.${u ? ` La última es del ${Boca.fecha(u, "numero")}.` : ""}</p><div class="botones"><button type="button" class="boton linea" data-exporta>Guardar una copia</button><label class="boton linea jue-archivo">Traer una copia<input type="file" accept=".json,.txt,application/json,text/plain" data-importa></label></div>`;
}

/* ============================ La vista ============================ */
function pintarFilas(){
  const c = $(".jue-juegos"); if (!c) return;
  const r = k => (Boca.leer(k, {}) || {}).record || 0, q = Math.max(r("juego-quien-cara"), r("juego-quien-numero")), t = Math.max(...TEMAS.map(x => r("juego-trivia-" + x[0])));
  c.innerHTML = [["quien", "¿Quién es?", "Reconocé al plantel por la cara o por el número.", q], ["trivia", "Trivia", "Diez preguntas de títulos, ídolos, River e historia.", t]].map(([k, n, x, rec]) => `<button type="button" class="jue-juego" data-abrir="juego:${k}"><span><strong>${n}</strong><small>${x}</small></span>${rec ? `<span class="jue-rec"><b>${rec}</b><small>de 10, tu récord</small></span>` : `<span class="jue-rec"><b>Jugar</b></span>`}${icono("adelante")}</button>`).join("");
}
Boca.triviaBanco = banco; // para revisar las preguntas en las pruebas
Boca.abridor("juego", id => {
  const [q, ...r] = String(id || "").split(":");
  if (q === "quien") return abrirQuien(r[0]);
  if (q === "trivia") return abrirTrivia();
  if (q === "cancha") return abrirCancha();
  if (q === "fui") return abrirFui(r.join(":"));
  Boca.ir("juego");
});
Boca.vista("juego", {
  montar(caja){
    raiz = caja;
    caja.innerHTML = `${Boca.cabeza({titulo: "Juegos", volver: "#plantel", volverTexto: "Plantel", html: '<div class="jue-dia"></div>'})}
      <div class="cont jue-grilla"><div><section class="seccion jue-pro" aria-label="Mi pronóstico"></section><section class="seccion jue-copia" aria-label="Copia de seguridad"></section></div>
      <div><section class="seccion jue-mas" aria-label="Más juegos"><h2>Para un rato</h2><div class="jue-juegos"></div></section><section class="seccion jue-cancha" aria-label="Mi cancha"></section></div></div>`;
    caja.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.gol || b.hasAttribute("data-guarda")) tocarPro(b);
      else if (b.hasAttribute("data-comparte")) compartirDia();
      else if (b.hasAttribute("data-exporta")) exportar();
    });
    caja.addEventListener("change", e => { if (e.target.matches("[data-importa]") && e.target.files[0]){ importar(e.target.files[0]); e.target.value = ""; } });
    prenderDia(); pintarPro(); pintarFilas(); pintarCancha(); pintarCopia();
  },
  mostrar(){ if (D.hoy && D.hoy !== Boca.hoy()) armarDia(); }
});
Boca.al("partidos", () => { if (raiz){ pintarPro(); pintarCancha(); } });
const revisar = () => { const p = raiz && Boca.proximo(); if (p && cerrado !== null && empezo(p) !== cerrado) pintarPro(); };
Boca.al("vivo", revisar); Boca.al("minuto", revisar);
Boca.al("dia", () => { if (raiz){ if (D.tapado) armarDia(); pintarPro(); } });
})();
