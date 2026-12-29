// Los planos de armado en los papeles de verdad: importa un proyecto, baja
// carpeta, etiquetas y CSV, y compara códigos y medidas entre los tres.
//   node pruebas/planos.cjs [proyecto.json…]      (necesita dist/ y pdftotext)
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');
const { contestarTodo } = require('./contestar.cjs');

const PAGINA = 'file://' + path.resolve(__dirname, '../dist/index.html'), SALIDA = path.resolve(process.env.SALIDA ?? path.join(__dirname, 'salida-planos'));
mkdirSync(SALIDA, { recursive: true });
let bien = 0; const fallas = [];
const ver = (si, que) => { if (si) bien++; else fallas.push(que); console.log(si ? '  ✓' : '  ✗', que); };
const igual = (a, b, que) => { const [x, y] = [JSON.stringify(a), JSON.stringify(b)]; ver(x === y, x === y ? que : `${que}: salió ${x.slice(0, 400)}, se esperaba ${y.slice(0, 400)}`); };
const texto = (f, ...op) => execFileSync('pdftotext', [...op, f, '-']).toString();

/** «Por módulo» del CSV: código → medidas. Las filas agrupan piezas iguales. */
function leerCSV(f) {
  const l = readFileSync(f, 'utf8').split('\r\n'), i = l.findIndex((s) => s.startsWith('POR MÓDULO')), j = l.findIndex((s) => s.startsWith('TODO EL PROYECTO')), k = l.findIndex((s) => s.startsWith('HERRAJES'));
  const piezas = {};
  for (const s of l.slice(i + 2, j)) { const c = s.split(';'); if (!c[16]) continue; for (const q of c[16].split(' ')) piezas[q] = { terminado: `${c[3]} × ${c[4]}`, corte: `${c[13]} × ${c[14]}`, esp: c[5], material: c[6], veta: c[7], canto: c[17].replace(/"/g, '') }; }
  return { piezas, herrajes: Object.fromEntries(l.slice(k + 1).filter(Boolean).map((s) => { const c = s.split(';'); return [c[0].replace(/"/g, ''), Number(c[1].replace(',', '.'))]; })) };
}
const CODIGO = /M\d+-\d\d/g, MED = '[\\d,]+ × [\\d,]+';
/** Tablas «Piezas de Mx» y renglones de los pasos, tal como salen impresos. */
function leerTaller(f) {
  const t = texto(f, '-layout'), piezas = {}, pasos = {};
  // las tablas van antes de la lista general; después vienen los dibujos de las láminas, que parecen renglones
  for (const l of t.split('Lista de corte de todo el proyecto')[0].split('\n')) {
    const a = l.match(new RegExp(`^\\s*(M\\d+-\\d\\d)\\s+(.+?)\\s+(${MED})\\s+(${MED})\\s+([\\d,]+)\\s+(.+)$`));
    if (a) { (piezas[a[1]] ??= []).push({ terminado: a[3], corte: a[4], esp: a[5], resto: a[6] }); continue; }
  }
  // los renglones de un paso se pueden partir en dos: se leen sin cortes
  const seguido = texto(f).replace(/\s+/g, ' ');
  for (const [, c, m] of seguido.matchAll(new RegExp(`(M\\d+-\\d\\d) (?:(?!M\\d+-\\d\\d).){3,140}? · (${MED})`, 'g'))) (pasos[c] ??= []).push(m);
  return { t, piezas, pasos };
}

async function revisar(nav, archivo) {
  const p = await (await nav.newContext({ acceptDownloads: true, viewport: { width: 1440, height: 1000 } })).newPage(), errores = [];
  p.on('pageerror', (e) => errores.push(String(e))); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
  await p.goto(PAGINA);
  const original = JSON.parse(readFileSync(archivo, 'utf8')), n = original.nombre;
  console.log(n);
  await p.getByLabel('Archivo del proyecto').setInputFiles(archivo);
  await p.waitForSelector('.diseno');
  const actual = () => p.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`)));
  const guardado = () => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
  const paso = async (q) => { await p.locator('.pasos-nav').getByText(q).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: q }).waitFor(); };
  const bajar = async (q, f) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 90000 }), p.getByRole('button', { name: q, exact: true }).click()]); const r = path.join(SALIDA, f); await d.saveAs(r); return { r, nombre: d.suggestedFilename() }; };
  const tres = async (s) => ({ taller: await bajar('PDF para el taller', `${n}-taller${s}.pdf`), eti: await bajar('Etiquetas', `${n}-etiquetas${s}.pdf`), csv: await bajar('Descargar CSV (Excel)', `${n}-lista-de-corte${s}.csv`) });

  /** Los tres papeles contra el CSV. */
  const comparar = (x, que) => {
    const c = leerCSV(x.csv.r), t = leerTaller(x.taller.r), e = texto(x.eti.r), cods = Object.keys(c.piezas).sort();
    igual(Object.keys(t.piezas).sort(), cods, `${que}: las tablas de armado traen las ${cods.length} piezas del CSV, ni una más`);
    const mal = cods.filter((k) => !t.piezas[k]?.every((q) => q.terminado === c.piezas[k].terminado && q.corte === c.piezas[k].corte && q.esp === c.piezas[k].esp && q.resto.includes(c.piezas[k].material) && q.resto.includes(c.piezas[k].veta)));
    igual(mal, [], `${que}: terminado, corte, espesor, material y veta iguales al CSV`);
    igual(cods.filter((k) => t.pasos[k]?.filter((q) => q === c.piezas[k].terminado).length !== 1 || t.pasos[k].length !== 1), [], `${que}: cada pieza sale una vez en los pasos, con la misma medida`);
    const enEti = (e.match(CODIGO) ?? []).sort();
    igual(enEti, cods, `${que}: una etiqueta por pieza`);
    const hojas = e.replace(/\n+/g, '\n'); igual(cods.filter((k) => !hojas.includes(c.piezas[k].corte) || !hojas.includes(`Terminada ${c.piezas[k].terminado}`)), [], `${que}: las medidas de las etiquetas están en el CSV`);
    const her = {}; for (const [, m] of t.t.matchAll(/Herrajes de (M\d+)\n/g)) her[m] = 1;
    const seguido = texto(x.taller.r, '-layout'), fin = seguido.slice(seguido.lastIndexOf('Herrajes de todo el proyecto'));
    igual(Object.entries(c.herrajes).filter(([k, v]) => !fin.includes(k) || !fin.split('\n').some((l) => l.includes(k) && Math.abs(Number((l.match(/([\d,]+) (?:und|par|m²|m)\s*$/) ?? [])[1]?.replace(',', '.')) - v) < 0.006)).map(([k]) => k), [], `${que}: herrajes iguales al CSV`);
    return { c, t };
  };

  await guardado(); await paso('Entregar');
  const a = await tres('-borrador'), { c, t } = comparar(a, 'borrador');
  ver(/BORRADOR/.test(a.taller.nombre) && t.t.split('\f').slice(0, -1).every((h) => /BORRADOR · NO CORTAR/.test(h)), 'todas las hojas dicen BORRADOR');
  ver(/no traen/.test(t.t) && /Perforación de las bisagras/.test(t.t), 'dice qué falta');
  for (const m of original.modulos.filter((q) => q.tipo !== 'equipo')) for (const s of ['Frente|De frente', ...(m.tipo === 'remate' ? [] : ['Por dentro']), 'Corte de lado|De lado', 'Desde arriba']) if (!new RegExp(s).test(t.t.split(`${m.codigo} · ${m.nombre}`).slice(1).join())) fallas.push(`${m.codigo}: falta la vista ${s}`);
  igual((t.t.match(/sin fondo/g) ?? []).length, 2 * original.modulos.filter((q) => q.tipo !== 'equipo' && q.tipo !== 'remate' && q.trasero === 'ninguno').length, 'los muebles sin fondo lo dicen en el plano');
  ver(/Plano general/.test(t.t) && original.modulos.every((m) => t.t.includes(m.codigo)), 'plano general con todos los muebles');
  ver(original.modulos.filter((m) => m.y > 0 && m.ancho >= 200).every((m) => t.t.includes(`a ${m.y} del piso`)), 'cada colgado dice a qué altura va');

  // aprobar: antes hay que contestar lo que la aplicación no sabe
  await contestarTodo(p); const lleno = await tres('-contestado'), cc = comparar(lleno, 'contestado'); ver(/BORRADOR/.test(cc.t.t), 'contestado pero sin aprobar, sigue siendo borrador');
  await p.getByRole('button', { name: 'Aprobar para el taller' }).click();
  const dlg = p.getByRole('dialog'), marcas = dlg.locator('input[type=checkbox]'), cuantas = await marcas.count();
  for (let i = 0; i < cuantas - 1; i++) await marcas.nth(i).check();
  ver(await dlg.getByRole('button', { name: 'Aprobar' }).isDisabled(), 'sin confirmar lo que falta no deja aprobar');
  await marcas.nth(cuantas - 1).check(); await dlg.getByRole('button', { name: 'Aprobar' }).click(); await guardado();
  const b = await tres(''); const apro = comparar(b, 'aprobado');
  ver(!/BORRADOR/.test(apro.t.t) && /Aprobado para el taller/.test(apro.t.t) && !/BORRADOR/.test(texto(b.eti.r)), 'aprobado: sin marca de borrador');

  // recargar e importar en otro navegador
  const antes = await actual(); await p.reload(); await p.locator('.pasos-nav').waitFor(); igual(await actual(), antes, 'al recargar sigue igual y aprobado');
  const [cop] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Guardar copia (JSON)' }).click()]), copia = path.join(SALIDA, `${n}.json`); await cop.saveAs(copia);
  const p2 = await (await nav.newContext()).newPage(); await p2.goto(PAGINA); await p2.getByLabel('Archivo del proyecto').setInputFiles(copia);
  await p2.waitForSelector('.diseno');
  const otro = await p2.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`)));
  // el orden de los datos dentro del archivo no importa; su contenido sí
  const cuatro = (q) => [q.modulos, q.ambiente, q.ajustes, q.aprobado]; ver(isDeepStrictEqual(cuatro(otro), cuatro(antes)), 'importado en otro equipo: iguales diseño y aprobación');
  await p2.context().close();

  // cambiar una medida
  const que = original.modulos.find((m) => /cajon|gaveter/i.test(JSON.stringify([m.nombre, m.zonas.flatMap((z) => z.niveles.map((q) => q.contenido))])) && m.tipo !== 'equipo' && m.zonas.some((z) => z.niveles.some((q) => q.contenido === 'cajones')));
  const poner = async (v) => {
    await paso('Diseño'); await p.locator('.muebles button').filter({ hasText: que.nombre }).first().click();
    const f = p.locator('.panel').getByLabel('Ancho', { exact: true }).first(); await f.fill(String(v)); await f.press('Enter'); await guardado(); await paso('Entregar');
  };
  const u = await p.evaluate(() => localStorage.getItem('mueblefacil2.unidad')).catch(() => null), en = (v) => (/cm/.test(u ?? '') ? String(v / 10).replace('.', ',') : v);
  await poner(en(que.ancho - 20));
  igual((await actual()).modulos.find((m) => m.id === que.id).ancho, que.ancho - 20, `${que.codigo} pasa de ${que.ancho} a ${que.ancho - 20}`);
  ver(await p.getByText('cambió después de aprobar').isVisible(), 'la aprobación se cae');
  const d = await tres('-cambiado'), camb = comparar(d, 'cambiado');
  ver(/el diseño cambió después de aprobarlo/.test(camb.t.t.replace(/\s+/g, ' ')), 'la carpeta dice por qué volvió a borrador');
  const distintas = Object.keys(c.piezas).filter((k) => c.piezas[k].terminado !== camb.c.piezas[k]?.terminado);
  ver(distintas.length > 0 && distintas.every((k) => k.startsWith(`${que.codigo}-`)), `cambian ${distintas.length} piezas, todas de ${que.codigo}`);
  const hoja = (s) => s.split('\f').find((h) => h.includes(`${que.codigo} · ${que.nombre}`) && h.includes('Piezas separadas')) ?? '';
  const e = que.espesor, num = (s) => new RegExp(`(^|[^\\d,])${s}([^\\d,]|$)`, 'm');
  ver([que.ancho, que.ancho - 2 * e].every((v) => num(v).test(hoja(t.t))) && [que.ancho - 20, que.ancho - 20 - 2 * e].every((v) => num(v).test(hoja(camb.t.t)) ) && !num(que.ancho - 2 * e).test(hoja(camb.t.t)), 'las cotas del plano cambian con la medida');
  await poner(en(que.ancho)); igual(leerCSV((await bajar('Descargar CSV (Excel)', `${n}-vuelta.csv`)).r), cc.c, 'al volver a la medida, todo queda como estaba');
  igual(errores, [], 'sin errores en la consola');
  await p.context().close();
}

(async () => {
  const l = process.argv.slice(2), nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  await Promise.all(l.map((f) => revisar(nav, f).catch((e) => { fallas.push(`${f}: ${e.stack}`); })));
  await nav.close();
  console.log(`\n${bien} bien, ${fallas.length} mal`); fallas.forEach((f) => console.log('✗', f));
  writeFileSync(path.join(SALIDA, 'resultado.json'), JSON.stringify({ bien, fallas }, null, 2)); process.exit(fallas.length ? 1 : 0);
})();
