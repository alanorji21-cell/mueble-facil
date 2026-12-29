# Qué se probó y cómo salió

25-dic-2026 · versión 5.4.0, sobre el archivo compilado y abierto con doble clic.

| Prueba | Resultado | Dónde |
|---|---|---|
| `npm test` (motor y regresión sin navegador) | 1420 de 1420 | — |
| `node pruebas/diagonal.cjs` (los 12 pasos en dos piezas, inválidas, aprobación, ida y vuelta por la 5.3.0) | 115 de 115 | Chrome for Testing 159 |
| `node pruebas/editor.cjs` (puertas, cajones, copias, biblioteca, avisos, cajonera) | 71 de 71 | Chrome for Testing 159 |
| `node pruebas/personalizado.cjs` (mueble desde cero, los 13 pasos, límites, celular y sin WebGL) | 69 de 69 | Chrome for Testing 159 |
| `npm run recorrido` (toda la aplicación) | 194 de 194 | Chrome for Testing 159 |
| `node pruebas/visita.cjs` | 119 de 119 | Chrome for Testing 159 |
| `node pruebas/general.cjs` (baño y estudio) | 9 de 9 | Chrome for Testing 159 |
| `node pruebas/referencias.cjs` (cambiar un herraje tumba la aprobación, en computador y celular) | 18 de 18 | Chrome for Testing 159 |
| `node pruebas/confirmar.cjs` (lo que se pide al aprobar, en computador y celular) | 16 de 16 | Chrome for Testing 159 |
| `npm run confianza` | 388 de 388 | Chrome for Testing 159 |
| `node pruebas/planos.cjs …` | 82 de 82 | Chrome for Testing 159 |
| `npm run confianza` con la 5.0 (no se repitió después) | 380 de 380 | Microsoft Edge 159 |
| Compilar desde cero con `npm ci`, con la 5.0 | Archivo idéntico al entregado | — |
| Proyecto hecho en la 4.0 y abierto en la 5.0 | Mismos muebles | Chrome y Edge |

Los dos navegadores se probaron en Linux.

La cobertura de los 102 módulos, los rangos y las variantes está aparte, en `pruebas-cobertura/informe-cobertura.md`. La más grave, piezas contra la gola, quedó corregida en la 5.2.4 con las medidas del catálogo; falta probarla en un mueble real. Las demás siguen sin corregir.

Las pruebas de navegador se corren de a una: cada una ya abre varios navegadores,
y juntas se quedan sin tiempo en los clics.

## Regresión aparte, contra el HTML final

Está en `regresion-mueble-facil/`, también con las de abajo. Se corre en un
contenedor de Docker con versiones fijas; el comando está en su `LEEME.md`. Trae una prueba de fuego que daña una copia a propósito y
mira si las pruebas lo notan. Resultados: `INFORME.md` y `ultima-corrida/` de esa carpeta.

## Regresión (5.4)

`npm run regresion` corre todo lo de arriba en orden y por grupos, y deja
`pruebas/salida-regresion/RESULTADOS.md` con lo que pasó, lo que falló y lo que
no se ejecutó. `-- motor` tarda segundos; `-- editor`, unos dos minutos.
`SEMILLA=17 npm run regresion -- grupo=azar` repite un caso; los que fallen
quedan en `pruebas/regresion/fallidos/`. `pruebas/referencia/linea-base-5.3.0.json`
se grabó con el motor 5.3.0 y no se regraba para que pase.
Informe: `evaluaciones/2026-12-25-corte-en-diagonal/`.

## Mueble personalizado (5.3)

`pruebas/motor/personalizado.test.ts` arma muebles de otras medidas, prueba cada
error y 300 muebles al azar con las semillas 1 a 300; si uno falla, sale su número.
`pruebas/motor/regresion-526.test.ts` compara toda la biblioteca, el ejemplo,
CLN-F y KLA-F con lo que daba el motor 5.2.6: no se regraba para que pase.
Informe y archivos: `evaluaciones/2026-12-25-mueble-personalizado/`.

## Visita completa (5.2)

`SALIDA=carpeta node pruebas/visita.cjs CLN-F KLA-F` configura el taller,
construye los dos proyectos desde cero por la pantalla y sin internet, y los
compara con `pruebas/datos/`. Sigue hasta la aprobación, la copia en un navegador
limpio y un cambio que la anula. Las reglas de cada corrección están en
`pruebas/motor/visita.test.ts`. Resultados y archivos:
`evaluaciones/2026-12-25-visita-juan/`.

## Motor general (5.2.1)

`pruebas/motor/general.test.ts` corre todas las familias: con otro nombre y sin
familia el mueble sale igual; plan, CSV y pasos traen las mismas piezas que el
diseño, y los herrajes llegan al CSV y al costo. También revisa que el código no
nombre los pilotos y que lo no soportado bloquee en cada tipo de mueble.

## Planos de armado (5.1)

`pruebas/motor/planos-armado.test.ts` (141) corre sobre toda la biblioteca,
CLN-F y KLA-F: cada pieza del despiece está una vez en los planos y en los
pasos, con su código y su medida; no hay piezas ni herrajes de más; al cambiar
una medida cambian cotas y piezas; sin confirmar lo que falta, queda en borrador.

`SALIDA=carpeta node pruebas/planos.cjs pruebas/datos/CLN-F.json pruebas/datos/KLA-F.json`
descarga los PDF y CSV de la aplicación compilada y los compara entre sí:
101 piezas en CLN-F y 58 en KLA-F, iguales en planos, etiquetas y CSV.
También cambia una medida, recarga, importa en otro navegador y aprueba.

En `recorrido.cjs`, tres comprobaciones que medían el peso del PDF ahora miran
su contenido: los dibujos pasaron de foto a líneas y el archivo pesa menos.

Las 65 hojas de los dos PDF se miraron una por una. Comparación con la versión
anterior y los dos PDF: `planos-de-armado/`.

## Confianza (`node pruebas/confianza.cjs`)

| Parte | Qué se comprueba |
|---|---|
| `guardado` | El nombre y cada casilla, escritos y recargados sin salir de ella. Antes del arreglo, toda la prueba de confianza daba 27 fallos |
| `lleno`, `dañados` | Equipo sin espacio; proyectos cortados o de otra versión |
| `copia`, `importar` | Copia de todo a otro equipo; versiones anteriores; archivos con datos raros |
| `propuesta`, `taller` | BORRADOR mientras falte algo; aprobar y perder la aprobación al cambiar |
| `sin3D`, `fallo` | Sin 3D o si se apaga a mitad; error dentro de la aplicación |
| `sinInternet`, `pestañas` | Instalada y sin red; el mismo proyecto en dos pestañas |
| `registros1` a `registros3` | Los 130 muebles: ponerlos, cambiarles medida, guardar y recuperar |
| `tableta` | 768 × 1024 con el dedo: nada se sale, botones y letra de buen tamaño. Crear y poner un mueble solo con teclado |
| `juan` | El recorrido completo: cliente, cuarto con columna y servicios, muebles, corregir choques, **cerrar el navegador y volver**, precios, propuesta completa, aprobación, carpeta de taller y pasarlo a otro equipo |

## Recorrido integrado (`node pruebas/recorrido.cjs integrado`)

Un solo proyecto, de principio a fin:

| # | Paso | Qué se comprueba |
|---|---|---|
| 1–2 | Familia propia a la biblioteca | Sigue ahí al recargar, con su medida |
| 3–4 | Cuarto en L, puerta, ventana, columna | Quedan en el proyecto y en la planta |
| 5 | Poner la familia y cambiarle el ancho | 900 → 1200 |
| 6 | Interior a la medida | División a 718, cajones a un lado, entrepaño a 325; sin errores |
| 7 | Vistas técnicas | El plano acota 1200, 700, 446 y 325 |
| 8 | Lista de corte y herrajes | Base 1164 (1200 − 2 × 18), entrepaño 700 |
| 9 | Etiquetas y plan de corte | Mismas piezas en la lista y en las láminas |
| 10 | Cotización | Todo con precio |
| 11 | Imagen y propuesta | Se descargan con contenido |
| 12 | Cerrar y volver a abrir | Proyecto idéntico |
| 13 | Exportar e importar en otro navegador | Proyecto idéntico |
| 14 | Proyectos de la versión anterior | Abren con las mismas medidas y con plan de corte |

## Casos con resultado conocido

| Caso | Resultado esperado | Prueba |
|---|---|---|
| Los 99 módulos trabajables de la Biblioteca paramétrica | Mismas piezas, medidas y herrajes que su tabla del PDF (`pruebas/biblioteca/fuente.json`) | `biblioteca` |
| Las 19 variantes en mínima, intermedia y máxima | Modelo = lista = plan de corte = armado; cotización; guardar y abrir | `ampliacion` y recorrido `ampliacion` |
| Los seis proyectos de la evaluación, hechos con la 3.0 | Mismos muebles y misma lista de corte | `evaluaciones/2026-12-24-seis-proyectos-v4/LEAME.md` |
| Todos los muebles de la biblioteca | Sin errores; solo avisan los cuatro que la biblioteca pide así, y el armado nombra cada pieza y herraje una vez | `catalogo`, `produccion` y recorrido `cadaMueble` |
| Equipos, puertas que suben, marcas y parámetros | Medidas y cantidades conocidas | `catalogo` y recorrido `cocina` |
| Los nueve muebles básicos, resueltos a mano | `CASOS-A-MANO.md` | `a-mano` |
| 4 piezas de 498 × 248 en 1000 × 500, sierra 4 | 1 lámina exacta | `produccion` |
| Lo mismo con sierra 5 | 4 láminas con veta, 2 sin veta | `produccion` |
| Pieza que mide justo lo útil / una décima más | Cabe / no cabe | `produccion` |
| Refilado 20 y costado de 2420 | Empieza a 10 del borde; con refilado 21 no cabe | `produccion` |
| 150 proyectos al azar | El plan coincide con la lista y cada lámina se puede cortar de lado a lado | `produccion` |
| Plan dañado a propósito (6 formas) | El verificador lo encuentra | `produccion` |
| Dos proyectos de la primera versión | Mismas piezas, herrajes y valor | `version-anterior` |

El verificador (`verificarPlan`) también corre en la pantalla: si el plan no
coincide con la lista, la aplicación dice que no se use.

Proyectos grandes: el plan de corte de 30 muebles (460 piezas) tarda 0,1 s; el
de 200 (3.469 piezas), 3 s.

No se probó: con carpinteros, tableta física, Windows, medidas contra las fichas de los fabricantes ni referencias con un proveedor, Safari y Firefox, impresoras de etiquetas, ni cortar piezas reales.

Matriz de cobertura módulo por módulo: `MATRIZ-Y-COMPARACION.pdf`. Se rehace con
`node pruebas/matriz.mjs` y `node pruebas/matriz-documento.mjs`.
