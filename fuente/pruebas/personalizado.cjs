// Un mueble desde cero, por la pantalla y sin internet: los 13 pasos del encargo.
//   SALIDA=carpeta ARCHIVO=../listo/mueble-facil.html node pruebas/personalizado.cjs   (necesita pdftotext)
//   PARTE=flujo | viejo | limites | celular corre solo esa: no dependen entre sí
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const path = require('node:path');
const { guardado, irAPaso, escribir, precios, comercial, anclar, revisar } = require('./contestar.cjs');
const SALIDA = path.resolve(process.env.SALIDA ?? path.join(__dirname, 'salida-personalizado')); mkdirSync(SALIDA, { recursive: true });
const PAGINA = 'file://' + path.resolve(__dirname, process.env.ARCHIVO ?? '../dist/index.html'), VIEJO = path.resolve(__dirname, '../../evaluaciones/2026-12-25-mueble-personalizado/linea-base');
let bien = 0; const mal = []; const ver = (si, que) => { si ? bien++ : mal.push(que); console.log(si ? '  ✓' : '  ✗', que); };
const igual = (a, b, que) => ver(isDeepStrictEqual(a, b), isDeepStrictEqual(a, b) ? que : `${que}: salió ${JSON.stringify(a)?.slice(0, 400)}, se esperaba ${JSON.stringify(b)?.slice(0, 400)}`);
const texto = (f) => execFileSync('pdftotext', ['-layout', f, '-']).toString().replace(/\s+/g, ' ');
const errores = [];
async function sesion(nav, o = {}) { const c = await nav.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, acceptDownloads: true, offline: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(20000); p.on('pageerror', (e) => errores.push(e.message)); return p; }
const boton = (p, n) => p.getByRole('button', { name: n, exact: true });
const bajar = async (p, n, f) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), boton(p, n).first().click()]); const r = path.join(SALIDA, f); await d.saveAs(r); return r; };
const actual = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.proyecto.' + location.hash.split('/')[1])));
const foto = (p, n) => p.screenshot({ path: path.join(SALIDA, n + '.png') });
const nuevoProyecto = async (p, n) => { await p.goto(PAGINA + '#/'); await boton(p, 'Crear proyecto').first().click(); const d = p.getByRole('dialog'); await d.getByLabel('Nombre del proyecto').fill(n); await d.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno'); };
const crear = async (p, d) => {
  await boton(p, 'Crear mueble personalizado').click(); const v = p.getByRole('dialog');
  await escribir(v.getByLabel('Nombre o referencia'), d.nombre); for (const k of ['Ancho', 'Alto', 'Fondo']) await escribir(v.getByLabel(k, { exact: true }), String(d[k.toLowerCase()]));
  await v.getByLabel('Espesor del tablero').selectOption(String(d.espesor)); return v;
};
/** La lista de corte pieza por pieza, como la ve quien usa la aplicación. */
const lista = async (p) => { await irAPaso(p, 'Corte'); await boton(p, 'Pieza por pieza').click(); return p.locator('.mueble-corte tbody tr').evaluateAll((l) => l.map((f) => [...f.children].slice(0, 5).map((c) => c.innerText.trim()))); };
const medida = (l, codigo) => l.find((f) => f[0] === codigo)?.[2];
const total = async (p) => { await irAPaso(p, 'Cotización'); return Number((await p.locator('.total').innerText()).match(/\$\s?([\d.]+)/)?.[1].replace(/\./g, '')); };
/** Los documentos dicen los mismos códigos y medidas que la lista de la pantalla. */
async function documentos(p, sufijo, l) {
  await irAPaso(p, 'Entregar');
  const taller = texto(await bajar(p, 'PDF para el taller', `taller${sufijo}.pdf`)), et = texto(await bajar(p, 'Etiquetas', `etiquetas${sufijo}.pdf`)), csv = readFileSync(await bajar(p, 'Descargar CSV (Excel)', `corte${sufijo}.csv`), 'utf8');
  for (const [n, t] of [['PDF', taller], ['etiquetas', et], ['CSV', csv]]) igual(l.map((f) => f[0]).filter((c) => !t.includes(c)), [], `${n}: están los ${l.length} códigos`);
  const renglon = (c) => csv.split(/\r?\n/).find((r) => new RegExp(`\\b${c}\\b`).test(r)) ?? '';
  igual(l.filter((f) => { const [a, b] = f[2].split(' × '); return !new RegExp(`"?${a}"?;"?${b}"?`).test(renglon(f[0])); }).map((f) => f[0]), [], 'CSV: cada código con la medida de la pantalla');
  igual(l.filter((f) => !et.includes(`Terminada ${f[2]}`)).map((f) => f[0]), [], 'etiquetas: cada medida terminada');
  igual(l.filter((f) => !taller.includes(f[2]) || !taller.includes(f[3])).map((f) => f[0]), [], 'PDF: cada medida terminada y de corte');
  return { taller, et, csv };
}

const PARTES = {
 async flujo(nav) {
  const p = await sesion(nav);
  console.log('1. Crear 1200 × 1800 × 450, espesor 18');
  await nuevoProyecto(p, 'Prueba de personalizado'); const v = await crear(p, { nombre: 'Mueble de prueba', ancho: 1200, alto: 1800, fondo: 450, espesor: 18 }); await foto(p, '01-crear'); await boton(v, 'Crear').click();
  await p.locator('.propiedades, [aria-label="Componentes del mueble"]').first().waitFor(); await guardado(p);
  let m = (await actual(p)).modulos[0]; igual([m.tipo, m.ancho, m.alto, m.fondo, m.espesor, m.familia], ['personalizado', 1200, 1800, 450, 18, null], 'quedó con esas medidas y sin familia');
  console.log('2. Estructura'); const comp = p.locator('[aria-label="Componentes del mueble"] button'), panel = p.locator('.panel'), props = p.locator('.propiedades');
  igual((await comp.locator('strong').allInnerTexts()).map((s) => s.replace(/^\S+ /, '')), ['Costado izquierdo', 'Costado derecho', 'Base', 'Tapa', 'Trasero', 'Zócalo'], 'costados, base, tapa, trasero y zócalo');
  console.log('3. Una división y dos entrepaños');
  await boton(panel, 'Agregar división').click(); await escribir(props.getByLabel('Espacio que deja a la izquierda'), '573');
  await boton(panel, 'Agregar entrepaño').click(); await escribir(props.getByLabel('De la base a su cara de abajo'), '500'); await boton(panel, 'Agregar entrepaño').click(); await guardado(p);
  igual(await comp.count(), 9, 'nueve componentes'); m = (await actual(p)).modulos[0]; const ent = m.aMedida.componentes.filter((c) => c.clase === 'entrepano'); ver(ent.length === 2 && ent[0].pos.valor === 500, 'los dos entrepaños');
  // desde el dibujo
  const suelto = p.locator(`.lienzo [data-parte$="-0${ent[1].n}"]`).first(), caja = await suelto.boundingBox(); await p.mouse.move(caja.x + caja.width * 0.4, caja.y + caja.height / 2); await p.mouse.down(); await p.mouse.move(caja.x + caja.width * 0.4, caja.y + caja.height / 2 - 40, { steps: 8 }); await p.mouse.up(); await guardado(p);
  const movido = (await actual(p)).modulos[0].aMedida.componentes.find((c) => c.id === ent[1].id); ver(movido.pos.valor > ent[1].pos.valor, `arrastrado en el dibujo: de ${ent[1].pos.valor} a ${movido.pos.valor}`);
  ver(await props.getByLabel('De la base a su cara de abajo').inputValue() === String(movido.pos.valor), 'y el número lo muestra'); await escribir(props.getByLabel('De la base a su cara de abajo'), '900');
  console.log('4. Recorte de 120 × 80'); await comp.filter({ hasText: 'Entrepaño 08' }).click(); await boton(props, 'Agregar recorte rectangular').click();
  await props.getByLabel('Se mide desde la esquina').selectOption('fin|inicio'); await escribir(props.getByLabel('Mide a lo ancho'), '120'); await escribir(props.getByLabel('Mide en fondo'), '80'); await escribir(props.getByLabel('Desde el borde derecho'), '200'); await guardado(p);
  ver(await props.locator('[data-pieza-recortada]').isVisible(), 'el dibujo acotado de la pieza sale en el panel'); await props.locator('.dibujo-recorte').scrollIntoViewIfNeeded(); await foto(p, '02-editor'); ver(!(await panel.locator('.aviso.error').count()), 'sin errores');
  await boton(p, '3D').click(); await p.waitForTimeout(2500); await foto(p, '03-tres-d');
  const l1 = await lista(p); igual(medida(l1, 'M1-08'), '573 × 406', 'entrepaño de 573 × 406'); igual(medida(l1, 'M1-09'), '573 × 406', 'el otro, de 573 × 406'); ver(/R1: Recorte rectangular de 120/.test(l1.find((f) => f[0] === 'M1-08')[1]), 'el despiece dice el recorte'); await foto(p, '04-piezas');
  await boton(p, 'Plan de corte').click(); ver(await p.locator('[data-plan=bien]').isVisible() && await p.locator('[data-recorte-despues]').count() === 1, 'plan revisado, con el recorte a rayas'); ver(await p.getByText('se cortan primero como un rectángulo completo').isVisible(), 'y dice que se hace después'); await p.locator('[data-recorte-despues]').scrollIntoViewIfNeeded(); await foto(p, '05-plan');
  await boton(p, 'Planos y armado').click(); ver(await p.locator('[data-con-recorte]').count() > 0 && await p.locator('[data-recortada]').count() > 0 && await p.locator('.plano-recorte').count() === 1, 'se ve en las vistas, en las piezas separadas y en su dibujo'); await p.screenshot({ path: path.join(SALIDA, '06-planos.png'), fullPage: true });
  await irAPaso(p, 'Cotización'); await precios(p); const costo1 = await total(p);
  console.log('5 y 6. Guardar y recargar'); await guardado(p); const antes = await actual(p); await p.reload(); await p.waitForSelector('.pasos-nav'); igual((await actual(p)).modulos, antes.modulos, 'todo se conserva'); igual(await lista(p), l1, 'y la lista de piezas es la misma');
  console.log('Aprobar'); await irAPaso(p, 'Entregar'); await revisar(p); await anclar(p); await irAPaso(p, 'Cotización'); await comercial(p); await irAPaso(p, 'Entregar'); await boton(p, 'Aprobar para el taller').click(); const d = p.getByRole('dialog'); await foto(p, '07-aprobar');
  ver(/bordes cortados llevan canto/.test(await d.innerText()), 'al aprobar pregunta por el canto del recorte'); ver(await boton(d, 'Aprobar').isDisabled(), 'y no deja aprobar sin contestar');
  for (const c of await d.locator('input[type=checkbox]').all()) await c.check(); for (const c of await d.locator('input:not([type=checkbox]), textarea').all()) await escribir(c, 'Sin canto, lijado'); await boton(d, 'Aprobar').click(); await guardado(p); ver(!!(await actual(p)).aprobado, 'aprobado con las respuestas (prueba, no un taller)');
  console.log('7 y 8. Ancho 1200 → 1350'); await irAPaso(p, 'Diseño'); await p.locator('.muebles button').first().click(); await escribir(panel.getByLabel('Ancho', { exact: true }), '1350'); await guardado(p); await boton(p, 'Mueble').click(); await foto(p, '08-ancho-1350');
  const l2 = await lista(p); igual(l2.map((f) => f[0]), l1.map((f) => f[0]), 'los códigos no cambian'); igual(['M1-01', 'M1-03', 'M1-04', 'M1-05', 'M1-06', 'M1-08', 'M1-09'].map((c) => medida(l2, c)), ['1800 × 450', '1314 × 450', '1314 × 450', '1696 × 1326', '1314 × 80', '573 × 406', '723 × 406'], 'cambian base, tapa, trasero, zócalo y el entrepaño de la derecha');
  const costo2 = await total(p); ver(costo2 > costo1, `el precio sube: ${costo1} → ${costo2}`); await irAPaso(p, 'Entregar'); ver(/cambió/i.test(await p.locator('main').innerText()) && await boton(p, 'Aprobar para el taller').isVisible(), 'la aprobación se cayó');
  console.log('9. Documentos'); const doc = await documentos(p, '', l2); ver(/BORRADOR · NO CORTAR/.test(doc.taller), 'la carpeta es borrador'); ver(/Recorte rectangular de 120 a lo ancho × 80 en fondo, a 200 del borde derecho/.test(doc.taller), 'el PDF dice el recorte'); ver(/recorte de 120 × 80/.test(doc.et), 'la etiqueta también'); ver(/Recorte rectangular de 120/.test(doc.csv), 'el CSV también');
  console.log('10 y 11. Exportar, sesión limpia e importar'); await irAPaso(p, 'Entregar'); const json = await bajar(p, 'Guardar copia (JSON)', 'proyecto.json'), q = await sesion(nav); await q.goto(PAGINA + '#/'); ver(!(await q.getByText('Prueba de personalizado').count()), 'la otra sesión no lo tiene');
  await q.getByLabel('Archivo del proyecto').setInputFiles(json); await q.waitForSelector('.diseno'); await guardado(q); igual((await actual(q)).modulos, (await actual(p)).modulos, 'entra igual'); await q.reload(); await q.waitForSelector('.pasos-nav'); const l3 = await lista(q); igual(l3, l2, 'recargado, la misma lista');
  const doc3 = await documentos(q, '-importado', l3); igual(doc3.csv, doc.csv, 'el CSV es idéntico'); const sinHora = (t) => t.replace(/\d+ de \w+ de \d{4}|\d{1,2}:\d{2}/g, ''); igual(sinHora(doc3.taller).length, sinHora(doc.taller).length, 'el PDF dice lo mismo');
  await p.goto(PAGINA + '#/'); const todo = await bajar(p, 'Guardar copia de todo', 'copia-general.json'), o = await sesion(nav); await o.goto(PAGINA + '#/'); await o.getByLabel('Archivo de la copia').setInputFiles(todo); await boton(o.getByRole('dialog'), 'Traer la copia').click(); await o.waitForTimeout(500);
  const elMio = await actual(q); igual(await o.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('mueblefacil2.proyecto.')).map((k) => JSON.parse(localStorage.getItem(k))).filter((x) => x.nombre === 'Prueba de personalizado').map((x) => x.modulos)), [elMio.modulos], 'la copia general lo trae igual');
  console.log('12. Un arco'); await irAPaso(q, 'Diseño'); await q.locator('.muebles button').first().click(); const qp = q.locator('.panel'), qs = q.locator('.propiedades'); await q.locator('[aria-label="Componentes del mueble"] button').filter({ hasText: 'Entrepaño 09' }).click(); await qs.getByLabel('Agregar otro trabajo').selectOption('arco'); await escribir(qs.getByLabel('Qué se necesita'), 'Radio de 90 en la punta'); await guardado(q);
  const arco = (await actual(q)).modulos[0].aMedida.componentes.find((c) => c.n === 9).operaciones; ver(arco.length === 1 && arco[0].tipo === 'arco' && arco[0].datos.texto === 'Radio de 90 en la punta', 'se guarda como arco'); ver(/Entrepaño 09.*Arco o curva.*No se cambió por un recorte rectangular/.test(await qp.innerText()), 'dice qué falta y en cuál componente'); await foto(q, '09-arco');
  await irAPaso(q, 'Corte'); await boton(q, 'Plan de corte').click(); ver(await q.locator('[data-plan=bloqueado]').isVisible() && !(await q.locator('.laminas').count()), 'no hay plan de corte'); await foto(q, '10-arco-plan'); await irAPaso(q, 'Entregar'); await boton(q, 'Aprobar para el taller').click(); ver(!(await boton(q.getByRole('dialog'), 'Aprobar').count()), 'no se puede aprobar'); await boton(q.getByRole('dialog'), 'Cerrar').click(); ver(/No hay plan de corte/.test(texto(await bajar(q, 'PDF para el taller', 'taller-arco.pdf'))), 'el PDF lo dice');
  writeFileSync(path.join(SALIDA, 'resultado.json'), JSON.stringify({ archivo: PAGINA.split('/').pop(), piezas1200: l1, piezas1350: l2, costo1, costo2 }, null, 1));
 },
 async viejo(nav) {
  console.log('13. Proyecto de la 5.2.6'); const w = await sesion(nav), viejo = JSON.parse(readFileSync(path.join(VIEJO, 'CLN-F-exportado-por-5.2.6.json'), 'utf8')), alm = JSON.parse(readFileSync(path.join(VIEJO, 'almacen-5.2.6.json'), 'utf8'));
  await w.goto(PAGINA + '#/'); await w.evaluate((a) => { for (const [k, x] of Object.entries(a)) localStorage.setItem(k, typeof x === 'string' ? x : JSON.stringify(x)); }, alm); await w.reload(); const nombres = Object.entries(alm).filter(([k]) => k.includes('.proyecto.')).map(([, x]) => (typeof x === 'string' ? JSON.parse(x) : x).nombre), hay = await w.locator('.proyectos').innerText(); igual(nombres.filter((n) => !hay.includes(n)), [], `lo guardado por la 5.2.6 aparece: ${nombres.join(', ')}`);
  await w.getByLabel('Archivo del proyecto').setInputFiles(path.join(VIEJO, 'CLN-F-exportado-por-5.2.6.json')); await w.waitForSelector('.diseno'); await guardado(w); const abierto = await actual(w); igual(abierto.modulos, viejo.modulos, 'los muebles de CLN-F entran sin cambiar'); igual([viejo.version, abierto.version], [4, 5], 'pasa de la versión 4 a la 5');
 },
 async limites(nav) {
  console.log('Límites, copiar, eliminar y deshacer'); const x = await sesion(nav); await nuevoProyecto(x, 'Otras medidas'); await boton(await crear(x, { nombre: 'Bajo', ancho: 800, alto: 700, fondo: 350, espesor: 15 }), 'Crear').click(); const xp = x.locator('.panel'), xs = x.locator('.propiedades'), xc = x.locator('[aria-label="Componentes del mueble"] button');
  await boton(xp, 'Agregar división').click(); await boton(xs, 'En porcentaje').click(); await boton(xp, 'Agregar entrepaño').click(); await boton(xs, 'Copiar').click(); igual(await xc.count(), 9, 'copiar agrega otro entrepaño');
  await xc.filter({ hasText: 'División 07' }).click(); await boton(xs, 'Eliminar componente').click(); ver(await x.getByRole('dialog').getByText('Entrepaño 08').isVisible(), 'al eliminar la división avisa quién llega a ella'); await foto(x, '11-eliminar'); await boton(x.getByRole('dialog'), 'Que lleguen al tablero siguiente').click(); ver(!(await xp.locator('.aviso.error').count()) && await xc.count() === 8, 'y los entrepaños se estiran'); await boton(x, 'Deshacer').click(); igual(await xc.count(), 9, 'deshacer la devuelve');
  await xc.filter({ hasText: 'Entrepaño 08' }).click(); await escribir(xs.locator('.campo', { hasText: 'De la base a su cara de abajo' }).locator('input'), '2000'); ver(/Entrepaño 08.*se sale del mueble/.test(await xp.innerText()) && await xs.locator('.campo', { hasText: 'De la base a su cara de abajo' }).locator('input').inputValue() === '2000', 'una altura imposible se explica y no se cambia'); await foto(x, '12-error'); await boton(x, 'Deshacer').click();
  await xc.filter({ hasText: 'Entrepaño 08' }).click(); const punta = await x.locator('.lienzo [data-punta=a]').boundingBox(); await x.mouse.move(punta.x + punta.width / 2, punta.y + punta.height / 2); await x.mouse.down(); await x.mouse.move(punta.x + 260, punta.y + punta.height / 2, { steps: 10 }); await x.mouse.up(); await guardado(x);
  const mx = (await actual(x)).modulos[0].aMedida.componentes; ver(mx.find((c) => c.n === 8).lados.a === mx.find((c) => c.clase === 'costadoDer').id, 'jalar la punta lo lleva hasta el costado'); ver(/en el mismo sitio/.test(await xp.innerText()), 'y como cruza la división, lo dice');
 },
 async celular() {
  console.log('Sin WebGL y en celular'); const nav2 = await chromium.launch({ args: ['--disable-3d-apis'] }), y = await sesion(nav2, { viewport: { width: 390, height: 800 }, hasTouch: true, isMobile: true }); await y.goto(PAGINA + '#/'); ver(await y.evaluate(() => !document.createElement('canvas').getContext('webgl2')), 'este navegador no tiene WebGL'); await nuevoProyecto(y, 'En el celular'); await boton(y, 'Muebles').click(); await boton(await crear(y, { nombre: 'Del celular', ancho: 900, alto: 1500, fondo: 350, espesor: 18 }), 'Crear').click(); await boton(y, 'Ajustes').click(); for (const n of ['Agregar división', 'Agregar entrepaño', 'Agregar entrepaño']) await boton(y, n).click(); await boton(y.locator('.propiedades'), 'Agregar recorte rectangular').click();
  await boton(y, 'Muebles').click(); await y.locator('.muebles button').first().click(); await boton(y, 'Dibujo').click(); await boton(y, 'Mueble').click(); ver(await y.locator('.lienzo [data-parte]').count() >= 9, 'el dibujo sale igual'); await y.locator('.lienzo [data-parte$="-08"]').first().click(); await foto(y, '13-celular-dibujo'); await boton(y, 'Ajustes').click(); ver(await y.locator('.propiedades').isVisible(), 'se escoge tocando y se edita en «Ajustes»'); await y.locator('.propiedades').scrollIntoViewIfNeeded(); await foto(y, '14-celular-ajustes');
  ver(await y.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'nada se sale a lo ancho'); await boton(y, 'Dibujo').click(); await boton(y, 'Muebles').click(); ver(await boton(y, 'Crear mueble personalizado').isVisible(), 'el botón de crear está a la vista'); await nav2.close();
},
};
(async () => {
  for (const [k, f] of Object.entries(PARTES)) if (!process.env.PARTE || process.env.PARTE === k) { const nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); await f(nav); await nav.close(); }
  igual(errores, [], 'sin errores de la aplicación'); console.log(`\n${bien} bien, ${mal.length} mal`); mal.forEach((s) => console.log('  ✗', s)); process.exit(mal.length ? 1 : 0);
})().catch((e) => { console.log('✗ se detuvo:', e.stack.slice(0, 1500)); process.exit(1); });
