// Aprobar pide, uno por uno, lo que la aplicación no sabe; lo contestado sale en la carpeta. Uso: node pruebas/confirmar.cjs
const { chromium } = require('playwright'); const fs = require('fs'), os = require('os'), path = require('path'); const { execFileSync } = require('child_process');
const { contestarTodo, guardado } = require('./contestar.cjs');
const SALIDA = process.env.SALIDA || fs.mkdtempSync(path.join(os.tmpdir(), 'confirmar-')); fs.mkdirSync(SALIDA, { recursive: true });
let bien = 0, mal = 0; const ver = (ok, q) => { ok ? bien++ : mal++; console.log(ok ? '  ✓' : '  ✗', q); };
(async () => {
  const b = await chromium.launch();
  for (const [cual, viewport] of [['computador', { width: 1280, height: 800 }], ['celular', { width: 390, height: 844 }]]) {
    console.log(cual); const p = await (await b.newContext({ viewport, deviceScaleFactor: 2, acceptDownloads: true })).newPage(); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.setDefaultTimeout(15000);
    await p.goto('file://' + path.join(__dirname, '../listo/mueble-facil.html')); await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(__dirname, 'datos/confirmar.json')); await p.waitForSelector('.diseno');
    await contestarTodo(p); await p.getByRole('button', { name: 'Aprobar para el taller' }).click();
    const d = p.getByRole('dialog'), si = d.getByRole('button', { name: 'Aprobar', exact: true }), pata = d.getByLabel('Alto de las patas');
    ver(await d.getByText(/Gola: caje el borde.*\(M2\)/).isVisible() && await pata.isVisible(), 'sale la gola con su mueble y se pide el alto de las patas');
    for (const q of await d.locator('input[type=checkbox]').all()) await q.check();
    ver(await si.isDisabled(), 'con todo marcado pero sin el alto de las patas no deja aprobar');
    await pata.fill('   '); ver(await si.isDisabled(), 'un espacio en blanco no vale'); await pata.fill('120 mm');
    const gola = d.getByLabel(/Gola: caje/); await gola.uncheck(); ver(await si.isDisabled(), 'si se desmarca la gola tampoco'); await gola.check();
    await p.screenshot({ path: path.join(SALIDA, `aprobar-${cual}.png`) });
    ver(await d.evaluate((x) => x.scrollWidth <= x.clientWidth + 1), 'la ventana no se sale de lado');
    await si.click(); await guardado(p);
    const [baja] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'PDF para el taller' }).click()]), f = path.join(SALIDA, `taller-${cual}.pdf`); await baja.saveAs(f);
    const t = execFileSync('pdftotext', ['-layout', f, '-']).toString().replace(/\s+/g, ' ');
    ver(!/BORRADOR/.test(t) && (t.match(/Alto de las patas: 120 mm/g) || []).length === 2, 'la carpeta sale aprobada y dice «120 mm» al principio y en el mueble');
    await p.reload(); await p.waitForTimeout(500); const g = await p.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mueblefacil2.proyecto.')).map((k) => JSON.parse(localStorage.getItem(k)).aprobado).find(Boolean)); ver(Object.values(g?.respuestas ?? {}).includes('120 mm'), 'al recargar sigue guardado'); ver(!errores.length, `sin errores ${errores}`);
    await p.context().close();
  }
  await b.close(); console.log(`${bien} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})();
