# Prueba de fuego

**Los cinco defectos se detectaron, cada uno por su síntoma, y los dos controles no se confundieron.**

Cada defecto va solo, en una copia temporal que no se entrega. El original quedó intacto: SHA-256 `30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea`.

**Línea base**, la misma copia sin dañar: 88 de 88 superadas.

## Defectos

| Cambio | Veredicto | Fallas nuevas | Con el síntoma | Síntomas de otro defecto | Repetidas solas | Fallas del equipo |
|---|---|---:|---:|---:|---|---:|
| el largo de corte sale 1 mm más corto (`src/motor/piezas.ts`) | detectado | 7 | 3 de 3 | 0 | vuelven a fallar igual; sin el defecto pasan | 0 |
| la etiqueta no dice la diagonal (`src/exportar/taller.tsx`) | detectado | 1 | 1 de 1 | 0 | vuelven a fallar igual; sin el defecto pasan | 0 |
| el CSV no dice la diagonal (`src/motor/csv.ts`) | detectado | 6 | 2 de 2 | 0 | vuelven a fallar igual; sin el defecto pasan | 0 |
| la aprobación no se cae al cambiar el diseño (`src/motor/entrega.ts`) | detectado | 10 | 8 de 8 | 0 | vuelven a fallar igual; sin el defecto pasan | 0 |
| al abrir un proyecto, el segundo punto de la diagonal toma el valor del primero (`src/motor/personalizado.ts`) | detectado | 14 | 5 de 5 | 0 | vuelven a fallar igual; sin el defecto pasan | 0 |

## Controles: no se deben dar por detectados

| Cambio | Veredicto | Fallas nuevas | Con el síntoma | Síntomas de otro defecto | Repetidas solas | Fallas del equipo |
|---|---|---:|---:|---:|---|---:|
| cambia el HTML y nada más (`index.html`) | no detectado | 0 | 0 | — | — | 0 |
| la aplicación está bien, pero el navegador no abre | no concluyente | 46 | 0 | — | — | 46 |

## el largo de corte sale 1 mm más corto

Se cambió `{ corteLargo: red1(p.largo -` por `{ corteLargo: red1(p.largo - 1 -` en `src/motor/piezas.ts`.

Síntoma exigido: en el CSV, la columna «Largo de corte (mm)» trae exactamente 1 mm menos que en la versión anterior.

- ✓ 03-migracion.spec.ts · personalizado-5.3.0: los documentos son los que daba la 5.3.0
  - Error: modulos, renglón 1 (M1-01 M1-02), «Largo de corte (mm)» expect(received).toBe(expected) // Object.is equality Expected: "1800" Received: "1799" at forEach (/bateria/navegador/03-migracion.spec.ts:15:247) at /bateria/navegador/03-migracion.spec.ts:15:116 at /bateria/navegador/03-migracion.spec.ts:14:3
- ✓ 03-migracion.spec.ts · personalizado-con-frentes-5.3.0: los documentos son los que daba la 5.3.0
  - Error: modulos, renglón 1 (M1-01), «Largo de corte (mm)» expect(received).toBe(expected) // Object.is equality Expected: "899,6" Received: "898,6" at forEach (/bateria/navegador/03-migracion.spec.ts:15:247) at /bateria/navegador/03-migracion.spec.ts:15:116 at /bateria/navegador/03-migracion.spec.ts:14:3
- ✓ 03-migracion.spec.ts · biblioteca-5.2.6: los documentos son los que daba la 5.2.6
  - Error: modulos, renglón 1 (M1-02), «Largo de corte (mm)» expect(received).toBe(expected) // Object.is equality Expected: "2300" Received: "2299" at forEach (/bateria/navegador/03-migracion.spec.ts:15:247) at /bateria/navegador/03-migracion.spec.ts:15:116 at /bateria/navegador/03-migracion.spec.ts:14:3

## la etiqueta no dice la diagonal

Se cambió `const l = z.recortes!.flatMap(` por `const l = z.recortes!.filter((r) => r.tipo !== 'diagonal').flatMap(` en `src/exportar/taller.tsx`.

Síntoma exigido: el texto de la etiqueta de M1-01 trae el recorte R1 y no trae «D1 diagonal de 200…».

- ✓ 04-diagonal-y-documentos.spec.ts · recorte de 80 × 60 y diagonal de 200 × 300 en el mismo costado: todos los documentos dicen lo mismo
  - Error: expect(received).toContain(expected) // indexOf Expected substring: "D1 diagonal de 200 en fondo × 300 en alto, arriba, adelante" Received string: "M1-01 BORRADOR Costado Repisa inclinada · Recorte y diagonal R1 recorte de 80 × 60 1199,6 × 399,6 Terminada 1200 × 400 Blanco Nevado de 18 mm Canto: frente, arriba frente" at /bateria/navegador/04-diagonal-y-documentos.spec.ts:22:145 at /bateria/navegador/04-diagon

## el CSV no dice la diagonal

Se cambió `...(f.recortes ?? []).map((s) => `${s}. Medidas` por `...(f.recortes ?? []).filter((s) => !s.includes('diagonal')).map((s) => `${s}. Medidas` en `src/motor/csv.ts`.

Síntoma exigido: en el CSV falta «Corte en diagonal de 200…», y de cinco trabajos en un tablero no aparecen los cinco.

- ✓ 04-diagonal-y-documentos.spec.ts · recorte de 80 × 60 y diagonal de 200 × 300 en el mismo costado: todos los documentos dicen lo mismo
  - Error: expect(received).toContain(expected) // indexOf Expected substring: "Corte en diagonal de 200 en fondo × 300 en alto en la esquina «arriba, adelante»: va del borde de arriba, a 200 del borde de adelante, al borde de adelante, a 300 del borde de arriba. Se retira la esquina y se conserva el resto. El corte mide 360,6" Received string: "Recorte rectangular de 80 en fondo × 60 en alto, a 0 del borde de atrás y a 
- ✓ 08-limites-y-azar.spec.ts · cinco trabajos en un solo tablero, y montarlos uno sobre otro no se deja
  - Error: el CSV trae los cinco expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 1 Array [ - 4, + undefined, 1, ] at /bateria/navegador/08-limites-y-azar.spec.ts:24:305

## la aprobación no se cae al cambiar el diseño

Se cambió `if (p.aprobado.huella !== huellaTaller(p)) return 'cambio';` por `(nada)` en `src/motor/entrega.ts`.

Síntoma exigido: después de cambiar el diseño sigue aprobado, o el papel no dice «El diseño cambió después de aprobarlo».

- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar una dimensión del mueble
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:30:200
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar un herraje: de manija a push
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:30:200
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar cómo se une un entrepaño
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:30:200
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar de dónde se mide un entrepaño
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:30:200
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar quitar un componente
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:30:200
- ✓ 07-aprobacion.spec.ts · cambiar a qué tablero llega un componente tumba la aprobación
  - Error: expect(received).toBe(expected) // Object.is equality Expected: false Received: true at /bateria/navegador/07-aprobacion.spec.ts:37:318
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar el recorte
  - Error: dice que cambió, no solo que falta algo expect(received).toMatch(expected) Expected pattern: /El diseño cambió después de aprobarlo/ Received string: " BORRADOR · NO CORTAR· Este diseño no está aprobado para el taller.· Identificación del diseño: 9ZJJ-7K1C-8ZCF-0· Antes de cortar, revise las medidas definitivas del sitio y las fichas de los equipos.· Lista de corte: Aprobación de QA· Cliente: sin registrar··· 
- ✓ 07-aprobacion.spec.ts · tumba la aprobación cambiar la diagonal
  - Error: dice que cambió, no solo que falta algo expect(received).toMatch(expected) Expected pattern: /El diseño cambió después de aprobarlo/ Received string: " BORRADOR · NO CORTAR· Este diseño no está aprobado para el taller.· Identificación del diseño: 1RWX-ES7K-TG8Z-V· Antes de cortar, revise las medidas definitivas del sitio y las fichas de los equipos.· Lista de corte: Aprobación de QA· Cliente: sin registrar··· 

## al abrir un proyecto, el segundo punto de la diagonal toma el valor del primero

Se cambió `a: num(g.a), b: num(g.b), retira: g.retira` por `a: num(g.a), b: num(g.a), retira: g.retira` en `src/motor/personalizado.ts`.

Síntoma exigido: al importar, la distancia «b» de la diagonal sale con el valor de «a».

- ✓ 04-diagonal-y-documentos.spec.ts · recorte de 80 × 60 y diagonal de 200 × 300 en el mismo costado: todos los documentos dicen lo mismo
  - Error: expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 1 @@ -16,11 +16,11 @@ "n": 1, "nombre": "", "operaciones": Array [ Object { "a": 200, - "b": 300, + "b": 200, "desde": Object { "a": "fin", "b": "fin", }, "forma": "esquina", at /bateria/navegador/04-diagonal-y-documentos.spec.ts:33:252 at /bateria/navegador/04-diagonal-y-documentos.spec.ts:33:3
- ✓ 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 2
  - Error: importado, igual expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 1 @@ -52,11 +52,11 @@ "n": 3, "nombre": "", "operaciones": Array [ Object { "a": 240, - "b": 110, + "b": 240, "desde": Object { "a": "inicio", "b": "fin", }, "forma": "esquina", at /bateria/navegador/08-limites-y-azar.spec.ts:38:190
- ✓ 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 5
  - Error: importado, igual expect(received).toEqual(expected) // deep equality - Expected - 2 + Received + 2 @@ -16,11 +16,11 @@ "n": 1, "nombre": "", "operaciones": Array [ Object { "a": 20, - "b": 700, + "b": 20, "desde": Object { "a": "fin", "b": "fin", }, "forma": "esquina", @@ -28,11 +28,11 @@ "retira": "cerca", "tipo": "diagonal", }, Object { "a": 20, - "b": 60, + "b": 20, "desde": Object { "a": "fin", "b": "inici
- ✓ 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 7
  - Error: importado, igual expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 1 @@ -34,11 +34,11 @@ "n": 2, "nombre": "", "operaciones": Array [ Object { "a": 240, - "b": 20, + "b": 240, "desde": Object { "a": "fin", "b": "fin", }, "forma": "esquina", at /bateria/navegador/08-limites-y-azar.spec.ts:38:190
- ✓ 08-limites-y-azar.spec.ts · al azar por la pantalla, semilla 8
  - Error: importado, igual expect(received).toEqual(expected) // deep equality - Expected - 1 + Received + 1 @@ -52,11 +52,11 @@ "n": 3, "nombre": "", "operaciones": Array [ Object { "a": 160, - "b": 240, + "b": 160, "desde": Object { "a": "inicio", "b": "inicio", }, "forma": "esquina", at /bateria/navegador/08-limites-y-azar.spec.ts:38:190
