# BOCA
Boca juniors aguante siempre

## La app

Todo Boca en una app web, sin programas para armarla: se edita y se publica. Cinco pestañas: **Inicio** (próximo partido y lo que está pasando), **Fixture** (los que vienen y los ya jugados), **Noticias** (mercado de pases, plata y obras, política, puteríos, equipo), **Plantel** (fichas, el once para armar, goles) y **Club** (títulos, ídolos, historia, camisetas, River, la Bombonera en 3D, cómo ir a la cancha, el club hoy). Además hay **Juegos** (se entra desde Plantel y Club) y un buscador (la lupa, o la tecla `/`).

- **En vivo:** https://franbrusa.github.io/BOCA/ (se puede instalar en el celu como app).

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página y los datos que cambian, juntos en el bloque DATOS; las instrucciones, en el comentario de arriba. |
| `css/` y `js/` | El diseño y el funcionamiento: `base` es lo compartido y después hay un archivo por sección. `camiseta` dibuja la camiseta con el texto, `vivo` es el partido de hoy. Si se toca algo de acá, de `datos/` o de `img/`, al final correr `node herramientas/version.js`. Club, Bombonera y Juegos se bajan recién al entrar. |
| `img/` y `fuentes/` | Camiseta, copas, escudo e íconos propios, y la letra (Archivo, licencia abierta). |
| `datos/` | Lo que no cambia todos los días (títulos, ídolos, historia, temporada 2026). Los `.js` salen de `datos/fuente/*.json` con `node herramientas/armar-datos.js`. |
| `boca.ics` | El calendario al que se suscribe el celu. Se rehace con `node herramientas/calendario.js` cada vez que cambia el fixture. |
| `herramientas/noticias.py` y `.github/workflows/noticias.yml` | Cada hora juntan los titulares de los diarios y los dejan en la rama `datos`, de donde los lee la app. |
| `sw.js` | Modo sin internet: guarda la app entera y muestra lo último. Un archivo nuevo hay que sumarlo a su lista. |
| `herramientas/version.js` | Pone en `index.html` la versión del diseño (`?v=...`), así cada teléfono baja todo junto y nunca mezcla dos. |
| `herramientas/probar.js` | Revisa lo escrito en DATOS y recorre toda la app en celu y compu, claro y oscuro, en varios días, con y sin internet, y dice OK o qué falla. |

## Probar

`node herramientas/probar.js` (completo, unos 10 minutos), `node herramientas/probar.js rapido` o, para revisar solo lo escrito en el bloque DATOS en un segundo, `node herramientas/probar.js datos` (no necesita nada instalado). Con `fotos=/una/carpeta` guarda capturas. Necesita Playwright con Chromium en la máquina; la app no lo usa. Para ver otro día en el navegador: `index.html?ahora=2027-01-20T21:00:00-03:00#inicio`.

## Cómo se mantiene

- Todas las mañanas una tarea programada busca las novedades, con fuente para cada dato, y actualiza la página.
- El marcador en vivo, las formaciones y los escudos se piden a ESPN desde el celu.
