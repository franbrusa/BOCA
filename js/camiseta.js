/* La camiseta de espalda con nombre, número y pie estampados.
   CamisetaViva({nombre:"FALTAN", numero:"24", pie:"DÍAS"})   -> texto SVG para poner con innerHTML
   Opciones: chica:true (listas, usa la imagen liviana), alt:"texto para lectores de pantalla" (si no va, se arma solo). */
(() => {
  // anchos de letra de Archivo 800, en milésimas: [ancho 62, ancho 75]
  const A = {};
  "A500584 B482572 C505589 D503589 E452537 F395479 G532629 H504601 I243273 J426496 K501593 L411484 M677758 N508604 O543634 P472550 Q543634 R498584 S454537 T458532 U495594 V473560 W703797 X487572 Y480566 Z463538 Ñ508604 0444520 1371472 2427509 3440518 4435514 5437516 6445521 7396489 8432512 9445521 '199221 :222260 -240272 .212248"
    .split(" ").forEach(t => { A[t[0]] = [+t.slice(1,4), +t.slice(4)]; });
  const limpia = c => c.normalize("NFD")[0] === "N" && c !== "N" ? "Ñ" : c.normalize("NFD")[0];
  const largo = (t, k) => [...t].reduce((s,c) => { const a = c === " " ? [150,170] : A[limpia(c)] || [540,630]; return s + a[0] + (a[1]-a[0])*k; }, 0) / 1000;
  // busca el ancho de letra (62 a 75) y el cuerpo más grandes que entran en "max"
  function entra(t, cuerpo, max) {
    const l75 = largo(t,1)*cuerpo; if (l75 <= max) return [cuerpo, 75];
    const l62 = largo(t,0)*cuerpo; if (l62 >= max) return [Math.floor(cuerpo*max/l62), 62];
    return [cuerpo, Math.floor(62 + 13*(max-l62)/(l75-l62))];
  }
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const base = (document.currentScript && document.currentScript.src || "js/camiseta.js").replace(/js\/camiseta\.js.*$/, "");
  let n = 0;
  const linea = (t, medio, cuerpo, max, peso, fill) => {
    const [px, an] = entra(t, cuerpo, max);
    return `<text x="569" y="${Math.round(medio + px*.343)}" text-anchor="middle" fill="${fill}" style="font:${peso} ${px}px Archivo,'Arial Narrow',sans-serif;font-stretch:${an}%;font-variation-settings:'wdth' ${an},'wght' ${peso}">${esc(t)}</text>`;
  };
  window.CamisetaViva = o => {
    const id = "tela" + (++n), oro = `url(#${id})`, nombre = String(o.nombre || "").toUpperCase(), num = String(o.numero == null ? "" : o.numero), pie = String(o.pie || "").toUpperCase();
    const alt = o.alt == null ? [nombre, num, pie].filter(Boolean).join(" ") : o.alt;
    return `<svg class="camiseta-viva" viewBox="0 0 1138 1100" ${alt.trim() ? `role="img" aria-label="${esc(alt)}"` : 'aria-hidden="true"'} xmlns="http://www.w3.org/2000/svg">`
      + `<defs><pattern id="${id}" patternUnits="userSpaceOnUse" x="180" y="470" width="780" height="610"><rect width="780" height="610" fill="#ffc423"/><image href="${base}img/camiseta-luz.webp" width="780" height="610" preserveAspectRatio="none"/></pattern></defs>`
      + '<path d="M300 292H838V456H300z" fill="#ffc423"/>' // la franja: se ve mientras baja la tela, así el nombre se lee siempre
      + `<image href="${base}img/camiseta${o.chica ? "-chica" : ""}.webp" width="1138" height="1100"/>`
      + (nombre ? linea(nombre, 374, 150, 620, 800, "#001547").replace("<text", '<text opacity=".93"') : "")
      + (num ? (pie ? linea(num, 690, 455, 620, 900, oro) + linea(pie, 944, 128, 560, 800, oro) : linea(num, 752, 610, 640, 900, oro)) : "")
      + `</svg>`;
  };
})();
