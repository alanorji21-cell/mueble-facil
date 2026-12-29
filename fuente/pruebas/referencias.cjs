// Cambiar en el taller la referencia de un herraje y traerla a un proyecto aprobado lo devuelve a borrador. Uso: node pruebas/referencias.cjs
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'); const { execFileSync } = require('child_process');
const { contestarTodo, guardado } = require('./contestar.cjs');
const SALIDA = process.env.SALIDA || fs.mkdtempSync(path.join(os.tmpdir(), 'referencias-')); fs.mkdirSync(SALIDA, { recursive: true });
let bien = 0, mal = 0; const ver = (ok, q) => { ok ? bien++ : mal++; console.log(ok ? '  ✓' : '  ✗', q); };
(async () => {
  const b = await chromium.launch();
  for (const [cual, viewport] of [['computador', { width: 1280, height: 800 }], ['celular', { width: 390, height: 844 }]]) {
    console.log(cual); const p = await (await b.newContext({ viewport, deviceScaleFactor: 2, acceptDownloads: true })).newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.setDefaultTimeout(15000);
    const hoja = 'file://' + path.join(__dirname, '../listo/mueble-facil.html'), ir = async (h) => { await p.evaluate((x) => { location.hash = x; }, h); await p.waitForTimeout(250); };
    const taller = async (v) => { await ir('#/configuracion'); await p.getByLabel('Bisagras', { exact: true }).fill(v); await p.getByLabel('Bisagras', { exact: true }).press('Tab'); await p.waitForTimeout(200); };
    const traer = async () => { await ir(`#/${id}/cotizacion`); await p.getByRole('button', { name: 'Usar la configuración de mi taller' }).click(); await guardado(p); };
    const aprobar = async () => { await ir(`#/${id}/entrega`); await p.getByRole('button', { name: 'Aprobar para el taller' }).click(); const d = p.getByRole('dialog'); for (const q of await d.locator('input[type=checkbox]').all()) await q.check(); for (const q of await d.locator('.pregunta input').all()) await q.fill('120 mm'); await d.getByRole('button', { name: 'Aprobar', exact: true }).click(); await guardado(p); };
    const pdf = async (f) => { const [baja] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'PDF para el taller' }).click()]); const r = path.join(SALIDA, `${f}-${cual}.pdf`); await baja.saveAs(r); return execFileSync('pdftotext', ['-layout', r, '-']).toString().replace(/\s+/g, ' '); };
    await p.goto(hoja); await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(__dirname, 'datos/confirmar.json')); await p.waitForSelector('.diseno'); const id = await p.evaluate(() => location.hash.split('/')[1]);
    await contestarTodo(p); await taller('Marca A, ref. 1'); await traer(); await aprobar();
    ver(await p.getByText('Aprobado para el taller el').isVisible(), 'queda aprobado'); const a = await pdf('antes');
    await traer(); await ir(`#/${id}/entrega`); ver(await p.getByText('Aprobado para el taller el').isVisible(), 'traer la misma referencia no la tumba');
    await taller('Marca B, ref. 2'); await ir(`#/${id}/entrega`); ver(await p.getByText('Aprobado para el taller el').isVisible(), 'cambiarla solo en el taller no toca este proyecto');
    await traer(); ver(await p.getByText(/Este proyecto estaba aprobado: hay que aprobarlo otra vez/).isVisible(), 'al traerla avisa que hay que aprobar otra vez'); await p.screenshot({ path: path.join(SALIDA, `aviso-${cual}.png`) });
    await ir(`#/${id}/entrega`); const av = p.getByText('La marca o referencia de un herraje cambió después de aprobar'); ver(await av.isVisible(), '«Entregar» dice qué cambió'); await av.scrollIntoViewIfNeeded(); await p.screenshot({ path: path.join(SALIDA, `entregar-${cual}.png`) });
    const c = await pdf('despues'), nro = (t) => /Identificación del diseño: ([\w-]+)/.exec(t)?.[1];
    ver(/BORRADOR · NO CORTAR/.test(c) && /la marca o referencia de un herraje cambió después de aprobarlo/.test(c) && /Marca B, ref. 2/.test(c), 'la carpeta sale en borrador, dice por qué y trae la nueva');
    ver(nro(a) && nro(c) && nro(a) !== nro(c), `la identificación cambia: ${nro(a)} → ${nro(c)}`);
    await aprobar(); ver(await p.getByText('Aprobado para el taller el').isVisible() && !/BORRADOR/.test(await pdf('otra-vez')), 'se puede aprobar otra vez'); ver(!errores.length, `sin errores ${errores}`);
    await p.context().close();
  }
  await b.close(); console.log(`${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})().catch((e) => { console.log("✗ se detuvo:", e.message.slice(0, 600)); process.exit(1); });
