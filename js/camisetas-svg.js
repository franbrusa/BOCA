/* Camisetas históricas: dibujos ilustrativos, todos del mismo molde y con la misma tela que la portada.
   CamisetaSVG("1996") o CamisetaSVG(camiseta de historia.json) -> texto SVG. CamisetaSVG.lista: los ids.
   Solo se dibuja lo que tiene dato en historia.json. El cuello es neutro en todas: ninguna fuente dice cómo era.
   No llevan marca, escudo ni sponsor; la única palabra es FIAT, escrita con la letra de la app, sin su logo. */
(() => {
  const FRANJA = ["franja", "azul con franja amarilla horizontal"];
  const M = {
    1905: ["rayas", "blanca con rayas verticales negras finas"],
    1907: ["diagonal", "azul con una banda amarilla en diagonal"],
    1913: FRANJA, 1977: FRANJA, 1982: FRANJA,
    1990: ["franja", "azul con franja amarilla horizontal y la palabra FIAT", "FIAT"],
    1994: FRANJA,
    1996: ["marino", "azul marino con franja amarilla entre dos líneas blancas finas"],
    1998: FRANJA, 2003: FRANJA,
    2026: ["dos-azules", "en dos tonos de azul con franja amarilla horizontal"]
  };
  const base = (document.currentScript && document.currentScript.src || "js/camisetas-svg.js").replace(/js\/camisetas-svg\.js.*$/, "");
  const CamisetaSVG = x => {
    const m = M[String(x && x.anios || x).slice(0,4)]; if (!m) return "";
    return `<svg class="camiseta-svg" viewBox="0 0 1138 1100" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Dibujo ilustrativo: camiseta ${m[1]}">`
      + `<image href="${base}img/historicas/${m[0]}.webp" width="1138" height="1100"/>`
      + (m[2] ? `<text x="569" y="422" text-anchor="middle" fill="#001547" opacity=".93" style="font:900 140px Archivo,Arial,sans-serif;letter-spacing:6px">${m[2]}</text>` : "")
      + `</svg>`;
  };
  CamisetaSVG.lista = Object.keys(M);
  window.CamisetaSVG = CamisetaSVG;
})();
