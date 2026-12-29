# Regresión de Mueble Fácil

Comprueba que lo que ya funciona siga funcionando. Abre el HTML final en un navegador de verdad y lo usa como una persona: botones, casillas y archivos.

Al terminar dice si se cumple todo esto, criterio por criterio:

- 117 pruebas ejecutadas y superadas, 0 omitidas y 0 no ejecutadas.
- Los cinco defectos de la prueba de fuego, detectados cada uno por una falla nueva y propia de ese defecto.
- El HTML intacto: `30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea`.

## Correr todo

Solo hace falta **Docker**. Node, el navegador y el 3D van adentro, con versión fija. Clone el repositorio, abra una terminal en esta carpeta y corra:

```
docker build --platform linux/amd64 -t mueble-facil-regresion .
docker run --rm --init --network none --shm-size=1g -v "${PWD}/resultados-nuevos:/bateria/resultados" mueble-facil-regresion npm run ciclo
```

- El primero necesita internet. El segundo corre **sin internet**: `--network none`.
- Las dos líneas sirven igual en Bash y en PowerShell.
- Termina con `SE CUMPLEN TODOS LOS CRITERIOS` y código 0. Con cualquier otra cosa, el ciclo **no** está cerrado.
- Cuánto tarda: cerca de una hora y media con 4 núcleos y 16 GB (unos 25 minutos las 117 y 70 la prueba de fuego), más lo que demore la descarga.

Docker necesita **4 núcleos o más**; con menos, el chequeo previo no deja correr. En Docker Desktop se cambia en Settings → Resources. Deje el equipo sin otros trabajos pesados: el 3D se dibuja con el procesador.

## Qué queda en `resultados-nuevos/`

| Archivo | Qué es |
|---|---|
| `VERIFICACION.md` | El veredicto, criterio por criterio |
| `RESULTADOS.md`, `resultados.json` | Las 117, una por una |
| `FUEGO.md`, `fuego.json` | Cada defecto, su síntoma y lo que dijo cada prueba |
| `fuego/` | Lo que imprimió cada corrida de fuego, también la línea base |
| `entorno.json` | Versiones, WebGL y equipo que se usaron |
| `evidencias/` | Archivos y capturas de cada recorrido |
| `anteriores/` | Lo que imprimió cada prueba anterior, con sus archivos |
| `navegador-html/` | Detalle de navegador; ábralo con doble clic en `index.html` |

## Correr una parte

Cambie `npm run ciclo` por:

| Comando | Qué hace |
|---|---|
| `npm run comprobar` | Solo mira si el equipo sirve |
| `npm test` | Las 117, sin fuego |
| `npm run unitarias` · `npm run navegador` · `npm run anteriores` | Un grupo |
| `npm run fuego` | Solo la prueba de fuego |
| `npm run fuego -- csv medida` | Línea base y esos defectos. No alcanza para cerrar el ciclo |
| `npm run web` | Arma la versión para publicar y la abre con y sin conexión. Deja `WEB.md`. Va aparte de las 117 |
| `npm run verificar` | Vuelve a leer lo que haya en la carpeta de resultados |
| `npm run esperados` | Abre la 5.2.6 y la 5.3.0 y comprueba que los datos esperados sigan siendo los suyos |

Para repetir unas pocas, agregue `-e SOLO="deshacer"` después de `docker run`. Para otra semilla, `-e SEMILLA=17` con `npm run unitarias`. Una corrida así sale marcada como parcial.

## Lo que está fijado

| Qué | Versión | Dónde se fija |
|---|---|---|
| Sistema | Ubuntu 24.04, `linux/amd64` | `Dockerfile`, imagen por huella |
| Node y npm | 22.24.0 y 10.9.9 | `Dockerfile`, con su SHA-256 |
| Playwright | 1.63.0 | `package-lock.json` |
| Chromium | 153.0.8010.12, sin ventana | viene en la imagen; se comprueba antes de probar |
| WebGL 2 | SwiftShader, por el procesador | `entorno/fijo.mjs` |
| pdftotext | 24.02.0 | `Dockerfile`, foto de Ubuntu del 20-dic-2026 |
| Hora e idioma | UTC, C.UTF-8 | `Dockerfile` y `entorno/fijo.mjs` |
| Navegadores a la vez | 1 | `entorno/fijo.mjs` |
| Demás dependencias | las del candado, con huella | `package-lock.json` |

**Antes de probar se comprueba todo eso**, y que el 3D dibuje de verdad: pinta un color y lo lee. Si algo no coincide, dice qué, no corre ninguna prueba y sale con código 3. Así una falla del equipo no parece una falla de la aplicación.

## Cuándo cuenta un defecto como detectado

Tienen que cumplirse las cinco cosas:

1. La misma copia, sin dañar, pasó completa en ese equipo.
2. Las pruebas propias del defecto pasaban, ahora fallan, y lo dicen con el síntoma de **ese** defecto. Por ejemplo: «Largo de corte» con exactamente 1 mm menos.
3. Ninguna de esas fallas es del equipo: tiempo agotado o navegador caído no cuentan.
4. Repetidas solas, vuelven a fallar igual con el defecto y pasan sin él.
5. No aparece el síntoma de ninguno de los otros cuatro defectos.

Hay además dos controles que **no** se deben dar por detectados: uno cambia el HTML sin dañar nada, y en el otro el navegador no abre.

## Si algo no sale

- **El equipo NO sirve:** lea la línea con ✗. Dentro del contenedor no debería pasar.
- **`docker build` falla con certificados:** su red revisa HTTPS. Agregue `--secret id=ca,src=certificado.pem` con el certificado de su empresa. No queda en la imagen.
- **Mac con chip M1 o posterior:** Docker imita un procesador Intel y va más lento. No se ha probado.
- **Una prueba falla por tiempo:** el informe la marca como falla del equipo, pero **sigue contando como falla**. Cierre otros programas y repita. No alargue las esperas.

## Cuando salga una versión nueva

1. Ponga el HTML en `aplicacion/` y su código en `fuente/`, y también el HTML en `fuente/listo/mueble-facil.html`.
2. Cambie el nombre en `rutas.mjs` y la huella en `entorno/fijo.mjs`.
3. Si agrega o quita pruebas, actualice `datos/inventario.json` y el total en `entorno/fijo.mjs`. Una prueba que desaparece sale como no ejecutada.
4. Si falla una comparación con una versión anterior, no regrabe los datos esperados: mire si el cambio es a propósito y anótelo en `navegador/sello.ts`.
5. Si cambia una línea que usa la prueba de fuego, esta avisa que no encontró el sitio. Actualícelo en `herramientas/fuego.mjs`.

`MANIFIESTO.sha256` trae la huella de cada archivo del paquete; el veredicto las revisa. Para rehacerlo después de un cambio: `npm run empaquetar`.

Lo que esta batería no cubre está en `NO-CUBIERTO.md`. Lo que se encontró, en `INFORME.md`.
