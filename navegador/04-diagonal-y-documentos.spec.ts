import { expect, test } from '@playwright/test';
import { coinciden, etiquetasDe, Juan, leerCSV, numero } from './juan.ts';

const DIAGONAL = 'Corte en diagonal de 200 en fondo × 300 en alto en la esquina «arriba, adelante»: va del borde de arriba, a 200 del borde de adelante, al borde de adelante, a 300 del borde de arriba. Se retira la esquina y se conserva el resto. El corte mide 360,6';
const RECORTE = 'Recorte rectangular de 80 en fondo × 60 en alto, a 0 del borde de atrás y a 0 del borde de abajo';

test('recorte de 80 × 60 y diagonal de 200 × 300 en el mismo costado: todos los documentos dicen lo mismo', async ({ browser }) => {
  const j = await Juan.llega(browser, '04-recorte-y-diagonal'); await j.proyecto('Recorte y diagonal'); await j.mueble('Repisa inclinada', { ancho: 900, alto: 1200, fondo: 400 });
  await j.escoger('Costado izquierdo'); await j.diagonal({ esquina: 'Arriba, adelante', uno: 200, otro: 300 }); await j.recorte({ esquina: 'Abajo, atrás', uno: 80, otro: 60 }); await j.props.locator('.dibujo-recorte').scrollIntoViewIfNeeded(); await j.foto('01-editor');
  await test.step('la figura', async () => {
    const f = await j.figura('M1-01'); expect(f.puntos).toEqual(['80,0', '400,0', '400,900', '200,1200', '0,1200', '0,60', '80,60'].map((s) => { const [x, y] = s.split(',').map(Number); return `${x},${1200 - y}`; }).sort());
    expect(f.area).toBeCloseTo(400 * 1200 - (200 * 300) / 2 - 80 * 60, 1); expect(f.largos).toEqual([Math.hypot(200, 300).toFixed(1).replace('.', ',')]); expect(f.largos).toEqual(['360,6']); for (const c of ['200', '300', '80', '60', '400', '1200']) expect(f.cotas, `cota ${c}`).toContain(c);
  });
  await j.boton('3D').click(); await j.p.waitForTimeout(1500); await j.foto('02-tres-d'); const l = await j.lista(); await j.foto('03-piezas'); const d = await j.papeles(); coinciden(l, d); const { proyecto } = await j.exportar();
  await test.step('JSON: los dos trabajos con sus medidas y su referencia', () => {
    const o = proyecto.modulos[0].aMedida.componentes.find((c) => c.clase === 'costadoIzq')!.operaciones; expect(o.map(({ id, ...x }) => x)).toEqual([{ tipo: 'diagonal', forma: 'esquina', desde: { a: 'fin', b: 'fin' }, a: 200, b: 300, retira: 'cerca' }, { tipo: 'rectangulo', desde: { a: 'inicio', b: 'inicio' }, a: 0, b: 0, ancho: 80, alto: 60 }]);
  });
  await test.step('CSV: rectángulo completo, trabajos después y solo en su pieza', () => {
    const t = leerCSV(d.csv), col = 'Recorte o diagonal después de cortar el rectángulo', f = t.modulos.filter((x) => x[col]); expect(f.map((x) => x['Códigos'])).toEqual(['M1-01']); expect(f[0][col]).toContain(DIAGONAL); expect(f[0][col]).toContain(RECORTE); expect([f[0]['Largo terminado (mm)'], f[0]['Ancho terminado (mm)']], 'la medida es la del rectángulo').toEqual(['1200', '400']);
    const m = t.material.find((x) => x['Espesor (mm)'] === '18')!, bruta = numero(m['Área (m²)']), neta = numero(m['Área terminada, sin lo que se retira (m²)']); expect(Math.abs(bruta - neta - 0.0348), 'se retiran 0,0348 m²').toBeLessThanOrEqual(0.0101);
  });
  await test.step('etiqueta', () => { const e = etiquetasDe(d.hojas); expect(e[0].texto).toContain('R1 recorte de 80 × 60'); expect(e[0].texto).toContain('D1 diagonal de 200 en fondo × 300 en alto, arriba, adelante'); for (const x of e.slice(1)) expect(x.texto, x.codigo).not.toMatch(/recorte|diagonal de/); });
  await test.step('PDF: planos, armado y plan de corte', () => {
    const plan = d.paginas.find((x) => x.startsWith('Plan de corte'))!; for (const x of [`M1-01 D1: ${DIAGONAL}`, `M1-01 R1: ${RECORTE}`]) expect(d.paginas.filter((q) => q.includes(x)).length, `«${x.slice(0, 40)}…» en armado y en plan`).toBeGreaterThanOrEqual(2);
    expect(d.pdf).toContain('Primero se corta el rectángulo completo de 1200 × 400'); expect(plan).toContain('se cortan primero como un rectángulo completo'); expect(plan).toContain('ese pedazo no se cuenta como retal');
  });
  await test.step('lo retirado no es retal: los m² del plan cuadran con la lámina entera', () => {
    const plan = d.paginas.find((x) => x.startsWith('Plan de corte'))!, [, n, piezas, retales, perdido] = plan.match(/Blanco Nevado de 18 mm (\d+) ([\d,]+) ([\d,]+) ([\d,]+) \d+ %/)!.map(numero), rect = l.filter((f) => !/^Trasero/.test(f.pieza)).reduce((s, f) => { const [a, b] = f.corte.split(' × ').map(numero); return s + (a * b) / 1e6; }, 0);
    expect(piezas, 'las piezas cuentan como rectángulos').toBeCloseTo(rect, 1); expect(Math.abs(piezas + retales + perdido - n * 2.44 * 1.83), 'piezas + retales + perdido = lámina').toBeLessThanOrEqual(0.02);
    const r = [...plan.split('lámina 1 de')[1].matchAll(/Retal ([\d,]+) × ([\d,]+)/g)].map((x) => [numero(x[1]), numero(x[2])]); expect(r.length).toBeGreaterThan(0); expect(Math.abs(r.reduce((s, [a, b]) => s + (a * b) / 1e6, 0) - retales), 'los retales dibujados suman lo que dice la tabla').toBeLessThanOrEqual(0.01); for (const [a, b] of r) expect(Math.min(a, b), 'ninguno es el pedazo retirado').toBeGreaterThanOrEqual(200);
  });
  await test.step('el plan en pantalla', async () => { const p = await j.plan(); expect(p.estado).toBe('bien'); expect(p.texto).toContain('De las piezas se quitan después 0,035 m², que no son retal.'); await expect(j.p.locator('[data-recorte-despues]')).toHaveCount(2); await j.foto('04-plan', true); await j.boton('Planos y armado').click(); await j.foto('05-planos', true); });
  await test.step('exportar e importar conserva los dos', async () => { const k = await Juan.llega(browser, '04-recorte-y-diagonal-importado'), { archivo } = await j.exportar(); await k.importar(archivo); expect((await k.exportar()).proyecto.modulos).toEqual(proyecto.modulos); expect(await k.lista()).toEqual(l); const q = await k.papeles(); expect(q.csv).toBe(d.csv); expect(q.etiquetas).toBe(d.etiquetas); expect(q.pdf).toBe(d.pdf); await k.adios(); });
  await j.adios();
});

test('la diagonal guarda sus distancias cuando el costado pasa de 1200 × 400 a 1300 × 450', async ({ browser }) => {
  const j = await Juan.llega(browser, '04-costado-1300'); await j.proyecto('Costado que crece'); await j.mueble('Repisa', { ancho: 900, alto: 1200, fondo: 400 }); await j.escoger('Costado izquierdo'); await j.diagonal({ esquina: 'Arriba, adelante', uno: 200, otro: 300 }); const f0 = await j.figura('M1-01'); expect(f0.area).toBeCloseTo(450_000, 1);
  await j.medir({ alto: 1300, fondo: 450 }); await j.escoger('Costado izquierdo'); const f = await j.figura('M1-01'); await j.foto('01-1300'); expect(f.area).toBeCloseTo(450 * 1300 - 30_000, 1); expect(f.puntos, 'arriba y adelante, sin voltearse').toEqual(['0,0', '250,0', '450,300', '450,1300', '0,1300'].sort()); expect(f.largos).toEqual(['360,6']); expect((await j.lista()).find((x) => x.codigo === 'M1-01')!.terminado).toBe('1300 × 450'); await j.adios();
});

test('las cuatro esquinas y los dos sentidos quedan donde se pidieron', async ({ browser }) => {
  const j = await Juan.llega(browser, '04-orientaciones'); await j.proyecto('Orientaciones'); await j.mueble('Repisa', { ancho: 900, alto: 1200, fondo: 500 }); await j.escoger('Costado izquierdo');
  // el dibujo va con «arriba» en y = 0; el fondo crece de atrás hacia adelante
  for (const [e, q] of [['Abajo, atrás', ['0,1100', '150,1200']], ['Abajo, adelante', ['500,1100', '350,1200']], ['Arriba, atrás', ['0,100', '150,0']], ['Arriba, adelante', ['500,100', '350,0']]] as const) { await j.diagonal({ esquina: e, uno: 150, otro: 100 }); const f = await j.figura('M1-01'); expect(f.puntos, e).toEqual(expect.arrayContaining([...q])); expect(f.puntos).toHaveLength(5); expect(f.area).toBeCloseTo(600_000 - 7_500, 1); await j.boton('Quitar diagonal', j.props).click(); }
  await j.diagonal({ va: 'Del borde de atrás al de adelante', desde: 'De arriba', retira: 'De arriba', uno: 200, otro: 300 }); const f = await j.figura('M1-01'); await j.foto('01-de-borde-a-borde'); expect(f.largos, '500 de fondo y 100 de diferencia').toEqual(['509,9']); expect(f.area).toBeCloseTo(500 * 1200 - (500 * (200 + 300)) / 2, 1); expect(f.puntos).toEqual(['0,200', '500,300', '500,1200', '0,1200'].sort());
  await test.step('conservar el otro lado', async () => { await j.opcion('Se retira', 'De abajo'); await j.guardado(); expect((await j.figura('M1-01')).area).toBeCloseTo((500 * 500) / 2, 1); await j.opcion('Se retira', 'De arriba'); });
  coinciden(await j.lista(), await j.papeles()); await j.adios();
});
