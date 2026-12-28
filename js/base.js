// Núcleo de la app: window.Boca. Lo usan todas las secciones. Los datos que cambian están en el bloque DATOS de index.html.
(function(){
"use strict";
const Boca = window.Boca = {};
const D = document, $ = id => D.getElementById(id), raizHTML = D.documentElement;
const quieto = matchMedia("(prefers-reduced-motion:reduce)");
Boca.quieto = () => quieto.matches; // true si pidió menos movimiento
// La versión del diseño va en la dirección (base.js?v=abc) y la pone herramientas/version.js. Lo que se baja después usa la misma: nunca se mezclan dos.
const VERSION = ((D.currentScript && D.currentScript.src) || "").split("?")[1] || "", conVersion = u => VERSION && /^(js|datos)\//.test(u) ? u + "?" + VERSION : u;

/* ---------- Texto y HTML ---------- */
const esc = Boca.esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const esWeb = u => /^https?:\/\//i.test(u || "");
const link = Boca.link = (texto, url) => esWeb(url) ? `<a href="${esc(url)}" target="_blank" rel="noopener">${esc(texto)}</a>` : esc(texto);
Boca.sinTilde = t => String(t ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
Boca.mayuscula = t => String(t).replace(/^./, c => c.toUpperCase());
Boca.plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
Boca.numero = (n, dec) => Number(n).toLocaleString("es-AR", {maximumFractionDigits: dec || 0});
// "[nombre](https://...)" se vuelve link y "**así**" negrita. Es el formato de los textos del bloque DATOS.
Boca.texto = t => esc(t).replace(/(^|[\s(;,:])(\d{1,2}-\d{1,2})(?![\w\/%-])/g, '$1<span class="junto">$2</span>').replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/\[([^\]]+)\]\((https?:[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
const MEDIOS = {"elgrafico.com.ar":"El Gráfico","en.wikipedia.org":"Wikipedia en inglés","es.wikipedia.org":"Wikipedia","goal.com":"Goal","historiadeboca.com.ar":"Historia de Boca","mail.historiadeboca.com.ar":"Historia de Boca","footballtransfers.com":"FootballTransfers","442.perfil.com":"442","ninos.kiddle.co":"Kiddle","lanacion.com.ar":"La Nación","museoboquense.com":"Museo de la Pasión Boquense","museoboquense.nubizatesw.com.ar":"Museo de la Pasión Boquense","rsssf.org":"RSSSF","stadiumdb.com":"StadiumDB","labrujula24.com":"La Brújula 24","yoxeneize.com":"Yoxeneize","footballkitarchive.com":"Football Kit Archive","losandes.com.ar":"Los Andes","c5n.com":"C5N","lacapital.com.ar":"La Capital","lacapitalmdp.com":"La Capital de Mar del Plata","eleconomista.com.ar":"El Economista","billiken.lat":"Billiken","90min.com":"90min","minutouno.com":"Minuto Uno","infobae.com":"Infobae","espndeportes.espn.com":"ESPN","espn.com.ar":"ESPN","espn.com":"ESPN","elliberal.com.ar":"El Liberal","bolavip.com":"Bolavip","ambito.com":"Ámbito","planetabj.com":"Planeta Boca Juniors","mdzol.com":"MDZ","lagaceta.com.ar":"La Gaceta","diariopanorama.com":"Diario Panorama","canal26.com":"Canal 26","unosantafe.com.ar":"Uno Santa Fe","turismo.buenosaires.gob.ar":"Turismo Buenos Aires","noticiasargentinas.com":"Noticias Argentinas","lanumero12.com.ar":"La Número 12","laliganacional.com.ar":"La Liga Nacional","footyheadlines.com":"Footy Headlines","elintransigente.com":"El Intransigente","cronista.com":"El Cronista","buenosairesherald.com":"Buenos Aires Herald","winsports.co":"Win Sports","viapais.com.ar":"Vía País","vavel.com":"VAVEL","urgente24.com":"Urgente 24","trivela.com.br":"Trivela","revistasoloboca.com.ar":"Revista Solo Boca","primicias.ec":"Primicias","newsdigitales.com":"NewsDigitales","marcapersonalweb.com.ar":"Marca Personal","ladiaria.com.uy":"la diaria","futdados.com":"Futdados","fotmob.com":"FotMob","elsol.com.ar":"El Sol","ellitoral.com":"El Litoral","deportv.gob.ar":"DeporTV","contextotucuman.com":"Contexto Tucumán","conclusion.com.ar":"Conclusión","derechadiario.com.ar":"La Derecha Diario","x.com":"X","twitter.com":"X","instagram.com":"Instagram","facebook.com":"Facebook","es-us.noticias.yahoo.com":"Yahoo"};
Boca.medio = url => { try { const h = new URL(url).hostname.replace(/^(www|m)\./, ""); return MEDIOS[h] || h; } catch(e){ return ""; } };
// fuente("texto con [link](..)") · fuente("https://...") · fuente([["Nombre","https://...","aclaración"], "https://..."], "al 27/12/2026")
Boca.fuente = (f, corte) => {
  if (!f || (Array.isArray(f) && !f.length)) return "";
  const pie = corte ? ` ${esc(Boca.mayuscula(corte))}.` : "";
  if (typeof f === "string" && !esWeb(f)) return `<p class="fuente">${/^(Fuente|Base|Es |En la |Según|Apertura|Boca|Fundación)/.test(f) ? "" : "Fuente: "}${Boca.texto(f)}${pie}</p>`;
  const vistos = new Set(), l = [].concat(typeof f === "string" ? [f] : f).map(x => typeof x === "string" ? [Boca.medio(x), x] : x)
    .filter(x => x && x[0] && !vistos.has(x[0] + (x[2] || "")) && vistos.add(x[0] + (x[2] || "")));
  if (l.length > 3) return `<details class="fuente fuentes"><summary>${l.length} fuentes${corte ? ". " + esc(Boca.mayuscula(corte)) : ""}</summary><ul>${l.map(x => `<li>${link(x[0] + (x[2] ? ` (${x[2]})` : ""), x[1])}</li>`).join("")}</ul></details>`;
  return `<p class="fuente">${l.length > 1 ? "Fuentes" : "Fuente"}: ${l.map(x => link(x[0], x[1]) + (x[2] ? ` (${esc(x[2])})` : "")).join(", ")}.${pie}</p>`;
};

/* ---------- Íconos: un solo estilo, de trazo ---------- */
const ICO = {
  inicio:'<path d="M4 11l8-7 8 7v9h-6v-6h-4v6H4z"/>', fixture:'<path d="M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5"/>', noticias:'<path d="M4 5h13v15H6a2 2 0 0 1-2-2zM17 9h3v9a2 2 0 0 1-2 2h-1M7.500 9h6M7.500 12.500h6M7.500 16h4"/>',
  plantel:'<path d="M8.500 4L3 7l2 5 2.500-1v9h9v-9l2.500 1 2-5-5.500-3c-.8 1.500-2 2.200-3.500 2.200S9.300 5.500 8.500 4z"/>', club:'<path d="M12 21c5-2 7-5 7-10V5l-3.500-1L12 5.500 8.500 4 5 5v6c0 5 2 8 7 10zM5 10h14M5 14h13"/>',
  lupa:'<circle cx="10.500" cy="10.500" r="6.500"/><path d="M15.500 15.500L21 21"/>', luna:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', sol:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2.500M12 19v2.500M2.500 12H5M19 12h2.500M5.300 5.300L7 7M17 17l1.700 1.700M18.700 5.300L17 7M7 17l-1.700 1.700"/>',
  recargar:'<path d="M20 11a8 8 0 1 0-2.300 5.700M20 4v7h-7"/>', cerrar:'<path d="M5 5l14 14M19 5L5 19"/>', atras:'<path d="M15 5l-7 7 7 7"/>', adelante:'<path d="M9 5l7 7-7 7"/>', abajo:'<path d="M5 9l7 7 7-7"/>', arriba:'<path d="M5 15l7-7 7 7"/>',
  compartir:'<path d="M12 15V3M7.500 7L12 3l4.500 4M6 11H4v10h16V11h-2"/>', calendario:'<path d="M4 6h16v14H4zM4 10.500h16M8.500 3v5M15.500 3v5M12 13v4.500M9.750 15.250h4.500"/>', afuera:'<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>',
  estrella:'<path d="M12 3l2.700 5.800 6.300.8-4.600 4.300 1.200 6.300L12 17.100l-5.600 3.100 1.200-6.300L3 9.600l6.300-.8z"/>', copa:'<path d="M7 4h10v6a5 5 0 0 1-10 0zM7 6H3.500c0 3 1.500 5 4 5M17 6h3.500c0 3-1.500 5-4 5M12 15v3M8 21h8v-3H8z"/>',
  reloj:'<circle cx="12" cy="12" r="8.500"/><path d="M12 7v5l3.500 2"/>', lugar:'<path d="M12 21c4.500-5 7-8.300 7-11.500a7 7 0 0 0-14 0C5 12.700 7.500 16 12 21z"/><circle cx="12" cy="9.500" r="2.500"/>', cancha:'<path d="M3 5h18v14H3zM12 5v14M3 9h3v6H3M21 9h-3v6h3"/><circle cx="12" cy="12" r="2.500"/>',
  pelota:'<circle cx="12" cy="12" r="8.500"/><path d="M12 8l3.800 2.800-1.450 4.400h-4.700L8.200 10.800zM12 8V3.500M15.800 10.800l4.200-1.400M14.350 15.200l2.650 3.600M9.650 15.200L7 18.800M8.200 10.800L4 9.400"/>', grafico:'<path d="M4 20h16M7 20v-7M12 20V5M17 20v-10"/>', lista:'<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
  mas:'<path d="M12 5v14M5 12h14"/>', menos:'<path d="M5 12h14"/>', listo:'<path d="M4 12.500l5 5L20 6.500"/>', filtro:'<path d="M4 6h16M7 12h10M10 18h4"/>', persona:'<circle cx="12" cy="8" r="4"/><path d="M4.500 21c.5-4.500 3.300-7 7.500-7s7 2.500 7.500 7"/>', info:'<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.500h.01"/>', guardar:'<path d="M6.500 3.500h11v17L12 16.200 6.500 20.500z"/>', juego:'<path d="M9 9a3 3 0 1 1 4.500 2.600c-1 .6-1.500 1.200-1.500 2.400M12 17.500h.01"/><circle cx="12" cy="12" r="8.500"/>'
};
Boca.icono = (n, clase) => `<svg class="icono${clase ? " " + esc(clase) : ""}" viewBox="0 0 24 24" aria-hidden="true">${ICO[n] || `<use href="img/iconos.svg#${esc(n)}"/>`}</svg>`; // los que no están acá salen de img/iconos.svg

/* ---------- Avisos entre archivos: Boca.al("partidos", fn) y Boca.avisar("partidos") ---------- */
const oyentes = {};
Boca.al = (que, fn) => { (oyentes[que] = oyentes[que] || []).push(fn); return () => { oyentes[que] = oyentes[que].filter(x => x !== fn); }; };
Boca.avisar = (que, dato) => (oyentes[que] || []).slice().forEach(fn => { try { fn(dato); } catch(e){ console.error(e); } });

/* ---------- Fecha y hora, siempre en Argentina. ?ahora=2027-01-20T21:00:00-03:00 simula el reloj ---------- */
const AR = "America/Argentina/Buenos_Aires";
const simulado = new URLSearchParams(location.search).get("ahora"), corrido = simulado && !isNaN(Date.parse(simulado)) ? Date.parse(simulado) - Date.now() : 0;
Boca.ahora = () => new Date(Date.now() + corrido);
const diaAR = t => new Intl.DateTimeFormat("en-CA", {timeZone: AR, year: "numeric", month: "2-digit", day: "2-digit"}).format(new Date(t));
Boca.diaAR = diaAR;
Boca.hoy = () => diaAR(Boca.ahora());
const mediodia = d => new Date(d.slice(0, 10) + "T12:00:00Z");
Boca.dias = (a, b) => Math.round((mediodia(b) - mediodia(a)) / 864e5); // días de a hasta b
Boca.sumarDias = (d, n) => new Date(mediodia(d).getTime() + n * 864e5).toISOString().slice(0, 10);
const pedazo = (d, o) => mediodia(d).toLocaleDateString("es-AR", {timeZone: "UTC", ...o}).replace(/\./g, "");
Boca.semana = d => pedazo(d, {weekday: "short"}).slice(0, 3); // "mié"
Boca.mes = d => pedazo(d, {month: "long"});
Boca.mesCorto = d => Boca.mes(d).slice(0, 3);
// larga: "miércoles 20 de enero" · completa: suma el año · media: "20 de enero" · corta: "mié 20/1" · chica: "20/1" · numero: "20/1/2027"
Boca.fecha = (d, modo) => {
  const n = +d.slice(8, 10), m = +d.slice(5, 7), a = d.slice(0, 4);
  return {chica: `${n}/${m}`, corta: `${Boca.semana(d)} ${n}/${m}`, numero: `${n}/${m}/${a}`, media: `${n} de ${Boca.mes(d)}`, completa: `${n} de ${Boca.mes(d)} de ${a}`}[modo] || `${pedazo(d, {weekday: "long"})} ${n} de ${Boca.mes(d)}`;
};
const hhmm = (t, tz) => new Date(t).toLocaleTimeString("es-AR", {...(tz ? {timeZone: tz} : {}), hour: "2-digit", minute: "2-digit", hour12: false}).replace(/^24/, "00");
Boca.hora = utc => utc ? hhmm(utc, AR) : ""; // "21:30", hora argentina
Boca.horaTuya = utc => utc && hhmm(utc) !== hhmm(utc, AR) ? hhmm(utc) : ""; // solo si el teléfono está en otra zona
Boca.hace = t => { if (isNaN(new Date(t))) return ""; const m = Math.max(1, Math.round((Boca.ahora() - new Date(t)) / 6e4)); return m < 60 ? `hace ${m} min` : m < 1440 ? `hace ${Math.round(m / 60)} h` : `hace ${Boca.plural(Math.round(m / 1440), "día", "días")}`; };

/* ---------- Guardado en el teléfono ---------- */
const PRE = "boca:";
Boca.leer = (k, si) => { try { const v = localStorage.getItem(PRE + k); return v === null ? si : JSON.parse(v); } catch(e){ return si; } };
Boca.guardar = (k, v) => {
  const t = JSON.stringify(v);
  try { localStorage.setItem(PRE + k, t); return true; }
  catch(e){ // sin lugar: se tira lo bajado de internet, que se vuelve a pedir
    try { Object.keys(localStorage).filter(x => x.startsWith(PRE + "red:")).forEach(x => localStorage.removeItem(x)); localStorage.setItem(PRE + k, t); return true; } catch(e2){ return false; }
  }
};
Boca.borrar = k => { try { localStorage.removeItem(PRE + k); } catch(e){} };

/* ---------- Pedir cosas a internet ---------- */
const enCurso = {};
const bajar = (url, seg) => { const c = new AbortController(), t = setTimeout(() => c.abort(), (seg || 9) * 1e3); return fetch(url, {cache: "no-store", signal: c.signal}).then(r => r.ok ? r.json() : null).catch(() => null).finally(() => clearTimeout(t)); };
Boca.bajar = bajar; // JSON sin guardar; null si falla
// Nunca falla: devuelve {datos, cuando, origen:"red"|"guardado"|"respaldo"|null}. minutos: cuánto vale lo guardado sin volver a pedir.
// sirve(datos): si dice que no (o llegó vacío), queda la última respuesta buena.
Boca.pedir = (url, {minutos = 10, respaldo = null, clave, sirve = d => Object.keys(d).length > 0} = {}) => {
  const k = "red:" + (clave || url), g = Boca.leer(k);
  if (g && Date.now() - g.t < minutos * 6e4 && Date.now() >= g.t) return Promise.resolve({datos: g.d, cuando: new Date(g.t), origen: "guardado"});
  return enCurso[k] = enCurso[k] || bajar(url).then(d => {
    delete enCurso[k];
    if (d && sirve(d)){ Boca.guardar(k, {t: Date.now(), d}); return {datos: d, cuando: new Date(), origen: "red"}; }
    if (g) return {datos: g.d, cuando: new Date(g.t), origen: "guardado"};
    return {datos: respaldo, cuando: null, origen: respaldo ? "respaldo" : null};
  });
};
const cargados = {};
Boca.cargar = src => cargados[src] = cargados[src] || new Promise((ok, mal) => { const s = D.createElement("script"); s.src = conVersion(src); s.onload = ok; s.onerror = () => { delete cargados[src]; s.remove(); mal(new Error("No cargó " + src)); }; D.head.appendChild(s); });
// Boca.datos("titulos").then(T => ...) : temporada, titulos, idolos, records, historia, utiles
Boca.datos = n => { const v = "DATOS_" + n.toUpperCase(); return window[v] ? Promise.resolve(window[v]) : Boca.cargar(`datos/${n}.js`).then(() => window[v]); };

/* ---------- Clubes y escudos ---------- */
const norm = t => Boca.sinTilde(t).replace(/[^a-z0-9() ]/g, "").trim();
const IDS = {"river plate": 16, "rosario central": 17};
const OTROS = {river:"river plate", racing:"racing club", estudiantes:"estudiantes de la plata", "estudiantes (lp)":"estudiantes de la plata", talleres:"talleres (cordoba)", velez:"velez sarsfield", newells:"newells old boys", "godoy cruz":"godoy cruz antonio tomba", argentinos:"argentinos juniors",
  gimnasia:"gimnasia la plata", "gimnasia (lp)":"gimnasia la plata", sarmiento:"sarmiento (junin)", "central cordoba":"central cordoba (santiago del estero)", "central cordoba (sde)":"central cordoba (santiago del estero)", union:"union (santa fe)", belgrano:"belgrano (cordoba)", instituto:"instituto (cordoba)",
  "san pablo":"sao paulo", "atletico mineiro":"atletico-mg", "boca juniors":"boca", "deportivo recoleta":"recoleta"};
const club = r => OTROS[norm(r)] || norm(r);
Boca.mismoClub = (a, b) => club(a) === club(b);
let ESC = Boca.leer("escudos", {});
const urlEsc = r => { const k = norm(r), c = club(r); return ESC[k] || ESC[c] || (IDS[c] ? `https://a.espncdn.com/i/teamlogos/soccer/500/${IDS[c]}.png` : ""); };
const iniciales = r => { const w = String(r || "?").replace(/\(.*\)/, "").trim().split(/\s+/).filter(x => !/^(de|y|del)$/i.test(x)); return (w[0] || "?")[0].toUpperCase(); };
// Escudo de un club. Si no está (o no carga) queda un redondel con la primera letra. "Boca" usa el nuestro.
Boca.escudo = (r, clase) => {
  const c = clase ? " " + esc(clase) : "";
  if (club(r) === "boca") return `<span class="esc foto${c}" aria-hidden="true"><img src="img/escudo.webp" alt="" width="96" height="96"></span>`;
  const u = urlEsc(r), i = esc(iniciales(r));
  return `<span class="esc${u ? " foto" : ""}${c}" data-esc="${esc(r)}" data-clase="${esc(clase || "")}" aria-hidden="true">${u ? `<img src="${esc(u)}" alt="" width="96" height="96" loading="lazy" data-i="${i}" onerror="this.parentNode.classList.remove('foto');this.replaceWith(this.dataset.i)">` : i}</span>`;
};
Boca.sumarEscudos = sumarEscudos; // {"Nombre del club": "https://a.espncdn.com/..."}
function sumarEscudos(e){
  let nuevos = false;
  for (const k in e || {}) if (/^https:\/\/a\.espncdn\.com\//.test(e[k]) && ESC[norm(k)] !== e[k]){ ESC[norm(k)] = e[k]; nuevos = true; }
  if (!nuevos) return;
  Boca.guardar("escudos", ESC);
  D.querySelectorAll(".esc[data-esc]:not(.foto)").forEach(s => { if (urlEsc(s.dataset.esc)) s.outerHTML = Boca.escudo(s.dataset.esc, s.dataset.clase); });
}

/* ---------- Partidos: una sola forma para todos ----------
   {d, torneo, torneoTxt, fase, rival, l:"L|V|N", gf, gc, res:"g|e|p", pen:[boca,rival]|null, titulo, estadio, nota, corto, detalle, fuentes, id, liga, origen} */
const LIGAS = Boca.LIGAS = {"arg.1": "Liga", "arg.copa": "Copa Argentina", "conmebol.libertadores": "Copa Libertadores", "conmebol.sudamericana": "Copa Sudamericana", "conmebol.recopa": "Recopa Sudamericana"};
const API = Boca.API = "https://site.api.espn.com/apis/site/v2/sports/soccer/";
const resDe = (gf, gc) => gf > gc ? "g" : gf < gc ? "p" : "e";
const penDe = t => { const m = /(\d+)\s*-\s*(\d+)/.exec(t || ""); return m ? [+m[1], +m[2]] : null; };
const datos = () => ({F: typeof FIXTURE === "undefined" ? [] : FIXTURE, J: typeof JUGADOS === "undefined" ? [] : JUGADOS});
function deCarga(j){
  const deLocal = /^boca/i.test(j.local), [t, ...f] = j.torneo.split(",");
  const gf = deLocal ? j.gl : j.gv, gc = deLocal ? j.gv : j.gl;
  const est = (j.detalle || []).find(x => x[0] === "Cancha");
  return {d: j.d, torneo: t.replace(/^Torneo /, "").trim(), torneoTxt: j.torneo, fase: Boca.mayuscula(f.join(",").trim()), rival: deLocal ? j.visitante : j.local, l: j.l || (deLocal ? "L" : "V"), gf, gc, res: j.res || resDe(gf, gc),
    pen: penDe(j.pen), titulo: j.titulo || "", estadio: est ? est[1].split(/\. (?=Árbitro)/)[0].replace(/\.$/, "") : "", corto: j.corto || "", detalle: j.detalle || [], fuentes: j.fuente || [], origen: "carga"};
}
function deFijo(r, fuentes){
  return {d: r[0], torneo: r[1], torneoTxt: r[1] + (r[7] ? ", " + r[7].toLowerCase() : ""), fase: r[7] || "", l: r[2], rival: r[3], gf: r[4], gc: r[5], res: resDe(r[4], r[5]), pen: penDe(r[6]), titulo: "", estadio: r[8] || "", nota: r[9] || "", corto: "", detalle: [], fuentes: r[10].map(i => fuentes[i]), origen: "fijo"};
}
const golesDe = c => { const s = c && c.score; const n = s && typeof s === "object" ? s.value ?? s.displayValue : s; return n === undefined || n === null || n === "" ? null : Math.round(+n); };
const penalesDe = c => c.shootoutScore ?? (c.score && c.score.shootoutScore);
const esBoca = c => String(c.team && c.team.id) === "5" || /boca juniors/i.test((c.team && c.team.displayName) || "");
const seSuspendio = Boca.seSuspendio = st => /POSTPONED|CANCELED|ABANDONED|SUSPENDED/.test(st.name || "") || (st.state === "post" && st.completed === false);
// Un partido de ESPN en la misma forma. Si todavía no terminó devuelve gf y gc en null y res "".
Boca.deESPN = (ev, liga) => {
  const c = ev && ev.competitions && ev.competitions[0], cs = (c && c.competitors) || [], b = cs.find(esBoca), r = cs.find(x => x !== b);
  if (!b || !r || !ev.date) return null;
  const st = (c.status && c.status.type) || (ev.status && ev.status.type) || {};
  const susp = seSuspendio(st), fin = !susp && (st.completed === true || /^(FT|AET)/.test(st.detail || st.shortDetail || "") || st.name === "STATUS_FULL_TIME");
  const d = diaAR(ev.date), gf = golesDe(b), gc = golesDe(r), pb = penalesDe(b), pr = penalesDe(r), listo = fin && gf !== null && gc !== null;
  const torneo = liga === "arg.1" ? (d.slice(5) < "06-25" ? "Apertura" : "Clausura") : LIGAS[liga] || "";
  const lg = r.team.logos && r.team.logos[0] && r.team.logos[0].href || r.team.logo;
  if (lg) sumarEscudos({[r.team.displayName]: lg});
  return {d, utc: c.timeValid === false || ev.timeValid === false || /TBD|confirmar/i.test([st.name, st.detail, st.shortDetail].join(" ")) ? "" : new Date(ev.date).toISOString(), torneo, torneoTxt: torneo, fase: "", rival: (r.team.displayName || r.team.shortDisplayName || "Rival").trim(), l: c.neutralSite ? "N" : b.homeAway === "home" ? "L" : "V",
    gf: listo ? gf : null, gc: listo ? gc : null, res: listo ? resDe(gf, gc) : "", pen: listo && pb != null && pr != null ? [+pb, +pr] : null, titulo: "", estadio: ((c.venue && c.venue.fullName) || "").replace(/^.*(Armando|Bombonera).*$/i, "La Bombonera"), corto: "", detalle: [], fuentes: [["ESPN", "https://www.espn.com.ar/futbol/equipo/resultados/_/id/5"]], id: String(ev.id || ""), liga, estado: st.state || "", ...(susp ? {susp: true} : {}), origen: "espn"};
};
const enMemoria = {}, guardadosESPN = a => enMemoria[a] || (enMemoria[a] = Boca.leer("espn:" + a, {t: 0, l: []})); // la copia en memoria sirve aunque el teléfono no deje guardar
// Qué partido de ESPN es una línea de FIXTURE: mismo rival y torneo (y, en las copas de ida y vuelta, la misma localía). El más cercano, hasta a 60 días: así se sigue a uno reprogramado.
const liga = t => /^(Apertura|Clausura)$/.test(t);
function pareja(f, l){
  let mejor = null, n = 61;
  for (const e of l){
    if (!Boca.mismoClub(e.rival, f.r) || !(liga(f.c) ? liga(e.torneo) : e.torneo === f.c && (f.l === "N" || e.l === "N" || e.l === f.l))) continue;
    const k = Math.abs(Boca.dias(f.d, e.d)) + (e.susp ? .5 : 0); if (k > 60) continue;
    if (!mejor || (mejor.susp && !e.susp) || (k < n && !(e.susp && !mejor.susp))){ mejor = e; n = k; }
  }
  return mejor;
}
let memo = {};
const olvidar = () => { memo = {}; };
// Todos los partidos jugados de un año (o de todos), del más nuevo al más viejo. Une lo cargado a mano, lo fijo de 2026 y ESPN sin repetir.
Boca.jugados = anio => {
  const k = String(anio || "todos"); if (memo[k]) return memo[k].slice();
  const por = {}, hoy = Boca.hoy(), fijos = window.DATOS_PARTIDOS || {}, lleno = v => v !== "" && v !== null && v !== undefined && !(Array.isArray(v) && !v.length);
  const sumar = p => {
    if (!p || p.d > hoy || p.gf === null) return;
    let d = p.d;
    if (!por[d]) for (const v of [Boca.sumarDias(d, -1), Boca.sumarDias(d, 1)]) if (por[v] && Boca.mismoClub(por[v].rival, p.rival)) d = v; // el mismo, corrido un día
    const q = por[d]; if (!q){ por[d] = p; return; }
    const m = {...p}; for (const c in q) if (lleno(q[c])) m[c] = q[c]; // manda lo que se cargó antes
    if (q.origen === "carga" && p.origen === "fijo") m.rival = p.rival;
    por[d] = m;
  };
  const anios = anio ? [String(anio)] : [...new Set([...Object.keys(fijos), ...datos().J.map(j => j.d.slice(0, 4)), ...aniosESPN()])];
  datos().J.filter(j => anios.includes(j.d.slice(0, 4))).forEach(j => sumar(deCarga(j)));
  // A los de ESPN se les pone el nombre del rival, la fecha y la cancha como están en FIXTURE
  anios.forEach(a => {
    if (fijos[a]) fijos[a].lista.forEach(r => sumar(deFijo(r, fijos[a].fuentes)));
    const l = guardadosESPN(a).l, suyo = new Map(); datos().F.forEach(f => { const e = pareja(f, l); if (e && !suyo.has(e)) suyo.set(e, f); });
    l.forEach(p => { const f = suyo.get(p); sumar(f ? {...p, rival: f.r, l: f.l, torneo: f.c, fase: f.n, torneoTxt: `${f.c}, ${f.n.toLowerCase()}`} : p); });
  });
  memo[k] = Object.values(por).sort((a, b) => a.d < b.d ? 1 : -1);
  return memo[k].slice();
};
const aniosESPN = () => { const a = +Boca.hoy().slice(0, 4), l = []; for (let y = 2027; y <= a; y++) l.push(String(y)); return l; };
Boca.ultimo = () => Boca.jugados()[0] || null;
Boca.anio = () => +Boca.hoy().slice(0, 4);
// El fixture del bloque DATOS, con el día y la hora de ESPN si allá ya los pusieron o los cambiaron. Marcas de FIXTURE:
// fijo:true, el día se corrigió a mano y ESPN no lo pisa · post:true, postergado sin fecha nueva (post:"espn" si lo dice ESPN)
Boca.fixture = () => {
  const deE = [...new Set(aniosESPN().concat(String(Boca.anio() + 1)))].flatMap(a => guardadosESPN(a).l);
  return datos().F.map(p => {
    const e = pareja(p, deE); if (!e) return p;
    if (e.susp) return p.post || (p.fijo && e.d !== p.d) || Boca.dias(e.d, p.d) > 4 ? p : {...p, d: e.d, post: "espn"};
    if (!p.utc && Boca.dias(Boca.hoy(), e.d) > 40) return p; // tan lejos, el horario de ESPN suele ser de relleno: no se muestra
    if (!e.utc || (p.fijo && e.d !== p.d) || (p.post && e.d <= p.d)) return p;
    return {...p, post: false, d: e.d, utc: e.utc, lugar: e.d === p.d || !e.estadio ? p.lugar || e.estadio : e.estadio, porESPN: e.utc !== p.utc};
  }).sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : 0);
};
// Los que faltan jugar, en orden. Saca los que ya tienen resultado y los postergados sin fecha, que van aparte.
Boca.pendientes = () => { const hoy = Boca.hoy(), ya = Boca.jugados(); return Boca.fixture().filter(p => !p.post && p.d >= hoy && !ya.some(j => j.d === p.d || (Boca.mismoClub(j.rival, p.r) && Math.abs(Boca.dias(j.d, p.d)) <= 1))); };
Boca.postergados = () => { const ya = Boca.jugados(); return Boca.fixture().filter(p => p.post && !ya.some(j => j.d >= p.d && j.torneo === p.c && j.l === p.l && Boca.mismoClub(j.rival, p.r))); };
Boca.proximo = () => Boca.pendientes()[0] || null;
Boca.cruce = p => { const r = p.rival || p.r; return p.l === "V" ? `${r} y Boca` : `Boca y ${r}`; };
Boca.condicion = p => ({L: "Local", V: "Visitante"}[p.l] || "Neutral");
Boca.lugar = p => p.lugar || p.estadio || (p.l === "L" ? "La Bombonera" : "");
// Por dónde lo pasan. FIXTURE: tv:["canal", "link de la fuente"]. Si no está cargado, se dice y va un link para mirarlo.
Boca.tele = p => p.tv ? `Lo pasa <b>${esc(p.tv[0])}</b>${p.tv[1] ? ` (${link(Boca.medio(p.tv[1]), p.tv[1])})` : ""}.` : `Canal sin confirmar. ${link("Buscalo en Promiedos", "https://www.promiedos.com.ar/")}`;
Boca.esClasico = r => (typeof CLASICOS === "undefined" ? [] : CLASICOS).some(c => Boca.mismoClub(c, r));
Boca.partido = d => Boca.jugados().find(p => p.d === d) || Boca.fixture().find(p => p.d === d) || null;
Boca.resultado = p => p.l === "V" ? `${p.rival} ${p.gc}, Boca ${p.gf}` : `Boca ${p.gf}, ${p.rival} ${p.gc}`;

/* ---------- Números de una lista de partidos ---------- */
Boca.balance = l => {
  const b = {pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0, vallas: 0, sinGoles: 0};
  for (const x of l){ b.pj++; b[x.res]++; b.gf += x.gf; b.gc += x.gc; if (!x.gc) b.vallas++; if (!x.gf) b.sinGoles++; }
  b.dif = b.gf - b.gc; b.pts = b.g * 3 + b.e; b.efectividad = b.pj ? Math.round(b.pts / b.pj / 3 * 1000) / 10 : 0;
  return b;
};
// lista del más nuevo al más viejo. ganados e invicto: cuántos seguidos hasta hoy.
Boca.racha = l => { const sigue = f => { const i = l.findIndex(p => !f(p)); return i < 0 ? l.length : i; }; return {ganados: sigue(p => p.res === "g"), invicto: sigue(p => p.res !== "p"), sinGanar: sigue(p => p.res !== "g")}; };
Boca.temporada = anio => {
  const lista = Boca.jugados(anio), por = {}; lista.forEach(p => (por[p.torneo] = por[p.torneo] || []).push(p));
  return {anio, lista, balance: Boca.balance(lista), racha: Boca.racha(lista), porTorneo: Object.fromEntries(Object.entries(por).map(([t, l]) => [t, Boca.balance(l)])), titulos: lista.filter(p => p.titulo)};
};
// El año que hay que mostrar de entrada: el actual si ya se jugó algo; si no, el anterior.
Boca.anioConPartidos = () => { const a = Boca.anio(); return Boca.jugados(a).length ? a : a - 1; };
// Resultados y horarios de ESPN de un año. Se llama sola; avisa "partidos" cuando trae algo nuevo.
Boca.traerTemporada = async (anio, minutos = 30) => {
  const g = guardadosESPN(anio); if (Date.now() - g.t < minutos * 6e4 && Date.now() >= g.t) return false;
  const rs = await Promise.all(Object.keys(LIGAS).map(l => bajar(`${API}${l}/teams/5/schedule?season=${anio}`).then(j => ({l, j}))));
  if (!rs.some(r => r.j)) return false;
  const nuevos = rs.flatMap(({l, j}) => ((j && j.events) || []).map(e => Boca.deESPN(e, l))).filter(p => p && p.d.startsWith(String(anio)));
  return sumarESPN(anio, nuevos, Date.now());
};
function sumarESPN(anio, nuevos, t){
  const g = guardadosESPN(anio), por = {};
  g.l.concat(nuevos).forEach(p => { const k = p.id || p.d, q = por[k]; por[k] = q && q.detalle.length && !p.detalle.length ? {...p, detalle: q.detalle} : p; }); // la lista de ESPN no trae los goles: los que ya están, quedan
  const l = Object.values(por), cambio = JSON.stringify(l) !== JSON.stringify(g.l);
  enMemoria[anio] = {t: t || g.t, l}; Boca.guardar("espn:" + anio, enMemoria[anio]);
  if (cambio){ olvidar(); Boca.avisar("partidos"); }
  return cambio;
}
Boca.sumarPartido = p => p && sumarESPN(p.d.slice(0, 4), [p]);

/* ---------- Titulares y escudos: los junta GitHub y los deja en la rama "datos" ---------- */
const FEED = "https://raw.githubusercontent.com/franbrusa/BOCA/datos/noticias.json";
let feed = {notas: [], cuando: null};
// {notas:[{cat, t:título, m:medio, u:link, f:fecha ISO}], cuando}
Boca.titulares = () => feed;
function usarFeed(j){
  const notas = j && Array.isArray(j.n) ? j.n.filter(n => n && esWeb(n.u) && n.t && !isNaN(Date.parse(n.f))) : []; if (!notas.length) return false; // vacío no pisa lo último bueno
  feed = {notas, cuando: isNaN(Date.parse(j.t)) ? null : j.t, intento: true};
  sumarEscudos(j.e); return true;
}
Boca.traerTitulares = async () => {
  const j = await bajar(FEED + "?v=" + Math.floor(Date.now() / 3e5));
  if (usarFeed(j)) Boca.guardar("feed", {t: j.t, n: j.n}); else feed.intento = true;
  Boca.avisar("titulares", feed); return feed;
};
usarFeed(Boca.leer("feed"));

/* ---------- Jugadores ---------- */
const PARTICULA = /^(di|de|da|del|dos|van|von|el)$/i;
Boca.apellido = n => { const w = String(n).trim().split(/\s+/); return w.length > 2 && PARTICULA.test(w[w.length - 2]) ? w.slice(-2).join(" ") : w.length > 2 && /^Rey$/.test(w[1]) ? w.slice(1).join(" ") : w[w.length - 1]; };
Boca.PUESTOS = {ARQ: ["Arquero", "Arqueros"], DEF: ["Defensor", "Defensores"], MED: ["Mediocampista", "Mediocampistas"], DEL: ["Delantero", "Delanteros"]};
// El mercado y la foto van por número y también por nombre: un refuerzo con el número de uno que se fue no hereda sus datos
const deP = p => ({n: p[0], nombre: p[1], apellido: Boca.apellido(p[1]), puesto: p[2], edad: p[3], pais: p[4], dato: p[5] || "", foto: typeof FOTO !== "undefined" && FOTO[p[1]] ? `https://media.api-sports.io/football/players/${FOTO[p[1]]}.png` : "", mercado: (typeof MERCADO === "undefined" ? [] : MERCADO.salen).find(m => m.camiseta === p[0] && Boca.sinTilde(m.j) === Boca.sinTilde(p[1])) || null});
Boca.jugadores = () => (typeof P === "undefined" ? [] : P).map(deP);
Boca.jugador = n => Boca.jugadores().find(j => j.n === +n) || null;
// Foto redonda; mientras no carga (o si no hay), la camiseta chica con el número. ancho en px.
Boca.cara = (j, ancho, clase) => {
  if (typeof j === "number") j = Boca.jugador(j) || {n: j};
  return `<span class="cara${clase ? " " + esc(clase) : ""}" style="width:${ancho || 56}px" aria-hidden="true">${CamisetaViva({numero: j.n, chica: true, alt: ""})}${j.foto ? `<img src="${esc(j.foto)}" alt="" loading="lazy" onload="this.parentNode.classList.add('con')" onerror="this.remove()">` : ""}</span>`;
};

/* ---------- La camiseta: tela real con el texto estampado. El dibujo y las medidas están en js/camiseta.js ---------- */
// camiseta("MERENTIEL", 16) · camiseta("FALTAN", 24, {abajo:"DÍAS", ancho:"340px", alt:"Faltan 24 días", clase:"", chica:true})
Boca.camiseta = (arriba, numero, o = {}) => `<span class="camiseta${o.clase ? " " + esc(o.clase) : ""}"${o.ancho ? ` style="--ancho:${esc(typeof o.ancho === "number" ? o.ancho + "px" : o.ancho)}"` : ""}>${CamisetaViva({nombre: arriba, numero, pie: o.abajo, alt: o.alt, chica: o.chica})}</span>`;

/* ---------- Componentes ---------- */
const LETRA = {g: ["G", "Ganó"], e: ["E", "Empató"], p: ["P", "Perdió"]};
Boca.res = r => LETRA[r] ? `<span class="res ${r}" role="img" aria-label="${LETRA[r][1]}">${LETRA[r][0]}</span>` : "";
Boca.resTexto = r => (LETRA[r] || ["", ""])[1];
// Cómo se lee el resultado en toda la app: primero el local. La letra G, E o P dice cómo le fue a Boca.
Boca.tanteo = p => p.l === "V" ? [p.gc, p.gf] : [p.gf, p.gc];
// Fila de un partido, jugado, por jugar o jugándose. o.mes: pone el mes en vez del día de la semana · o.toca:false la deja quieta · o.proximo:"Faltan 24 días" la destaca
Boca.fila = (p, o = {}) => {
  p = Boca.vivo && Boca.vivo.de(p) || p;
  const jugado = p.gf !== undefined && p.gf !== null, r = p.rival || p.r, sup = !jugado && !o.proximo && Boca.mismoClub(r, "River");
  const torneo = p.c ? `${p.c}, ${p.n.toLowerCase()}` : p.torneoTxt || p.torneo;
  const det = jugado ? `${torneo}. ${Boca.condicion(p)}` : `${torneo}${sup ? (p.l === "L" ? ". En la Bombonera" : ". En el Monumental") : Boca.esClasico(r) ? ". Clásico" : ""}${p.nota && !p.lugar ? ". " + p.nota : ""}`;
  const der = jugado ? `<span class="tanteo" aria-label="${esc(Boca.resultado({...p, rival: r}))}${p.pen ? `, penales ${p.pen.join(" a ")}` : ""}">${Boca.tanteo(p).join("-")}</span>${p.jugando ? `<b class="num">${esc(p.reloj)}</b>` : Boca.res(p.res)}` : p.post ? `<span>Sin fecha</span>` : `<span>${Boca.condicion(p)}${p.utc ? `<br><b class="num">${Boca.hora(p.utc)}</b>` : o.proximo ? "<br>Sin hora aún" : ""}</span>`;
  const t = o.toca === false ? ["div", ""] : ["button", ` type="button" data-abrir="partido:${p.d}"`];
  return `<${t[0]} class="fila${sup ? " super" : ""}${o.proximo ? " proximo" : ""}"${t[1]}><span class="fila-dia">${p.post ? Boca.icono("reloj") : `<small>${o.mes ? Boca.mesCorto(p.d) : Boca.semana(p.d)}</small><b>${+p.d.slice(8)}</b>`}</span>${Boca.escudo(r)}
    <span class="fila-que">${o.proximo ? `<em>${esc(p.jugando ? "Se está jugando" : p.enVivo || o.proximo)}</em>` : ""}<strong>${sup ? "Superclásico" : esc(r)}</strong><span>${esc(det)}${jugado && p.pen ? `. Penales: ${p.pen.join(" a ")}` : ""}</span>${p.titulo ? `<span class="copa">${esc(p.titulo)}</span>` : ""}</span><span class="fila-der">${der}</span></${t[0]}>`;
};
// Qué tan firme es una noticia: 1 versión, 2 negociando, 3 casi cerrado, 4 confirmado, 0 sin tramos. Recibe {est, tono, fir}
Boca.CATEGORIAS = {mercado: "Mercado", club: "Plata y obras", politica: "Política", polemica: "Puteríos", equipo: "Equipo"};
Boca.nivelFirmeza = n => {
  if (n.fir !== undefined) return n.fir;
  const e = Boca.sinTilde(n.est);
  if (/^confirmado/.test(e)) return 4;
  if (/alternativa|version|rumor|trabado|sondeo/.test(e)) return 1;
  if (/falta (firmar|el anuncio)|casi|encaminado|se va\b/.test(e)) return 3;
  return n.tono === "si" ? 4 : n.tono === "casi" ? 2 : 0;
};
Boca.firmeza = n => { const f = Boca.nivelFirmeza(n); return `<span class="firmeza">${f ? `<i role="img" aria-label="Firmeza ${f} de 4">${[1, 2, 3, 4].map(i => `<b${i <= f ? ' class="si"' : ""}></b>`).join("")}</i>` : ""}<span>${esc(n.est)}</span></span>`; };
// Cabecera azul de una vista. cabeza({titulo, volver:"#club", bajada:"texto", html:"lo que quieras abajo"})
Boca.cabeza = o => `<header class="azul cabeza"><div class="cont">${o.volver ? `<a class="volver" href="${esc(o.volver)}">${Boca.icono("atras", "chico")}${esc(o.volverTexto || "Club")}</a>` : ""}<h1>${esc(o.titulo)}</h1>${o.bajada ? `<p class="bajada">${Boca.texto(o.bajada)}</p>` : ""}${o.html || ""}</div></header>`;
Boca.vacio = t => `<p class="vacio">${esc(t)}</p>`;
Boca.esqueleto = (n = 6) => `<div class="esqueleto" aria-hidden="true">${"<i></i>".repeat(n)}</div>`;
// Chips o segmentos con botones: elegir(contenedor, valor => ...). Cada botón lleva data-v.
Boca.elegir = (el, fn) => el.addEventListener("click", e => { const b = e.target.closest("button[data-v]"); if (!b || !el.contains(b)) return; el.querySelectorAll("button[data-v]").forEach(x => x.setAttribute("aria-pressed", x === b)); if (el.scrollWidth > el.clientWidth) b.scrollIntoView({block: "nearest", inline: "center", behavior: quieto.matches ? "auto" : "smooth"}); fn(b.dataset.v, b); });
Boca.chips = (ops, actual, nombre) => `<div class="chips" role="group" aria-label="${esc(nombre || "Filtrar")}">${ops.map(([v, t]) => `<button type="button" class="chip" data-v="${esc(v)}" aria-pressed="${v === actual}">${esc(t)}</button>`).join("")}</div>`;

/* ---------- Gráficos chicos. Todos devuelven HTML; el globo sale solo con data-globo ---------- */
Boca.graf = {
  // Ganó, empató, perdió en una barra. Lleva el número adentro.
  resultados: b => `<div class="apilada" role="img" aria-label="Ganó ${b.g}, empató ${b.e}, perdió ${b.p}">${[["g", "Ganó"], ["e", "Empató"], ["p", "Perdió"]].filter(([k]) => b[k]).map(([k, t]) => { const ancho = b[k] / b.pj; return `<span class="${k}" style="flex:${b[k]} 1 0" data-globo="${t} ${b[k]} de ${b.pj}">${ancho > .24 * (window.LETRA || 1) ? t + " " : ""}${b[k]}</span>`; }).join("")}</div>`,
  leyenda: () => '<div class="leyenda" aria-hidden="true"><span><i class="g"></i>Ganó</span><span><i class="e"></i>Empató</span><span><i class="p"></i>Perdió</span></div>',
  tira: l => `<div class="tira">${l.map(p => `<span data-globo="${esc(Boca.resultado(p))}\n${esc(Boca.fecha(p.d, "media"))}, ${esc(p.torneo)}">${Boca.res(p.res)}</span>`).join("")}</div>`,
  // [{t:"Palermo", v:236, texto:"236", globo:"", destaca:true}]
  barras: l => { const max = Math.max(...l.map(x => x.v), 1); return `<ul class="barras">${l.map(x => `<li${x.destaca ? ' class="destaca"' : ""}${x.globo ? ` data-globo="${esc(x.globo)}"` : ""}><b>${esc(x.t)}</b><span class="valor">${esc(x.texto ?? Boca.numero(x.v))}</span><i style="width:${Math.max(1, x.v / max * 100).toFixed(1)}%"></i></li>`).join("")}</ul>`; },
  // Columnas. [{t:"ene", v:3, globo:"", destaca}] o:{ancho, alto, alt}
  columnas: (l, o = {}) => {
    const W = o.ancho || 350, H = o.alto || 170, max = Math.max(...l.map(x => x.v), 1), paso = W / l.length, w = Math.min(34, paso - 2), y = v => H - 22 - v / max * (H - 44);
    return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.alt || "")}">${l.map((x, i) => { const cx = paso * i + paso / 2; return `<g${x.globo ? ` data-globo="${esc(x.globo)}"` : ""}><rect class="toque" x="${(paso * i).toFixed(1)}" y="0" width="${paso.toFixed(1)}" height="${H}"/>${x.v ? `<path class="col${x.destaca ? " destaca" : ""}" d="M${(cx - w / 2).toFixed(1)} ${H - 22}V${(y(x.v) + 3).toFixed(1)}q0-3 3-3h${(w - 6).toFixed(1)}q3 0 3 3V${H - 22}z"/>` : ""}${w > 15 || x.destaca ? `<text class="fuerte" x="${cx.toFixed(1)}" y="${(y(x.v) - 6).toFixed(1)}" text-anchor="middle">${esc(x.v)}</text>` : ""}<text x="${cx.toFixed(1)}" y="${H - 4}" text-anchor="middle">${esc(x.t)}</text></g>`; }).join("")}<path class="guia" d="M0 ${H - 21.5}H${W}"/></svg>`;
  },
  // Líneas. series:[{nombre, puntos:[números]}] (la primera se destaca) o:{ancho, alto, alt, globo:i=>"texto", ejeX:[[índice,"feb"]], guias:[0,20]}
  linea: (series, o = {}) => {
    const W = o.ancho || 350, H = o.alto || 200, todos = series.flatMap(s => s.puntos).concat(o.guias || []), max = Math.max(...todos, 1), min = Math.min(...todos, 0), n = Math.max(...series.map(s => s.puntos.length)), der = o.margen ?? 34;
    const x = i => 4 + (n > 1 ? i / (n - 1) : 0) * (W - der - 8), y = v => 12 + (1 - (v - min) / (max - min || 1)) * (H - 40);
    return `<svg class="grafico" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(o.alt || "")}">${(o.guias || []).map(g => `<path class="guia" d="M0 ${y(g).toFixed(1)}H${W - der}"/><text x="${W}" y="${(y(g) + 4).toFixed(1)}" text-anchor="end">${g}</text>`).join("")}${series.map((s, k) => [s, k]).reverse().map(([s, k]) => `<path class="trazo${k ? "" : " uno"}" d="${s.puntos.map((v, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(v).toFixed(1)).join("")}"/>${k ? "" : `<circle class="punto" r="5" cx="${x(s.puntos.length - 1).toFixed(1)}" cy="${y(s.puntos[s.puntos.length - 1]).toFixed(1)}"/>`}`).join("")}${(o.ejeX || []).map(([i, t]) => `<text x="${x(i).toFixed(1)}" y="${H - 4}" text-anchor="${i ? "middle" : "start"}">${esc(t)}</text>`).join("")}${o.globo ? Array.from({length: n}, (_, i) => { const w = (W - der) / Math.max(1, n - 1); return `<rect class="toque" data-globo="${esc(o.globo(i))}" x="${(x(i) - w / 2).toFixed(1)}" y="0" width="${w.toFixed(1)}" height="${H - 18}"/>`; }).join("") : ""}</svg>`;
  }
};
// Globo: cualquier cosa con data-globo="texto" (\n separa renglones) lo muestra al tocar, pasar el mouse o llegar con el teclado
let globo = null, dueno = null;
function verGlobo(el, x, y){
  if (!globo){ globo = D.createElement("div"); globo.className = "globo"; globo.setAttribute("role", "status"); }
  if (dueno !== el){ globo.textContent = el.dataset.globo; dueno = el; }
  const capa = D.querySelector(".velo:last-of-type") || D.body; if (globo.parentNode !== capa) capa.appendChild(globo);
  const c = el.getBoundingClientRect(); if (x === undefined){ x = c.left + c.width / 2; y = c.top; }
  const w = globo.offsetWidth, h = globo.offsetHeight, arriba = Math.min(y, c.bottom) - h - 14;
  globo.style.transform = `translate(${Math.round(Math.max(12, Math.min(innerWidth - w - 12, x - w / 2)))}px,${Math.round(arriba > 8 ? arriba : Math.min(innerHeight - h - 8, y + 22))}px)`;
}
const sinGlobo = () => { if (globo) globo.remove(); dueno = null; };
const conGlobo = e => e.target.closest && e.target.closest("[data-globo]");
D.addEventListener("pointermove", e => { const el = conGlobo(e); el ? verGlobo(el, e.clientX, e.clientY) : dueno && sinGlobo(); }, {passive: true});
D.addEventListener("pointerdown", e => { const el = conGlobo(e); el ? verGlobo(el, e.clientX, e.clientY) : sinGlobo(); }, {passive: true});
D.addEventListener("focusin", e => { const el = conGlobo(e); if (el && el.matches(":focus-visible")) verGlobo(el); });
D.addEventListener("focusout", sinGlobo);
addEventListener("scroll", sinGlobo, {passive: true, capture: true});

/* ---------- Hoja: bottom sheet en el celu, panel en la compu. Se cierra con la cruz, tocando afuera, arrastrando, Escape o atrás ---------- */
const hojas = []; let porVolver = 0; const espera = [];
const luego = fn => porVolver ? espera.push(fn) : fn();
function quitar(){
  const h = hojas.pop(); if (!h) return;
  sinGlobo(); h.velo.remove();
  const abajo = hojas[hojas.length - 1];
  if (abajo) abajo.velo.inert = false; else { raizHTML.classList.remove("con-hoja"); $("app").inert = false; }
  if (h.antes && h.antes.isConnected) h.antes.focus({preventScroll: true});
  if (h.alCerrar) h.alCerrar();
}
// hoja({titulo, html, alAbrir:(cuerpo, hoja)=>{}, alCerrar, clase:"ancha"}) → {cuerpo, cerrar(), titulo(t)}
Boca.hoja = o => {
  const v = D.createElement("div"), id = "hoja-" + Date.now() + hojas.length; v.className = "velo";
  v.innerHTML = `<div class="hoja${o.clase ? " " + esc(o.clase) : ""}" role="dialog" aria-modal="true" aria-labelledby="${id}" tabindex="-1"><div class="hoja-top"><h2 id="${id}">${esc(o.titulo || "")}</h2><button type="button" class="boton-icono" data-cerrar aria-label="Cerrar">${Boca.icono("cerrar")}</button></div><div class="hoja-cuerpo">${o.html || ""}</div></div>`;
  const caja = v.firstChild, cuerpo = caja.lastChild, h = {velo: v, antes: D.activeElement, alCerrar: o.alCerrar};
  const cerrar = () => { if (hojas[hojas.length - 1] !== h) return; quitar(); porVolver++; history.back(); };
  v.addEventListener("click", e => { if (e.target === v || e.target.closest("[data-cerrar]")) cerrar(); });
  arrastrar(caja, cuerpo, cerrar);
  if (hojas.length) hojas[hojas.length - 1].velo.inert = true; else { $("app").inert = true; raizHTML.classList.add("con-hoja"); }
  D.body.appendChild(v); hojas.push(h);
  luego(() => { if (hojas.includes(h)) history.pushState({hoja: hojas.length}, ""); });
  caja.focus({preventScroll: true});
  if (o.alAbrir) o.alAbrir(cuerpo, caja);
  return {cuerpo, caja, cerrar, titulo: t => { caja.querySelector(".hoja-top h2").textContent = t; }, abierta: () => hojas.includes(h)};
};
Boca.hayHoja = () => hojas.length > 0;
function arrastrar(caja, cuerpo, cerrar){
  let y0 = null, x0 = 0, dy = 0, t0 = 0, va = false, deTop = false;
  caja.addEventListener("touchstart", e => { if (e.touches.length > 1 || innerWidth >= 860) return; y0 = e.touches[0].clientY; x0 = e.touches[0].clientX; t0 = e.timeStamp; dy = 0; va = false; deTop = !cuerpo.contains(e.target); caja.classList.remove("suelta"); }, {passive: true});
  caja.addEventListener("touchmove", e => {
    if (y0 === null) return;
    const y = e.touches[0].clientY - y0, x = e.touches[0].clientX - x0;
    if (!va){ if (Math.abs(y) < 7 && Math.abs(x) < 7) return; if (y <= 0 || Math.abs(x) > y || (!deTop && cuerpo.scrollTop > 0)){ y0 = null; return; } va = true; }
    if (e.cancelable) e.preventDefault(); dy = Math.max(0, y); caja.style.transform = `translateY(${dy}px)`;
  }, {passive: false});
  const soltar = e => { if (y0 === null) return; y0 = null; if (!va) return; if (dy > 110 || (dy > 30 && dy / (e.timeStamp - t0) > .55)) cerrar(); else { caja.classList.add("suelta"); caja.style.transform = ""; } };
  caja.addEventListener("touchend", soltar); caja.addEventListener("touchcancel", soltar);
}
D.addEventListener("keydown", e => {
  const h = hojas[hojas.length - 1]; if (!h) return;
  if (e.key === "Escape"){ e.preventDefault(); h.velo.querySelector("[data-cerrar]").click(); }
  if (e.key === "Tab"){ // el foco da la vuelta adentro de la hoja
    const f = [...h.velo.querySelectorAll('a[href],button:not([disabled]),input,select,textarea,summary,[tabindex="0"]')].filter(x => x.offsetParent !== null); if (!f.length) return;
    const a = D.activeElement, fin = e.shiftKey ? f[0] : f[f.length - 1];
    if (a === fin || !h.velo.contains(a) || (e.shiftKey && a === h.velo.firstChild)){ e.preventDefault(); (e.shiftKey ? f[f.length - 1] : f[0]).focus(); }
  }
});
addEventListener("popstate", () => {
  if (porVolver){ porVolver--; if (!porVolver) espera.splice(0).forEach(f => f()); return; }
  const deberia = (history.state && history.state.hoja) || 0;
  if (hojas.length) while (hojas.length > deberia) quitar();
  else if (deberia) history.back(); // quedó una marca vieja de una hoja que ya no está
});

/* ---------- Quién abre qué: <button data-abrir="jugador:16"> llama a lo que registró Boca.abridor("jugador", fn) ---------- */
// Lo que recién se baja al entrar, para que Inicio abra rápido: vista o hoja → archivo. El archivo se registra solo con Boca.vista y Boca.abridor.
const DESPUES = {club: "js/club.js", titulo: "js/club.js", idolo: "js/club.js", juego: "js/juego.js", "club/bombonera": "js/bombonera.js", "club/river": "js/clubhoy.js", "club/cancha": "js/clubhoy.js", "club/hoy": "js/clubhoy.js", "club/mas": "js/clubhoy.js"};
const abridores = {};
Boca.abridor = (tipo, fn) => { abridores[tipo] = fn; };
Boca.abrir = (tipo, id, el) => {
  if (abridores[tipo]) return abridores[tipo](id, el);
  if (DESPUES[tipo]) return Boca.cargar(DESPUES[tipo]).then(() => abridores[tipo](id, el), () => Boca.cartel("No se pudo abrir. Fijate la conexión."));
  console.warn("Nadie abre " + tipo);
};
D.addEventListener("click", e => { const b = e.target.closest("[data-abrir]"); if (!b) return; e.preventDefault(); const [t, ...r] = b.dataset.abrir.split(":"); Boca.abrir(t, r.join(":"), b); });

/* ---------- Vistas y direcciones (#fixture/jugados) ---------- */
const ALIAS = {hoy: "inicio", calendario: "fixture", historial: "fixture/jugados", titulos: "club/titulos", bombonera: "club/bombonera", river: "club/river"}, MADRE = {juego: "plantel"};
const vistas = {}, listas = {}, alturas = {}, ultimaSub = {}; let actual = null, viaClick = "";
// Boca.vista("fixture", {montar(el, sub){}, mostrar(sub, el){}, ocultar(sub, el){}}) o, para una sola subvista, Boca.vista("club/bombonera", {...})
Boca.vista = (nombre, v) => { vistas[nombre] = v; if (actual && (actual.vista === nombre || actual.clave === nombre)) encender(actual); };
Boca.actual = () => actual && {vista: actual.vista, sub: actual.sub};
Boca.ir = ruta => { const h = "#" + String(ruta).replace(/^#/, ""); if (hojas.length) return salirDeHojas(h); viaClick = "link"; if (location.hash === h) ver(); else location.hash = h; };
function rutaDe(hash){
  let h = (hash || "").slice(1); try { h = decodeURIComponent(h); } catch(e){ h = ""; } h = ALIAS[h] || h;
  let [v, s] = h.split("/"), caja = /^[a-z]+$/.test(v) ? $("v-" + v) : null;
  if (!caja || !caja.classList.contains("vista")){ v = "inicio"; s = ""; caja = $("v-inicio"); }
  const subs = [...caja.querySelectorAll(":scope > .subvista")]; let el = subs.find(x => x.dataset.sub === (s || "")) || subs[0] || caja;
  s = el === caja ? "" : el.dataset.sub;
  return {vista: v, sub: s, clave: s ? v + "/" + s : v, caja, el, subs};
}
const nombreDe = r => r.sub && r.el.getAttribute("aria-label") || r.vista === "juego" && "Juegos" || Boca.mayuscula(r.vista); // para el título de la ventana
const duenoDe = r => vistas[r.clave] || vistas[r.vista];
function encender(r){
  const que = DESPUES[r.clave] ? r.clave : r.vista, pide = DESPUES[que];
  if (pide && !vistas[que]){
    r.el.innerHTML = `<div class="cont"><section class="seccion">${Boca.esqueleto(8)}</section></div>`;
    Boca.cargar(pide).catch(() => { r.el.innerHTML = `<div class="cont">${Boca.vacio("No se pudo bajar esta parte. Fijate la conexión y volvé a entrar.")}</div>`; });
    return;
  }
  const v = duenoDe(r); if (!v) return;
  try {
    if (!listas[r.clave]){ listas[r.clave] = true; if (v.montar) v.montar(r.el, r.sub); }
    if (v.mostrar) v.mostrar(r.sub, r.el);
  } catch(e){ console.error(e); if (!r.el.children.length) r.el.innerHTML = `<div class="cont">${Boca.vacio("No se pudo mostrar esta parte. Probá recargar la app.")}</div>`; }
}
function ver(){
  const r = rutaDe(location.hash), antes = actual, como = viaClick; viaClick = "";
  if (antes && antes.clave === r.clave){ if (como) scrollTo({top: 0, behavior: quieto.matches ? "auto" : "smooth"}); return; }
  if (antes){ const v = duenoDe(antes); if (v && v.ocultar) try { v.ocultar(antes.sub, antes.el); } catch(e){ console.error(e); } }
  sinGlobo(); actual = r; ultimaSub[r.vista] = r.clave;
  D.querySelectorAll(".vista").forEach(x => { x.hidden = x !== r.caja; });
  r.subs.forEach(x => { x.hidden = x !== r.el; });
  r.caja.querySelectorAll(":scope > .cabeza .segmentos a").forEach(a => rutaDe(a.getAttribute("href")).clave === r.clave ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  const seg = r.caja.querySelector(':scope > .cabeza .segmentos [aria-current]'); if (seg) seg.parentNode.scrollLeft = seg.offsetLeft + seg.offsetWidth - seg.parentNode.clientWidth;
  const tab = MADRE[r.vista] || r.vista;
  D.querySelectorAll(".pestanas a").forEach(a => a.dataset.v === tab ? a.setAttribute("aria-current", "page") : a.removeAttribute("aria-current"));
  D.title = r.vista === "inicio" ? "Boca Juniors" : `${nombreDe(r)}, Boca Juniors`;
  encender(r);
  scrollTo(0, como === "link" ? 0 : alturas[r.clave] || 0); // con una pestaña o con atrás, vuelve adonde estabas
  if (antes && !D.activeElement.closest(".pestanas,.segmentos")) $("contenido").focus({preventScroll: true});
  Boca.avisar("ruta", Boca.actual());
}
addEventListener("scroll", () => { if (actual && !hojas.length && !actual.caja.hidden) alturas[actual.clave] = scrollY; }, {passive: true});
addEventListener("hashchange", ver);
function salirDeHojas(h){ while (hojas.length) quitar(); luego(() => { viaClick = "link"; history.replaceState(null, ""); if (rutaDe(h).clave === actual.clave && location.hash === h) ver(); else location.replace(h); }); }
D.addEventListener("click", e => {
  const a = e.target.closest('a[href^="#"]'); if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey) return;
  const h = a.getAttribute("href"); if (h.length < 2) return;
  if (a.closest(".velo")){ e.preventDefault(); salirDeHojas(h); return; }
  if (a.closest(".pestanas")){
    e.preventDefault();
    const v = a.dataset.v; if (!actual) return;
    if ((MADRE[actual.vista] || actual.vista) === v) Boca.ir(h); // ya estabas: vuelve al principio
    else { viaClick = ""; location.hash = "#" + (ultimaSub[v] || h.slice(1)); }
    return;
  }
  viaClick = "link"; if (location.hash === h){ e.preventDefault(); ver(); }
});

/* ---------- Tema claro u oscuro ---------- */
const sisOscuro = matchMedia("(prefers-color-scheme:dark)");
Boca.tema = () => raizHTML.dataset.tema === "oscuro" ? "oscuro" : "claro";
function ponerTema(){
  let t = null; try { t = localStorage.getItem("boca:tema"); } catch(e){}
  const nuevo = t === "claro" || t === "oscuro" ? t : sisOscuro.matches ? "oscuro" : "claro", cambio = nuevo !== raizHTML.dataset.tema; raizHTML.dataset.tema = nuevo;
  const b = $("tema"); if (b){ b.innerHTML = Boca.icono(nuevo === "oscuro" ? "sol" : "luna"); b.setAttribute("aria-label", nuevo === "oscuro" ? "Pasar a claro" : "Pasar a oscuro"); }
  if (cambio) Boca.avisar("tema", nuevo);
}
Boca.cambiarTema = () => { const n = Boca.tema() === "oscuro" ? "claro" : "oscuro", sis = sisOscuro.matches ? "oscuro" : "claro"; try { n === sis ? localStorage.removeItem("boca:tema") : localStorage.setItem("boca:tema", n); } catch(e){ raizHTML.dataset.tema = n; return; } ponerTema(); };
sisOscuro.addEventListener("change", ponerTema);

/* ---------- Cartelito, compartir, calendario y papelitos ---------- */
let tCartel;
Boca.cartel = t => { let c = D.querySelector(".cartel"); if (!c){ c = D.createElement("div"); c.className = "cartel"; c.setAttribute("role", "status"); D.body.appendChild(c); } c.textContent = t; clearTimeout(tCartel); tCartel = setTimeout(() => c.remove(), 2600); };
Boca.WEB = "https://franbrusa.github.io/BOCA/";
// compartir({titulo, texto, url, archivo:Blob, nombre:"boca.png", aviso:"Imagen guardada"}) → "compartido" | "copiado" | "bajado" | "cancelado" | "no"
Boca.compartir = async o => {
  const url = o.url === undefined ? Boca.WEB : o.url, d = {title: o.titulo, text: o.texto}; if (url) d.url = url;
  try {
    if (o.archivo){
      const f = new File([o.archivo], o.nombre || "boca.png", {type: o.archivo.type || "image/png"});
      if (navigator.canShare && navigator.canShare({files: [f]})){ await navigator.share({files: [f], title: o.titulo, text: o.texto}); return "compartido"; }
      const a = D.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4); Boca.cartel(o.aviso || "Imagen guardada"); return "bajado";
    }
    if (navigator.share){ await navigator.share(d); return "compartido"; }
  } catch(e){ if (e && e.name === "AbortError") return "cancelado"; }
  try { await navigator.clipboard.writeText([o.texto || o.titulo, url].filter(Boolean).join("\n")); Boca.cartel("Copiado. Pegalo donde quieras."); return "copiado"; } catch(e){ Boca.cartel("No se pudo compartir desde acá."); return "no"; }
};
Boca.CALENDARIO = "webcal://franbrusa.github.io/BOCA/boca.ics"; // suscripción a todos los partidos
// Un partido del fixture para el calendario del teléfono. Sin hora confirmada va como día entero.
Boca.ics = p => {
  const f = d => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, ""), t = s => String(s).replace(/([\\;,])/g, "\\$1"), tit = p.l === "V" ? `${p.r} vs Boca` : `Boca vs ${p.r}`, lugar = Boca.lugar(p);
  const cuando = p.utc ? ["DTSTART:" + f(p.utc), "DTEND:" + f(+new Date(p.utc) + 72e5), "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", "DESCRIPTION:" + t(tit), "END:VALARM"] : ["DTSTART;VALUE=DATE:" + p.d.replace(/-/g, ""), "DTEND;VALUE=DATE:" + Boca.sumarDias(p.d, 1).replace(/-/g, ""), "TRANSP:TRANSPARENT"];
  const txt = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Boca//ES", "BEGIN:VEVENT", `UID:${p.d}-${norm(p.c + p.n).replace(/\W/g, "")}@tablero-boca`, "DTSTAMP:" + f(Date.now()), "SUMMARY:" + t(tit), "DESCRIPTION:" + t(`${p.c}, ${p.n.toLowerCase()}.${p.utc ? "" : " Horario a confirmar."}`), ...(lugar ? ["LOCATION:" + t(lugar)] : []), ...cuando, "END:VEVENT", "END:VCALENDAR"].join("\r\n");
  return "data:text/calendar;charset=utf-8," + encodeURIComponent(txt);
};
Boca.agendar = (p, clase) => `<a class="boton${clase ? " " + esc(clase) : ""}" href="${esc(Boca.ics(p))}" download="boca.ics">${Boca.icono("calendario", "chico")}Agendar</a>`;
// Lluvia de papelitos sobre toda la pantalla (2 o 3 segundos). desde: elemento de donde salen. No hace nada si pidió menos movimiento.
Boca.papelitos = (o = {}) => {
  if (quieto.matches || D.hidden || D.querySelector("canvas.papelitos")) return false;
  const c = D.createElement("canvas"), x = c.getContext("2d"), dpr = Math.min(2, devicePixelRatio || 1), W = innerWidth, H = innerHeight; c.className = "papelitos"; c.setAttribute("aria-hidden", "true");
  c.style.cssText = "position:fixed;inset:0;width:100%;height:100%;z-index:65;pointer-events:none"; c.width = W * dpr; c.height = H * dpr; x.scale(dpr, dpr); D.body.appendChild(c);
  const b = o.desde && o.desde.getBoundingClientRect(), col = ["#ffc423", "#0a45b8", "#fff", "#9dbcff", "#ffc423", "#002a7a"];
  const ps = Array.from({length: o.cantidad || (W < 700 ? 130 : 220)}, (_, i) => { const a = -Math.PI / 2 + (Math.random() - .5) * 2.2, v = 260 + Math.random() * 520; return {x: b ? b.left + b.width * Math.random() : W * Math.random(), y: b ? b.top + b.height / 2 : -20 - Math.random() * H * .6, vx: b ? Math.cos(a) * v : (Math.random() - .5) * 60, vy: b ? Math.sin(a) * v : 80 + Math.random() * 120, w: 5 + Math.random() * 7, h: 9 + Math.random() * 9, g: Math.random() * 6, vg: (Math.random() - .5) * 9, f: Math.random() * 6, c: col[i % 6]}; });
  let t0 = performance.now(), ini = t0; const dura = o.dura || 3400;
  requestAnimationFrame(function paso(t){
    const dt = Math.min(.04, (t - t0) / 1e3), queda = 1 - (t - ini) / dura; t0 = t; if (queda <= 0 || D.hidden){ c.remove(); return; }
    x.clearRect(0, 0, W, H); x.globalAlpha = Math.min(1, queda * 4);
    for (const p of ps){ p.vy += (190 - p.vy) * dt * 1.6; p.vx *= 1 - dt * 1.2; p.f += dt * 5; p.x += (p.vx + Math.sin(p.f) * 42) * dt; p.y += p.vy * dt; p.g += p.vg * dt; if (p.y > H + 20) continue; x.save(); x.translate(p.x, p.y); x.rotate(p.g); x.scale(1, Math.cos(p.f * 1.7)); x.fillStyle = p.c; x.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); x.restore(); }
    requestAnimationFrame(paso);
  });
  return true;
};

/* ---------- Arranque ---------- */
const sinRed = () => { const s = $("sin-red"); if (s) s.hidden = navigator.onLine !== false; };
// Recargar sin perder el lugar: al volver, la misma pantalla y a la misma altura
const recargar = () => { try { sessionStorage.setItem("boca:lugar", JSON.stringify([actual.clave, Math.round(scrollY)])); } catch(e){} location.reload(); };
function volverAlLugar(){
  let l = null; try { l = JSON.parse(sessionStorage.getItem("boca:lugar")); sessionStorage.removeItem("boca:lugar"); } catch(e){}
  if (!l || !l[1] || rutaDe(location.hash).clave !== l[0]) return ver();
  alturas[l[0]] = l[1]; ver(); let ult = scrollY, n = 0; // si algo se dibuja después, se vuelve a acomodar mientras no se haya movido nadie
  const t = setInterval(() => { if (++n > 8 || Math.abs(scrollY - ult) > 2 || Math.abs(ult - l[1]) < 2 || !actual || actual.clave !== l[0]) return clearInterval(t); scrollTo(0, l[1]); ult = scrollY; }, 200);
}
function refrescar(){
  Boca.traerTitulares();
  const a = Boca.anio(); if (a >= 2027) Boca.traerTemporada(a);
  if (datos().F.some(p => p.d.startsWith(String(a + 1)))) Boca.traerTemporada(a + 1); // en diciembre, los horarios de enero
}
D.addEventListener("DOMContentLoaded", () => {
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  if (history.state && history.state.hoja) history.replaceState(null, "");
  D.querySelectorAll("[data-icono]").forEach(x => { x.insertAdjacentHTML("afterbegin", Boca.icono(x.dataset.icono)); });
  if (typeof ACTUALIZADO !== "undefined"){ const a = $("actualizado"), d = diaAR(ACTUALIZADO); a.textContent = `Revisado ${Boca.fecha(d, "corta")}, ${Boca.hora(ACTUALIZADO)}`; a.title = `Última revisión: ${Boca.fecha(d)} de ${d.slice(0, 4)}, ${Boca.hora(ACTUALIZADO)} (hora argentina)`; }
  ponerTema(); $("tema").addEventListener("click", Boca.cambiarTema); $("recargar").addEventListener("click", recargar); $("lupa").addEventListener("click", e => Boca.abrir("buscar", "", e.currentTarget));
  sinRed(); addEventListener("online", () => { sinRed(); refrescar(); }); addEventListener("offline", sinRed);
  volverAlLugar(); refrescar();
  setInterval(() => { if (!D.hidden) refrescar(); }, 6e5);
  let dia = Boca.hoy(); setInterval(() => { const h = Boca.hoy(); if (h !== dia){ dia = h; olvidar(); Boca.avisar("dia", h); } }, 3e4);
  let oculta = 0;
  D.addEventListener("visibilitychange", () => { if (D.hidden){ oculta = Date.now(); return; } if (oculta && Date.now() - oculta > 12e5 && navigator.onLine !== false && !hojas.length) recargar(); else { if (window.letraDelSistema) letraDelSistema(); refrescar(); } });
  if ("serviceWorker" in navigator && (location.hostname.endsWith("github.io") || /[?&]sw=1/.test(location.search))) navigator.serviceWorker.register("sw.js", {updateViaCache: "none"}).catch(() => {});
});
})();
