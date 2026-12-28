// Arma boca.ics (el calendario al que se suscribe el celu) con el FIXTURE de index.html. Uso: node herramientas/calendario.js
const fs = require("fs"), path = require("path"), raiz = path.join(__dirname, "..");
const html = fs.readFileSync(path.join(raiz, "index.html"), "utf8");
const FIXTURE = eval(html.match(/const FIXTURE = (\[[\s\S]*?\n\]);/)[1]);
const f = d => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const t = s => String(s).replace(/([\\;,])/g, "\\$1");
const id = s => s.normalize("NFD").replace(/[^\w]+/g, "-").toLowerCase();
const sello = f(new Date());
const ev = FIXTURE.filter(p => !p.post).map(p => { // los postergados sin fecha no van
  const tit = p.l === "V" ? `${p.r} vs Boca` : `Boca vs ${p.r}`;
  const sig = new Date(new Date(p.d + "T00:00:00Z").getTime() + 864e5);
  const cuando = p.utc
    ? [`DTSTART:${f(new Date(p.utc))}`, `DTEND:${f(new Date(new Date(p.utc).getTime() + 2 * 36e5))}`, "BEGIN:VALARM", "TRIGGER:-PT1H", "ACTION:DISPLAY", `DESCRIPTION:${t(tit)}`, "END:VALARM"]
    : [`DTSTART;VALUE=DATE:${p.d.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${f(sig).slice(0, 8)}`, "TRANSP:TRANSPARENT"];
  const lugar = p.lugar || (p.l === "L" ? "La Bombonera" : "");
  return ["BEGIN:VEVENT", `UID:${id(p.d.slice(0, 4) + p.c + p.n)}@boca`, `DTSTAMP:${sello}`, `SUMMARY:${t(tit)}`, `DESCRIPTION:${t(`${p.c}, ${p.n.toLowerCase()}.${p.utc ? "" : " Horario a confirmar; el día puede moverse."}${p.tv ? ` Lo pasa ${p.tv[0]}.` : ""}`)}`, ...(lugar ? [`LOCATION:${t(lugar)}`] : []), ...cuando, "END:VEVENT"].join("\r\n");
});
fs.writeFileSync(path.join(raiz, "boca.ics"), ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Boca//ES", "METHOD:PUBLISH", "X-WR-CALNAME:Boca", "REFRESH-INTERVAL;VALUE=DURATION:PT12H", "X-PUBLISHED-TTL:PT12H", ...ev, "END:VCALENDAR", ""].join("\r\n"));
console.log(ev.length, "partidos en boca.ics");
