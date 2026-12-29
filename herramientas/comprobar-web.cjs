// La versión para publicar en una página: abre con conexión y sin ella, y se actualiza. Aparte de las 117 (que ya traen «confianza: sinInternet»).
//   npm run web            arma fuente/dist-web con el HTML que se entrega y la abre en un servidor local
// Sale con 0 si todo pasó y 1 si algo falló. Lo «observado» no es criterio: se escribe lo que haya.
const { chromium } = require('playwright'), { execFileSync } = require('node:child_process'), { copyFileSync, mkdirSync, readFileSync, writeFileSync } = require('node:fs'), http = require('node:http'), path = require('node:path'), { createHash } = require('node:crypto');
(async () => {
  const { HTML, FUENTE, RESULTADOS } = await import('../rutas.mjs'), { FIJO } = await import('../entorno/fijo.mjs'), l = [], ver = (que, bien, hay = '') => { l.push({ que, bien: !!bien, hay: String(hay) }); console.log(`${bien ? '✓' : '✗'} ${que}${hay === '' ? '' : `: ${hay}`}`); }, anota = (que, hay) => { l.push({ que, hay: String(hay), observado: true }); console.log(`· ${que}: ${hay}`); };
  mkdirSync(path.join(FUENTE, 'dist'), { recursive: true }); copyFileSync(HTML, path.join(FUENTE, 'dist/index.html')); execFileSync(process.execPath, [path.join(FUENTE, 'herramientas/web.mjs')], { stdio: 'inherit' });
  const web = path.join(FUENTE, 'dist-web'), sha = (b) => createHash('sha256').update(b).digest('hex'), nuevo = Object.fromEntries(['index.html', 'sw.js', 'manifest.webmanifest', 'icono-192.png', 'icono-512.png'].map((f) => [f, readFileSync(path.join(web, f))]));
  ver('La página trae el HTML que se entrega', sha(nuevo['index.html']) === FIJO.sha256);
  // la publicación anterior, como la hacía la 5.4.0: primero lo guardado y después la red
  const marca = (b, v) => Buffer.from(b.toString().replace('<head>', `<head><meta name="publicada" content="${v}">`)), swViejo = Buffer.from(nuevo['sw.js'].toString().replace(/mueble-facil-[0-9a-f]{12}/, 'mueble-facil-anterior').replace(/  if \(e\.request\.mode === 'navigate'\) \{[\s\S]*?\n  \}\n  e\.respondWith\(caches\.match\(e\.request,/, "  e.respondWith(caches.match(e.request.mode === 'navigate' ? './' : e.request,"));
  if (swViejo.includes('fetch(e.request).then')) throw new Error('no se pudo armar el sw anterior');
  const tipos = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' }; let sirve = { ...nuevo }, estado = 200, viva = true;
  const s = http.createServer((q, r) => { if (!viva) return q.socket.destroy(); const f = q.url.split('?')[0] === '/' ? 'index.html' : q.url.slice(1).split('?')[0]; if (estado !== 200) { r.writeHead(estado, { 'content-type': 'text/html' }); return r.end('<h1>El servidor falló</h1>'); } if (!sirve[f]) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': tipos[f.split('.').pop()], 'cache-control': 'no-cache' }); r.end(sirve[f]); });
  await new Promise((ok) => s.listen(0, ok)); const url = `http://localhost:${s.address().port}/`, nav = await chromium.launch({ args: FIJO.argumentos });
  const abierta = (p) => p.getByText('Ejemplo: apartaestudio').waitFor({ timeout: 15000 }).then(() => true, () => false), cual = (p) => p.evaluate(() => document.querySelector('meta[name=publicada]')?.content ?? 'la de hoy').catch(() => 'nada');
  const lista = (p) => p.evaluate(async () => { await navigator.serviceWorker.ready; if (!navigator.serviceWorker.controller) await new Promise((ok) => navigator.serviceWorker.addEventListener('controllerchange', ok, { once: true })); });
  const red = async (c, hay) => { viva = hay; await c.setOffline(!hay); if (!hay) s.closeAllConnections(); };
  const ctx = async () => { const c = await nav.newContext(), p = await c.newPage(), errores = []; p.on('pageerror', (e) => errores.push(e.message)); return { c, p, errores }; };
  { // 1. abrir, cerrar y volver sin internet, guardando
    const { c, p, errores } = await ctx(); await p.goto(url); ver('Con conexión: abre', await abierta(p)); await lista(p);
    await red(c, false); await p.reload(); ver('Sin conexión: recarga', await abierta(p));
    await p.getByText('Ejemplo: apartaestudio').click(); await p.waitForSelector('.diseno'); await p.waitForFunction(() => document.querySelector('.guardado')?.textContent.startsWith('Guardado')); await p.close();
    const q = await c.newPage(); q.on('pageerror', (e) => errores.push(e.message)); await q.goto(url); ver('Sin conexión: se cierra, se vuelve a abrir y el proyecto sigue en «Mis proyectos»', await abierta(q) && /Mis proyectos\s+Ejemplo: apartaestudio[\s\S]*14 muebles/.test(await q.locator('body').innerText()));
    await red(c, true); await q.reload(); ver('Vuelve la conexión: abre', await abierta(q)); ver('Sin errores en la página', !errores.length, errores.join(' · ')); await c.close();
  }
  { // 2. se publica otra versión: con conexión sale de una vez, y queda para cuando no haya
    const { c, p } = await ctx(); sirve = { ...nuevo, 'index.html': marca(nuevo['index.html'], 'A') }; await p.goto(url); await abierta(p); await lista(p);
    sirve = { ...nuevo, 'index.html': marca(nuevo['index.html'], 'B') }; await p.reload(); await abierta(p); ver('Se publica otra versión: sale en la primera recarga', await cual(p) === 'B', await cual(p));
    await p.waitForTimeout(500); await red(c, false); await p.reload(); await abierta(p); ver('Y sin conexión abre esa misma, no la vieja', await cual(p) === 'B', await cual(p)); await red(c, true); await c.close();
  }
  { // 3. quien ya tenía instalada la 5.4.0
    const { c, p } = await ctx(); sirve = { ...nuevo, 'index.html': marca(nuevo['index.html'], 'la 5.4.0'), 'sw.js': swViejo }; await p.goto(url); await abierta(p); await lista(p);
    sirve = { ...nuevo }; let n = 0; do { await p.reload(); await abierta(p); n++; if (await cual(p) === 'la de hoy') break; await p.waitForTimeout(1500); } while (n < 4); ver('Quien tenía instalada la anterior pasa a esta', await cual(p) === 'la de hoy', `en la recarga ${n}`);
    await red(c, false); await p.reload(); ver('Y le abre sin conexión', await abierta(p) && await cual(p) === 'la de hoy'); await red(c, true); await c.close();
  }
  for (const [quien, sw] of [['sw de hoy', nuevo['sw.js']], ['sw de la 5.4.0', swViejo]]) { // 4. casos raros: se anota lo que pasa, con el de hoy y con el anterior
    const { c, p } = await ctx(); sirve = { ...nuevo, 'sw.js': sw }; await p.goto(url); await abierta(p); await lista(p); estado = 503; await p.reload(); await p.waitForTimeout(1500); anota(`${quien}: con conexión pero el servidor falla (503)`, await p.getByText('Ejemplo: apartaestudio').isVisible() ? 'abre la guardada' : 'muestra el error del servidor, no la guardada'); estado = 200;
    await p.goto(`${url}icono-192.png`); await p.waitForTimeout(500); await red(c, false); await p.goto(url).catch(() => {}); anota(`${quien}: se abre un ícono en la barra de direcciones y después la aplicación sin conexión`, await abierta(p) ? 'abre la aplicación' : 'NO abre la aplicación: quedó guardado el ícono en su lugar');
    await red(c, true); await p.goto(url); anota(`${quien}: y al volver la conexión`, await abierta(p) ? 'abre la aplicación' : 'sigue mal'); await c.close();
  }
  await nav.close(); s.closeAllConnections(); s.close(); const mal = l.filter((q) => !q.observado && !q.bien).length, ok = l.filter((q) => q.bien).length; mkdirSync(RESULTADOS, { recursive: true });
  writeFileSync(path.join(RESULTADOS, 'WEB.md'), `# Apertura web\n\n**${ok} bien, ${mal} mal.** ${new Date().toISOString()} · HTML \`${sha(nuevo['index.html'])}\`\n\n| | Comprobación | Lo que hay |\n|---|---|---|\n${l.map((q) => `| ${q.observado ? 'observado' : q.bien ? '✓' : '✗'} | ${q.que} | ${q.hay} |`).join('\n')}\n`);
  console.log(`\n${ok} bien, ${mal} mal`); process.exit(mal ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
