// ¿El botón Atrás pierde lo escrito en un equipo lento, o la prueba mira antes de tiempo?
//   node herramientas/diagnostico-atras.cjs        (dentro del contenedor)
// «confianza: guardado» escribe, va atrás y mira a los 500 ms. Aquí se hace lo mismo con el procesador frenado 1, 6, 12 y 20 veces, y se anota
// qué hay a los 500 ms, cuándo queda guardado y si sigue ahí al recargar. No forma parte de las 116.
const { chromium } = require('@playwright/test'), path = require('node:path'), { existsSync } = require('node:fs'), C = 'mueblefacil2.proyecto.';
const html = [path.join(__dirname, '../aplicacion/mueble-facil-5.4.1.html'), path.join(__dirname, '../../app-nueva/listo/mueble-facil.html')].find(existsSync);
(async () => {
  let pierde = 0; const lee = (p) => p.evaluate((c) => JSON.parse(localStorage.getItem(c + location.hash.split('/')[1])).propuesta.presentacion, C);
  for (const freno of [1, 6, 12, 20]) for (let vez = 1; vez <= 3; vez++) {
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage({ viewport: { width: 1366, height: 768 } }); await p.goto(`file://${html}`); await p.getByRole('button', { name: 'Crear proyecto' }).first().click(); await p.getByRole('dialog').getByLabel('Nombre del proyecto').fill('Atrás'); await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno'); await p.locator('.pasos-nav').getByText('Entregar').click(); await p.getByLabel('Presentación').waitFor(); await p.waitForTimeout(500);
    const s = await p.context().newCDPSession(p); await s.send('Emulation.setCPUThrottlingRate', { rate: freno }); await p.getByLabel('Presentación').fill('Hola'); await p.goBack(); const t = Date.now(); await p.waitForTimeout(500); const a500 = await lee(p); let queda = null; for (; Date.now() - t < 20_000;) { if (await lee(p) === 'Hola') { queda = Date.now() - t; break; } await p.waitForTimeout(50); }
    await s.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await p.reload(); await p.waitForSelector('.pasos-nav'); const sigue = await lee(p) === 'Hola'; if (!sigue) pierde++; console.log(`freno ${freno}×, vez ${vez}: a los 500 ms «${a500}»; guardado ${queda === null ? 'NUNCA' : `a los ${queda} ms o antes`}; al recargar ${sigue ? 'está' : 'SE PERDIÓ'}`); await b.close();
  }
  console.log(pierde ? `\nSe perdió ${pierde} veces: es un defecto de la aplicación.` : '\nNunca se perdió.'); process.exit(pierde ? 1 : 0);
})();
