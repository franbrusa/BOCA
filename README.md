# BOCA
Boca juniors aguante siempre

## La app

Una sola página con todo Boca. Cinco pestañas: **Inicio** (próximo partido y lo que está pasando), **Fixture** (los que vienen y los ya jugados), **Noticias** (mercado de pases, plata y obras, política, puteríos, equipo), **Plantel** (con el juego ¿Quién es?) y **Club** (títulos, cuentas, el año).

- **En vivo:** https://franbrusa.github.io/BOCA/ (se puede instalar en el celu como app).

| Archivo | Para qué sirve |
|---|---|
| `index.html` | La página entera. Los datos que cambian están juntos en el bloque DATOS; las instrucciones, en el comentario de arriba. |
| `boca.ics` | El calendario al que se suscribe el celu. Se rehace con `node herramientas/calendario.js` cada vez que cambia el fixture. |
| `herramientas/noticias.py` y `.github/workflows/noticias.yml` | Cada hora juntan los titulares de los diarios y los dejan en la rama `datos`, de donde los lee la app. |
| `sw.js` | Modo sin internet: muestra la última versión guardada. |

- Todas las mañanas una tarea programada busca las novedades, con fuente para cada dato, y actualiza la página.
- El marcador en vivo, las formaciones y los escudos se piden a ESPN desde el celu.
