import { expect, test } from '@playwright/test';
import path from 'node:path';
import { DATOS } from '../rutas.mjs';
import { coinciden, Juan, leerCSV, numero } from './juan.ts';

test('la cajonera de un proyecto anterior pasa de 560 a 610 de fondo', async ({ browser }) => {
  const j = await Juan.llega(browser, '02-cajonera'); await j.importar(path.join(DATOS, 'proyectos/biblioteca-5.2.6.json')); const i = (await j.exportar('antes.json')).proyecto.modulos.findIndex((m) => m.codigo === 'M7'), antes = await j.lista(), csv0 = await j.csv('corte-560.csv');
  await j.paso('Diseño'); await j.muebles.nth(i).click(); const fondo = j.panel.getByLabel('Fondo', { exact: true }); await expect(fondo).toHaveValue('560'); await j.escribir(fondo, 610); await j.guardado(); await j.foto('01-fondo-610');
  const l = await j.lista(), m7 = (x: typeof l) => x.filter((f) => f.codigo.startsWith('M7-')), costados = m7(l).filter((f) => /^Costado/.test(f.pieza));
  expect(costados).toHaveLength(2); for (const f of costados) { expect(f.terminado).toMatch(/× 610$/); expect(f.corte, `${f.codigo}: corte`).toMatch(/× 609,6$/); }
  expect(l.map((f) => f.codigo), 'mismos códigos').toEqual(antes.map((f) => f.codigo)); expect(l.filter((f) => !f.codigo.startsWith('M7-')), 'los otros muebles no cambian').toEqual(antes.filter((f) => !f.codigo.startsWith('M7-')));
  const csv = await j.csv('corte-610.csv'), rieles = (t: string): Record<string, number> => Object.fromEntries(leerCSV(t).herrajes.map((h) => [h['HERRAJES Y ACCESORIOS'], numero(h.Cantidad)]).filter(([k]) => /^Riel/.test(String(k))));
  const [r0, r1] = [rieles(csv0), rieles(csv)], de500 = Object.keys(r1).filter((k) => /500 mm/.test(k)); expect(de500, 'rieles de 500').toHaveLength(1); expect(r1[de500[0]], 'un par por cajón').toBe(m7(l).filter((f) => /^Frente de cajón/.test(f.pieza)).length);
  expect(Object.values(r1).reduce((a, b) => a + b, 0), 'los mismos pares que antes').toBe(Object.values(r0).reduce((a, b) => a + b, 0));
  for (const f of m7(l).filter((x) => /^Cajón: costado/.test(x.pieza))) expect(f.terminado, `${f.codigo}: el cajón es del largo del riel`).toMatch(/^500 ×/);
  coinciden(l, await j.papeles()); await j.adios();
});
