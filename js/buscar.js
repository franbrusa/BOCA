// Búsqueda global. Abre con la lupa, con "/" o con Ctrl+K (Cmd+K). Sin tildes, flechas y Enter.
(function(){
"use strict";
const {esc, icono} = Boca;
const sin = t => Boca.sinTilde(t);
// Cada cosa: {g: grupo, t: título, s: segundo renglón, x: más palabras para encontrarla, abre|link|fuera, dibujo}
const SECCIONES = [
  ["Próximos partidos", "fixture/viene", "fixture", "fixture calendario agenda agendar que viene cuando juega proximo horario hora libertadores 2027 cuando arranca empieza falta definir", "Todo el fixture"],
  ["Partidos jugados", "fixture/jugados", "fixture", "resultados historial jugados anteriores", "Resultados con su detalle"],
  ["Números del año", "fixture/numeros", "grafico", "estadisticas numeros goles racha efectividad graficos", "Balance, goles y rachas"],
  ["Tablas", "fixture/tablas", "lista", "tabla posiciones puntos zona grupo anual descenso", "Posiciones"],
  ["Noticias", "noticias", "noticias", "titulares novedades mercado pases refuerzos rumores politica", "Titulares, mercado y club"],
  ["Plantel", "plantel/jugadores", "plantel", "jugadores equipo camisetas numeros", "Todos los jugadores"],
  ["El once", "plantel/once", "cancha", "formacion titulares pizarra armar equipo", "Armá tu equipo"],
  ["Goles del plantel", "plantel/goles", "pelota", "goleadores goles asistencias", "Quién hizo los goles"],
  ["Títulos", "club/titulos", "copa", "copas estrellas campeon vitrina libertadores", "Todas las estrellas"],
  ["Ídolos", "club/idolos", "estrella", "leyendas historicos", "Los que hicieron historia"],
  ["Historia", "club/historia", "reloj", "historia fundacion linea de tiempo", "Desde 1905"],
  ["Camisetas", "club/camisetas", "plantel", "remeras camisetas historicas sponsor marca", "Las de cada época"],
  ["Boca y River", "club/river", "cancha", "superclasico clasico river historial gallinas monumental", "El historial"],
  ["La Bombonera", "club/bombonera", "cancha", "estadio cancha 3d tribunas brandsen", "El estadio por dentro"],
  ["Ir a la cancha", "club/cancha", "lugar", "entradas socio socios carnet cuota como llegar colectivo museo ver tele tv", "Entradas, socios y cómo llegar"],
  ["El club hoy", "club/hoy", "club", "obras plata deuda riquelme dirigencia presidente balance", "Obras, plata y dirigencia"],
  ["Dónde ver la Libertadores 2027", "club/cancha", "cancha", "canal donde ver tele tv television transmision pasan libertadores", "Quién la pasa, en Ir a la cancha"],
  ["Más Boca", "club/mas", "club", "femenino reserva basquet basket inferiores gladiadoras", "Femenino, reserva y básquet"],
  ["Juegos", "juego", "juego", "jugar jugador del dia pronostico prode mi cancha copia de seguridad", "Jugador del día, pronóstico y tu cancha"]
];
const JUEGOS = [["Trivia", "juego:trivia", "preguntas trivia quiz juego"], ["¿Quién es?", "juego:quien", "quien es adivinar cara juego"], ["Anotar un partido al que fui", "juego:cancha", "mi cancha fui estuve anotar asistencia"]];
const GRUPOS = ["Secciones", "Jugadores", "Partidos", "Títulos", "Ídolos", "Historia", "Noticias"], TOPE = 4;
const dia = d => { const f = Boca.fecha(d, "completa"); return `${f} ${f.replace(/ de /g, " ")} ${Boca.fecha(d, "chica")} ${Boca.fecha(d, "numero")}`; };
const limpio = t => String(t || "").replace(/\*\*/g, "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1");
const plano = t => sin(limpio(t)).replace(/[^a-z0-9/]+/g, " ").trim();
let indice = null, fijos = null;
function armar(){
  const l = [], mas = o => l.push(o);
  SECCIONES.forEach(([t, link, ico, x, s]) => mas({g: 0, t, s, x, link: "#" + link, dibujo: icono(ico)}));
  JUEGOS.forEach(([t, abre, x]) => mas({g: 0, t, s: "Juegos", x, abre, dibujo: icono("juego")}));
  Boca.jugadores().forEach(j => mas({g: 1, t: j.nombre, s: `${Boca.PUESTOS[j.puesto][0]}, camiseta ${j.n}`, x: `${j.pais} ${j.n} ${Boca.PUESTOS[j.puesto].join(" ")}`, abre: "jugador:" + j.n, dibujo: Boca.cara(j, 40)}));
  const clasico = r => Boca.mismoClub(r, "River") ? "superclasico clasico river plate" : Boca.esClasico(r) ? "clasico" : "";
  Boca.pendientes().forEach((p, i) => mas({g: 2, o: i / 1e3, t: Boca.cruce(p), s: `${Boca.mayuscula(Boca.fecha(p.d))}. ${p.c}, ${p.n.toLowerCase()}`, x: `${dia(p.d)} ${Boca.condicion(p)} proximo ${clasico(p.r)}${i ? "" : " canal donde ver tele tv television transmision quien lo pasa"}`, abre: "partido:" + p.d, dibujo: Boca.escudo(p.r)}));
  Boca.jugados().forEach((p, i) => mas({g: 2, o: .2 + i / 1e3, t: Boca.resultado(p), s: `${Boca.fecha(p.d, "completa")}. ${p.torneoTxt || p.torneo}`, x: `${dia(p.d)} ${Boca.condicion(p)} ${p.estadio} ${p.titulo} ${Boca.resTexto(p.res)} ${p.gf}-${p.gc} ${clasico(p.rival)}`, lejos: p.detalle.map(d => d[1]).join(" "), abre: "partido:" + p.d, dibujo: Boca.escudo(p.rival)}));
  (typeof NOTAS === "undefined" ? [] : NOTAS).forEach((n, i) => mas({g: 6, o: i / 1e3, t: n.t, s: `${Boca.CATEGORIAS[n.cat] || "Noticias"}, ${n.f}`, x: n.est, lejos: n.x, abre: "nota:" + i, dibujo: icono("noticias")}));
  (typeof MERCADO === "undefined" ? [] : ["llegan", "salen"].flatMap(k => MERCADO[k].map((m, i) => [m, `${k}-${i}`]))).forEach(([m, id]) => mas({g: 6, o: .3, t: m.j, s: `Mercado. ${m.est}`, x: `mercado pase ${m.de || ""}`, lejos: m.x, abre: "mercado:" + id, dibujo: icono("persona")}));
  Boca.titulares().notas.forEach((n, i) => mas({g: 6, o: .5 + i / 1e3, t: n.t, s: `${n.m}${n.f ? ", " + Boca.hace(n.f) : ""}`, x: "", fuera: n.u, dibujo: icono("afuera")}));
  if (fijos){
    const [T, I, H] = fijos;
    if (T) T.titulos.slice().reverse().forEach((t, i) => mas({g: 3, o: i / 1e3, t: `${t.torneo}${/\d{4}/.test(t.torneo) ? "" : " " + t.anio}`, s: [t.rival_final && `Final con ${t.rival_final}`, t.dt && `DT: ${t.dt}`].filter(Boolean).join(". ") || `Título número ${t.n}`, x: `${t.anio} ${t.fecha_consagracion ? dia(t.fecha_consagracion) : ""} ${t.tipo} titulo campeon copa ${t.resultado || ""}`, abre: "titulo:" + t.n, dibujo: icono("copa")}));
    if (I) I.idolos.forEach((i, k) => mas({g: 4, o: k / 1e3, t: i.nombre, s: [i.apodo, i.epoca && i.epoca.replace(/; /g, ", ")].filter(Boolean).join(". "), x: `${i.puesto || ""} ${i.rol === "DT" ? "tecnico entrenador" : ""} idolo`, lejos: i.frase, abre: "idolo:" + i.nombre, dibujo: icono("estrella")}));
    if (H) H.hitos.forEach((h, k) => mas({g: 5, o: k / 1e3, t: h.titulo, s: h.fecha, x: String(h.anio), lejos: h.texto, abre: "hito:" + k, dibujo: icono("reloj")}));
  }
  l.forEach(o => { o.pt = plano(o.t); o.ps = plano(`${o.s} ${o.x}`); o.pl = plano(o.lejos); });
  return l;
}
// Todas las palabras tienen que estar. Vale más si están en el título y al principio de una palabra.
function buscar(q){
  const todo = plano(q); let ps = todo.split(" ").filter(Boolean); if (!ps.length) return [];
  if (ps.length > 1) ps = ps.filter(p => !/^(de|del|la|el|los|las|y|a|con|en)$/.test(p)); if (!ps.length) ps = [todo];
  // un número corto (día, camiseta) tiene que estar entero: "2" no es "2026"
  const dar = (texto, p) => /^\d{1,2}$/.test(p) ? ((" " + texto + " ").includes(" " + p + " ") ? 3 : 0) : texto.startsWith(p) ? 3 : texto.includes(" " + p) ? 2 : p.length > 2 && texto.includes(p) ? 1 : 0;
  return indice.map(o => {
    let s = 0;
    for (const p of ps){ const d = dar(o.pt, p), a = d && o.g === 2 ? (d > 1 ? 12 : 4) : d * 4 + (d > 1 && !o.g ? 6 : 0), b = a ? 0 : dar(o.ps, p) ? 3 : 0, c = a || b ? 0 : p.length > 2 && (" " + o.pl).includes(" " + p) ? 1 : 0; if (!a && !b && !c) return null; s += a + b + c; }
    if (o.pt === todo) s += 12; else if (ps.length > 1 && o.pt.includes(todo)) s += 5; else if (ps.length > 1 && (" " + o.ps).includes(" " + todo)) s += 14;
    return {...o, p: s / ps.length - (o.o || 0)};
  }).filter(Boolean).sort((a, b) => b.p - a.p);
}
// Marca lo que coincide, aunque esté escrito con tilde
function marcar(t, q){
  const chico = sin(t); if (chico.length !== t.length) return esc(t);
  const ps = plano(q).split(" ").filter(p => p.length > 1), tramos = [];
  ps.forEach(p => { let i = -1; const ini = [...chico.matchAll(/[a-z0-9]+/g)].find(m => m[0].startsWith(p)); i = ini ? ini.index : p.length > 2 ? chico.indexOf(p) : -1; if (i >= 0 && !tramos.some(x => i < x[1] && i + p.length > x[0])) tramos.push([i, i + p.length]); });
  let r = "", k = 0; tramos.sort((a, b) => a[0] - b[0]).forEach(([a, b]) => { r += esc(t.slice(k, a)) + "<mark>" + esc(t.slice(a, b)) + "</mark>"; k = b; });
  return r + esc(t.slice(k));
}
Boca.abridor("hito", async k => {
  const H = await Boca.datos("historia").catch(() => null), h = H && H.hitos[k]; if (!h) return;
  Boca.hoja({titulo: h.titulo, html: `<p class="t4">${esc(h.fecha)}</p><p>${Boca.texto(h.texto)}</p>${h.dudoso ? '<p class="aviso">Las fuentes no coinciden del todo en este dato.</p>' : ""}${Boca.fuente(h.fuente)}<a class="boton linea" href="#club/historia">Ver toda la historia</a>`});
});
let abierta = null;
Boca.abridor("buscar", (inicial, boton) => {
  if (abierta && abierta.abierta()){ return; }
  indice = armar();
  const h = abierta = Boca.hoja({titulo: "Buscar", clase: "bus-hoja", html: `<div class="bus-campo">${icono("lupa")}<input class="campo" type="search" id="bus-q" placeholder="Jugador, rival, título, año" autocomplete="off" autocorrect="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" role="combobox" aria-label="Buscar en la app" aria-expanded="true" aria-controls="bus-lista" aria-autocomplete="list"><button type="button" class="boton-icono" aria-label="Borrar" hidden>${icono("cerrar", "chico")}</button></div><p class="oculto" role="status"></p><div class="bus-lista" id="bus-lista" role="listbox" aria-label="Resultados"></div>`,
    alCerrar(){ if (vv) vv.removeEventListener("resize", tecla); suelta(); }});
  const campo = h.cuerpo.querySelector("input"), lista = h.cuerpo.querySelector(".bus-lista"), borra = h.cuerpo.querySelector(".bus-campo button"), voz = h.cuerpo.querySelector('[role="status"]');
  const abiertos = new Set(); let activo = -1, filas = [], q = "";
  // En el iPhone el teclado tapa la parte de abajo: la lista deja ese lugar libre
  const vv = window.visualViewport, tecla = () => h.caja.style.setProperty("--bus-teclado", Math.max(0, Math.round(innerHeight - vv.height)) + "px");
  if (vv){ vv.addEventListener("resize", tecla); tecla(); }
  const fila = o => { const i = filas.push(o) - 1, a = o.link ? `a href="${o.link}"` : o.fuera ? `a href="${esc(o.fuera)}" target="_blank" rel="noopener"` : `button type="button" data-abrir="${esc(o.abre)}"`; return `<${a} class="bus-fila" role="option" id="bus-${i}" data-i="${i}" tabindex="-1" aria-selected="false"><span class="bus-dib">${o.dibujo}</span><span><strong>${marcar(o.t, q)}</strong>${o.s ? `<small>${marcar(o.s, q)}</small>` : ""}</span></${a.split(" ")[0]}>`; };
  const grupo = (t, l, resto, g) => `<div role="group" aria-label="${esc(t)}"><h3 class="t4" aria-hidden="true">${esc(t)}</h3>${l.map(fila).join("")}${resto ? `<button type="button" class="bus-mas" data-mas="${g}" tabindex="-1">Ver ${resto} más</button>` : ""}</div>`;
  const pintar = guarda => {
    q = campo.value.trim(); borra.hidden = !campo.value; filas = [];
    if (!plano(q)){
      const rec = Boca.leer("buscar-ultimas", []);
      lista.innerHTML = (rec.length ? `<div><h3 class="t4">Lo último que buscaste</h3><div class="bus-ult">${rec.map(r => `<button type="button" class="chip" data-q="${esc(r)}" tabindex="-1">${esc(r)}</button>`).join("")}</div></div>` : "") + grupo("Ir a", ["#fixture/viene", "#fixture/tablas", "#club/river", "#club/cancha", "#juego"].map(k => indice.find(o => o.link === k)).filter(Boolean));
      voz.textContent = "";
    } else {
      const r = buscar(q), por = {}; r.forEach(o => (por[o.g] = por[o.g] || []).push(o));
      // Primero el próximo partido, si es lo que busca (canal, rival, fecha); después las secciones
      const va = g => g === "2" && por[g][0].o === 0 ? 2 : g === "0" ? 1 : 0;
      const orden = Object.keys(por).sort((a, b) => va(b) - va(a) || por[b][0].p - por[a][0].p || a - b), solo = orden.length === 1;
      lista.innerHTML = orden.map(g => { const l = por[g], n = abiertos.has(g) ? 60 : solo ? 8 : TOPE; return grupo(GRUPOS[g], l.slice(0, n), abiertos.has(g) ? 0 : Math.max(0, l.length - n), g); }).join("") || `<div class="vacio"><p>No encontré nada con «${esc(q)}».</p><p>Probá con un apellido, un rival o un año.</p></div>`;
      voz.textContent = r.length ? Boca.plural(r.length, "resultado", "resultados") : "Sin resultados";
    }
    if (guarda) marca(Math.min(activo, filas.length - 1)); else { marca(q && filas.length ? 0 : -1); h.cuerpo.scrollTop = 0; }
  };
  const marca = i => {
    activo = i; lista.querySelectorAll('[aria-selected="true"]').forEach(x => x.setAttribute("aria-selected", "false"));
    const f = i >= 0 && lista.querySelector(`#bus-${i}`);
    if (f){ f.setAttribute("aria-selected", "true"); campo.setAttribute("aria-activedescendant", "bus-" + i); if (i) f.scrollIntoView({block: "nearest"}); else h.cuerpo.scrollTop = 0; } else campo.removeAttribute("aria-activedescendant");
  };
  const recordar = () => { if (q.length < 2) return; const l = Boca.leer("buscar-ultimas", []).filter(x => sin(x) !== sin(q)); l.unshift(q); Boca.guardar("buscar-ultimas", l.slice(0, 5)); };
  campo.addEventListener("input", () => { abiertos.clear(); pintar(); });
  campo.addEventListener("keydown", e => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp"){ e.preventDefault(); if (filas.length) marca((activo + (e.key === "ArrowDown" ? 1 : -1) + (activo < 0 && e.key === "ArrowUp" ? 1 : 0) + filas.length) % filas.length); }
    if (e.key === "Enter"){ e.preventDefault(); const f = lista.querySelector(`#bus-${activo}`); if (f) f.click(); else campo.blur(); }
  });
  borra.addEventListener("click", () => { campo.value = ""; abiertos.clear(); pintar(); campo.focus(); });
  lista.addEventListener("click", e => {
    const m = e.target.closest("[data-mas]"), u = e.target.closest("[data-q]");
    if (m){ abiertos.add(m.dataset.mas); pintar(true); return; }
    if (u){ campo.value = u.dataset.q; pintar(); return; }
    if (e.target.closest(".bus-fila")) recordar();
  });
  lista.addEventListener("pointermove", e => { if (e.pointerType !== "mouse") return; const f = e.target.closest(".bus-fila"); if (f && +f.dataset.i !== activo){ lista.querySelectorAll('[aria-selected="true"]').forEach(x => x.setAttribute("aria-selected", "false")); activo = +f.dataset.i; f.setAttribute("aria-selected", "true"); campo.setAttribute("aria-activedescendant", f.id); } });
  const rehacer = () => { indice = armar(); pintar(true); }, sueltas = [Boca.al("titulares", rehacer), Boca.al("partidos", rehacer)], suelta = () => sueltas.forEach(f => f());
  if (inicial) campo.value = inicial;
  pintar(); campo.focus({preventScroll: true});
  if (!fijos || !fijos.every(Boolean)) Promise.all(["titulos", "idolos", "historia"].map(n => Boca.datos(n).catch(() => null))).then(r => { fijos = r; if (h.abierta()) rehacer(); });
});
document.addEventListener("keydown", e => {
  const escribiendo = e.target.closest && e.target.closest("input,textarea,select,[contenteditable]");
  const barra = e.key === "/" && !e.metaKey && !e.ctrlKey && !e.altKey && !escribiendo && !Boca.hayHoja(), k = (e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "k";
  if (!barra && !k) return;
  e.preventDefault(); Boca.abrir("buscar", "");
});
})();
