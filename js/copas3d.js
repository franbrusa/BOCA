/* La copa que gira con el dedo. Son 24 fotos de media vuelta (las copas son iguales de los dos lados): nada de WebGL.
   CopaImg("lib")                  -> <img> liviana para listas (img/copas/lib.webp)
   const c = CopaGira(elemento, "lib", {alt:"Copa Libertadores"});   // llena el elemento; pide la tira recién acá
   c.ver("inter", "Copa Intercontinental");   c.parar();             // cambiar de copa; frenar al cerrar
   Tipos: lib, inter, sud, recopa, liga, nac.  CopaTipo(titulo) elige el tipo para un título de titulos.json. */
(() => {
  const CUADROS = 24, COL = 6, FIL = 4, PASO = 11; // PASO: píxeles de dedo por cuadro
  const base = (document.currentScript && document.currentScript.src || "js/copas3d.js").replace(/js\/copas3d\.js.*$/, "");
  const esc = s => String(s).replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const foto = t => `${base}img/copas/${t}.webp`, tira = t => `${base}img/copas/${t}-giro.webp`;
  window.CopaImg = (t, alt = "") => `<img class="copa-img" src="${foto(t)}" width="480" height="600" loading="lazy" decoding="async" alt="${esc(alt)}">`;
  window.CopaTipo = t => { const n = t.torneo || ""; return /Libertadores/.test(n) ? "lib" : /Intercontinental/.test(n) ? "inter" : /^Copa Sudamericana/.test(n) ? "sud" : t.tipo === "internacional" ? "recopa" : t.tipo === "liga" ? "liga" : "nac"; };
  window.CopaGira = (el, tipo, o = {}) => {
    const caja = document.createElement("div"), capa = document.createElement("div");
    caja.style.cssText = "position:relative;aspect-ratio:4/5;width:100%;touch-action:none;cursor:grab;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;outline-offset:4px";
    capa.style.cssText = `position:absolute;inset:0;background-repeat:no-repeat;background-size:${COL*100}% ${FIL*100}%;visibility:hidden`;
    caja.tabIndex = 0; caja.setAttribute("role", "slider"); caja.setAttribute("aria-valuemin", 0); caja.setAttribute("aria-valuemax", 180);
    el.replaceChildren(caja);
    let img, pos = 0, vel = 0, raf = 0, ant = 0, dedo = null, lista = false, turno = 0, saludo = false;
    const quieto = matchMedia("(prefers-reduced-motion: reduce)");
    const pinta = () => {
      const c = ((Math.round(pos) % CUADROS) + CUADROS) % CUADROS;
      capa.style.backgroundPosition = `${c % COL / (COL-1) * 100}% ${Math.floor(c / COL) / (FIL-1) * 100}%`;
      caja.setAttribute("aria-valuenow", Math.round(c * 7.5));
      // quieta en el primer cuadro se ve la foto grande, más nítida
      const giro = lista && (c !== 0 || dedo || raf); capa.style.visibility = giro ? "visible" : "hidden"; img.style.visibility = giro ? "hidden" : "visible";
    };
    const andar = ahora => { const dt = Math.min(48, ahora - ant); ant = ahora; pos += vel * dt; vel *= Math.pow(.9965, dt);
      if (Math.abs(vel) < .0035 || !caja.isConnected){ raf = 0; vel = 0; if (saludo) pos = 0; saludo = false; pinta(); return; } pinta(); raf = requestAnimationFrame(andar); };
    const soltar = v => { vel = Math.max(-.12, Math.min(.12, v)); cancelAnimationFrame(raf); raf = 0; if (quieto.matches || Math.abs(vel) < .0035){ vel = 0; pinta(); return; } ant = performance.now(); raf = requestAnimationFrame(andar); };
    const parar = () => { saludo = false; cancelAnimationFrame(raf); raf = 0; vel = 0; };
    const ver = (t, alt = "Copa") => {
      parar(); pos = 0; lista = false; const yo = ++turno;
      caja.setAttribute("aria-label", alt + ". Girala con el dedo o con las flechas. Dibujo ilustrativo.");
      img = new Image(480, 600); img.alt = ""; img.draggable = false; img.src = foto(t); img.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
      caja.replaceChildren(img, capa); pinta();
      const s = new Image(); s.src = tira(t); const ok = () => { if (yo !== turno) return; capa.style.backgroundImage = `url("${s.src}")`; lista = true; pinta(); if (!dedo && o.saluda !== false) { soltar(.0877); saludo = !!raf; } }; // media vuelta de presentación que termina de frente
      (s.decode ? s.decode() : new Promise((a,b) => { s.onload = a; s.onerror = b; })).then(ok, () => {});
    };
    caja.addEventListener("touchstart", e => e.stopPropagation(), {passive:true}); // que la hoja no se crea que la arrastran
    caja.addEventListener("pointerdown", e => { parar(); dedo = {x:e.clientX, t:e.timeStamp, v:0}; try { caja.setPointerCapture(e.pointerId); } catch(_){} caja.style.cursor = "grabbing"; pinta(); });
    caja.addEventListener("pointermove", e => { if (!dedo) return; const d = (e.clientX - dedo.x) / PASO, dt = Math.max(1, e.timeStamp - dedo.t); pos += d; dedo.v = dedo.v*.6 + d/dt*.4; dedo.x = e.clientX; dedo.t = e.timeStamp; pinta(); });
    const fin = e => { if (!dedo) return; const v = e.timeStamp - dedo.t > 90 ? 0 : dedo.v; dedo = null; caja.style.cursor = "grab"; soltar(v); };
    caja.addEventListener("pointerup", fin); caja.addEventListener("pointercancel", fin);
    caja.addEventListener("keydown", e => { const d = {ArrowRight:1, ArrowLeft:-1}[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); parar(); pos = Math.round(pos) + d; pinta(); });
    ver(tipo, o.alt);
    return {ver, parar};
  };
})();
