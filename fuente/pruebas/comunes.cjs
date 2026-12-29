// Lo que comparten las pruebas de navegador del editor: abrir, crear, bajar documentos y compararlos.
const { chromium } = require('playwright');
const { mkdirSync, readFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const path = require('node:path');
const { guardado, irAPaso, escribir } = require('./contestar.cjs');
module.exports = function (nombre) {
  const SALIDA = path.resolve(process.env.SALIDA ?? path.join(__dirname, `salida-${nombre}`)); mkdirSync(SALIDA, { recursive: true });
  const PAGINA = 'file://' + path.resolve(__dirname, process.env.ARCHIVO ?? '../dist/index.html');
  let bien = 0; const mal = [], errores = [];
  const ver = (si, que) => { si ? bien++ : mal.push(que); console.log(si ? '  ✓' : '  ✗', que); };
  const igual = (a, b, que) => { const si = isDeepStrictEqual(a, b); ver(si, si ? que : `${que}: salió ${JSON.stringify(a)?.slice(0, 500)}, se esperaba ${JSON.stringify(b)?.slice(0, 500)}`); };
  const boton = (p, n) => p.getByRole('button', { name: n, exact: true });
  const h = {
    SALIDA, PAGINA, ver, igual, boton,
    /** Sin internet y con el almacén vacío. */
    async sesion(nav, o = {}) { const c = await nav.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2, acceptDownloads: true, offline: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errores.push(e.message)); return p; },
    texto: (f) => execFileSync('pdftotext', ['-layout', f, '-']).toString().replace(/\s+/g, ' '),
    /** Renglón por renglón, sin mezclar columnas: así salen las etiquetas. */
    crudo: (f) => execFileSync('pdftotext', ['-raw', f, '-']).toString().replace(/\s+/g, ' '),
    async bajar(p, n, f) { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), boton(p, n).first().click()]); const r = path.join(SALIDA, f); await d.saveAs(r); return r; },
    actual: (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.proyecto.' + location.hash.split('/')[1]))),
    foto: (p, n, o = {}) => p.screenshot({ path: path.join(SALIDA, n + '.png'), ...o }),
    comp: (p, n) => p.locator('[aria-label="Componentes del mueble"] button').filter(n ? { hasText: n } : {}),
    props: (p) => p.locator('.propiedades'), panel: (p) => p.locator('.panel'),
    async nuevoProyecto(p, n) { await p.goto(PAGINA + '#/'); await boton(p, 'Crear proyecto').first().click(); const d = p.getByRole('dialog'); await d.getByLabel('Nombre del proyecto').fill(n); await d.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno'); },
    async crear(p, d) { await boton(p, 'Crear mueble personalizado').click(); const v = p.getByRole('dialog'); await escribir(v.getByLabel('Nombre o referencia'), d.nombre); for (const k of ['Ancho', 'Alto', 'Fondo']) await escribir(v.getByLabel(k, { exact: true }), String(d[k.toLowerCase()])); await v.getByLabel('Espesor del tablero').selectOption(String(d.espesor ?? 18)); await boton(v, 'Crear').click(); await h.comp(p).first().waitFor(); await guardado(p); },
    async abrirMueble(p, n = 0) { await irAPaso(p, 'Diseño'); if (!(await h.comp(p).count())) await p.locator('.muebles button').nth(n).click(); await h.comp(p).first().waitFor(); },
    async tallar(p, d) { for (const [k, v] of Object.entries(d)) await escribir(h.panel(p).getByLabel(k, { exact: true }), String(v)); await guardado(p); },
    /** La lista de corte como se ve: código, pieza, terminado, corte. */
    async lista(p) { await irAPaso(p, 'Corte'); await boton(p, 'Pieza por pieza').click(); return p.locator('.mueble-corte tbody tr').evaluateAll((l) => l.map((f) => [...f.children].slice(0, 5).map((c) => c.innerText.trim()))); },
    async precio(p) { await irAPaso(p, 'Cotización'); return Number((await p.locator('.total').innerText()).match(/\$\s?([\d.]+)/)?.[1].replace(/\./g, '')); },
    async importar(p, f) { await p.goto(PAGINA + '#/'); await p.getByLabel('Archivo del proyecto').setInputFiles(f); await p.waitForSelector('.diseno'); await guardado(p); },
    /** Baja los tres documentos y revisa que digan los códigos y medidas de la pantalla. */
    async documentos(p, suf, l) {
      await irAPaso(p, 'Entregar');
      const fPdf = await h.bajar(p, 'PDF para el taller', `taller${suf}.pdf`), fEt = await h.bajar(p, 'Etiquetas', `etiquetas${suf}.pdf`), pdf = h.texto(fPdf), et = h.texto(fEt), csv = readFileSync(await h.bajar(p, 'Descargar CSV (Excel)', `corte${suf}.csv`), 'utf8'), cods = l.map((f) => f[0]);
      igual(cods.length, new Set(cods).size, `${cods.length} códigos, ninguno repetido`);
      for (const [n, t] of [['PDF', pdf], ['etiquetas', et], ['CSV', csv]]) igual(cods.filter((c) => !t.includes(c)), [], `${n}: están los ${cods.length} códigos`);
      const exp = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      igual(l.filter((f) => { const [a, b] = f[2].split(' × '), r = csv.split(/\r?\n/).find((x) => new RegExp(`(^|[ ;])${exp(f[0])}([ ;]|$)`).test(x)) ?? ''; return !r.includes(`;${a};${b};`); }).map((f) => f[0]), [], 'CSV: cada código con su medida');
      igual(l.filter((f) => !et.includes(`Terminada ${f[2]}`)).map((f) => f[0]), [], 'etiquetas: cada medida terminada');
      igual(l.filter((f) => !pdf.includes(f[2]) || !pdf.includes(f[3])).map((f) => f[0]), [], 'PDF: cada medida terminada y de corte');
      return { pdf, et: h.crudo(fEt), csv };
    },
    errores,
    /** Corre las partes: PARTE=nombre corre una. No dependen entre sí. */
    async correr(partes) {
      for (const [k, f] of Object.entries(partes)) if (!process.env.PARTE || process.env.PARTE === k) { const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); try { await f(nav); } catch (e) { ver(false, `${k} se detuvo: ${e.stack.slice(0, 900)}`); } await nav.close(); }
      igual(errores, [], 'sin errores de la aplicación'); console.log(`\n${bien} bien, ${mal.length} mal`); mal.forEach((s) => console.log('  ✗', s)); process.exit(mal.length ? 1 : 0);
    },
  };
  return h;
};
