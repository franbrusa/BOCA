"""Junta titulares de Boca (Google Noticias) y arma noticias.json. Lo corre GitHub cada hora."""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

# De lo más específico a lo más general: un titular queda en el primer tema donde aparece.
TEMAS = [
    ("polemica", '"Boca Juniors" (polémica OR escándalo OR interna OR conflicto OR cruce OR denuncia OR pelea)'),
    ("politica", '"Boca Juniors" (elecciones OR reelección OR oposición OR dirigencia OR asamblea)'),
    ("club", '"Boca Juniors" (Bombonera OR balance OR presupuesto OR sponsor OR socios OR obras OR inversión)'),
    ("mercado", '"Boca Juniors" (refuerzo OR "mercado de pases" OR oferta OR préstamo OR transferencia OR negocia)'),
    ("equipo", '"Boca Juniors"'),
]
# El buscador a veces trae de más: el titular tiene que hablar del tema.
CLAVE = {
    "polemica": r"polemic|escandal|intern[ao]|conflict|cruce|cruzo|denunci|pelea|furi|bronca|escrach|insult|sancion|barra|durisim|explot|indign|apunt|critic|enoj|tension|picante|respond",
    "politica": r"eleccion|reeleccion|oposici|dirigen|asamblea|candidat|president|politic|ameal|macri|bermudez|lista",
    "club": r"bombonera|balance|presupuest|sponsor|soci[oa]s?\b|obra|inversi|estadio|ampliaci|entrada|abono|camiseta|millones|superavit|predio|ezeiza",
    "mercado": r"refuerz|mercado|pase\b|oferta|ofrec|prestamo|transfer|negoci|fich|contrat|llega|vend|venta|interes|clausula|acuerdo|sondeo|libre|deja|salida|incorpor|reemplaz|quiere|busca|carpeta",
}
AJENO = re.compile(r"boca raton|boca unidos|boca del rio|quiniela|horoscopo|femenin.{0,20}receta", re.I)
BOCA = re.compile(r"\bboca\b|xeneize|riquelme|bombonera|arruabarrena|paredes|merentiel|cavani", re.I)


def plano(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def leer(xml, tema, ahora):
    for it in ET.fromstring(xml).iter("item"):
        t = (it.findtext("title") or "").strip()
        medio = (it.findtext("source") or "").strip()
        if medio and t.endswith(" - " + medio):
            t = t[: -len(medio) - 3].strip()
        u = (it.findtext("link") or "").strip()
        try:
            f = parsedate_to_datetime(it.findtext("pubDate") or "").astimezone(timezone.utc)
        except (TypeError, ValueError):
            continue
        if not t or not medio or not u.startswith("https://") or not ahora - timedelta(days=4) <= f <= ahora + timedelta(minutes=10):
            continue
        if AJENO.search(t) or not BOCA.search(t) or (tema in CLAVE and not re.search(CLAVE[tema], plano(t))):
            continue
        yield {"cat": tema, "t": t, "m": medio, "u": u, "f": f.strftime("%Y-%m-%dT%H:%M:%SZ")}


def bajar(q):
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:4d", "hl": "es-419", "gl": "AR", "ceid": "AR:es-419"})
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read()
        except OSError as e:
            print("reintento", i, e, file=sys.stderr)
            time.sleep(5)


def juntar(bajados, ahora):
    vistos, por_medio, out = set(), {}, []
    for tema, xml in bajados:
        for n in sorted(leer(xml, tema, ahora), key=lambda n: n["f"], reverse=True):
            clave = " ".join(re.findall(r"[a-z0-9]+", plano(n["t"]))[:9])
            k = (n["m"], tema)
            if clave in vistos or por_medio.get(k, 0) >= 5:  # que un solo diario no tape al resto
                continue
            vistos.add(clave)
            por_medio[k] = por_medio.get(k, 0) + 1
            out.append(n)
    out.sort(key=lambda n: n["f"], reverse=True)
    return out[:120]


if __name__ == "__main__":
    ahora = datetime.now(timezone.utc)
    notas = juntar([(t, x) for t, x in ((t, bajar(q)) for t, q in TEMAS) if x], ahora)
    if len(notas) < 5:
        sys.exit("Muy pocos titulares: dejo los de antes.")
    json.dump({"t": ahora.strftime("%Y-%m-%dT%H:%M:%SZ"), "n": notas}, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, indent=0)
    print(len(notas), "titulares")
