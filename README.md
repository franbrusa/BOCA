# BOCA
Boca juniors aguante siempre

## Tablero Boca

App de celu (una sola página) con todo lo de Boca: el próximo partido arriba de todo, el historial de partidos jugados, el plantel, un juego para aprenderse las caras y los títulos.

- **En vivo:** https://franbrusa.github.io/BOCA/ (se puede instalar en el celu como app).
- **Copia de respaldo:** un artifact privado en claude.ai con el mismo contenido.

### Qué hay en el repo

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página entera: textos, estilos y código. |
| `sw.js` | Modo sin internet: si no hay señal, muestra la última versión guardada. |
| `manifest.webmanifest` y los `.png` | Ícono y datos para instalarla como app. |

### Cómo se mantiene

- Todas las mañanas una tarea programada busca las novedades, con fuente para cada dato, actualiza `index.html` y lo sube a `main`. Eso publica la página.
- Inicio muestra siempre primero el **próximo partido** (bloque `#prox`). Cuando se juega, ese partido pasa a la pestaña **Historial** (un bloque `details.jugado` con `data-jugado="AAAAMMDD"` y `data-res="g"`, `"e"` o `"p"`, el más nuevo arriba) y en `#prox` se pone el siguiente. Las instrucciones completas están en un comentario al principio de `index.html`.
- El próximo partido lleva su hora en `data-utc` (hora UTC). Con eso la página arma sola la cuenta regresiva, el botón para agendar, la tarjeta "Hoy juega Boca" y el marcador en vivo, que se pide a ESPN cada minuto mientras se juega.
- Cada partido del Historial (o el de hoy) tiene el botón "Ver formación": trae de ESPN los titulares en la cancha, los suplentes, los cambios con el minuto, los goles y las tarjetas, y también la formación del rival. El día del partido la formación aparece sola en la tarjeta "Hoy juega Boca" apenas ESPN la publica (suele ser una hora antes).
- Los colores siguen el modo claro u oscuro del celu. Letras: Barlow Condensed (títulos y números) y Figtree (texto).
