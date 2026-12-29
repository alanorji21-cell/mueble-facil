// Que no se pierda nada: guardado, recuperación, propuesta, falta de 3D y trabajo sin internet.
//   node pruebas/confianza.cjs [partes…]        NAVEGADOR=/ruta/a/msedge para probar en Edge
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { contestarTodo } = require('./contestar.cjs');
const { isDeepStrictEqual } = require('node:util');

const PAGINA = 'file://' + path.resolve(__dirname, '../dist/index.html');
const SALIDA = path.resolve(__dirname, process.env.NAVEGADOR ? 'salida-otro' : 'salida-confianza');
mkdirSync(SALIDA, { recursive: true });
let bien = 0; const fallas = [];
const ver = (si, que) => { if (si) bien++; else { fallas.push(que); console.log('  ✗', que); } };
const igual = (a, b, que) => ver(isDeepStrictEqual(a, b), `${que}: salió ${JSON.stringify(a)?.slice(0, 300)}, se esperaba ${JSON.stringify(b)?.slice(0, 300)}`);
const SIN_3D = () => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...r) { return /webgl/i.test(t) ? null : g.call(this, t, ...r); }; };
const LANZAR = { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'], ...(process.env.NAVEGADOR ? { executablePath: process.env.NAVEGADOR } : {}) };
const CLAVE = 'mueblefacil2.proyecto.';

const guardados = (p) => p.evaluate((c) => Object.keys(localStorage).filter((k) => k.startsWith(c)).map((k) => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }), CLAVE);
const actual = (p) => p.evaluate((c) => JSON.parse(localStorage.getItem(c + location.hash.split('/')[1])), CLAVE);
const estado = (p) => p.locator('.guardado').innerText();
const guardado = (p) => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
const paso = async (p, n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); };
const ejemplo = async (p, a = PAGINA) => { await p.goto(a); await p.getByText('Ejemplo: apartaestudio').first().click(); await p.waitForSelector('.diseno'); };
const bajar = async (p, boton, nombre) => {
  const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), boton.click()]);
  const r = path.join(SALIDA, nombre); await d.saveAs(r); return { ruta: r, nombre: d.suggestedFilename() };
};
const textoPDF = (r) => execFileSync('pdftotext', ['-layout', r, '-']).toString();
const imagenesPDF = (r) => execFileSync('pdfimages', ['-list', r]).toString().split('\n').slice(2).filter(Boolean).length;

/** Un proyecto de cliente, tal como está en pruebas/datos. */
const real = async (p, n) => { await p.goto(PAGINA + '#/'); await p.getByLabel('Archivo del proyecto').setInputFiles(path.resolve(__dirname, `datos/${n}.json`)); await p.waitForSelector('.diseno'); await guardado(p); };
const partes = {
  // 1. lo escrito nunca se pierde y «Guardado» es verdad
  async guardado(nav) {
    const { p, errores } = await nav();
    await ejemplo(p);
    const titulo = p.getByLabel('Nombre del proyecto');
    await titulo.fill('Cocina de Juan'); // sin Enter ni tocar otro lado
    ver((await estado(p)) !== 'Guardado', 'recién escrito, la barra no dice «Guardado»');
    await guardado(p).catch(() => {});
    igual((await actual(p)).nombre, 'Cocina de Juan', 'cuando dice «Guardado», el nombre está en el equipo');
    await p.reload(); await p.waitForSelector('.diseno');
    igual(await titulo.inputValue(), 'Cocina de Juan', 'al recargar sigue el nombre nuevo');
    await titulo.fill('Cocina de Juan P'); await p.reload(); await p.waitForSelector('.diseno');
    igual(await titulo.inputValue(), 'Cocina de Juan P', 'recargando enseguida tampoco se pierde');
    // una medida a medio escribir
    await paso(p, 'Ambiente');
    const ancho = p.getByLabel('Ancho', { exact: true }).first();
    await ancho.fill('4500'); await p.waitForTimeout(500);
    ver((await estado(p)) !== 'Guardado', 'con una medida sin confirmar no dice «Guardado»');
    await p.reload(); await p.waitForSelector('.hoja');
    igual((await actual(p)).ambiente.ancho, 4500, 'la medida escrita queda al recargar');
    await ancho.fill('-3'); await p.reload(); await p.waitForSelector('.hoja');
    igual((await actual(p)).ambiente.ancho, 4500, 'una medida imposible no daña lo guardado');
    // texto largo y todos los datos del cliente
    const datos = { 'Nombre': 'Doña Ñusta', 'Teléfono': '300 123', 'Dirección': 'Calle 1 # 2-3' };
    for (const [k, v] of Object.entries(datos)) { await p.getByLabel(k, { exact: true }).last().fill(v); await p.reload(); await p.waitForSelector('.hoja'); }
    igual((await actual(p)).cliente, { nombre: 'Doña Ñusta', telefono: '300 123', direccion: 'Calle 1 # 2-3' }, 'cliente completo tras recargar en cada campo');
    // con el botón Atrás del navegador
    await paso(p, 'Entregar'); await p.getByLabel('Presentación').fill('Hola'); await p.goBack(); await p.waitForTimeout(500);
    igual((await actual(p)).propuesta.presentacion, 'Hola', 'el botón Atrás no pierde lo escrito');
    // escribir de corrido cuenta como un solo paso para deshacer
    await titulo.fill('Uno'); await p.waitForTimeout(900); await titulo.fill('Uno dos'); await p.waitForTimeout(900); await titulo.blur();
    await p.getByRole('button', { name: 'Deshacer' }).click(); await guardado(p);
    igual((await actual(p)).nombre, 'Cocina de Juan P', 'deshacer vuelve al nombre de antes de escribir');
    igual(errores, [], 'guardado: sin errores en la consola');
  },
  // 2. almacenamiento lleno
  async lleno(nav) {
    const { p } = await nav();
    await ejemplo(p); await guardado(p);
    await p.evaluate(() => { const s = Storage.prototype.setItem; Storage.prototype.setItem = function (k, v) { if (window.__lleno) throw new DOMException('lleno', 'QuotaExceededError'); return s.call(this, k, v); }; window.__lleno = true; });
    await p.getByLabel('Nombre del proyecto').fill('No cabe'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    igual(await estado(p), 'Sin guardar', 'si no cabe, lo dice');
    await p.getByRole('button', { name: 'Volver a mis proyectos' }).click();
    ver(await p.getByRole('dialog').waitFor({ timeout: 5000 }).then(() => true, () => false), 'no deja salir callado con algo sin guardar');
    const c = await bajar(p, p.getByRole('dialog').getByRole('button', { name: 'Descargar copia' }), 'rescate.json').catch(() => null);
    igual(c && JSON.parse(readFileSync(c.ruta, 'utf8')).nombre, 'No cabe', 'la copia de rescate trae lo que no se pudo guardar');
    await p.getByRole('dialog').getByRole('button', { name: 'Seguir en el proyecto' }).click();
    await p.evaluate(() => { window.__lleno = false; });
    await p.getByRole('button', { name: 'Intentar de nuevo' }).click(); await guardado(p);
    igual((await actual(p)).nombre, 'No cabe', 'al haber sitio, se guarda con «Intentar de nuevo»');
    // un guardado que el navegador dice que hizo, pero no hizo
    await p.evaluate(() => { Storage.prototype.setItem = () => {}; });
    await p.getByLabel('Nombre del proyecto').fill('Fantasma'); await p.keyboard.press('Enter'); await p.waitForTimeout(600);
    igual(await estado(p), 'Sin guardar', 'no se fía del navegador: comprueba leyendo');
  },
  // 3. datos dañados y versiones anteriores
  async dañados(nav) {
    const { p, errores } = await nav();
    await ejemplo(p); await guardado(p);
    const id = (await actual(p)).id;
    await p.getByLabel('Nombre del proyecto').fill('Antes del daño'); await p.keyboard.press('Enter'); await guardado(p);
    await p.getByRole('button', { name: 'Volver a mis proyectos' }).click(); await p.waitForSelector('.proyectos');
    await p.waitForTimeout(400);
    await p.evaluate(([c, i]) => localStorage.setItem(c + i, localStorage.getItem(c + i).slice(0, 900)), [CLAVE, id]);
    await p.reload();
    ver(await p.getByText('no se puede abrir').isVisible().catch(() => false), 'un proyecto dañado se ve en la lista, no desaparece');
    await p.getByRole('button', { name: 'Versiones anteriores' }).first().click();
    await p.getByRole('dialog').getByRole('button', { name: 'Recuperar' }).first().click();
    await p.waitForSelector('.diseno');
    igual([(await actual(p)).nombre, (await actual(p)).modulos.length], ['Antes del daño (recuperado)', 14], 'se recupera con su nombre y sus muebles');
    igual(errores, [], 'dañados: sin errores en la consola');
  },
  // 4. copia de todo y paso a otro equipo
  async copia(nav) {
    const { p } = await nav();
    await ejemplo(p);
    await p.getByLabel('Nombre del proyecto').fill('Para llevar'); await p.keyboard.press('Enter'); await guardado(p);
    await paso(p, 'Entregar'); await p.getByLabel('Nombre del taller o profesional').fill('Taller Pérez'); await p.keyboard.press('Enter'); await guardado(p);
    await p.goto(PAGINA + '#/parametros'); await p.getByLabel('Tablero del mueble').selectOption({ label: '15 mm' });
    await p.goto(PAGINA + '#/configuracion'); await p.getByLabel('Condiciones para las propuestas nuevas').fill('Mitad y mitad'); await p.keyboard.press('Tab'); await p.getByRole('button', { name: 'Esta es mi lámina' }).click();
    await p.goto(PAGINA + '#/'); await p.getByRole('button', { name: 'Abrir un ejemplo' }).click(); await p.waitForSelector('.diseno'); await guardado(p);
    await p.goto(PAGINA + '#/'); await p.waitForSelector('.proyectos');
    const todo = (q) => q.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^mueblefacil2\.(proyecto|parametros|taller|precios|configuracion|familias|acabados)/.test(k))));
    const antes = await todo(p);
    const c = await bajar(p, p.getByRole('button', { name: 'Guardar copia de todo' }), 'todo.json');
    const o = await nav(); await o.p.goto(PAGINA);
    await o.p.getByLabel('Archivo de la copia').setInputFiles(c.ruta);
    await o.p.getByRole('dialog').getByRole('button', { name: 'Traer la copia' }).click();
    await o.p.getByText('Para llevar').waitFor();
    const luego = await todo(o.p);
    for (const k of Object.keys(antes)) ver(isDeepStrictEqual(JSON.parse(luego[k] ?? '0'), JSON.parse(antes[k])), `la copia trae igual ${k.slice(13, 30)}`);
    // traerla dos veces no pisa lo que se cambió después
    await o.p.getByText('Para llevar').click(); await o.p.waitForSelector('.diseno'); await o.p.getByLabel('Nombre del proyecto').fill('Cambiado aquí'); await o.p.keyboard.press('Enter'); await guardado(o.p);
    await o.p.goto(PAGINA + '#/'); await o.p.getByLabel('Archivo de la copia').setInputFiles(c.ruta); await o.p.getByRole('dialog').getByRole('button', { name: 'Traer la copia' }).click(); await o.p.waitForTimeout(400);
    const n = (await guardados(o.p)).map((x) => x.nombre);
    ver(n.includes('Cambiado aquí') && n.some((x) => x.startsWith('Para llevar')), `traer la copia otra vez no borra lo nuevo: ${n}`);
    writeFileSync(path.join(SALIDA, 'malo.json'), '{"a":1}'); await o.p.goto(PAGINA + '#/'); await o.p.getByLabel('Archivo de la copia').setInputFiles(path.join(SALIDA, 'malo.json'));
    ver(await o.p.locator('.mensaje').getByText('no es una copia').waitFor({ timeout: 5000 }).then(() => true, () => false), 'un archivo cualquiera se rechaza con mensaje claro');
  },
  // 5. importar dice lo que cambió
  async importar(nav) {
    const { p } = await nav();
    await ejemplo(p); await guardado(p);
    const j = await actual(p);
    const traer = async (v, n) => { writeFileSync(path.join(SALIDA, n), typeof v === 'string' ? v : JSON.stringify(v)); await p.goto(PAGINA + '#/'); await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, n)); await p.waitForTimeout(400); };
    await traer({ ...j, modulos: j.modulos.map((m, i) => (i === 2 ? { ...m, materialFrente: 'no_existe' } : m)) }, 'sin-acabado.json');
    const dlg = p.getByRole('dialog');
    ver(await dlg.isVisible() && (await dlg.innerText()).includes(j.modulos[2].nombre), 'si el archivo trae un acabado que no hay, dice en qué mueble');
    await dlg.getByRole('button', { name: 'Entendido' }).click().catch(() => {});
    await traer(j, 'bueno.json'); await p.waitForSelector('.diseno');
    ver(!(await p.getByRole('dialog').isVisible()), 'un archivo sano entra sin preguntas');
    const { id, nombre, ...a } = j, { id: _, nombre: _n, ...b } = await actual(p); igual(b, a, 'y queda idéntico');
    for (const [v, n] of [['{', 'roto'], ['{"modulos":[]}', 'otro'], [JSON.stringify(j).slice(0, 5000), 'cortado']]) { const c = (await guardados(p)).length; await traer(v, 'x.json'); ver((await p.locator('.mensaje').innerText()).length > 20 && (await guardados(p)).length === c, `archivo ${n}: se rechaza con mensaje y no crea nada`); }
    await traer({ ...j, modulos: Array.from({ length: 230 }, (_, i) => ({ ...j.modulos[0], id: `x${i}`, codigo: `M${i + 1}` })) }, 'muchos.json'); await p.waitForTimeout(1500);
    ver((await guardados(p)).some((q) => q.modulos.length === 230) || (await p.locator('.mensaje').innerText()).length > 20, 'un proyecto grande entra entero o se rechaza, nunca recortado');
  },
  // 6. sin 3D
  async sin3D(nav) {
    const { p } = await nav({ antes: SIN_3D });
    await ejemplo(p);
    ver(await p.getByText('no puede mostrar el 3D').isVisible(), 'sin 3D lo explica');
    ver((await p.locator('.lienzo svg [data-cota]').count()) > 5, 'y muestra de una vez el dibujo con medidas');
    await paso(p, 'Entregar');
    const d = await bajar(p, p.getByRole('button', { name: /Descargar (propuesta|borrador)/ }), 'propuesta-sin3d.pdf').catch(() => null);
    const t = d ? textoPDF(d.ruta) : '';
    ver(!!d && /lleva planos en vez de imágenes en 3D/i.test(t), 'la propuesta sin 3D lo dice adentro');
    ver(!!d && imagenesPDF(d.ruta) >= 2, 'y lleva los dibujos');
    ver(/EJEMPLO · NO ES UNA OFERTA/.test(t), 'la del ejemplo dice que es un ejemplo');
    await p.getByRole('button', { name: 'Presentar' }).click(); await p.waitForTimeout(500);
    ver((await p.locator('.presentacion svg [data-cota], .presentacion svg').count()) > 0, 'presentar funciona con dibujos');
    // la de un cliente, contestada, sale definitiva con planos: no tener 3D no es una falta
    await real(p, 'KLA-F'); await contestarTodo(p); igual(await p.locator('.propuesta .aviso li').allInnerTexts(), [], 'sin 3D no falta nada');
    const f = await bajar(p, p.getByRole('button', { name: 'Descargar propuesta' }), 'propuesta-sin3d-definitiva.pdf'), tf = textoPDF(f.ruta);
    ver(!/BORRADOR/.test(tf) && !/BORRADOR/.test(f.nombre) && imagenesPDF(f.ruta) >= 3 && /Vista frontal|frente|Pared/i.test(tf), 'sin 3D sale una propuesta definitiva con planos');
  },
  // 7. la propuesta dice la verdad
  async propuesta(nav) {
    const { p } = await nav();
    // el ejemplo nunca da una definitiva
    await ejemplo(p); await paso(p, 'Entregar');
    igual(await p.getByRole('button', { name: 'Descargar propuesta' }).count(), 0, 'el ejemplo no ofrece una propuesta definitiva');
    ver(/EJEMPLO · NO ES UNA OFERTA/.test(textoPDF((await bajar(p, p.getByRole('button', { name: 'Descargar borrador' }), 'ejemplo.pdf')).ruta)), 'y su PDF lo dice');
    await real(p, 'CLN-F'); await paso(p, 'Entregar');
    igual(await p.getByRole('button', { name: 'Descargar propuesta' }).count(), 0, 'sin contestar lo de los equipos, tampoco la de un cliente');
    await contestarTodo(p);
    const a = await bajar(p, p.getByRole('button', { name: 'Descargar propuesta' }), 'propuesta.pdf');
    const ta = textoPDF(a.ruta); ver(!/BORRADOR/.test(ta) && /Valor/.test(ta) && imagenesPDF(a.ruta) >= 3, 'completa: con valor, imágenes y sin marca de borrador');
    await paso(p, 'Cotización'); const q = await actual(p);
    await p.evaluate(([c, j]) => { j.precios.laminas = {}; localStorage.setItem(c + j.id, JSON.stringify(j)); }, [CLAVE, q]); await p.reload(); await p.waitForSelector('.hoja');
    await paso(p, 'Entregar'); ver(await p.getByText('Le falta para estar completa').isVisible().catch(() => false), 'dice qué falta antes de bajarla');
    const b = await bajar(p, p.getByRole('button', { name: /Descargar (propuesta|borrador)/ }), 'borrador.pdf'); const tb = textoPDF(b.ruta);
    ver(/BORRADOR/.test(tb) && /borrador/i.test(b.nombre), 'sin precios sale marcada como borrador, por dentro y en el nombre');
  },
  // 8. documentos del taller
  async taller(nav) {
    const { p } = await nav();
    await real(p, 'CLN-F'); await paso(p, 'Entregar');
    const a = await bajar(p, p.getByRole('button', { name: 'PDF para el taller' }), 'taller-borrador.pdf');
    ver(/BORRADOR/.test(textoPDF(a.ruta)), 'sin aprobar, la carpeta del taller dice BORRADOR');
    await p.getByRole('button', { name: 'Aprobar para el taller' }).click(); ver(await p.getByRole('dialog').getByText('anclaje contra vuelco').isVisible() && !(await p.getByRole('dialog').getByRole('button', { name: 'Aprobar' }).count()), 'con el anclaje pendiente no hay cómo aprobar'); await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click();
    await contestarTodo(p); await p.getByRole('button', { name: 'Aprobar para el taller' }).click(); await p.getByRole('dialog').locator('input[type=checkbox]').evaluateAll((l) => l.forEach((x) => x.click())); await p.getByRole('dialog').getByRole('button', { name: 'Aprobar' }).click(); await guardado(p);
    const b = await bajar(p, p.getByRole('button', { name: 'PDF para el taller' }), 'taller.pdf');
    const t = textoPDF(b.ruta); ver(!/BORRADOR/.test(t) && /Aprobado/.test(t), 'aprobada, dice cuándo y no dice borrador');
    await paso(p, 'Diseño'); await p.locator('.muebles button').filter({ hasText: 'Gavetero' }).first().click(); await p.locator('.panel').getByLabel('Ancho', { exact: true }).fill('560'); await p.keyboard.press('Enter');
    await paso(p, 'Entregar'); ver(await p.getByText('cambió después de aprobar').isVisible().catch(() => false), 'si el diseño cambia, la aprobación se cae y lo dice');
  },
  // 9. un fallo de la aplicación no deja la pantalla en blanco
  async fallo(nav) {
    const { p, errores } = await nav();
    await ejemplo(p); await guardado(p);
    const j = await actual(p);
    await p.evaluate(() => { window.__romper = () => { Object.defineProperty(Intl.NumberFormat.prototype, 'format', { get() { throw new Error('prueba'); } }); }; });
    await p.evaluate(() => window.__romper()); await p.locator('.pasos-nav').getByText('Cotización').click(); await p.waitForTimeout(400);
    writeFileSync(path.join(SALIDA, 'fallo.txt'), await p.locator('body').innerText() + '\n' + errores.join('\n')); ver(await p.getByText('Algo falló').isVisible().catch(() => false), 'si algo se rompe, se explica');
    const c = await bajar(p, p.getByRole('button', { name: 'Descargar copia' }), 'fallo.json').catch(() => null);
    igual(c && JSON.parse(readFileSync(c.ruta, 'utf8')).id, j.id, 'y deja sacar la copia del proyecto');
  },
  // 11. todos los registros de la biblioteca: crear, cambiar, generar, guardar y volver
  ...Object.fromEntries([0, 1, 2].map((parte) => [`registros${parte + 1}`, async (nav) => {
    const { p, errores } = await nav();
    await p.goto(PAGINA); await p.getByRole('button', { name: 'Crear proyecto' }).click();
    const dlg = p.getByRole('dialog'); await dlg.getByLabel('Ancho').fill('8000'); await dlg.getByLabel('Fondo').fill('6000'); await dlg.getByLabel('Alto').fill('3200'); await dlg.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
    await p.locator('.herramientas').getByRole('button', { name: 'Mueble', exact: true }).click(); // el plano: lo más rápido de dibujar
    const g = p.locator('.grupo-titulo'), nombres = [];
    for (let k = 0; k < await g.count(); k++) { await g.nth(k).click(); nombres.push(...await p.locator('.biblioteca button span').allTextContents()); }
    igual(nombres.length, 130, 'registros a la vista');
    const id = p.url().split('/')[4] ?? '', busca = p.getByLabel('Buscar mueble'); void id;
    const mios = nombres.filter((_, k) => k % 3 === parte), esperado = [];
    for (const n of mios) {
      await busca.fill(n); await p.locator('.biblioteca').getByRole('button', { name: n, exact: true }).click(); await p.locator('.panel').waitFor();
      const c = {};
      for (const k of ['Ancho', 'Alto', 'Fondo']) {
        const e = p.locator('.panel').getByLabel(k, { exact: true }); if (!(await e.count()) || await e.isDisabled()) continue;
        const v = Number((await e.inputValue()).replace(',', '.'));
        // un poco más; si se pasa del límite, un poco menos
        for (const d of [10, -10]) { await e.fill(String(v + d)); await e.press('Enter'); if ((await e.inputValue()) === String(v + d)) { c[k.toLowerCase()] = v + d; break; } }
      }
      esperado.push([n, c]); ver(Object.keys(c).length > 0, `${n}: deja cambiar sus medidas`);
    }
    await guardado(p); const antes = await actual(p);
    esperado.forEach(([n, c], k) => { const m = antes.modulos[k]; ver(m.nombre.startsWith(n) && Object.entries(c).every(([q, v]) => m[q] === v), `${n}: se guardó con ${JSON.stringify(c)} y quedó ${m.ancho} × ${m.alto} × ${m.fondo}`); });
    await paso(p, 'Lista de corte'); await p.locator('.titulo-fila').getByRole('button', { name: 'Plan de corte', exact: true }).click(); ver(await p.locator('[data-plan="bien"]').isVisible(), 'el plan reproduce el despiece de todos');
    const texto = await p.locator('main').innerText(); ver(!/NaN|undefined|Infinity/.test(texto), 'ninguna cuenta sin sentido en el corte');
    await paso(p, 'Cotización'); ver(!/NaN|undefined|Infinity/.test(await p.locator('main').innerText()), 'ni en la cotización');
    await p.reload(); await p.waitForSelector('.hoja'); igual(await actual(p), antes, 'al recargar todo sigue igual');
    await p.goto(PAGINA + '#/'); await p.waitForSelector('.proyectos'); igual((await guardados(p)).find((q) => q.id === antes.id), antes, 'y al cerrar');
    igual(errores, [], 'registros: sin errores en la consola');
  }])),
  // 12. instalada en una tableta y sin internet
  async sinInternet(nav) {
    const web = path.resolve(__dirname, '../dist-web'), tipos = { html: 'text/html', js: 'text/javascript', webmanifest: 'application/manifest+json', png: 'image/png' };
    const s = require('node:http').createServer((q, r) => { const f = q.url === '/' ? 'index.html' : q.url.slice(1).split('?')[0]; try { r.writeHead(200, { 'content-type': tipos[f.split('.').pop()] }); r.end(readFileSync(path.join(web, f))); } catch { r.writeHead(404); r.end(); } });
    await new Promise((ok) => s.listen(0, ok)); const url = `http://localhost:${s.address().port}/`;
    const { p, c, errores } = await nav();
    const fuera = []; p.on('request', (q) => { if (/^https?:/.test(q.url()) && !q.url().startsWith(url)) fuera.push(q.url()); });
    await p.goto(url); await p.evaluate(() => navigator.serviceWorker.ready); await p.waitForTimeout(500);
    s.close(); s.closeAllConnections(); await c.setOffline(true); await p.reload();
    ver(await p.getByText('Ejemplo: apartaestudio').isVisible().catch(() => false), 'recarga sin internet');
    await p.getByText('Ejemplo: apartaestudio').click(); await p.waitForSelector('.diseno'); await p.getByLabel('Nombre del proyecto').fill('Sin señal'); await p.keyboard.press('Enter'); await guardado(p); await p.reload(); await p.waitForSelector('.diseno');
    igual((await actual(p)).nombre, 'Sin señal', 'guarda sin internet'); await paso(p, 'Entregar');
    ver(imagenesPDF((await bajar(p, p.getByRole('button', { name: /Descargar (propuesta|borrador)/ }), 'sin-internet.pdf')).ruta) >= 2, 'hace la propuesta con imágenes sin internet');
    igual(fuera, [], 'no pide nada a otras páginas'); igual(errores, [], 'sinInternet: sin errores en la consola');
  },
  // 13. el recorrido de Juan, sin ayuda: de cliente nuevo a documentos de taller, cerrando el navegador en medio
  async juan(nav) {
    const dir = require('node:fs').mkdtempSync(path.join(require('node:os').tmpdir(), 'juan-')), abrir = async () => { const c = await chromium.launchPersistentContext(dir, { ...LANZAR, viewport: { width: 1180, height: 820 }, hasTouch: true, acceptDownloads: true }); const p = c.pages()[0] ?? await c.newPage(); p.setDefaultTimeout(30000); return { c, p }; };
    const foto = (p, n) => p.screenshot({ path: path.join(SALIDA, `juan-${n}.png`) });
    let { c, p } = await abrir(); const errores = []; p.on('pageerror', (e) => errores.push(e.message));
    await p.goto(PAGINA); await foto(p, '1-inicio');
    await p.getByRole('button', { name: 'Crear proyecto' }).tap(); const d = p.getByRole('dialog');
    for (const [k, v] of Object.entries({ 'Nombre del proyecto': 'Cocina Marta', Cliente: 'Marta Ríos', 'Teléfono': '300 111 2222', Ancho: '3200', Fondo: '2800', Alto: '2450' })) await d.getByLabel(k).fill(v);
    await foto(p, '2-nuevo'); await d.getByRole('button', { name: 'Crear proyecto' }).tap(); await p.waitForSelector('.diseno');
    // cuarto: ventana, columna y servicios
    await paso(p, 'Ambiente'); await p.getByRole('button', { name: 'Agregar ventana' }).tap(); await p.getByRole('button', { name: 'Agregar puerta' }).tap();
    const f = (t) => p.locator('fieldset').filter({ has: p.locator('legend', { hasText: t }) });
    await f('Ventana 1').getByLabel('Pared').selectOption('derecha'); await f('Puerta 1').getByLabel('Pared').selectOption('frente').catch(async () => f('Puerta 1').getByLabel('Pared').selectOption({ index: 3 }));
    await p.getByRole('button', { name: 'Agregar columna' }).tap(); const col = f('Columna'); for (const [k, v] of Object.entries({ Ancho: '250', Fondo: '250', Alto: '2450', 'Desde la izquierda': '2950', 'Desde el fondo': '0' })) { await col.getByLabel(k, { exact: true }).fill(v); }
    for (const [b, t, x] of [['Agregar punto de agua', 'Punto de agua', '500'], ['Agregar desagüe', 'Desagüe', '700'], ['Agregar punto de gas', 'Punto de gas', '1700'], ['Agregar toma eléctrica', 'Toma eléctrica', '1200']]) { await p.getByRole('button', { name: b }).tap(); await f(t).getByLabel('Desde la esquina').fill(x); }
    await p.getByLabel('Dirección', { exact: true }).fill('Cra 7 # 10-20'); await foto(p, '3-ambiente');
    // muebles
    await paso(p, 'Diseño'); const busca = p.getByLabel('Buscar mueble');
    for (const n of ['Bajo de lavaplatos', 'Cajonera', 'Bajo de estufa', 'Módulo aéreo']) { await busca.fill(n); const b = p.locator('.biblioteca').getByRole('button', { name: n, exact: true }); ver(await b.count() === 1, `encuentra «${n}»`); if (await b.count()) await b.tap(); }
    await busca.fill(''); await p.locator('.muebles button').first().tap(); await p.locator('.panel').getByLabel('Ancho', { exact: true }).fill('900'); await p.keyboard.press('Enter'); await p.waitForTimeout(700); await foto(p, '4-diseno');
    ver((await p.locator('.panel').innerText()).includes('Punto de agua detrás'), 'avisa del punto de agua detrás del mueble');
    for (const v of ['Arriba', 'Frente', '3D']) { await p.locator('.herramientas').getByRole('button', { name: v, exact: true }).tap(); await p.waitForTimeout(300); await foto(p, `5-${v}`); }
    // la medida nueva tapa al vecino: hay que entender el aviso y resolverlo
    const mal = p.locator('.muebles em.error'); if (await mal.count()) { ver(await p.getByText(/problemas? por corregir/).first().isVisible(), 'el choque se dice arriba'); }
    for (let k = 1; k < 4 && await mal.count(); k++) { await p.locator('.muebles button').nth(k).tap(); await p.locator('.panel').getByLabel('Desde la esquina izquierda', { exact: false }).first().fill(String([0, 900, 1500, 0][k])); await p.keyboard.press('Enter'); await p.waitForTimeout(200); }
    igual(await mal.count(), 0, 'Juan corrige los choques moviendo los muebles'); await foto(p, '6-corregido');
    await guardado(p); const antes = await actual(p); await c.close(); // se apaga el equipo
    ({ c, p } = await abrir()); p.on('pageerror', (e) => errores.push(e.message)); await p.goto(PAGINA); await p.getByText('Cocina Marta').tap(); await p.waitForSelector('.diseno');
    igual(await actual(p), antes, 'después de cerrar el navegador, todo sigue');
    // precios: escribe los que falten
    await paso(p, 'Cotización'); await foto(p, '7-cotizacion');
    for (const e of await p.locator('.precio input').all()) { if (await e.inputValue() === '0') { await e.fill('45000'); await e.press('Enter'); } }
    await paso(p, 'Entregar'); for (const [k, v] of Object.entries({ 'Nombre del taller o profesional': 'Muebles Juan Pérez', 'Teléfono del taller': '310 555 0000' })) await p.getByLabel(k).fill(v);
    await p.getByRole('button', { name: 'Poner unas de ejemplo' }).tap(); const cond = p.getByLabel('Condiciones'); await cond.fill((await cond.inputValue()).replace('__', '20')); await cond.blur(); await p.waitForTimeout(600); await foto(p, '8-entregar');
    ver((await p.locator('.propuesta .aviso li').allInnerTexts()).join().includes('quién pone'), 'le dice que falta decir quién pone los equipos');
    await contestarTodo(p); igual(await p.locator('.propuesta .aviso li').allInnerTexts(), [], 'no le falta nada a la propuesta');
    const prop = textoPDF((await bajar(p, p.getByRole('button', { name: 'Descargar propuesta' }), 'juan-propuesta.pdf')).ruta);
    for (const t of ['Marta Ríos', 'Muebles Juan Pérez', 'Valor total', '20 días', 'No incluye impuestos', 'Cra 7 # 10-20']) ver(prop.includes(t), `la propuesta trae «${t}»`); ver(!/BORRADOR|NaN|undefined/.test(prop), 'y sale limpia');
    await p.getByRole('button', { name: 'Aprobar para el taller' }).tap(); const a = p.getByRole('dialog'); for (const m of await a.locator('.marca').all()) await m.tap(); await a.getByRole('button', { name: 'Aprobar' }).tap(); await guardado(p);
    const t = textoPDF((await bajar(p, p.getByRole('button', { name: 'PDF para el taller' }), 'juan-taller.pdf')).ruta), fin = await actual(p); ver(/Aprobado para el taller/.test(t) && !/BORRADOR/.test(t), 'carpeta de taller aprobada');
    const cop = await bajar(p, p.getByRole('button', { name: /Guardar copia/ }), 'juan.json'); await c.close();
    const o = await nav(); await o.p.goto(PAGINA); await o.p.getByLabel('Archivo del proyecto').setInputFiles(cop.ruta); await o.p.waitForSelector('.diseno');
    const { id, ...x } = fin, { id: _i, ...y } = await actual(o.p); igual(y, x, 'en otro equipo entra idéntico');
    igual(errores, [], 'juan: sin errores');
  },
  // 14. tableta parada y solo teclado
  async tableta(nav) {
    const c = await chromium.launch(LANZAR), p = await (await c.newContext({ viewport: { width: 768, height: 1024 }, hasTouch: true })).newPage(); p.setDefaultTimeout(30000); await p.goto(PAGINA);
    const mira = async (n) => { await p.waitForTimeout(300); const r = await p.evaluate(() => { const w = innerWidth, vis = [...document.querySelectorAll('button,input:not([type=file]),select,a')].filter((e) => e.checkVisibility() && e.getBoundingClientRect().width);
      return { ancho: document.documentElement.scrollWidth - w, chicos: vis.filter((e) => e.matches('button') && e.getBoundingClientRect().height < 32).map((e) => e.textContent.trim() || e.ariaLabel), letra: [...document.querySelectorAll('main *')].filter((e) => e.childNodes.length && [...e.childNodes].some((q) => q.nodeType === 3 && q.textContent.trim()) && e.checkVisibility() && !e.closest('svg') && parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.textContent.slice(0, 20)).slice(0, 4) }; });
      ver(r.ancho <= 0, `${n}: no se sale de lado (${r.ancho})`); igual(r.chicos.slice(0, 5), [], `${n}: botones que se pueden tocar`); igual(r.letra, [], `${n}: letra que se lee`); await p.screenshot({ path: path.join(SALIDA, `tableta-${n}.png`) }); };
    await mira('Inicio'); await p.getByText('Ejemplo: apartaestudio').tap(); await p.waitForSelector('.diseno');
    for (const x of ['Ambiente', 'Diseño', 'Lista de corte', 'Cotización', 'Entregar']) { await paso(p, x); await mira(x); }
    ver(await p.locator('.barra .opciones').evaluate((e) => e.offsetHeight < 50), 'tableta: «mm / cm» en un solo renglón');
    await c.close();
    const o = await nav(), k = o.p; await k.goto(PAGINA); await k.getByRole('button', { name: 'Crear proyecto' }).focus(); await k.keyboard.press('Enter');
    ver(await k.evaluate(() => !!document.activeElement.closest('dialog,[role=dialog]')), 'teclado: al abrir, el cursor queda en la ventana');
    await k.keyboard.press('Escape'); igual(await k.getByRole('dialog').count(), 0, 'teclado: Escape cierra'); await k.getByRole('button', { name: 'Crear proyecto' }).focus(); await k.keyboard.press('Enter');
    const hasta = async (f, n) => { for (let i = 0; i < 150; i++) { if (await k.evaluate(f)) return ver(true, n); await k.keyboard.press('Tab'); } ver(false, n); };
    await hasta(() => document.activeElement.labels?.[0]?.textContent.includes('Nombre del proyecto'), 'teclado: llega al nombre'); await k.keyboard.type('Por teclado'); await hasta(() => document.activeElement.matches('[role=dialog] button, dialog button') && document.activeElement.textContent === 'Crear proyecto', 'teclado: llega a «Crear proyecto»'); await k.keyboard.press('Enter'); await k.waitForSelector('.diseno');
    await hasta(() => document.activeElement.labels?.[0]?.textContent.includes('Buscar mueble') || document.activeElement.ariaLabel === 'Buscar mueble', 'teclado: llega al buscador'); await k.keyboard.type('Cajonera'); await k.waitForTimeout(200); await hasta(() => !!document.activeElement.closest('.biblioteca') && document.activeElement.matches('button') && /Cajonera/.test(document.activeElement.textContent), 'teclado: llega al mueble'); await k.keyboard.press('Enter'); await guardado(k);
    igual((await actual(k)).modulos.length, 1, 'teclado: mueble puesto y guardado');
    ver(await k.evaluate(() => { document.querySelector('.pasos-nav button, .pasos-nav a').focus(); return true; }), 'foco'); await k.keyboard.press('Tab'); ver(await k.evaluate(() => { const e = getComputedStyle(document.activeElement); return e.outlineStyle !== 'none' || e.boxShadow !== 'none'; }), 'teclado: se ve dónde está el cursor');
  },
  // 10. dos pestañas
  async pestañas(nav) {
    const { p, c } = await nav();
    await ejemplo(p); await guardado(p);
    const q = await c.newPage(); await q.goto(p.url()); await q.waitForSelector('.diseno');
    await q.getByLabel('Nombre del proyecto').fill('Desde la otra'); await q.keyboard.press('Enter'); await guardado(q); await p.waitForTimeout(300);
    igual(await p.getByLabel('Nombre del proyecto').inputValue(), 'Desde la otra', 'la primera pestaña se pone al día');
  },
};

(async () => {
  const pedidas = process.argv.slice(2);
  const t0 = Date.now();
  const lista = Object.entries(partes).filter(([n]) => !pedidas.length || pedidas.includes(n));
  const correr = async ([n, f]) => {
    const b = await chromium.launch(LANZAR);
    const nav = async ({ antes, ...extra } = {}) => {
      const c = await b.newContext({ viewport: { width: 1366, height: 768 }, acceptDownloads: true, ...extra }); if (antes) await c.addInitScript(antes);
      const p = await c.newPage(); p.setDefaultTimeout(process.env.NAVEGADOR ? 30000 : 8000); const errores = []; p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); }); p.on('dialog', (d) => void d.accept().catch(() => {}));
      return { p, c, errores };
    };
    const t = Date.now();
    try { await f(nav); } catch (e) { fallas.push(`${n}: ${e.message}`); console.log(`  ✗ ${n} se detuvo: ${e.message.slice(0, 500)}`); }
    const v = b.version(); await b.close(); console.log(`${n}: ${((Date.now() - t) / 1000).toFixed(1)} s · ${v}`);
  };
  // de a cuatro, para no ahogar el equipo
  const cola = [...lista]; await Promise.all((process.env.NAVEGADOR ? [0, 1] : [0, 1, 2, 3]).map(async () => { while (cola.length) await correr(cola.shift()); }));
  console.log(`\n${bien} comprobaciones bien, ${fallas.length} mal, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  process.exit(fallas.length ? 1 : 0);
})();
