// Pone en index.html la versión del diseño: un código que sale del contenido de css/, js/, datos/ e img/. Uso: node herramientas/version.js
// Va en la dirección de cada archivo (css/base.css?v=1a2b3c4d) y en sw.js: si algo cambia, cada teléfono baja todo junto. Los datos del día en index.html no la cambian.
const fs = require("fs"), path = require("path"), raiz = path.join(__dirname, "..");
const lista = d => fs.readdirSync(path.join(raiz, d), {withFileTypes: true}).flatMap(x => x.isDirectory() ? (x.name === "fuente" ? [] : lista(d + "/" + x.name)) : [d + "/" + x.name]);
const leer = f => fs.readFileSync(path.join(raiz, f), "utf8"), ENSW = /const V = "\w+";/;
function calcular(){
  const h = require("crypto").createHash("sha1");
  ["css", "js", "datos", "img", "fuentes"].flatMap(lista).concat("sw.js", "manifest.webmanifest").sort().forEach(f => { h.update(f); h.update(f === "sw.js" ? leer(f).replace(ENSW, "") : fs.readFileSync(path.join(raiz, f))); });
  return h.digest("hex").slice(0, 8);
}
const PIDE = /((?:src|href)="(?:css|js|datos)\/[^"?]+)(?:\?v=([^"]*))?"/g;
module.exports = {calcular, puestas: html => [...new Set([...html.matchAll(PIDE)].map(m => m[2] || "").concat(ENSW.exec(leer("sw.js"))[0].slice(11, -2)))]};
if (require.main === module){
  const v = calcular(), poner = (f, que, por) => fs.writeFileSync(path.join(raiz, f), leer(f).replace(que, por));
  poner("index.html", PIDE, (_, a) => `${a}?v=${v}"`); poner("sw.js", ENSW, `const V = "${v}";`); console.log("Versión " + v);
}
