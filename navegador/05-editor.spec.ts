import { expect, test, type Browser } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { coinciden, cuantos, dos, Juan, lados, type Mueble } from './juan.ts';

/** «08 Entrepaño 08» en la lista es «Entrepaño 08» en los mensajes. */
const nom = (s: string) => s.replace(/^\d+ /, '');
const de = (m: Mueble, clase: string) => m.aMedida.componentes.filter((c) => c.clase === clase), n = (s: string) => Number(s.match(/\d\d/)![0]), cod = (s: string) => `M1-${dos(n(s))}`;
/** Todo identificador al que alguien se apoya existe. */
const sueltos = (m: Mueble) => { const hay = new Set(['suelo', ...m.aMedida.componentes.map((c) => c.id)]); return m.aMedida.componentes.flatMap((c) => [c.lados?.de, c.lados?.a, c.altos?.de, c.altos?.a].filter((k) => k && !hay.has(k))); };
const ids = (m: Mueble) => [m.id, ...m.aMedida.componentes.flatMap((c) => [c.id, ...c.operaciones.map((o) => String(o.id))])];
const mueble = async (j: Juan, i = 0) => (await j.exportar()).proyecto.modulos[i];
async function nuevo(nav: Browser, carpeta: string, medidas = { ancho: 1300, alto: 1800, fondo: 450 }) { const j = await Juan.llega(nav, carpeta); await j.proyecto(carpeta); await j.mueble('Mueble de prueba', medidas); return j; }

test('entrepaños: agregar, mover, redimensionar, copiar y eliminar', async ({ browser }) => {
  const j = await nuevo(browser, '05-entrepanos'), a = await j.agregar('entrepaño'); await j.altura(500); await j.guardado(); const l0 = await j.lista(), z0 = l0.find((f) => f.codigo === cod(a))!; expect(lados(z0.terminado)[0], 'va de costado a costado').toBe(1300 - 36);
  await test.step('mover', async () => { await j.abrir(); await j.escoger(a); await j.altura(700); await j.guardado(); expect(de(await mueble(j), 'entrepano')[0].pos).toEqual({ desde: 'inicio', valor: 700 }); expect(await j.lista(), 'moverlo no cambia sus medidas').toEqual(l0); });
  await test.step('redimensionar: más metido y más grueso', async () => { await j.abrir(); await j.escoger(a); const antes = Number(await j.casilla('Metido desde el frente').inputValue()); await j.escribir(j.casilla('Metido desde el frente'), antes + 40); await j.props.getByLabel('Espesor', { exact: true }).selectOption('25'); await j.guardado(); const z = (await j.lista()).find((f) => f.codigo === cod(a))!; expect(lados(z.terminado)).toEqual([lados(z0.terminado)[0], lados(z0.terminado)[1] - 40]); expect((await mueble(j)).aMedida.componentes.find((c) => c.n === n(a))).toMatchObject({ espesor: 25 }); });
  const b = await test.step('copiar', async () => { await j.abrir(); await j.escoger(a); await j.boton('Copiar', j.props).click(); await expect(j.componentes('Entrepaño')).toHaveCount(2); const q = (await j.nombres()).find((x) => /Entrepaño/.test(x) && x !== a)!; await j.escoger(q); await j.altura(1200); await j.guardado(); const m = await mueble(j); expect(de(m, 'entrepano').map((c) => c.pos!.valor), 'mover la copia no mueve el original').toEqual([700, 1200]); const l = await j.lista(); expect(l.find((f) => f.codigo === cod(q))!.terminado).toBe(l.find((f) => f.codigo === cod(a))!.terminado); return q; });
  await test.step('eliminar', async () => { await j.abrir(); await j.escoger(a); await j.boton('Eliminar componente', j.props).click(); await j.guardado(); const l = await j.lista(); expect(l.map((f) => f.codigo)).not.toContain(cod(a)); expect(l.map((f) => f.codigo)).toContain(cod(b)); await j.abrir(); const c = await j.agregar('entrepaño'); expect([a, b], 'el código eliminado no se vuelve a usar').not.toContain(c); });
  await j.foto('01-final'); expect(await j.errores()).toBe(''); coinciden(await j.lista(), await j.papeles()); await j.adios();
});

test('divisiones: agregar, mover, redimensionar, copiar y eliminar', async ({ browser }) => {
  const j = await nuevo(browser, '05-divisiones'), d = await j.agregar('división'); await j.izquierda(500); const e = await j.agregar('entrepaño'); await j.guardado(); const ancho = async () => lados((await j.lista()).find((f) => f.codigo === cod(e))!.terminado)[0]; const w0 = await ancho(); expect(w0, 'el entrepaño nuevo va al espacio más grande').toBe(1300 - 36 - 500 - 18);
  await test.step('mover', async () => { await j.abrir(); await j.escoger(d); await j.izquierda(600); await j.guardado(); expect(await ancho(), 'el entrepaño la sigue').toBe(w0 - 100); });
  await test.step('redimensionar: grueso, metida y corta', async () => { await j.abrir(); await j.escoger(d); await j.props.getByLabel('Espesor', { exact: true }).selectOption('25'); await j.escribir(j.casilla('Metido desde el frente'), 50); await j.guardado(); expect(await ancho(), 'más gruesa, menos espacio').toBe(w0 - 107); const z = lados((await j.lista()).find((f) => f.codigo === cod(d))!.terminado); expect(z[1], '50 menos de fondo').toBe(426 - 50); });
  await test.step('copiar', async () => { await j.abrir(); await j.escoger(d); await j.boton('Copiar', j.props).click(); await expect(j.componentes('División')).toHaveCount(2); await j.deshacer(); await expect(j.componentes('División')).toHaveCount(1); });
  await test.step('eliminar con dependientes: avisa, y se puede estirar o llevárselos', async () => {
    await j.escoger(d); await j.boton('Eliminar componente', j.props).click(); await expect(j.ventana).toContainText(`«${nom(e)}»`); await j.foto('01-tiene-dependientes'); await j.boton('Cancelar', j.ventana).click(); await expect(j.componentes('División')).toHaveCount(1);
    await j.boton('Eliminar componente', j.props).click(); await j.boton('Que lleguen al tablero siguiente', j.ventana).click(); await j.guardado(); expect(sueltos(await mueble(j))).toEqual([]); expect(await ancho(), 'ahora va de costado a costado').toBe(1264); await j.abrir(); await j.deshacer();
    await j.escoger(d); await j.boton('Eliminar componente', j.props).click(); await j.boton('Eliminarlos también', j.ventana).click(); await j.guardado(); const m = await mueble(j); expect([de(m, 'division').length, de(m, 'entrepano').length, sueltos(m)]).toEqual([0, 0, []]);
  });
  expect(await (async () => { await j.abrir(); return j.errores(); })()).toBe(''); await j.adios();
});

test('dos puertas con cuatro bisagras y tres cajones con sus piezas y tres pares de rieles', async ({ browser }) => {
  const j = await nuevo(browser, '05-frentes', { ancho: 1300, alto: 900, fondo: 450 }); await j.agregar('división'); await j.izquierda(700); const p = await j.agregar('puertas'); await expect(j.props.getByRole('group', { name: '¿Cuántas puertas?' }).getByRole('button', { name: 'Dos' })).toHaveAttribute('aria-pressed', 'true'); let csv = await j.csv('corte-puertas.csv'); expect(cuantos(csv, /^Bisagra/), 'cuatro bisagras').toBe(4); expect(cuantos(csv, /^Manija/)).toBe(2); expect(cuantos(csv, /^Riel/)).toBe(0);
  await j.abrir(); const c = await j.agregar('cajones'); await j.foto('01-frentes'); expect(await j.errores()).toBe(''); const l = await j.lista(), hay = (r: RegExp, k: string) => l.filter((f) => r.test(f.pieza) && f.codigo.startsWith(cod(k))).length;
  expect(hay(/^Puerta/, p), 'dos puertas').toBe(2); expect([/^Frente/, /^Cajón: costado/, /^Cajón: frente interior/, /^Cajón: espaldar/, /^Cajón: fondo/].map((r) => hay(r, c)), 'tres frentes, seis costados, tres frentes interiores, tres espaldares y tres fondos').toEqual([3, 6, 3, 3, 3]);
  const d = await j.papeles(); csv = d.csv; expect([cuantos(csv, /^Bisagra/), cuantos(csv, /^Riel/), cuantos(csv, /^Manija/)], 'bisagras, pares de rieles y manijas').toEqual([4, 3, 5]); expect(d.pdf).toMatch(/Riel para cajón de 350 mm/); coinciden(l, d);
  await test.step('quitar un cajón quita su riel', async () => { await j.abrir(); await j.escoger(c); await j.props.getByRole('group', { name: '¿Cuántos cajones?' }).getByRole('button').first().click(); await j.guardado(); const q = await j.csv('corte-dos-cajones.csv'); expect([cuantos(q, /^Riel/), cuantos(q, /^Manija/)]).toEqual([2, 4]); });
  await j.adios();
});

test('deshacer y rehacer, paso por paso', async ({ browser }) => {
  const j = await nuevo(browser, '05-deshacer'), estados: Mueble[] = [await mueble(j)], paso = async (f: () => Promise<unknown>) => { await j.abrir(); await f(); await j.guardado(); estados.push(await mueble(j)); }; let e = '';
  await paso(async () => { e = await j.agregar('entrepaño'); }); await paso(async () => { await j.escoger(e); await j.altura(620); }); await paso(async () => { await j.escoger(e); await j.boton('Agregar corte en diagonal', j.props).click(); }); await paso(() => j.agregar('división')); await paso(() => j.medir({ ancho: 1450 }));
  for (let i = estados.length - 2; i >= 0; i--) { await j.abrir(); await j.deshacer(); expect(await mueble(j), `atrás hasta el paso ${i}`).toEqual(estados[i]); } for (let i = 1; i < estados.length; i++) { await j.abrir(); await j.rehacer(); expect(await mueble(j), `adelante hasta el paso ${i}`).toEqual(estados[i]); }
  await j.recargar(); expect(await mueble(j)).toEqual(estados.at(-1)); await j.adios();
});

test('duplicar un mueble no comparte componentes', async ({ browser }) => {
  const j = await nuevo(browser, '05-duplicar', { ancho: 950, alto: 1300, fondo: 420 }); await j.agregar('división'); await j.agregar('entrepaño'); await j.boton('Agregar recorte rectangular', j.props).click(); await j.escoger('Costado derecho'); await j.diagonal({ uno: 100, otro: 100 }); await j.boton('Duplicar', j.panel).click(); await expect(j.muebles).toHaveCount(2); const [a, b] = (await j.exportar('dos-muebles.json')).proyecto.modulos;
  expect(ids(b).filter((k) => ids(a).includes(k)), 'ningún identificador en común').toEqual([]); expect(new Set(ids(b)).size).toBe(ids(b).length); expect(sueltos(b)).toEqual([]); const l = await j.lista(), de1 = (k: string) => l.filter((f) => f.codigo.startsWith(k)).map((f) => ({ ...f, codigo: f.codigo.slice(3), pieza: f.pieza.replaceAll(k, '') })); expect(de1('M2-'), 'las mismas piezas').toEqual(de1('M1-')); coinciden(l, await j.papeles());
  await j.abrir(1); await j.escoger('Costado derecho'); await j.boton('Quitar diagonal', j.props).click(); await j.medir({ ancho: 1000 }); const [a2, b2] = (await j.exportar()).proyecto.modulos; expect(a2, 'el original queda igual').toEqual(a); expect([b2.ancho, de(b2, 'costadoDer')[0].operaciones.length]).toEqual([1000, 0]); await j.adios();
});

test('«Mi biblioteca»: guardar, usar en otro proyecto y cambiar la copia sin tocar el original', async ({ browser }) => {
  const j = await nuevo(browser, '05-biblioteca', { ancho: 1000, alto: 1000, fondo: 400 }); await j.agregar('entrepaño'); await j.diagonal({ uno: 100, otro: 100 }); const original = await mueble(j), l = await j.lista(); await j.abrir(); await j.boton('Guardar en mi biblioteca', j.panel).click(); await j.escribir(j.ventana.getByLabel('Nombre', { exact: true }), 'Modelo propio'); await j.boton('Guardar', j.ventana).click(); await expect(j.p.getByText('quedó en su biblioteca').first()).toBeVisible();
  const poner = async () => { await j.p.getByLabel('Buscar mueble').fill('Modelo propio'); await j.p.locator('.biblioteca').getByRole('button', { name: /Modelo propio/ }).first().click(); await j.guardado(); };
  await j.proyecto('Otro cliente'); await poner(); await j.foto('01-en-otro-proyecto'); const copia = await mueble(j); expect(ids(copia).filter((k) => ids(original).includes(k)), 'sin identificadores en común').toEqual([]); expect((await j.lista()).map((f) => f.terminado)).toEqual(l.map((f) => f.terminado));
  await j.abrir(); await j.escoger('Entrepaño'); await j.puntos(77, 88); await j.medir({ ancho: 1200 }); expect(de(await mueble(j), 'entrepano')[0].operaciones[0]).toMatchObject({ a: 77, b: 88 });
  await j.abrir(); await poner(); const otra = await mueble(j, 1); expect([otra.ancho, de(otra, 'entrepano')[0].operaciones[0]], 'el modelo guardado no cambió').toEqual([1000, expect.objectContaining({ a: 100, b: 100 })]);
  await j.inicio(); await j.p.locator('.proyectos a', { hasText: '05-biblioteca' }).click(); await j.p.waitForSelector('.pasos-nav'); expect(await mueble(j), 'ni el mueble original').toEqual(original); await j.adios();
});

test.describe('lo que no puede ser se dice con el nombre del componente y bloquea el plan', () => {
  const bloqueado = async (j: Juan, dice: RegExp) => { await j.guardado(); expect(await j.errores()).toMatch(dice); expect((await j.plan()).estado).toBe('bloqueado'); expect((await j.intentaAprobar()).puede).toBe(false); await j.abrir(); };
  test('choques entre tableros', async ({ browser }) => { const j = await nuevo(browser, '05-choques'), a = await j.agregar('entrepaño'); await j.altura(400); await j.boton('Copiar', j.props).click(); await expect(j.componentes('Entrepaño')).toHaveCount(2); const b = (await j.nombres()).find((x) => /Entrepaño/.test(x) && x !== a)!; await j.escoger(b); await j.altura(405); await bloqueado(j, new RegExp(`«${nom(a)}».*«${nom(b)}».*mismo sitio`)); await j.foto('01-choque'); await j.escoger(b); await j.altura(900); await j.guardado(); expect(await j.errores()).toBe(''); expect((await j.plan()).estado).toBe('bien'); await j.adios(); });
  test('componentes fuera del mueble', async ({ browser }) => { const j = await nuevo(browser, '05-fuera'), e = await j.agregar('entrepaño'); for (const v of [5000, -40]) { await j.escoger(e); await j.altura(v); await bloqueado(j, new RegExp(`«${nom(e)}»`)); } await j.escoger(e); await j.altura(400); const d = await j.agregar('división'); await j.izquierda(2000); await bloqueado(j, new RegExp(`«${nom(d)}»`)); await j.foto('01-fuera'); await j.adios(); });
  test('apoyos en círculo', async ({ browser }) => { const j = await nuevo(browser, '05-circulo'), e = await j.agregar('entrepaño'); await j.altura(800); const d = await j.agregar('división'), lista = (t: string) => j.props.locator('.campo', { hasText: t }).locator('select').first(), pon = async (t: string, q: string) => { const s = lista(t); await s.selectOption({ label: (await s.locator('option', { hasText: q }).first().innerText()).trim() }); await j.guardado(); };
    await j.escoger(d); await pon('Abajo se apoya en', e); await pon('Arriba llega a', 'Tapa'); await j.escoger(e); await pon('Hasta el tablero', d); await bloqueado(j, /Los apoyos van en círculo/); await j.foto('01-circulo'); expect(await j.errores()).toContain(`«${nom(e)}»`); await j.escoger(e); await j.foto('02-salida'); await pon('Hasta el tablero', 'Costado derecho'); expect(await j.errores(), 'roto el círculo, queda la regla de que nada se une a un entrepaño móvil').toMatch(/es móvil\. Póngalo fijo/); expect(await j.errores()).not.toMatch(/círculo/); await j.opcion('Cómo va', 'Fijo'); await j.guardado(); expect(await j.errores()).toBe(''); expect((await j.plan()).estado).toBe('bien'); await j.adios(); });
  test('una referencia a un tablero que no existe', async ({ browser }) => {
    // por la pantalla no se puede llegar aquí: se imita un archivo escrito a mano, y entra por «Importar proyecto»
    const j = await nuevo(browser, '05-referencia'), e = await j.agregar('entrepaño'), { archivo } = await j.exportar(), x = JSON.parse(readFileSync(archivo, 'utf8')); x.modulos[0].aMedida.componentes.find((c: { clase: string }) => c.clase === 'entrepano').lados.a = 'no-existe'; const f = path.join(j.carpeta, 'referencia-rota.json'); writeFileSync(f, JSON.stringify(x));
    await j.importar(f); await j.muebles.first().click(); await bloqueado(j, new RegExp(`«${nom(e)}»`)); await j.foto('01-referencia-rota'); await j.adios();
  });
});
