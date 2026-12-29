// Las mismas capacidades en otros ambientes, por la pantalla: un lavamanos de
// baño y un mueble con un trabajo que la aplicación no hace.
//   SALIDA=carpeta node pruebas/general.cjs      (necesita dist/ y pdftotext)
const { chromium } = require('playwright');
const { mkdirSync, readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { guardado, irAPaso, escribir, revisar, anclar } = require('./contestar.cjs');
const SALIDA = path.resolve(process.env.SALIDA ?? path.join(__dirname, 'salida-general')); mkdirSync(SALIDA, { recursive: true });
let bien = 0, mal = 0; const ver = (si, que) => { si ? bien++ : mal++; console.log(si ? '  ✓' : '  ✗', que); };
(async () => {
  const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await (await nav.newContext({ viewport: { width: 1366, height: 820 }, acceptDownloads: true, offline: true })).newPage(); p.setDefaultTimeout(20000);
  const errores = []; p.on('pageerror', (e) => errores.push(e.message));
  const boton = (n) => p.getByRole('button', { name: n, exact: true }), panel = p.locator('.panel');
  const bajar = async (n, f) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), boton(n).click()]); const r = path.join(SALIDA, f); await d.saveAs(r); return r; };
  const texto = (f) => execFileSync('pdftotext', ['-layout', f, '-']).toString().replace(/\s+/g, ' ');
  await p.goto('file://' + path.resolve(__dirname, process.env.ARCHIVO ?? '../dist/index.html'));
  await boton('Crear proyecto').first().click(); const d = p.getByRole('dialog'); await d.getByLabel('Nombre del proyecto').fill('Baño y estudio'); await d.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
  for (const n of ['Doble lavamanos', 'Librero abierto']) {
    await p.getByLabel('Buscar mueble').fill(n); const l = p.locator('.biblioteca').getByRole('button', { name: n, exact: true });
    if (await l.count()) await l.click(); else { await p.getByLabel('Buscar mueble').fill('BI0'); await p.locator('.biblioteca .familia, .biblioteca button[title]').first().click(); }
    await panel.waitFor(); await p.waitForTimeout(200);
  }
  console.log('Lavamanos'); await irAPaso(p, 'Entregar'); const r = p.locator('.revision');
  ver(/Lavamanos y desagüe/.test(await r.innerText()) && /Grifería del lavamanos/.test(await r.innerText()), 'pregunta quién pone el lavamanos y la grifería');
  ver(await r.getByRole('group', { name: 'Zona húmeda de M1' }).count() === 1, 'y pide definir la zona húmeda');
  await revisar(p); if (await r.locator('[data-parte=anclajes], [data-parte=anclaje]').count()) await anclar(p); await guardado(p);
  const t = texto(await bajar('PDF para el taller', 'lavamanos-taller.pdf')); ver(/Zona húmeda de M1/.test(t) && /RH/.test(t) && /Sellado de recortes/.test(t) && /Protector de aluminio/.test(t), 'la carpeta trae RH, sellado y protector del lavamanos');
  console.log('Trabajo que la aplicación no hace'); await irAPaso(p, 'Diseño'); await p.locator('.muebles button').last().click();
  await panel.locator('summary', { hasText: 'Algo que la aplicación no hace' }).click(); await escribir(panel.getByLabel('Qué lleva'), 'Costado con recorte por la viga'); await guardado(p); await panel.getByLabel('Qué lleva').scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(SALIDA, 'especial.png') });
  await irAPaso(p, 'Entregar'); ver(await p.locator('.aviso.error').filter({ hasText: 'recorte por la viga' }).isVisible(), '«Entregar» lo dice en rojo'); await p.screenshot({ path: path.join(SALIDA, 'entregar.png') });
  ver(!(await boton('Descargar propuesta').count()), 'no hay propuesta definitiva');
  await boton('Aprobar para el taller').click(); ver(await p.getByRole('dialog').getByText('recorte por la viga').isVisible() && !(await p.getByRole('dialog').getByRole('button', { name: 'Aprobar' }).count()), 'ni botón para aprobar'); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
  const u = texto(await bajar('PDF para el taller', 'especial-taller.pdf')); ver(/BORRADOR · NO CORTAR/.test(u) && /recorte por la viga/.test(u), 'la carpeta sale en borrador y dice por qué');
  ver(/^\uFEFF?"?BORRADOR · NO CORTAR/.test(readFileSync(await bajar('Descargar CSV (Excel)', 'especial.csv'), 'utf8')), 'el CSV también');
  ver(!errores.length, `sin errores: ${errores.join()}`); await nav.close(); console.log(`\n${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})().catch((e) => { console.log('✗ se detuvo:', e.message.slice(0, 700)); process.exit(1); });
