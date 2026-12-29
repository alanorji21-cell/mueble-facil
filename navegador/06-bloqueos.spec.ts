import { expect, test, type Browser } from '@playwright/test';
import { Juan } from './juan.ts';

async function repisa(nav: Browser, carpeta: string) { const j = await Juan.llega(nav, carpeta); await j.proyecto(carpeta); await j.mueble('Repisa', { ancho: 900, alto: 1200, fondo: 400 }); await j.escoger('Costado izquierdo'); return j; }
/** Bloqueado de verdad: ni plan, ni aprobación, y los tres papeles lo dicen. */
async function bloqueado(j: Juan, papeles = false) {
  const p = await j.plan(); expect([p.estado, p.laminas], 'sin plan de corte').toEqual(['bloqueado', 0]); const a = await j.intentaAprobar(); expect(a.puede, 'no deja aprobar').toBe(false); expect(a.texto).toContain('Costado izquierdo');
  if (papeles) { const d = await j.papeles(); expect(d.pdf).toContain('No hay plan de corte'); for (const t of [d.csv, d.pdf, d.etiquetas]) { expect(t).toMatch(/BORRADOR/); expect(t).toMatch(/NO CORTAR/i); } }
  await j.abrir(); await j.escoger('Costado izquierdo');
}
test('diagonales que no se pueden hacer', async ({ browser }) => {
  const j = await repisa(browser, '06-diagonal-invalida'); await j.diagonal({ uno: 200, otro: 300 }); expect(await j.errores()).toBe('');
  for (const [a, b, dice] of [[0, 0, /misma esquina/], [500, 300, /se sale de la pieza.*400 × 1200/], [200, 1300, /se sale de la pieza/], [-20, 300, /no pueden ser negativas/], [0, 300, /no se corta nada/], ['', 300, /sin escribir/]] as const) await test.step(`${a === '' ? 'vacío' : a} × ${b}`, async () => { await j.puntos(a, b); expect(await j.errores()).toMatch(dice); await bloqueado(j, a === 0 && b === 0); });
  await test.step('de borde a borde con los dos puntos a la misma distancia', async () => { await j.props.getByLabel('Cómo va la diagonal').selectOption({ label: 'Del borde de atrás al de adelante' }); await j.puntos(300, 300); expect(await j.errores()).toMatch(/el corte sale derecho/); await bloqueado(j); });
  await test.step('una que se lleva todo el tablero', async () => { await j.puntos(1200, 1200); expect(await j.errores()).not.toBe(''); await bloqueado(j); }); await j.foto('01-invalida');
  await j.props.getByLabel('Cómo va la diagonal').selectOption({ label: 'En una esquina' }); await j.puntos(200, 300); expect(await j.errores(), 'al corregirla se quita').toBe(''); expect((await j.plan()).estado).toBe('bien'); await j.adios();
});
test('recortes que no se pueden hacer', async ({ browser }) => {
  const j = await repisa(browser, '06-recorte-invalido'); await j.recorte({ uno: 80, otro: 60, a: 0, b: 0 }); expect(await j.errores()).toBe(''); const m = j.props.getByLabel(/^Mide /), d = j.props.getByLabel(/^Desde el borde/);
  for (const [w, h, x, y, dice] of [[-80, 60, 0, 0, /mayores que cero/], [80, 0, 0, 0, /mayores que cero/], [80, 60, -5, 0, /no pueden ser negativas/], [80, 60, 350, 0, /se sale de la pieza/], [400, 1200, 0, 0, /se lleva la pieza entera/], [400, 100, 0, 500, /partida en 2/], [395, 300, 0, 300, /tira de 5 mm/]] as const) await test.step(`${w} × ${h} a ${x} y ${y}`, async () => { for (const [c, v] of [[m.nth(0), w], [m.nth(1), h], [d.nth(0), x], [d.nth(1), y]] as const) await j.escribir(c, v); await j.guardado(); expect(await j.errores()).toMatch(dice); await bloqueado(j); });
  await j.foto('01-invalido'); await j.adios();
});
test('un arco queda anotado, no se dibuja parecido, y bloquea', async ({ browser }) => {
  const j = await repisa(browser, '06-arco'); await j.props.getByLabel('Agregar otro trabajo').selectOption({ label: 'Arco o curva' }); await j.escribir(j.props.getByLabel('Qué se necesita'), 'Radio de 90 en la punta'); await j.guardado(); expect(await j.errores()).toMatch(/Costado izquierdo.*Arco o curva.*No se cambió por un recorte rectangular/); await j.foto('01-arco'); await bloqueado(j, true);
  const o = (await j.exportar()).proyecto.modulos[0].aMedida.componentes.find((c) => c.clase === 'costadoIzq')!.operaciones; expect(o).toEqual([expect.objectContaining({ tipo: 'arco', datos: { texto: 'Radio de 90 en la punta' } })]); await j.recargar(); await j.abrir(); await j.escoger('Costado izquierdo'); await bloqueado(j);
  await j.props.locator('fieldset[data-operacion=arco]').getByRole('button', { name: 'Quitar' }).click(); await j.guardado(); expect((await j.plan()).estado, 'sin el arco vuelve el plan').toBe('bien'); await j.adios();
});
