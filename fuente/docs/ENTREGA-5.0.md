# Entrega de la versión 5.0 · 24-dic-2026

## Recomendación: piloto comercial supervisado

Sirve para salir donde un cliente, medir, diseñar, cotizar y entregar una propuesta, **con alguien que revise lo que sale**
los primeros proyectos. No es todavía para uso autónomo ni para fabricar:

- Ningún carpintero la ha usado solo. El recorrido completo lo hizo una prueba automática, no una persona.
- No se ha probado en una tableta física ni en Windows: Chrome y Edge se probaron en Linux, con pantalla de tableta simulada.
- No se ha cortado ni armado ningún mueble con sus documentos.
- Las medidas de equipos y herrajes son de referencia, sin las fichas de lo que instala el taller.

**Para pasar a uso autónomo:** dos o tres proyectos reales hechos por un carpintero sin ayuda, en su propio equipo, sin fallos
graves. **Para fabricar:** además, un mueble de prueba por familia y las fichas reales.

## Qué se corrigió

| Fallo | Causa | Ahora |
|---|---|---|
| Se cambiaba el nombre, se recargaba y volvía el viejo | Lo escrito vivía en la casilla hasta salir de ella, y la barra ya decía «Guardado». Pasaba en todas las casillas | El texto se guarda mientras se escribe; las medidas al confirmarlas o al cerrar. «Guardado» sale solo después de volver a leer lo guardado |
| Un proyecto dañado desaparecía de la lista | Se saltaba en silencio | Se ve, con el motivo, y se puede bajar o recuperar |
| Equipo sin espacio | Solo un aviso pequeño | «Sin guardar», copia a la mano y pregunta antes de salir |
| No había copia de todo ni vuelta atrás | No existía | Copia de todo, versiones anteriores y recuperar lo eliminado |
| Importar ajustaba datos sin decirlo | No se comparaba | Dice qué cambió al entrar |
| Propuesta sin imágenes o sin precios, como si estuviera lista | No se revisaba | Dice qué falta y sale marcada BORRADOR |
| Papeles de taller sin control | No había aprobación | Se aprueba a propósito; si el diseño cambia, hay que aprobar otra vez |
| Sin 3D quedaba la pantalla vacía | No había otra vista | Dibujos con las mismas medidas, también en la propuesta |
| Un error dejaba la pantalla en blanco | No había protección | Dice qué hacer y deja bajar la copia |
| Puertas que chocaban al abrir | No se revisaba | Avisa. En el proyecto de ejemplo encontró una y se corrigió |
| Letra chica y botones partidos en tableta | Medidas pensadas para computador | Corregido |

## Fallos críticos conocidos
Ninguno, en lo que se probó.

## Problemas menores
- El archivo suelto no sirve en tableta: hay que publicar `dist-web/` e instalarla.
- Dos equipos no se ponen al día solos: se pasa la copia.
- El lavavajillas y el hueco donde va son lo mismo: no se pueden dar medidas distintas.
- No avisa si la toma queda tapada por la nevera.
- La lista de corte, en tableta parada, se desliza de lado para ver los códigos.

## Pendiente
- CL23, E01 y E04: faltan datos en la biblioteca (`MATRIZ-Y-COMPARACION.pdf`).
- Rebajes para vigas y columnas, curvas, diagonales, luces, espejos, anclajes contra vuelco, especiero de 10 cm y paredes de
  ancho disparejo: por eso ninguno de los seis proyectos queda completo
  (`evaluaciones/2026-12-24-seis-proyectos-v5/LEAME.md`).

## Dónde está cada cosa
| Qué | Dónde |
|---|---|
| Aplicación lista | `listo/mueble-facil.html`; para publicar, `npm run web` deja `dist-web/` |
| Código y cómo compilar | `src/` y `LEEME.md` |
| Pruebas y resultados | `docs/PRUEBAS.md` |
| Matriz de los 130 muebles | `docs/MATRIZ-Y-COMPARACION.pdf` |
| Seis proyectos | `evaluaciones/2026-12-24-seis-proyectos-v5/` |
| Guía del carpintero, con copia y recuperación | `docs/GUIA-RAPIDA.pdf` y `LEEME.md` |
