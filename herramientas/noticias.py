"""Junta titulares de Boca (Google Noticias) y arma noticias.json. Lo corre GitHub cada hora."""
import json, re, sys, time, unicodedata, urllib.parse, urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime

# Varias búsquedas, para que no falte ningún tema.
TEMAS = [
    ("polemica", '"Boca Juniors" (polémica OR escándalo OR interna OR conflicto OR cruce OR denuncia OR pelea)'),
    ("politica", '"Boca Juniors" (elecciones OR reelección OR oposición OR dirigencia OR asamblea)'),
    ("club", '"Boca Juniors" (Bombonera OR balance OR presupuesto OR sponsor OR socios OR obras OR inversión)'),
    ("mercado", '"Boca Juniors" (refuerzo OR "mercado de pases" OR oferta OR préstamo OR transferencia OR negocia)'),
    ("equipo", '"Boca Juniors"'),
]
# El tema sale de las palabras del titular; gana el primero que coincide. Lo que no entra en ninguno es "equipo".
CLAVE = [
    ("polemica", r"polemic|escandal|\bla interna\b|\binternas\b|conflict|\bcruzo|\bcruces? (entre|con river|picante)|denunci|\bpele(a|o|aron)\b(?! (un|el|la|su) (puesto|lugar|titularidad)|.{0,25} por )|furi[ao]|bronca|insult|sancion|barrabrava|\bla barra\b|durisim|explot|indign|enoj|picante|despoj|fraude|chican|repudi|trompada|detenid|imputad|allan"),
    ("politica", r"\beleccion|reeleccion|oposici|oposit|dirigen|asamblea|candidat[oa]s? a |comision directiva|\bmacri\b|ameal|di carlo"),
    ("club", r"balance|presupuest|sponsor|\bsoci[oa]s\b|\bobras?\b|inversi|ampliaci|reforma|entradas|abonos?\b|superavit|(cuant|millon|cifra|suma|dinero).{0,60}(gano|gana[rd]|ingres|cobr)|ingresos|predio|ezeiza|recaud|facturac|palcos|plateas|estadio nuevo|indumentaria|adidas"),
    ("mercado", r"refuerz|mercado|\bpase\b|oferta|oferto|ofreci|ofert|prestamo|transfer|negoci|ficha|contrato|vende|venta|interes|clausula|acuerdo|sondeo|salida|dejar|irse|\bse va\b|incorpor|reemplaz|quiere a|busca|carpeta|radar|tasad|taso|cerca de|prescind|quiso|lo quiere|respuesta de boca|insiste por|llevarse|prestado|alternativa para|se van |plan b\b|quieren al|refuerzo|reforzar"),
]
AJENO = re.compile(r"boca raton|football scores|boca unidos|boca del rio|quiniela|horoscopo|femenin.{0,20}receta", re.I)
BOCA = re.compile(r"\bboca\b|xeneize|riquelme|bombonera|arruabarrena|paredes|merentiel|cavani", re.I)


def plano(t):
    return "".join(c for c in unicodedata.normalize("NFD", t.lower()) if unicodedata.category(c) != "Mn")


def leer(xml, ahora):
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
        if len(t) < 32 or AJENO.search(t) or not BOCA.search(t):
            continue
        yield {"cat": next((c for c, r in CLAVE if re.search(r, plano(t))), "equipo"), "t": t, "m": medio, "u": u, "f": f.strftime("%Y-%m-%dT%H:%M:%SZ")}


def bajar(q):
    u = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": q + " when:4d", "hl": "es-419", "gl": "AR", "ceid": "AR:es-419"})
    for i in range(3):
        try:
            return urllib.request.urlopen(urllib.request.Request(u, headers={"User-Agent": "Mozilla/5.0"}), timeout=30).read()
        except OSError as e:
            print("reintento", i, e, file=sys.stderr)
            time.sleep(5)


def escudos():
    """Nombre de cada club y la dirección de su escudo en ESPN."""
    out = {}
    for liga in ("arg.1", "arg.2", "arg.copa"):
        try:
            j = json.load(urllib.request.urlopen(f"https://site.api.espn.com/apis/site/v2/sports/soccer/{liga}/teams", timeout=30))
            for e in j["sports"][0]["leagues"][0]["teams"]:
                e = e["team"]
                if e.get("logos"):
                    out.setdefault(e["displayName"], e["logos"][0]["href"])
        except (OSError, KeyError, IndexError, ValueError) as err:
            print("escudos", liga, err, file=sys.stderr)
    return out


def juntar(bajados, ahora):
    vistos, por_medio, out = set(), {}, []
    for _, xml in bajados:
        for n in sorted(leer(xml, ahora), key=lambda n: n["f"], reverse=True):
            clave = " ".join(re.findall(r"[a-z0-9]+", plano(n["t"]))[:9])
            k = (n["m"], n["cat"])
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
    json.dump({"t": ahora.strftime("%Y-%m-%dT%H:%M:%SZ"), "n": notas, "e": escudos()}, open(sys.argv[1], "w", encoding="utf8"), ensure_ascii=False, indent=0)
    print(len(notas), "titulares")
