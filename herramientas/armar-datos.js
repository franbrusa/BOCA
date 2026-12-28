// Arma datos/*.js (lo que lee la app) con los JSON de datos/fuente/*.json (lo investigado, con todo su detalle).
// Uso: node herramientas/armar-datos.js   Después de corregir un dato en datos/fuente, correrlo de nuevo.
// Saca lo que es de trabajo interno (pendientes, controles, notas de lectura) y todo lo que está en null.
const fs = require("fs"), path = require("path"), raiz = path.join(__dirname, "..");
const leer = n => JSON.parse(fs.readFileSync(path.join(raiz, "datos/fuente", n + ".json"), "utf8"));
const INTERNO = new Set(["verificacion", "dt_verificacion", "plantel_verificacion", "regla_verificacion", "regla", "lectura", "contrastado", "verificado", "estado", "campos",
  "pendientes", "hitos_pendientes", "pendientes_por_leer", "pendientes_sin_datos_leidos", "pendientes_no_publicar", "faltantes", "discrepancias", "falta", "foto_a_mirar",
  "fotos_candidatas_sin_verificar", "fotos_temporada_2026", "lugares", "sin_verificar", "donde_ver_sin_confirmar", "cuota_referencia", "convencion", "para_el_3d", "generado", "fase_deducida", "control", "control_independiente", "diferencia_442"]);
function limpiar(v){
  if (Array.isArray(v)) return v.map(limpiar).filter(x => x !== undefined);
  if (v && typeof v === "object"){
    const o = {};
    for (const k in v){ if (INTERNO.has(k)) continue; const x = limpiar(v[k]); if (x !== undefined && !(Array.isArray(x) && !x.length)) o[k] = x; }
    return Object.keys(o).length ? o : undefined;
  }
  return v === null || v === "" ? undefined : v;
}
function guardar(archivo, nombre, dato){
  const t = `// Archivo generado por herramientas/armar-datos.js: no tocar a mano.\nwindow.${nombre}=${JSON.stringify(dato)};\n`;
  fs.writeFileSync(path.join(raiz, "datos", archivo + ".js"), t);
  console.log(`datos/${archivo}.js`, Math.round(t.length / 1024) + " KB");
}
const control = (ok, que) => { if (!ok) throw new Error("No cierra: " + que); };

// ---------- Partidos de 2026 (se cargan siempre) y el resto de la temporada ----------
const T = leer("temporada");
{
  const b = T.balance.total_oficial, s = {pj: 0, g: 0, e: 0, p: 0, gf: 0, gc: 0};
  for (const p of T.partidos){
    s.pj++; s.gf += p.gf; s.gc += p.gc; s[p.resultado.toLowerCase()]++;
    control(p.resultado === (p.gf > p.gc ? "G" : p.gf < p.gc ? "P" : "E"), "el resultado del " + p.fecha);
  }
  for (const k in s) control(s[k] === b[k], `${k} de la temporada (${s[k]} y ${b[k]})`);
  const fuentes = [...new Set(T.partidos.flatMap(p => p.fuentes))];
  const NOTA = {"2026-05-09": "Perdió en el tiempo suplementario.", "2026-08-11": "Boca fue local en la cancha de Huracán, no en la Bombonera.",
    "2026-09-11": "ESPN lo muestra al revés. El 3-1 para Boca es de Historia de Boca y coincide con los números de la tabla."};
  const RIVAL = {"Gimnasia Chivilcoy": "Gimnasia de Chivilcoy"};
  // [día, torneo, L/V/N, rival, goles de Boca, goles del rival, penales, instancia, cancha, nota, índices de fuentes]
  const lista = T.partidos.map(p => [p.fecha, p.torneo.replace(" playoffs", ""), p.condicion[0], RIVAL[p.rival] || p.rival, p.gf, p.gc, p.penales || 0,
    p.fase || (/playoffs/.test(p.torneo) ? "Playoffs" : 0), p.estadio || (p.condicion === "Local" ? "La Bombonera" : 0), NOTA[p.fecha] || 0, p.fuentes.map(f => fuentes.indexOf(f))]);
  guardar("partidos", "DATOS_PARTIDOS", {2026: {corte: T.actualizado, fuentes, lista}});
}
{
  const {partidos, camino_sudamericana, camino_copa_argentina, ...resto} = T;
  const EDAD = {"Leandro Lozano": 28, "Williams Alarcón": 26};
  resto.plantel = resto.plantel.map(({nota, ...j}) => ({...j, edad: EDAD[j.nombre] || j.edad}));
  resto.arruabarrena_2026 = {...resto.arruabarrena_2026, nota: null};
  resto.jugadores.copa_libertadores.nota = null;
  resto.jugadores.total_anual.metodo = "Calculado: suma de los cinco torneos, según Historia de Boca.";
  resto.goleadores_anio.nota = "Partidos oficiales, sin amistosos.";
  resto.asistencias.nota = "Las 11 de Lautaro Blanco en el año salen de un solo medio (Yoxeneize).";
  resto.balance.metodo = "Calculado con los 57 partidos, sin amistosos.";
  resto.ubeda_2026.metodo = "Partidos y resultados de Yoxeneize; los goles, calculados con la lista de partidos.";
  resto.arruabarrena_2026.metodo = "Calculado con los partidos desde su debut, el 16 de julio con Sarmiento.";
  resto.bombonera = {oficiales: resto.bombonera.oficiales_calculado, fuentes: resto.bombonera.fuentes};
  guardar("temporada", "DATOS_TEMPORADA", limpiar(resto));
}

// ---------- Títulos ----------
// Un título nuevo se carga solo al final de datos/fuente/titulos.json: los totales, los textos y los títulos por técnico salen de esa lista.
const TITULOS = leer("titulos");
const enumerar = l => l.length < 2 ? l.join("") : l.slice(0, -1).join(", ") + (/^i(?!a|e)/i.test(l[l.length - 1]) ? " e " : " y ") + l[l.length - 1];
const deTitulo = t => /\d{4}/.test(t.torneo) ? t.torneo : `${t.torneo} ${t.anio}`, conArticulo = t => (/^(Copa|Super|Recopa|Liga)/.test(t.torneo) ? "la " : "el ") + deTitulo(t);
{
  const J = TITULOS, L = J.titulos, TABLA = 76; // la tabla de El Gráfico llega hasta el título 76
  L.forEach((t, i) => {
    control(t.n === i + 1, `la numeración de los títulos (el ${i + 1} dice ${t.n})`);
    control(["liga", "copa nacional", "internacional"].includes(t.tipo) && t.anio && t.torneo && t.fuente, `el título ${t.n}: le falta anio, torneo, tipo o fuente`);
    control(i < TABLA || /^\d{4}-\d{2}-\d{2}$/.test(t.fecha_consagracion || ""), `la fecha_consagracion del título ${t.n}`);
  });
  const n = t => L.filter(x => x.tipo === t).length, ligas = n("liga"), copas = n("copa nacional"), inter = n("internacional"), rio = L.filter(t => t.rioplatense).length, nuevos = L.slice(TABLA);
  control(ligas >= 36 && copas >= 18 && inter >= 23 && rio === 4, "los títulos por tipo: hay menos que en 2026");
  const ligasNuevas = nuevos.filter(t => t.tipo === "liga").map(conArticulo);
  const criterio = {
    criterio: `Se usa la tabla de El Gráfico (${TABLA} títulos, uno por uno) más ${enumerar(nuevos.map(conArticulo))}. Da ${ligas} ligas y ${copas} copas nacionales, que son ${ligas + copas} nacionales, y ${inter} internacionales. Al 2/12/2026, con 77 títulos, coincidía con La Nación y Buenos Aires Herald.`,
    ligas: `6 del amateurismo, 29 profesionales hasta 2022 y ${enumerar(["la Tabla Anual 2026", ...ligasNuevas])}.`,
    internacionales: `${inter - rio} de Conmebol o Intercontinental más ${rio} copas rioplatenses AFA-AUF: Tie Cup 1919, Copa de Honor 1920 y Escobar-Gerona 1945 y 1946.`,
    discutido: `La Escobar-Gerona 1945 entra en los ${L.length}, pero RSSSF la da como compartida y sin definir. Sin ella serían ${L.length - 1} (${inter - 1} internacionales).`, afuera: J.conteo.afuera};
  const lista = L.map(({anio_definicion, anio_el_grafico, ...t}) => ({...t, fuentes: (t.fuentes || []).filter(f => f !== t.fuente), ...(/Escobar/.test(t.torneo) && t.n === 22 ? {dudoso: true} : {})}));
  guardar("titulos", "DATOS_TITULOS", limpiar({actualizado: J.actualizado, total: L.length, totales: {ligas, copas_nacionales: copas, nacionales: ligas + copas, internacionales: inter}, criterio, fuentes: J.fuentes, titulos: lista}));
}
// Los técnicos con más títulos, contados de la misma lista. detalle: el escrito a mano en records.json más lo que ganó después
function porTecnico(base){
  const L = TITULOS.titulos, de = {};
  L.forEach(t => (t.dt || "").split(/,\s*/).filter(Boolean).forEach(d => (de[d] = de[d] || []).push(t)));
  const corte = L.map(t => t.fecha_consagracion || "").sort().pop();
  base.items.forEach(x => control(de[x.dt].filter(t => (t.fecha_consagracion || "") <= base.corte).length === x.titulos, "los títulos de " + x.dt));
  const orden = Object.entries(de).sort((a, b) => b[1].length - a[1].length || L.indexOf(a[1][0]) - L.indexOf(b[1][0])), piso = orden[4][1].length;
  const items = orden.filter(x => x[1].length >= piso).map(([dt, l]) => {
    const b = base.items.find(x => x.dt === dt), mas = b ? l.filter(t => (t.fecha_consagracion || "") > base.corte) : l, detalle = enumerar(mas.map(deTitulo));
    return {...b, puesto: 1 + orden.filter(x => x[1].length > l.length).length, dt, titulos: l.length, detalle: !b ? detalle : mas.length ? `${b.detalle}; después, ${detalle}` : b.detalle, fuente: b ? b.fuente : l[0].fuente};
  });
  return {...base, corte, items};
}

// ---------- Ídolos ----------
{
  const J = leer("idolos"), de = n => J.idolos.find(i => i.nombre === n);
  Object.assign(de("Juan Román Riquelme"), {goles: 92, goles_texto: "92 (90 según otro conteo de El Gráfico)"});
  Object.assign(de("Guillermo Barros Schelotto"), {titulos: 16, titulos_texto: "16 (15 según El Gráfico)"});
  Object.assign(de("Roberto Abbondanzieri"), {titulos: null, titulos_detalle: null, dudoso: null, dudoso_campos: null, dudoso_motivo: null, nota: null});
  guardar("idolos", "DATOS_IDOLOS", limpiar({actualizado: J.actualizado, criterio: J.criterio_partidos_goles, criterio_titulos: J.criterio_titulos, idolos: J.idolos, otros: J.otros_datos_leidos}));
}

// ---------- Récords ----------
{
  const J = leer("records");
  const t = J.titulos_jugador;
  t.items = t.items.filter(x => !/Abbondanzieri/.test(x.jugador));
  t.nota = "Al 2 de marzo de 2023: no cuenta los títulos de 2026. Falta Roberto Abbondanzieri, porque las fuentes no coinciden.";
  delete t.desactualizado;
  const g = t.items.find(x => /Schelotto/.test(x.jugador)); if (g) g.texto = "16 (15 según El Gráfico)";
  const r = J.goleadores.items.find(x => /Riquelme/.test(x.jugador)); if (r) Object.assign(r, {goles: 92, texto: "92 (90 según otro conteo de El Gráfico)"});
  const rg = J.idolos.riquelme.find(x => x.dato === "Goles"); Object.assign(rg, {valor: 92, texto: "92 (90 según otro conteo de El Gráfico)"});
  J.titulos_dt = porTecnico(J.titulos_dt);
  guardar("records", "DATOS_RECORDS", limpiar(J));
}

// ---------- Historia (hitos, camisetas y Bombonera) y datos útiles ----------
{ const J = leer("historia"); delete J.aviso; guardar("historia", "DATOS_HISTORIA", limpiar(J)); }
{ const J = leer("utiles"); J.socios.nota = "La cuota vigente se ve en la página oficial del club."; guardar("utiles", "DATOS_UTILES", limpiar(J)); }
