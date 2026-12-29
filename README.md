# Mueble Fácil 5.4.1

La aplicación completa: código fuente, HTML para abrir con doble clic y la batería que la comprueba.

| Carpeta | Qué hay |
|---|---|
| `aplicacion/` | `mueble-facil-5.4.1.html`, listo para usar, y su huella |
| `fuente/` | El código. `VERSIONES.md` dice qué trae cada versión |
| `unitarias/`, `navegador/`, `datos/`, `entorno/`, `herramientas/` | La batería 2.1.0: 117 pruebas y la prueba de fuego |
| `evaluaciones/` | Versiones y proyectos anteriores contra los que se compara |
| `ultima-corrida/` | Resultados de la última corrida completa |
| `integracion/` | El paquete original de la 5.4.1, tal como llegó |

## Comprobarla

Hace falta Docker con 4 núcleos o más. Tarda cerca de hora y media:

```sh
docker build --platform linux/amd64 -t mueble-facil-regresion .
docker run --rm --init --network none --shm-size=1g -v "${PWD}/resultados-nuevos:/bateria/resultados" mueble-facil-regresion npm run ciclo
```

Debe terminar con `SE CUMPLEN TODOS LOS CRITERIOS`. Para abrir la versión web con y sin conexión, cambie `npm run ciclo` por `npm run web`. El detalle está en `LEEME.md` y lo encontrado en `INFORME.md`.

SHA-256 del HTML:

```text
30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea
```

## Compilarla

```sh
cd fuente && npm ci && npm run build      # deja fuente/dist/index.html
npm run web                               # deja fuente/dist-web/, para publicar
```

## Alcance

Que las pruebas pasen dice que lo desarrollado se conserva. No dice que la aplicación diseñe cualquier mueble ni que esté habilitada para fabricar. No hay prototipos físicos aprobados.
