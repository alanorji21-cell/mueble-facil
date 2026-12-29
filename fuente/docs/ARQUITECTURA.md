# Arquitectura

Una sola fuente: `armar(mueble)` devuelve piezas, herrajes, patas, tubos y
avisos. Todo lo demás lee eso y **no vuelve a calcular medidas**.

```
mueble configurado ──armar()──► piezas con medida, canto, veta y sitio
                                  ├─ planos 2D      src/planos
                                  ├─ escena 3D      src/tres
                                  ├─ lista de corte src/motor/despiece
                                  ├─ plan de corte  src/motor/plan (y su verificador)
                                  ├─ armado         src/motor/ensamble
                                  ├─ cotización     src/motor/cotizacion
                                  └─ PDF, CSV, etc. src/exportar
```

| Carpeta | Qué hace | Puede usar |
|---|---|---|
| `src/geometria` | Cajas, planta del cuarto, acomodar rectángulos. No sabe de muebles. | nada |
| `src/motor` | Reglas, armado, despiece, costos, ambiente, lectura de archivos. Sin pantalla. | geometria |
| `src/planos` | Dibujos técnicos en SVG, en milímetros de papel; `Armado.tsx` tiene los planos de armado. No calculan medidas: usan las piezas de `armar`. | motor, geometria |
| `src/tres` | Escena 3D. | motor, geometria |
| `src/estado` | Proyecto abierto, deshacer, guardado en el equipo, biblioteca. | motor, planos |
| `src/exportar` | PDF del taller y del cliente (`vector.ts` pasa los dibujos como líneas y texto), etiquetas, CSV, JSON, imágenes. | motor, geometria, planos, tres |
| `src/vistas` | Pantallas. | todas |

`pruebas/motor/fronteras.test.ts` falla si alguien rompe esa tabla.

Para cambiar una regla del taller: `src/motor/reglas.ts` → rehacer la cuenta en
`CASOS-A-MANO.md` → `pruebas/motor/a-mano.test.ts`.

Un mueble se lleva copia completa de su familia, y el proyecto lleva sus
acabados propios, vistas, datos del taller y propuesta: se abre igual en otro
equipo. Un acabado propio no cambia de contenido; editarlo crea otro.

Muebles de la aplicación: `src/motor/biblioteca.ts` (los del PDF) y
`src/motor/ampliacion.ts` (variantes, con su registro). `catalogo.ts` guarda las
recetas de la versión 1: no se cambian, de ellas dependen proyectos guardados.
Una receta que cambie de reglas sube de versión en `familias.ts`. Equipos: medidas y
dibujo en `src/motor/equipos.ts`. Marcas: `src/motor/herrajes.ts`. Parámetros
del taller: `src/motor/parametros.ts` y `src/estado/parametros.ts`; se aplican
al agregar un mueble de la aplicación, nunca a lo ya diseñado.

Guardar: lo que se está escribiendo se anota en `src/estado/borradores.ts`; el
texto se guarda mientras se escribe y las medidas al confirmarlas o al cerrar.
`guardado.ts` lee lo que acaba de escribir y lo compara: solo entonces dice
«Guardado». `historial.ts` guarda las versiones anteriores y `copia.ts` la copia
de todo. `src/motor/entrega.ts` decide qué le falta a la propuesta y al taller;
la aprobación guarda una huella del diseño y se cae si cambia.

Archivos guardados: `leerProyecto()` completa lo que falte y convierte los de
versiones anteriores. `pruebas/version-anterior/` tiene proyectos reales de la
primera versión; no se regeneran.

## Archivos de la 5.2

En `src/motor`: `meson` (huecos y cortes), `suministro` (quién pone cada equipo),
`nevera` (nicho) y `configuracion` (los diez puntos y lo que falta para una
propuesta). `estado/configuracion.ts` guarda lo del taller; `vistas/Configuracion.tsx`
lo muestra. Cambiar la receta de un mueble pide subir la versión de su familia.

## Motor general

Ninguna regla depende de un proyecto, de un nombre ni de una familia: se pregunta
por lo que el mueble lleva (`pideHumeda`, `pideAnclaje`, `nichosNevera`…). Reglas y
etapas: `docs/superpowers/plans/2026-12-25-motor-general.md`.
