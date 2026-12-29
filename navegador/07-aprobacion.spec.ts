// Las aprobaciones de aquí son ficticias, de QA: comprueban el programa. No aprueban ningún mueble ni ningún prototipo.
import { expect, test, type Browser } from '@playwright/test';
import { coinciden, Juan } from './juan.ts';

/** Una repisa con puertas, entrepaño, diagonal y recorte, sin errores. */
async function repisa(nav: Browser, carpeta: string) {
  const j = await Juan.llega(nav, carpeta); await j.proyecto('Aprobación de QA'); await j.mueble('Repisa de QA', { ancho: 900, alto: 1200, fondo: 400 }); const e = await j.agregar('entrepaño'); await j.altura(500); await j.agregar('puertas'); await j.escoger('Costado izquierdo'); await j.diagonal({ uno: 200, otro: 300 }); await j.recorte({ esquina: 'Abajo, atrás', uno: 80, otro: 60 }); expect(await j.errores()).toBe(''); return { j, e };
}
test('antes de aprobar se piden el anclaje, los dos cantos y la unión afectada', async ({ browser }) => {
  const { j } = await repisa(browser, '07-preguntas');
  await test.step('sin anclaje no se aprueba', async () => { const a = await j.intentaAprobar(); expect(a.puede).toBe(false); expect(a.texto).toMatch(/anclaje contra vuelco/); await j.anclar(); await j.cobrar(); });
  await j.paso('Entregar'); await j.boton('Aprobar para el taller').click(); const d = j.ventana, t = await d.innerText(); expect(t, 'canto del recorte').toMatch(/diga si los bordes cortados llevan canto/); expect(t, 'canto de la diagonal').toMatch(/diga si el borde nuevo lleva canto/); expect(t, 'unión afectada').toMatch(/La diagonal quita el 49 % de la unión con M1-04 «Tapa»/); await j.foto('01-preguntas');
  for (const c of await d.locator('input[type=checkbox]').all()) await c.check(); const casillas = await d.locator('input:not([type=checkbox]), textarea').all(); expect(casillas, 'una respuesta para cada canto').toHaveLength(2); for (const c of casillas) { await expect(j.boton('Aprobar', d), 'falta una respuesta').toBeDisabled(); await j.escribir(c, 'QA ficticio'); } await expect(j.boton('Aprobar', d)).toBeEnabled();
  for (const c of await d.locator('input[type=checkbox]').all()) { await c.uncheck(); await expect(j.boton('Aprobar', d), 'falta una marca o reconocer la unión').toBeDisabled(); await c.check(); } await j.boton('Cancelar', d).click(); expect(await j.aprobado(), 'cancelar no aprueba').toBe(false); expect(await j.csv()).toMatch(/BORRADOR/); await j.adios();
});
test('una aprobación ficticia dura después de recargar, y los papeles dejan de ser borrador', async ({ browser }) => {
  const { j } = await repisa(browser, '07-aprobado'); await j.anclar(); await j.cobrar(); await j.aprobar(); await j.recargar(); expect(await j.aprobado()).toBe(true); await j.foto('01-aprobado'); const l = await j.lista(), d = await j.papeles(); coinciden(l, d, false); expect(d.pdf, 'la respuesta sale en la carpeta').toContain('QA ficticio: sin canto, lijado');
  await test.step('exportado e importado, las mismas piezas', async () => { const { archivo } = await j.exportar(), k = await Juan.llega(browser, '07-aprobado-importado'); await k.importar(archivo); expect(await k.lista()).toEqual(l); await k.adios(); }); await j.adios();
});
const CAMBIOS: [string, string, (j: Juan, e: string) => Promise<unknown>][] = [
  ['dimension', 'una dimensión del mueble', (j) => j.medir({ ancho: 901 })],
  ['recorte', 'el recorte', async (j) => { await j.escoger('Costado izquierdo'); await j.escribir(j.props.getByLabel(/^Mide /).first(), 81); }],
  ['diagonal', 'la diagonal', async (j) => { await j.escoger('Costado izquierdo'); await j.puntos(200, 301); }],
  ['herraje', 'un herraje: de manija a push', async (j) => { const g = j.panel.getByRole('group', { name: 'Se abre con' }); if (!(await g.isVisible())) await j.panel.getByText('Material y color', { exact: true }).click(); await g.getByRole('button', { name: /^Empujando/ }).click(); }],
  ['fijacion', 'cómo se une un entrepaño', async (j, e) => { await j.escoger(e); await j.opcion('Cómo va', 'Fijo'); }],
  ['posicion', 'de dónde se mide un entrepaño', async (j, e) => { await j.escoger(e); await j.opcion('Se mide desde', 'En porcentaje'); await j.escribir(j.casilla('Posición'), 40); }],
  ['quitar', 'quitar un componente', async (j, e) => { await j.escoger(e); await j.boton('Eliminar componente', j.props).click(); }],
];
for (const [k, que, cambiar] of CAMBIOS) test(`tumba la aprobación cambiar ${que}`, async ({ browser }) => {
  const { j, e } = await repisa(browser, `07-tumba-${k}`); await j.anclar(); await j.cobrar(); await j.aprobar(); await j.abrir(); await cambiar(j, e); await j.guardado(); expect(await j.aprobado()).toBe(false); await expect(j.boton('Aprobar para el taller')).toBeVisible(); await j.foto('01-otra-vez-borrador');
  const d = await j.papeles(); for (const [q, t] of [['CSV', d.csv], ['etiquetas', d.etiquetas], ['PDF', d.pdf]] as const) expect(t, q).toMatch(/BORRADOR/); expect(d.csv, 'dice que cambió, no solo que falta algo').toMatch(/El diseño cambió después de aprobarlo/); await j.recargar(); expect(await j.aprobado(), 'recargar no la revive').toBe(false); await j.adios();
});
test('cambiar a qué tablero llega un componente tumba la aprobación', async ({ browser }) => {
  // el entrepaño pasa de la división al costado, y la división se recorta hasta él: el mueble queda sin errores, así que solo el cambio puede tumbar la aprobación
  const j = await Juan.llega(browser, '07-tumba-relacion'); await j.proyecto('Relación de QA'); await j.mueble('Bajo de QA', { ancho: 1200, alto: 500, fondo: 400 }); const d = await j.agregar('división'); await j.izquierda(500); const e = await j.agregar('entrepaño'); await j.altura(200); await j.opcion('Cómo va', 'Fijo'); await j.guardado(); await j.anclar(); await j.cobrar(); await j.aprobar();
  const llega = async (campo: string, a: RegExp) => { const s = j.props.locator('.campo', { hasText: campo }).locator('select'), o = await s.locator('option').allInnerTexts(); await s.selectOption({ label: o.find((x) => a.test(x))! }); }, lado = async () => { for (const c of ['Desde el tablero', 'Hasta el tablero']) if ((await j.props.locator('.campo', { hasText: c }).locator('select option:checked').innerText()).includes(d)) return c; throw new Error('el entrepaño no llegaba a la división'); };
  await j.abrir(); await j.escoger(e); const c = await lado(); await llega(c, c.startsWith('Desde') ? /Costado izquierdo/ : /Costado derecho/); await j.escoger(d); await llega('Arriba llega a', new RegExp(e)); await j.guardado(); expect(await j.errores(), 'el mueble queda bien').toBe(''); expect(await j.aprobado()).toBe(false);
  const a = await j.intentaAprobar(); expect(a.puede, 'no le falta nada: solo volver a aprobar').toBe(true); expect(await j.csv()).toMatch(/BORRADOR[\s\S]*El diseño cambió después de aprobarlo/); await j.adios();
});
