import { expect, test, type Browser } from '@playwright/test';
import { coinciden, Juan, lados, leerCSV, numero, type Fila } from './juan.ts';

/** 1200 × 1800 × 450, una división, dos entrepaños y un recorte de 120 × 80. */
async function caso(nav: Browser, carpeta: string) {
  const j = await Juan.llega(nav, carpeta); await j.proyecto('Caso paramétrico'); await j.mueble('Mueble de prueba', { ancho: 1200, alto: 1800, fondo: 450 });
  await j.agregar('división'); await j.izquierda(573); const izq = await j.agregar('entrepaño'); await j.altura(500); const der = await j.agregar('entrepaño'); await j.altura(900);
  await j.escoger(izq); await j.recorte({ esquina: 'Atrás, a la derecha', uno: 120, otro: 80, a: 200 }); expect(await j.errores()).toBe('');
  return { j, izq: `M1-${izq.match(/\d\d/)![0]}`, der: `M1-${der.match(/\d\d/)![0]}` };
}
const de = (l: Fila[], c: string) => l.find((f) => f.codigo === c)!.terminado;
/** Los m² de cada espesor sumando pieza por pieza, para no creerle al total. */
const metros = (csv: string, e: string) => leerCSV(csv).modulos.filter((f) => f['Espesor (mm)'] === e).reduce((s, f) => s + (Number(f.Cantidad) * numero(f['Largo terminado (mm)']) * numero(f['Ancho terminado (mm)'])) / 1e6, 0);
const area = (csv: string, e: string) => numero(leerCSV(csv).material.find((f) => f['Espesor (mm)'] === e)!['Área (m²)']);

test('al pasar de 1200 a 1350 se recalculan piezas, materiales y costos, y al volver queda como estaba', async ({ browser }) => {
  const { j, izq, der } = await caso(browser, '01-caso-1200-a-1350'); await j.foto('01-a-1200'); await j.precios();
  const l0 = await j.lista(), precio0 = await j.precio(), csv0 = await j.csv('corte-1200.csv');
  expect([de(l0, 'M1-01'), de(l0, 'M1-02'), de(l0, 'M1-03'), de(l0, 'M1-04'), de(l0, 'M1-05'), de(l0, izq), de(l0, der)]).toEqual(['1800 × 450', '1800 × 450', '1164 × 450', '1164 × 450', '1696 × 1176', '573 × 406', '573 × 406']);
  await j.abrir(); await j.medir({ ancho: 1350 }); await j.foto('02-a-1350'); const l1 = await j.lista(); await j.foto('03-piezas-1350');
  await test.step('medidas nuevas', () => {
    expect(lados(de(l1, 'M1-03')), 'base').toEqual([1314, 450]); expect(lados(de(l1, 'M1-04')), 'tapa').toEqual([1314, 450]); expect(lados(de(l1, 'M1-05'))[1], 'ancho del trasero').toBe(1326);
    expect(lados(de(l1, izq))[0], 'entrepaño izquierdo').toBe(573); expect(lados(de(l1, der))[0], 'entrepaño derecho').toBe(723); expect(l1.map((f) => f.codigo), 'los códigos no cambian').toEqual(l0.map((f) => f.codigo));
    expect([de(l1, 'M1-01'), de(l1, 'M1-02')], 'los costados no cambian').toEqual(['1800 × 450', '1800 × 450']);
  });
  await test.step('el recorte sigue siendo de 120 × 80', async () => { await j.abrir(); await j.escoger(izq.slice(-2)); const f = await j.figura(izq); expect(f.area).toBeCloseTo(573 * 406 - 120 * 80, 1); expect(f.puntos).toEqual(['0,0', '0,406', '573,0', '573,406', '253,0', '253,80', '373,0', '373,80'].sort()); });
  await test.step('materiales y costos', async () => {
    const csv1 = await j.csv('corte-1350.csv'), precio1 = await j.precio();
    for (const e of ['18', '6']) for (const c of [csv0, csv1]) expect(Math.abs(area(c, e) - metros(c, e)), `m² de ${e} mm contra la suma de piezas`).toBeLessThanOrEqual(0.0051);
    expect(area(csv1, '18')).toBeGreaterThan(area(csv0, '18')); expect(area(csv1, '6')).toBeGreaterThan(area(csv0, '6')); expect(precio1, 'cuesta más').toBeGreaterThan(precio0);
    await j.abrir(); await j.medir({ ancho: 1200 }); expect(await j.lista()).toEqual(l0); expect(await j.precio(), 'de vuelta a 1200 cuesta lo mismo').toBe(precio0);
  });
  await j.adios();
});

test('guardar, recargar, exportar, importar en otro computador y restaurar la copia general', async ({ browser }) => {
  const { j } = await caso(browser, '01-persistencia'); await j.medir({ ancho: 1350 }); await j.precios(); const l = await j.lista(), precio = await j.precio(), antes = (await j.exportar('antes-de-recargar.json')).proyecto;
  await j.recargar(); expect((await j.exportar('despues-de-recargar.json')).proyecto, 'recargado, el proyecto entero es el mismo').toEqual(antes); expect(await j.lista()).toEqual(l); expect(await j.precio()).toBe(precio);
  const { archivo, proyecto } = await j.exportar(), papeles = await j.papeles(); coinciden(l, papeles);

  const k = await Juan.llega(browser, '01-persistencia-importado'); await expect(k.p.getByText('Caso paramétrico')).toHaveCount(0); expect(await k.importar(archivo), 'entra sin ajustes').toBe(''); await k.recargar();
  const suyo = (await k.exportar()).proyecto; expect(suyo.modulos).toEqual(proyecto.modulos); expect(await k.lista()).toEqual(l); expect(await k.precio()).toBe(precio); expect((await k.papeles()).csv, 'mismo CSV, byte por byte').toBe(papeles.csv);

  await j.inicio(); const copia = await j.bajar('Guardar copia de todo', 'copia-general.json'), o = await Juan.llega(browser, '01-persistencia-copia-general'); await expect(o.p.locator('.proyectos a', { hasText: 'Caso paramétrico' })).toHaveCount(0);
  await o.p.getByLabel('Archivo de la copia').setInputFiles(copia); await o.boton('Traer la copia', o.ventana).click(); await o.p.locator('.proyectos a', { hasText: 'Caso paramétrico' }).click(); await o.p.waitForSelector('.pasos-nav'); await o.recargar();
  expect((await o.exportar()).proyecto, 'restaurado, el proyecto entero es el mismo').toEqual(proyecto); expect(await o.lista()).toEqual(l); expect((await o.csv())).toBe(papeles.csv);
  for (const x of [j, k, o]) await x.adios();
});

test('un cambio que se acaba de escribir no se pierde al cerrar la página', async ({ browser }) => {
  const { j } = await caso(browser, '01-persistencia-cierre'); await j.panel.getByLabel('Ancho', { exact: true }).fill('1277'); await j.p.reload(); await j.p.waitForSelector('.pasos-nav'); const { proyecto } = await j.exportar(); expect(proyecto.modulos[0].ancho).toBe(1277); await j.adios();
});
