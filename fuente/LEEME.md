# Mueble fácil (aplicación nueva)

Diseñar muebles a la medida en el cuarto real, guardar familias propias, sacar
la carpeta del taller y la propuesta para el cliente. Funciona sin internet y
sin cuentas.

## Usarla

Abra **`listo/mueble-facil.html`** con doble clic (Chrome o Edge; en otros
navegadores no se ha probado). Nada más: es un solo archivo.

- Todo queda guardado **en ese navegador y ese equipo**: proyectos, biblioteca,
  acabados, precios, parámetros y datos del taller. Haga copia seguido: ver
  «Copia de seguridad».
- **Tableta o celular:** no use el archivo suelto. Publique la carpeta
  `dist-web/` (Netlify u otro hospedaje), ábrala una vez con internet e
  instálela; después abre sin internet. Los proyectos de una dirección no
  aparecen en la otra: páselos con una copia.
- Guía para el carpintero: `docs/GUIA-RAPIDA.pdf`.

## Antes de un cliente real

Inicio → **Configuración inicial**: diez puntos con los datos del taller. Con
precios de ejemplo la propuesta sale como borrador. Guía de Juan y hoja para
llenar: `evaluaciones/2026-12-25-visita-juan/`.

## Copia de seguridad

| Qué | Dónde | Cómo se recupera |
|---|---|---|
| Todo | Inicio → Guardar copia de todo | Inicio → Traer una copia. No borra lo que ya hay; si un proyecto es distinto, entra aparte |
| Un proyecto | Entregar → Guardar copia (JSON) | Inicio → Importar proyecto |
| Un proyecto como estaba antes | Se guarda sola, hasta 10 por proyecto, en el mismo equipo | Inicio → Versiones anteriores |
| Un proyecto borrado | Igual | Inicio → Recuperar un proyecto eliminado |

Las dos últimas viven en el mismo equipo: no reemplazan la copia.

## Qué trae

| Área | Dónde | Qué hace |
|---|---|---|
| Cuarto | Ambiente | Rectangular o en L; puertas, ventanas, columnas, vigas, tomas, agua, desagüe y gas; avisa si una puerta o un cajón choca al abrir |
| Diseño libre | Diseño → Mueble | Espacios y niveles con medida exacta o arrastrando; entrepaños a la altura que sea |
| Muebles listos | Diseño → Agregar mueble | Los de la Biblioteca paramétrica con su código y sus fórmulas, 19 variantes nuevas (AM01 a AM19), electrodomésticos, estufa y lavaplatos; se buscan por nombre, por el nombre del PDF o por código |
| Parámetros | Parámetros del taller | Tableros, medidas de cocina y clóset, marca de herrajes, holguras y reglas; se usan en cada mueble nuevo |
| Biblioteca | Mi biblioteca | Familias propias con versiones, variantes, foto, reglas y límites; acabados propios |
| Taller | Lista de corte | Código por pieza, planos de armado paso a paso, piezas separadas, plano general con alturas, etiquetas y plan de corte por lámina |
| Cliente | Entregar y Presentar | Propuesta en PDF con portada, imágenes, planos, valor y condiciones, marcada BORRADOR mientras falte algo; aprobación para el taller; pantalla de presentación |

## Trabajar en el código

Necesita Node 22 o más nuevo.

```
cd app-nueva
npm ci               # las versiones exactas de package-lock.json
npm run dev          # abre en http://localhost:5173
npm test             # pruebas del motor
npm run build        # compila en dist/index.html
npm run recorrido    # todo en navegador (necesita Playwright y dist/)
npm run confianza    # guardar, cerrar, copias, fallos, sin internet, tableta y el recorrido completo
npm run web          # deja dist-web/ para publicar
npm run entregar     # prueba, compila y deja listo/mueble-facil.html y dist-web/
```

Una sola parte: `node pruebas/recorrido.cjs integrado` o `node pruebas/confianza.cjs juan`.
En Edge: `NAVEGADOR=/ruta/a/msedge node pruebas/confianza.cjs`.

- Cómo está hecho: `docs/ARQUITECTURA.md`
- Reglas del taller: `docs/REGLAS.md` · cuentas a mano: `docs/CASOS-A-MANO.md`
- Qué se probó y cómo salió: `docs/PRUEBAS.md` · módulo por módulo:
  `docs/MATRIZ-Y-COMPARACION.pdf` · versiones: `VERSIONES.md`

## Lo que no hace

Si un mueble necesita algo de esta lista, escríbalo en su panel, en «Algo que la
aplicación no hace»: así no se puede aprobar para cortar por error.

- Ningún módulo está aprobado para fabricar: arme uno de prueba.
- Cuarto: rectangular o en L, sin muros inclinados.
- Muebles: las divisiones van de piso a techo del mueble; no hay
  esquina a 45°, esquina ni clóset en L, puertas corredizas, frentes embutidos
  ni canastas.
- Las medidas de los electrodomésticos y las referencias de herrajes son de
  consulta: confírmelas con la ficha del equipo y con su proveedor.
- El recorte del mesón se dice, no se descuenta del material. No descuenta
  tubería ni lavamanos.
- No hay nube ni cuentas: dos equipos no se ponen al día solos.
- No rebaja muebles para vigas o columnas, ni hace curvas, diagonales, luces,
  ni espejos. El anclaje contra vuelco se registra, no se calcula. Una pared tiene un solo ancho.
- Los códigos de pieza dependen del diseño: si cambia un mueble, imprima de
  nuevo las etiquetas y la carpeta.
- El plan de corte prueba 100 acomodos y escoge el mejor; no garantiza que no
  exista uno mejor. No reutiliza retales de otros proyectos ni saca archivos
  para máquinas.
- El armado dice orden, piezas y herrajes; no marca perforaciones ni tornillos.
- Las imágenes son capturas del modelo en 3D: muestran medidas y colores de
  verdad, no son fotorrealistas.
- No cuenta tornillos ni pegante. El impuesto es un solo porcentaje sobre el total.
