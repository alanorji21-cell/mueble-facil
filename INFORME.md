# Informe de la regresión · Mueble Fácil 5.4.1

**Archivo probado:** `mueble-facil-5.4.1.html`, SHA-256 `30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea`. Los resultados de la última corrida están en `ultima-corrida/`.

## Qué cambió de la 5.4.0 a la 5.4.1

| Archivo | Cambio |
|---|---|
| `fuente/src/exportar/describir.ts` | El resumen comercial cuenta también los entrepaños fijos. Es el único cambio de la aplicación: no toca geometría, piezas, códigos ni costos |
| `fuente/herramientas/web.mjs` | La versión para publicar pide primero la página a la red y usa la guardada si no hay conexión |
| `unitarias/04-resumen-comercial.test.ts` | Prueba nueva. Las 116 anteriores siguen sin cambios: son 117 |

En la batería (2.1.0) cambiaron rutas, huella, inventario y total. `herramientas/empaquetar.mjs` ahora rehace el manifiesto en este repositorio, y `npm run web` es nuevo. No se tocaron pruebas anteriores, márgenes, esperas ni datos esperados.

## Límites del `sw.js` nuevo

Se integró tal como llegó. `npm run web` anota dos casos en que se porta peor que el de la 5.4.0; están en `ultima-corrida/WEB.md`:

1. **Servidor que falla:** si hay conexión pero el servidor responde con error, se ve ese error y no la aplicación guardada.
2. **Ícono guardado en lugar de la aplicación:** toda página que se abra se guarda como la portada. Si alguien abre `icono-192.png` en la barra de direcciones y luego se queda sin conexión, la aplicación no abre hasta que vuelva. Los proyectos no se pierden.

---

Lo que sigue es el informe de la 5.4.0 con la batería 2.0, sin cambios.

# Informe anterior · Mueble Fácil 5.4.0

Las cantidades están en `resultados/RESULTADOS.md` y la prueba de fuego en `resultados/FUEGO.md`: las escribe el programa, no se copian aquí. El veredicto está en `resultados/VERIFICACION.md`.

**Archivo probado:** `mueble-facil-5.4.0.html`, SHA-256 `d3ed317880f9ac0d6fd6141fa6a03e5140de0a416342411be5e8463eb3fd07e2`. El adjunto del encargo no llegó; es el mismo archivo que se entregó con la 5.4.0. **La aplicación no se modificó.**

## Por qué no se podía repetir (paquete 1.0) y qué cambió (2.0)

El paquete anterior pasaba 116 de 116 **solo en el equipo donde se hizo**. Ese equipo traía Chromium 159 y un dibujo 3D por software más rápido. Quien lo descargaba recibía Chromium 153, sin eso. Aquel resultado era cierto, pero no servía como prueba para otros.

Se corrió el paquete 1.0, sin cambiarlo, en el contenedor de referencia. Dio **114 superadas y 2 fallidas: «recorrido» y «confianza»**, lo mismo que se había reportado. Registro: `evidencias-diagnostico/paquete-1.0-en-el-contenedor.txt`.

| Lo que pasaba | Causa medida | Solución |
|---|---|---|
| «recorrido» se detenía por tiempo agotado | Abría 10 navegadores a la vez, y sin tarjeta gráfica todos se pelean el procesador | Sus 10 partes van una por una. El programa no se tocó: ya aceptaba el nombre de la parte |
| «confianza», igual | Abría 4 a la vez | Sus 16 partes, una por una |
| «confianza»: «el botón Atrás no pierde lo escrito» salía vacío | La prueba mira a los 500 ms, y en un equipo ahogado el guardado llega después | Igual. Se comprobó que **la aplicación no pierde nada**, ni con el procesador 20 veces más lento: `herramientas/diagnostico-atras.cjs` |
| «deshacer y rehacer» pasaba sola y fallaba acompañada | Con tres navegadores a la vez tardó 84 s de los 120 que tiene | Un navegador a la vez |
| Con navegador visible, «la vista guardada se ve igual» fallaba a veces | La foto sale mientras el 3D aún se mueve: hasta 2,26 % de diferencia, y el margen es 2 %. Sin ventana, 23 de 23 veces dio 1,51 %, con 4 y con 2 núcleos | Sin ventana. El margen no se tocó |
| Esa misma comparación habría fallado en un equipo **más rápido** que el de referencia | Al guardar la vista sale un letrero de 5 segundos sobre el 3D. La prueba espera un tiempo fijo; si el equipo es rápido, el letrero sale en la foto (4,49 %) | La foto espera a que el letrero se vaya. Imitando un equipo rápido fallaba 3 de 3 y ahora pasa 3 de 3 |
| «confianza»: «si no cabe, lo dice» fallaba de vez en cuando: 2 de 50 | La prueba mira a los 600 ms, y a veces la aplicación todavía dice «Guardando…». El aviso correcto siempre llega | El aviso se lee cuando deja de decir «Guardando…». Ahora pasa 40 de 40. Si la aplicación se queda pegada ahí, la prueba falla: se comprobó |
| Con menos de 4 núcleos el 3D no alcanza | Con 1, la foto se agota 8 de 8 veces. Con 2, fallan 2 de 116 | El chequeo previo exige 4 núcleos y no deja correr con menos |
| Hacía falta pantalla gráfica y un WebGL que funcionara | Dependía de cada equipo | Todo va en un contenedor fijo, y antes de probar se pinta en 3D y se lee el color |
| Fuego daba por buena cualquier falla | Bastaba con que algo fallara | Línea base, síntoma exacto, repetición, cruce con los otros defectos y dos controles |
| Una prueba podía desaparecer sin que se notara | Se contaba lo que hubiera | `datos/inventario.json`: las 116 por nombre, y cuántas comprobaciones hace cada una de las anteriores |

**Un ciclo que no cerró.** La primera corrida completa de la 2.0 dio 116 de 116, pero «la etiqueta no dice la diagonal» salió «no detectado». La prueba sí había fallado por ese defecto; el error era de `fuego.mjs`: buscaba el texto que falta también en el trozo de código que Playwright imprime junto a la falla, y ahí está escrito. Ahora mira solo lo que dijo la falla. No se aflojó el síntoma exigido, y se agregó la regla del cruce. Registro: `evidencias-diagnostico/primer-ciclo-2.0-no-cierra.txt`.

Los dos arreglos que esperan a la aplicación (el letrero y «Guardando…») están en `entorno/fijar.cjs`. Esperan a que algo pase, no más tiempo.

No se alargó ningún tiempo límite, no se quitó ninguna comprobación, y no se tocó la aplicación, su código, el HTML ni los proyectos. Las pruebas que hacen las 116 son las mismas archivo por archivo; cambió lo que las lanza.

**Error menor en los candados:** `package-lock.json` decía `@types/chai` 5.2.5, versión que no existe. La dirección y la huella eran las de la 5.2.3, que es la que siempre se instaló. Se corrigió en el de la batería. El de `fuente/` tiene el mismo error y se dejó como estaba, por ser de la aplicación: no afecta.

## Defectos encontrados

**En la aplicación: ninguno.** Por eso no hay corrección ni versión nueva.

**En las pruebas, corregidos antes de la corrida final:**

| Defecto | Corrección | Cómo se comprobó |
|---|---|---|
| «Cambiar a qué tablero llega» pasaba por la razón equivocada: el mueble quedaba con un choque, y el choque solo ya quitaba la aprobación | El mueble queda sin errores y listo para volver a aprobar | Falla cuando la aprobación se daña a propósito |
| Cambiar el recorte o la diagonal pasaba aunque la aprobación no se cayera, porque quedaba una pregunta por contestar | Se exige que el CSV diga «El diseño cambió después de aprobarlo» | Igual |

Esos dos los descubrió la prueba de fuego. Al correr todo en una carpeta limpia
apareció otro: tres pruebas anteriores fallaban porque al paquete le faltaban la
copia del HTML en `fuente/listo/` y la versión instalable. La copia ya va
incluida, y la versión instalable la arma el ejecutor con el HTML que se prueba.

**Revisado y no es defecto:** un archivo con medidas imposibles (ancho −900, 0 o 1.000.000 mm) sí se importa. Queda como venía, no arma piezas, dice el rango permitido y no deja aprobar ni hacer el plan. No se arregla a escondidas. Quedó con su prueba.

## Diferencias permitidas con versiones anteriores

Con los proyectos de la 5.2.6 y la 5.3.0, los CSV son iguales salvo la fecha y la identificación del diseño. En muebles **con recorte**, la 5.4.0 cambió tres textos a propósito:

1. En la etiqueta, el lugar del renglón «Después, recorte de…».
2. En el dibujo, la frase «Lo de color, a rayas, se retira».
3. En el plan de corte, la lista de trabajos por pieza («M1-08 R1: …»).

El de biblioteca, sin recortes, no tiene ninguna.

## Lo que supuse

- La diagonal de borde a borde de 509,9 mm: el encargo no dice en qué pieza va. Se usó un fondo de 500 con puntos a 200 y 300 (100 × 500).
- Las aprobaciones, precios y anclajes de las pruebas son ficticios y lo dicen. No aprueban ningún mueble.

## Lo que hay que saber

- Dos pruebas **anteriores** (`confianza.cjs` y `personalizado.cjs`, parte «viejo») sí escriben en el almacenamiento para imitar datos dañados o viejos. Las nuevas no lo tocan: guardar, recargar, exportar, importar y restaurar se hacen por la pantalla.
- En el azar, muchos muebles salen con errores a propósito: ahí se comprueba que la aplicación los explique y los frene. `RESULTADOS.md` dice cuántos.
- Lo no cubierto está en `NO-CUBIERTO.md`.

Esto dice que lo desarrollado se conserva. **No dice** que la aplicación diseñe cualquier mueble ni que esté habilitada para fabricar.
