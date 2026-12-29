# Resultados de la regresión · Mueble Fácil 5.4.1

- **Todo lo que se corrió pasó:** 117 superadas, 0 fallidas, 0 omitidas, 0 no ejecutadas
- El inventario pide 117 pruebas; no sobra ninguna
- Archivo probado: `mueble-facil-5.4.1.html`
- SHA-256: `30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea` (el mismo al empezar y al terminar)
- Empezó: 2026-12-29T00:43:35.581Z · duró 1513 s
- Node v22.24.0 · Playwright 1.63.0 · Chromium 153.0.8010.12 sin ventana · UTC · un navegador a la vez
- WebGL: ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)
- Azar, cálculos: semillas 1 a 1000; 274 muebles buenos, 726 frenados con explicación, 0 fallidos
- Azar, por la pantalla: 8 semillas (1, 2, 3, 4, 5, 6, 7, 8), 0 fallidas
- Casos fallidos guardados: ninguno

| Grupo | Superadas | Fallidas | Omitidas | No ejecutadas |
|---|---:|---:|---:|---:|
| Unitarias | 42 | 0 | 0 | 0 |
| Navegador | 46 | 0 | 0 | 0 |
| Anteriores | 29 | 0 | 0 | 0 |

En «Anteriores» cada renglón es un programa con muchas comprobaciones adentro: 2501 en total.

## Una por una

| | Prueba | Segundos |
|---|---|---:|
| ✓ | 00-identidad.test.ts · el código de las unitarias compila exactamente al HTML probado | 1 |
| ✓ | 01-geometria.test.ts · recorte rectangular válido: quita justo 120 × 80 donde se pidió, desde cada esquina | 0 |
| ✓ | 01-geometria.test.ts · recorte rectangular en la esquina deja seis puntos | 0 |
| ✓ | 01-geometria.test.ts · recorte rectangular con medidas negativas o en cero | 0 |
| ✓ | 01-geometria.test.ts · recorte rectangular fuera de la pieza, aunque sea por un milímetro | 0 |
| ✓ | 01-geometria.test.ts · recorte rectangular que elimina o invalida la pieza | 0 |
| ✓ | 01-geometria.test.ts · recorte rectangular con una medida sin escribir | 0 |
| ✓ | 01-geometria.test.ts · diagonal de 200 × 300 en la esquina: 360,6 mm, cinco puntos y 30.000 mm² menos | 0 |
| ✓ | 01-geometria.test.ts · diagonal de borde a borde: 509,9 mm | 0 |
| ✓ | 01-geometria.test.ts · diagonal en las cuatro esquinas, y conservando un lado o el otro | 0 |
| ✓ | 01-geometria.test.ts · diagonal puntos coincidentes | 0 |
| ✓ | 01-geometria.test.ts · diagonal puntos fuera de la pieza | 0 |
| ✓ | 01-geometria.test.ts · diagonal operaciones que se llevan la pieza | 0 |
| ✓ | 01-geometria.test.ts · las dos cosas en la misma pieza siete puntos y las dos áreas restadas | 0 |
| ✓ | 01-geometria.test.ts · las dos cosas en la misma pieza el rectángulo inicial, lo retirado y lo terminado cuadran | 0 |
| ✓ | 01-geometria.test.ts · las dos cosas en la misma pieza lo retirado no aumenta los retales ni se acomoda otra pieza encima | 0 |
| ✓ | 01-geometria.test.ts · las dos cosas en la misma pieza si se montan, no se adivina | 0 |
| ✓ | 01-geometria.test.ts · al cambiar el mueble los puntos guardan su distancia y no se voltean, en todas las orientaciones | 0 |
| ✓ | 01-geometria.test.ts · al cambiar el mueble si deja de caber, bloquea y no se recorta sola | 0 |
| ✓ | 01-geometria.test.ts · uniones y trabajos que no se saben hacer detecta la unión con la tapa, con su porcentaje | 0 |
| ✓ | 01-geometria.test.ts · uniones y trabajos que no se saben hacer si se lleva toda la unión, bloquea | 0 |
| ✓ | 01-geometria.test.ts · uniones y trabajos que no se saben hacer lejos de toda unión no pregunta de más | 0 |
| ✓ | 01-geometria.test.ts · uniones y trabajos que no se saben hacer un arco, otro trabajo o uno desconocido se guardan, se nombran y bloquean | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · el mueble de 1200 × 1800 × 450 a 1350: base y tapa de 1314, trasero de 1326, entrepaños de 573 y 723 | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · el mueble de 1200 × 1800 × 450 el recorte sigue de 120 × 80 y en su sitio | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · el mueble de 1200 × 1800 × 450 materiales y costos se recalculan, y al volver son los de antes | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · el mueble de 1200 × 1800 × 450 guardar y leer el archivo no cambia nada | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · proyectos de versiones anteriores personalizado-5.3.0: el CSV es el que daba su versión | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · proyectos de versiones anteriores personalizado-con-frentes-5.3.0: el CSV es el que daba su versión | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · proyectos de versiones anteriores biblioteca-5.2.6: el CSV es el que daba su versión | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · proyectos de versiones anteriores la cajonera de 560 a 610: piezas de 609,6 y rieles de 500 | 0 |
| ✓ | 02-parametrico-y-archivos.test.ts · la aprobación es de un solo diseño: cualquier cambio de fabricación le cambia la huella | 0 |
| ✓ | 03-limites-y-azar.test.ts · límites en el mínimo y el máximo no salen piezas negativas ni códigos repetidos | 0 |
| ✓ | 03-limites-y-azar.test.ts · límites un archivo con medidas imposibles no se arregla a escondidas: no arma piezas, dice el rango y bloquea | 0 |
| ✓ | 03-limites-y-azar.test.ts · límites piezas angostas: el zócalo de 80 admite trabajos hasta dejar el grueso del tablero | 0 |
| ✓ | 03-limites-y-azar.test.ts · límites pegado al borde, un milímetro decide | 0 |
| ✓ | 03-limites-y-azar.test.ts · al azar semillas 1 a 250 | 1.6 |
| ✓ | 03-limites-y-azar.test.ts · al azar semillas 251 a 500 | 1.1 |
| ✓ | 03-limites-y-azar.test.ts · al azar semillas 501 a 750 | 1 |
| ✓ | 03-limites-y-azar.test.ts · al azar semillas 751 a 1000 | 0.9 |
| ✓ | 03-limites-y-azar.test.ts · al azar la muestra sirve | 0 |
| ✓ | 04-resumen-comercial.test.ts · resumen comercial: cuenta entrepaños fijos y móviles en singular, plural y tras guardar, sin confundir otros cierres | 0.1 |
| ✓ | 01-caso-1200-a-1350.spec.ts · al pasar de 1200 a 1350 se recalculan piezas, materiales y costos, y al volver queda como estaba | 17.2 |
| ✓ | 01-caso-1200-a-1350.spec.ts · guardar, recargar, exportar, importar en otro computador y restaurar la copia general | 20.6 |
| ✓ | 01-caso-1200-a-1350.spec.ts · un cambio que se acaba de escribir no se pierde al cerrar la página | 6.5 |
| ✓ | 02-cajonera-anterior.spec.ts · la cajonera de un proyecto anterior pasa de 560 a 610 de fondo | 10 |
| ✓ | 03-migracion.spec.ts · personalizado-5.3.0: los documentos son los que daba la 5.3.0 | 3.6 |
| ✓ | 03-migracion.spec.ts · personalizado-con-frentes-5.3.0: los documentos son los que daba la 5.3.0 | 3.8 |
| ✓ | 03-migracion.spec.ts · biblioteca-5.2.6: los documentos son los que daba la 5.2.6 | 5.6 |
| ✓ | 03-migracion.spec.ts · actualizar en el mismo computador: lo guardado por la 5.3.0 lo abre la versión final | 7.1 |
| ✓ | 03-migracion.spec.ts · un archivo dañado o de otra cosa no entra ni borra lo que hay | 6 |
| ✓ | 04-diagonal-y-documentos.spec.ts · recorte de 80 × 60 y diagonal de 200 × 300 en el mismo costado: todos los documentos dicen lo mismo | 13.6 |
| ✓ | 04-diagonal-y-documentos.spec.ts · la diagonal guarda sus distancias cuando el costado pasa de 1200 × 400 a 1300 × 450 | 5.1 |
| ✓ | 04-diagonal-y-documentos.spec.ts · las cuatro esquinas y los dos sentidos quedan donde se pidieron | 7.5 |
| ✓ | 05-editor.spec.ts · entrepaños: agregar, mover, redimensionar, copiar y eliminar | 19.8 |
| ✓ | 05-editor.spec.ts · divisiones: agregar, mover, redimensionar, copiar y eliminar | 19 |
| ✓ | 05-editor.spec.ts · dos puertas con cuatro bisagras y tres cajones con sus piezas y tres pares de rieles | 10.4 |
| ✓ | 05-editor.spec.ts · deshacer y rehacer, paso por paso | 46.9 |
| ✓ | 05-editor.spec.ts · duplicar un mueble no comparte componentes | 8 |
| ✓ | 05-editor.spec.ts · «Mi biblioteca»: guardar, usar en otro proyecto y cambiar la copia sin tocar el original | 19 |
| ✓ | 05-editor.spec.ts · lo que no puede ser se dice con el nombre del componente y bloquea el plan › choques entre tableros | 7.8 |
| ✓ | 05-editor.spec.ts · lo que no puede ser se dice con el nombre del componente y bloquea el plan › componentes fuera del mueble | 13.8 |
| ✓ | 05-editor.spec.ts · lo que no puede ser se dice con el nombre del componente y bloquea el plan › apoyos en círculo | 9 |
| ✓ | 05-editor.spec.ts · lo que no puede ser se dice con el nombre del componente y bloquea el plan › una referencia a un tablero que no existe | 10 |
| ✓ | 06-bloqueos.spec.ts · diagonales que no se pueden hacer | 30.7 |
| ✓ | 06-bloqueos.spec.ts · recortes que no se pueden hacer | 27.1 |
| ✓ | 06-bloqueos.spec.ts · un arco queda anotado, no se dibuja parecido, y bloquea | 13.5 |
| ✓ | 07-aprobacion.spec.ts · antes de aprobar se piden el anclaje, los dos cantos y la unión afectada | 8.4 |
| ✓ | 07-aprobacion.spec.ts · una aprobación ficticia dura después de recargar, y los papeles dejan de ser borrador | 12.1 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar una dimensión del mueble | 11.5 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar el recorte | 11.3 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar la diagonal | 10.9 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar un herraje: de manija a push | 10.3 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar cómo se une un entrepaño | 10.6 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar de dónde se mide un entrepaño | 11 |
| ✓ | 07-aprobacion.spec.ts · tumba la aprobación cambiar quitar un componente | 10.9 |
| ✓ | 07-aprobacion.spec.ts · cambiar a qué tablero llega un componente tumba la aprobación | 8.9 |
| ✓ | 08-limites-y-azar.spec.ts · las medidas del mueble: el mínimo y el máximo entran; lo que se pasa no, y se dice | 8.9 |
| ✓ | 08-limites-y-azar.spec.ts · trabajos junto al borde y piezas angostas: se permite hasta el grueso del tablero, ni un milímetro menos | 13.3 |
| ✓ | 08-limites-y-azar.spec.ts · cinco trabajos en un solo tablero, y montarlos uno sobre otro no se deja | 17.9 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 1 | 10.8 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 2 | 11.8 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 3 | 10.6 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 4 | 12.5 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 5 | 12.1 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 6 | 11.2 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 7 | 12.4 |
| ✓ | 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 8 | 13 |
| ✓ | 1. Geometría y cálculos · geometria (12 comprobaciones) | 0 |
| ✓ | 2. Relaciones paramétricas · relaciones (17 comprobaciones) | 0.1 |
| ✓ | 3. Persistencia y migración · persistencia (8 comprobaciones) | 0.2 |
| ✓ | 3. Persistencia: igual que la 5.3.0 · persistencia-530 (121 comprobaciones) | 0 |
| ✓ | 5. Correspondencia documental · documentos (8 comprobaciones) | 0.1 |
| ✓ | 6. Bloqueos y aprobaciones · bloqueos (44 comprobaciones) | 0.2 |
| ✓ | Casos al azar · azar (7 comprobaciones) | 5.4 |
| ✓ | Motor, pruebas de versiones anteriores · pruebas/motor (1203 comprobaciones) | 15.4 |
| ✓ | 4. Interfaz, de extremo a extremo · diagonal: costado (64 comprobaciones) | 37.3 |
| ✓ | 4. Interfaz, de extremo a extremo · diagonal: entrepano (27 comprobaciones) | 22.2 |
| ✓ | 4. Interfaz, de extremo a extremo · diagonal: invalida (12 comprobaciones) | 11.1 |
| ✓ | 4. Interfaz, de extremo a extremo · diagonal: aprobar (8 comprobaciones) | 12.9 |
| ✓ | 4. Interfaz, de extremo a extremo · diagonal: anterior (4 comprobaciones) | 12.6 |
| ✓ | 4. Interfaz, de extremo a extremo · editor: frentes (31 comprobaciones) | 25.7 |
| ✓ | 4. Interfaz, de extremo a extremo · editor: tableros (11 comprobaciones) | 15.5 |
| ✓ | 4. Interfaz, de extremo a extremo · editor: copias (18 comprobaciones) | 18.5 |
| ✓ | 4. Interfaz, de extremo a extremo · editor: avisos (6 comprobaciones) | 10.4 |
| ✓ | 4. Interfaz, de extremo a extremo · editor: cajonera (5 comprobaciones) | 9.5 |
| ✓ | 4. Interfaz, de extremo a extremo · personalizado: flujo (51 comprobaciones) | 32.8 |
| ✓ | 4. Interfaz, de extremo a extremo · personalizado: viejo (4 comprobaciones) | 5 |
| ✓ | 4. Interfaz, de extremo a extremo · personalizado: limites (8 comprobaciones) | 6.7 |
| ✓ | 4. Interfaz, de extremo a extremo · personalizado: celular (6 comprobaciones) | 2.5 |
| ✓ | 4. Interfaz, de extremo a extremo · general (9 comprobaciones) | 9 |
| ✓ | 4. Interfaz, de extremo a extremo · confirmar (16 comprobaciones) | 14.6 |
| ✓ | 4. Interfaz, de extremo a extremo · referencias (18 comprobaciones) | 23.5 |
| ✓ | 4. Interfaz, de extremo a extremo · planos (82 comprobaciones) | 31.4 |
| ✓ | 4. Interfaz, de extremo a extremo · visita de CLN-F y KLA-F (119 comprobaciones) | 83.6 |
| ✓ | 4. Interfaz, de extremo a extremo · recorrido (194 comprobaciones) | 265.8 |
| ✓ | 4. Interfaz, de extremo a extremo · confianza (388 comprobaciones) | 258.9 |

## Lo que esta batería no cubre

- Cortar, armar y medir un mueble de verdad. Ningún prototipo está aprobado.
- Resistencia, tornillería y anclajes: la aplicación no los calcula, así que no hay qué comprobar.
- Firefox, Safari y un celular físico: solo se corrió en Chromium. El celular se imita, en las pruebas anteriores.
- Imprimir en papel: que las etiquetas y planos salgan a buen tamaño en una impresora.
- Si un dibujo se ve bien: se comprueban coordenadas, cotas y textos; las capturas son para mirarlas, no se comparan solas.
- La figura del 3D: se toma la captura, pero no se mide.
- Que los precios sean los del mercado: se usan precios ficticios.
- Los 102 módulos de la biblioteca uno por uno: eso lo hace la suite `pruebas-cobertura`, aparte.
- Otro navegador que el fijado: Chromium 153.0.8010.12, con el 3D dibujado por el procesador. Con tarjeta gráfica no se ha probado.
- Navegador sin espacio para guardar, dos pestañas a la vez, y otros sistemas operativos. Lo primero lo tocan en parte las pruebas anteriores.
