# Mueble personalizado y recorte rectangular · versión 5.3.0

25-dic-2026 · `app-nueva/listo/mueble-facil.html`
SHA-256 `4a0569fc0477d4b3530ff10e2171b4dd6c3b05de669fe1c788ab8befb43d2f99`

El adjunto «mueble-facil (6).html» no llegó. Se trabajó sobre el código fuente de la 5.2.6; su HTML está en `original/`, con su huella. Si su archivo tenía cambios propios, no están aquí.

La aplicación **no** diseña cualquier mueble y **no** está habilitada para fabricación. No se ha cortado ningún prototipo.

## Qué cambió

- **«Crear mueble personalizado»**, en «Diseño». Pide nombre, medidas, espesor, material y qué partes lleva la caja.
- Se agregan, copian, mueven y eliminan entrepaños y divisiones, en el dibujo o con números. También se cambia a qué tablero llegan. Puertas y cajones salen con las reglas de los demás muebles, solo en un espacio cerrado por cuatro tableros fijos.
- Cada tablero guarda de dónde a dónde llega y a cuánto está. Al cambiar el mueble se recalcula todo; la medida que se escribió no se toca. Si algo no cabe, dice qué componente y por qué.
- **Recorte rectangular** en costados, base, tapa, trasero, zócalo, divisiones y entrepaños, medido desde la esquina que se escoja. Se ve en 3D, planos, piezas separadas, lista, CSV, plan, etiquetas y PDF.
- El plan de corte acomoda el **rectángulo inicial** y dice que el recorte se hace **después**.
- Arco, diagonal u otro trabajo: se anota, no se convierte en rectángulo y bloquea el plan y la aprobación.
- El archivo del proyecto pasa de la versión 4 a la 5. Los viejos abren igual; una aplicación anterior rechaza los nuevos en vez de perder tableros.

No se agregaron módulos a la biblioteca.

## Los 13 pasos

Automáticos, en el navegador, sobre el archivo compilado y sin internet.

| Paso | Resultado |
|---|---|
| 1–3. Crear 1200 × 1800 × 450 en 18, división y dos entrepaños | Bien; un entrepaño se arrastró en el dibujo |
| 4. Recorte de 120 × 80 | Bien, en M1-08, a 200 del borde derecho |
| 5–6. Guardar y recargar | Bien: mueble, relaciones y recorte idénticos |
| 7–8. Ancho 1200 → 1350 | Bien: base y tapa 1164 → 1314, trasero 1176 → 1326 de ancho, entrepaño derecho 573 → 723; el izquierdo sigue en 573. Precio con valores de prueba: 69172 → 74530. La aprobación se anuló |
| 9. Documentos | Bien: los 10 códigos con su medida en PDF, etiquetas y CSV |
| 10–11. Exportar, sesión limpia, importar y repetir | Bien: mismo mueble y CSV idéntico. La copia general también |
| 12. Arco | Bien: se guarda como arco y bloquea |
| 13. Proyecto de la 5.2.6 | Bien: CLN-F entra sin cambios, y lo guardado en el navegador aparece |

## Pruebas automáticas

| Prueba | Antes (5.2.6) | Ahora |
|---|---|---|
| Motor | 1173 de 1173 | 1203 de 1203 |
| Mueble personalizado en navegador | — | 69 de 69 |
| Recorrido general | 194 | 194 |
| Confianza (guardado, copias, sin internet) | 388 | 388 |
| Visita CLN-F y KLA-F | 119 | 119 |
| Planos CLN-F y KLA-F | 82 | 82 |
| Confirmar / referencias / otros ambientes | 16 / 18 / 9 | 16 / 18 / 9 |
| Cobertura de 102 módulos | 75 sin fallas, 21 parciales, 6 no se arman | Igual |

- **Comparación pieza por pieza** con el motor 5.2.6 en toda la biblioteca, el ejemplo, CLN-F y KLA-F: sin diferencias.
- **Al azar:** 300 muebles, semillas 1 a 300, con otras medidas, posiciones y recortes. Casos fallidos: ninguno. Los que tenían un error quedaron bloqueados y explicados.
- Dos expectativas viejas cambiaron porque el archivo pasó a la versión 5: el número que se lee y cuál se rechaza por nueva.
- Al correr varias pruebas de navegador a la vez, «recorrido» y «confianza» se quedaron sin tiempo en algunos clics. Repetidas solas, pasaron completas.
- La cobertura conserva las fallas conocidas de la 5.2.6. No se corrigieron en este ciclo.

## Revisado a la vista

Capturas del editor en computador y celular, 3D, las 10 hojas de la carpeta, las etiquetas y el plan. No es una prueba en taller.

## No ejecutado

- Cortar y armar un mueble real.
- Imprimir las etiquetas y medirlas en papel.
- Safari, Firefox, Edge y un celular físico. El celular se simuló en Chrome.
- Uso del editor por un carpintero.

## Pendiente

- El **canto de los bordes recortados** no entra en la cuenta ni en el precio: se pregunta al aprobar.
- El recorte siempre atraviesa el tablero. No hay rebajes, curvas, diagonales ni recortes en puertas o frentes.
- Sin trasero o colgado, la aplicación no define refuerzos ni fijación: hay que escribirlos para aprobar.
- Sin tableros inclinados, muebles en L, gola, base y tapa completas ni barra de colgar en los personalizados.
- El hueco de un recorte no se aprovecha como retal.

## Archivos

- `evidencias/`: proyecto y copia general (JSON), CSV, carpeta y etiquetas (PDF), los mismos tras importar, la carpeta con arco, capturas y salida de cada prueba.
- `linea-base/` y `original/`: lo de la 5.2.6.
- Pruebas: `app-nueva/pruebas/personalizado.cjs` y, en `app-nueva/pruebas/motor/`, `personalizado.test.ts`, `recorte-3d.test.ts` y `regresion-526.test.ts`.
