// La visita de Juan, de punta a punta y por la pantalla: equipo vacío, sin
// internet, configura el taller, levanta el cuarto, construye el mueble, cotiza,
// propone, aprueba y recupera. Se compara con pruebas/datos, que no se toca.
//   SALIDA=carpeta node pruebas/visita.cjs CLN-F KLA-F     (necesita dist/, pdftotext, pdfinfo, pdfimages)
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const { isDeepStrictEqual } = require('node:util');
const path = require('node:path');
const { guardado, irAPaso, escribir, revisar, anclar } = require('./contestar.cjs');

const PAGINA = 'file://' + path.resolve(__dirname, process.env.ARCHIVO ?? '../dist/index.html'), RAIZ = path.resolve(process.env.SALIDA ?? path.join(__dirname, 'salida-visita'));
const SIN_3D = () => { const f = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/i.test(t) ? null : f.call(this, t, ...a); }; };
const texto = (f, ...op) => execFileSync('pdftotext', [...op, f, '-'], { maxBuffer: 1e8 }).toString();
const paginas = (f) => Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [f]).toString())[1]);
const imagenes = (f) => execFileSync('pdfimages', ['-list', f]).toString().split('\n').filter((l) => /^\s+\d/.test(l)).length;
const num = (s) => Number(String(s).replace(/\./g, '').replace(',', '.'));

/** Dónde no son iguales, para no buscar a ojo. */
function difieren(a, b, r = '') { if (isDeepStrictEqual(a, b)) return []; if (a && b && typeof a === 'object' && typeof b === 'object') return [...new Set([...Object.keys(a), ...Object.keys(b)])].flatMap((k) => difieren(a[k], b[k], `${r}/${k}`)); return [`${r}: salió ${JSON.stringify(a)?.slice(0, 200)}, se esperaba ${JSON.stringify(b)?.slice(0, 200)}`]; }
/** Qué hay que hacer por pantalla además de medidas y sitio. Lo demás sale de la biblioteca. */
const ESPECIAL = {
  'CLN-F': { M6: { vuelo: 40 }, M7: { vuelo: 40 }, M8: { vuelo: 40 }, M9: { vuelo: 40 }, M12: { caja: 'Rovere' } },
  'KLA-F': { M1: { tubo: 150, maletero: 400 }, M2: { tubo: 150, maletero: 400 }, M3: { maletero: 400, lleva: 'Abierto', entrepanos: 5 } },
};
function leerCSV(f) {
  const l = readFileSync(f, 'utf8').replace(/^\uFEFF/, '').split('\r\n'), i = l.findIndex((s) => s.startsWith('POR MÓDULO')), j = l.findIndex((s) => s.startsWith('TODO EL PROYECTO')), k = l.findIndex((s) => s.startsWith('HERRAJES')), piezas = {};
  for (const s of l.slice(i + 2, j)) { const c = s.split(';'); if (c[16]) for (const q of c[16].split(' ')) piezas[q] = c.slice(3, 16).concat(c[17]).join(';'); }
  return { cabeza: l.slice(0, 6), piezas, herrajes: l.slice(k + 1).filter(Boolean).sort() };
}

async function visita(nav, cod) {
  const SALIDA = path.join(RAIZ, cod); mkdirSync(path.join(SALIDA, 'pantallas'), { recursive: true });
  const res = [], pedidos = [], errores = []; let punto = '';
  const ver = (si, que) => { res.push({ punto, bien: !!si, que }); console.log(cod, si ? '✓' : '✗', punto, que); return si; };
  const igual = (a, b, que) => ver(isDeepStrictEqual(a, b), isDeepStrictEqual(a, b) ? que : `${que}: ${difieren(a, b).slice(0, 6).join(' · ')}`);
  const abrir = async (antes) => {
    const c = await nav.newContext({ viewport: { width: 1366, height: 820 }, acceptDownloads: true, offline: true, deviceScaleFactor: 1 }); if (antes) await c.addInitScript(antes);
    const p = await c.newPage(); p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => errores.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); }); p.on('request', (r) => { if (!/^(file|blob|data):/.test(r.url())) pedidos.push(r.url()); });
    await p.goto(PAGINA); return p;
  };
  const ref = JSON.parse(readFileSync(path.resolve(__dirname, `datos/${cod}.json`), 'utf8'));
  let p = await abrir();
  const actual = async (q = p) => { await guardado(q); return q.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`))); };
  const paso = (q) => irAPaso(p, q), foto = (n) => p.screenshot({ path: path.join(SALIDA, 'pantallas', `${n}.png`) });
  const bajar = async (boton, f, q = p) => { const [d] = await Promise.all([q.waitForEvent('download', { timeout: 60000 }), boton.click()]); const r = path.join(SALIDA, f); await d.saveAs(r); return { r, nombre: d.suggestedFilename() }; };
  const boton = (n, q = p) => q.getByRole('button', { name: n, exact: true });
  const campo = async (en, etiqueta, v) => { const i = en.getByLabel(etiqueta, { exact: true }).last(); await i.fill(String(v).replace('.', ',')); await i.press('Enter'); };
  const panel = p.locator('.panel');
  const bloque = async (t) => { const d = panel.locator('details').filter({ has: p.locator('summary', { hasText: t }) }).first(); if ((await d.getAttribute('open')) === null) await d.locator('summary').click(); return d; };
  const total = async () => { await paso('Cotización'); return num((await p.locator('[data-total]').textContent()).replace(/[^\d.,]/g, '')); };

  // ---------- configuración del taller ----------
  punto = 'Configuración';
  ver(await p.locator('[data-configurar]').isVisible(), 'recién abierta dice que falta configurar el taller');
  await p.goto(PAGINA + '#/configuracion'); await p.locator('.configuracion').waitFor();
  const estados = () => p.locator('[data-punto-config]').evaluateAll((l) => Object.fromEntries(l.map((e) => [e.dataset.puntoConfig, e.dataset.estado])));
  const cero = await estados(); ver(Object.keys(cero).length === 10 && !Object.values(cero).includes('listo'), 'diez puntos y ninguno listo'); await foto('00-configuracion-vacia');
  const t = ref.taller, P = ref.precios, cf = p.locator('.configuracion');
  for (const [k, v] of [['Nombre del taller o profesional', t.nombre], ['NIT o cédula', t.nit], ['Teléfono del taller', t.telefono], ['Correo del taller', t.correo], ['Dirección del taller', t.direccion]]) await escribir(cf.getByLabel(k), v);
  await cf.getByLabel('Mi taller no usa logo').check();
  await boton('Poner unas de ejemplo para cambiarlas').click(); igual((await estados()).condiciones, 'ejemplo', 'las condiciones de ejemplo no cuentan como listas');
  await escribir(cf.getByLabel('Condiciones para las propuestas nuevas'), ref.propuesta.condiciones);
  for (const a of ['Blanco Nevado', 'Rovere']) await cf.getByRole('group', { name: 'Acabados que vende' }).getByRole('button', { name: a, exact: true }).click();
  await cf.getByLabel('Marca de herrajes').selectOption('bonuit');
  for (const [n, k] of [['Blanco Nevado de 18 mm', 'blanco|18'], ['Rovere de 18 mm', 'rovere|18'], ['Blanco Nevado de 6 mm', 'blanco|6'], ['Rovere de 6 mm', 'rovere|6']]) await campo(cf, n, P.laminas[k]);
  await campo(cf, 'Canto delgado', P.cantoCajaMetro); await campo(cf, 'Canto grueso', P.cantoFrenteMetro);
  for (const [n, v] of Object.entries(P.accesorios)) if (await cf.getByLabel(n, { exact: true }).count()) await campo(cf, n, v);
  await campo(cf, 'Espesor del canto delgado', ref.ajustes.cantoCaja); await boton('Esta es mi lámina').click(); await boton('Así corto yo').click();
  for (const [k, v] of [['Bisagras', 'Referencia de prueba B-1'], ['Rieles de cajón', 'Referencia de prueba R-1'], ['Manijas', 'Referencia de prueba M-1'], ['Tornillos y unión de las cajas', 'Referencia de prueba T-1']]) await escribir(cf.getByLabel(k, { exact: true }), v);
  await campo(cf, 'Mano de obra por módulo', P.manoObraModulo); await campo(cf, 'Mano de obra general', P.manoObraFija);
  await cf.getByRole('group', { name: 'Transporte', exact: true }).getByRole('button', { name: 'Se cobra', exact: true }).click(); await campo(cf, 'Cuánto cobra: transporte', 90000);
  await cf.getByRole('group', { name: 'Instalación', exact: true }).getByRole('button', { name: 'No se cobra aparte' }).click();
  await boton('Confirmar 30 %').click(); await cf.getByRole('group', { name: 'Impuestos', exact: true }).getByRole('button', { name: 'No lleva' }).click();
  igual([...new Set(Object.values(await estados()))], ['listo'], 'llena, los diez puntos están listos'); await foto('01-configuracion-lista');
  await p.goto(PAGINA + '#/parametros'); await p.locator('.parametros').waitFor(); await campo(p.locator('.parametros'), 'Entre dos frentes', 3);

  // ---------- 1. ambiente y cliente ----------
  punto = '1. Ambiente y cliente';
  await p.goto(PAGINA + '#/'); await boton('Crear proyecto').click(); const d = p.getByRole('dialog');
  await d.getByLabel('Nombre del proyecto').fill(ref.nombre); await d.getByLabel('Cliente').fill(ref.cliente.nombre); await d.getByLabel('Teléfono').fill(ref.cliente.telefono);
  for (const [k, v] of [['Ancho', 'ancho'], ['Fondo', 'fondo'], ['Alto', 'alto']]) await campo(d, k, ref.ambiente[v]);
  await d.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
  await paso('Ambiente');
  for (const q of ref.ambiente.puntos) {
    await boton({ agua: 'Agregar punto de agua', desague: 'Agregar desagüe', gas: 'Agregar punto de gas', electricidad: 'Agregar toma eléctrica' }[q.tipo]).click();
    const f = p.locator('fieldset.objeto').filter({ has: p.locator('legend', { hasText: /^(Toma|Punto|Desag)/ }) }).last();
    await f.getByLabel('Pared').selectOption(q.pared); await campo(f, 'Desde la esquina', q.desde); await campo(f, 'Altura desde el piso', q.altura);
  }
  await foto('02-ambiente');
  const sinId = (l) => l.map(({ id, ...x }) => x); let j = await actual();
  igual([{ ...j.ambiente, puntos: sinId(j.ambiente.puntos) }, j.cliente], [{ ...ref.ambiente, puntos: sinId(ref.ambiente.puntos) }, ref.cliente], 'cuarto, puntos y cliente quedan como en el plano');
  igual([j.taller.nombre, j.precios.manoObraFija, j.ajustes.cantoCaja, j.propuesta.condiciones], [t.nombre, P.manoObraFija, ref.ajustes.cantoCaja, ref.propuesta.condiciones], 'el proyecto nuevo ya trae la configuración del taller');

  // ---------- 2. construcción ----------
  punto = '2. Construcción'; await paso('Diseño');
  await p.locator('.herramientas').getByRole('button', { name: 'Mueble', exact: true }).click(); // el plano dibuja más rápido que el 3D
  const busca = p.getByLabel('Buscar mueble');
  for (const m of ref.modulos) {
    const e = ESPECIAL[cod][m.codigo] ?? {};
    await busca.fill(m.familia.nombre); await p.locator('.biblioteca').getByRole('button', { name: m.familia.nombre, exact: true }).click(); await panel.waitFor();
    const nom = panel.locator('.panel-cabeza input'); await nom.fill(m.nombre); await nom.press('Enter');
    if (e.lleva) await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText(e.lleva, { exact: true }).click();
    const q = await bloque('Medidas'); for (const [k, v] of [['Ancho', m.ancho], ['Alto', m.alto], ['Fondo', m.fondo]]) { const i = q.getByLabel(k, { exact: true }); if (await i.count() && !(await i.isDisabled()) && num(await i.inputValue()) !== v) await campo(q, k, v); }
    if (e.maletero) await campo(await bloque('Cómo se arma'), 'Alto del maletero, por dentro', e.maletero);
    if (e.vuelo) await campo(await bloque('Cómo se arma'), 'Sale al frente', e.vuelo);
    if (e.caja) await (await bloque('Material y color')).getByRole('group', { name: 'Mueble por fuera y por dentro' }).getByRole('button', { name: e.caja, exact: true }).click();
    if (e.tubo) await campo(await bloque('Reglas de taller'), 'Tubo, bajo el tablero', e.tubo);
    if (e.entrepanos) { const g = panel.getByRole('group', { name: '¿Cuántos entrepaños?' }); for (let n = 0; n < 12; n++) { const v = Number(await g.locator('output').textContent()); if (v === e.entrepanos) break; await g.getByRole('button', { name: v < e.entrepanos ? /^Agregar/ : /^Quitar/ }).click(); } }
    const u = await bloque('Ubicación'); if (m.y !== num(await u.getByLabel('Altura desde el piso', { exact: true }).inputValue().catch(() => String(m.y)))) await campo(u, 'Altura desde el piso', m.y); await campo(u, 'Desde la esquina izquierda', m.x);
  }
  await busca.fill(''); await p.locator('.herramientas').getByRole('button', { name: '3D', exact: true }).click(); await p.waitForTimeout(1200); await foto('03-diseno'); await p.locator('.herramientas').getByRole('button', { name: 'Mueble', exact: true }).click(); j = await actual();

  // ---------- 3. medidas y posiciones ----------
  punto = '3. Medidas y posiciones';
  const sitio = (l) => l.map((m) => [m.codigo, m.nombre, m.familia.id, m.ancho, m.alto, m.fondo, m.x, m.y, m.z, m.giro, m.materialCaja, m.materialFrente]);
  igual(sitio(j.modulos), sitio(ref.modulos), `los ${ref.modulos.length} muebles con las medidas, el sitio y el color del plano`);
  const rp = await abrir(); await rp.getByLabel('Archivo del proyecto').setInputFiles(path.resolve(__dirname, `datos/${cod}.json`)); await rp.waitForSelector('.diseno'); await irAPaso(rp, 'Entregar');
  const cRef = leerCSV((await bajar(boton('Descargar CSV (Excel)', rp), 'referencia.csv', rp)).r); await rp.context().close();
  await paso('Entregar'); const csv0 = await bajar(boton('Descargar CSV (Excel)'), `${cod}-lista-de-corte-BORRADOR.csv`), c0 = leerCSV(csv0.r);
  igual(c0.piezas, cRef.piezas, `las ${Object.keys(cRef.piezas).length} piezas son las del proyecto de referencia, una por una`); igual(c0.herrajes, cRef.herrajes, 'y los herrajes también');
  ver(!(await p.locator('.aviso.error').filter({ hasText: 'Antes de entregar' }).count()), 'ningún mueble tiene medidas imposibles');

  // ---------- barras ----------
  if (cod === 'KLA-F') {
    punto = 'Barras de colgar'; await paso('Diseño');
    for (const [m, k] of [['A1 Ropa larga', 1], ['A2 Ropa corta y gavetas', 2]]) {
      await p.locator('.muebles button').filter({ hasText: m }).first().click(); const g = panel.getByRole('group', { name: 'Nivel que va a cambiar' });
      if (await g.count()) await g.getByText(k === 1 ? '1 (abajo)' : String(k), { exact: true }).click();
      await campo(panel, 'Barra B1: altura desde el piso', 1800);
    }
    await foto('04-barras'); j = await actual();
    igual(j.modulos.map((m) => m.zonas[0].niveles.map((n) => n.barras ?? null)), [[[1800]], [null, [1800]], [null]], 'las dos barras quedan a 1800 mm del piso, cada una en su nivel');
    const i = panel.getByLabel('Barra B1: altura desde el piso'); await i.fill('300'); await i.press('Enter'); await p.waitForTimeout(150);
    igual((await actual()).modulos[1].zonas[0].niveles[1].barras, [1800], 'no deja ponerla donde están las gavetas');
  }

  // ---------- borradores ----------
  punto = 'Borradores'; await paso('Entregar');
  igual(await boton('Descargar propuesta').count(), 0, 'con cosas por definir no hay propuesta definitiva'); { const f = (await p.locator('.propuesta .aviso li').allInnerTexts()).join(' | '); ver(cod === 'KLA-F' ? /^\S+ precios? en/.test(f) : /Revisar en/.test(f) && /quién pone/.test(f) && /zona húmeda/.test(f), `y dice cuáles: ${f}`); }
  if (cod === 'CLN-F') { const b = await bajar(boton('Descargar borrador'), `${cod}-propuesta-BORRADOR.pdf`), s = texto(b.r); ver(/BORRADOR/.test(b.nombre) && s.split('\f').slice(0, -1).every((h) => /BORRADOR/.test(h)) && /Pendiente de definir/.test(s), 'la propuesta sale marcada en todas las hojas y dice qué está pendiente'); }
  const tb = await bajar(boton('PDF para el taller'), `${cod}-taller-BORRADOR.pdf`), eb = await bajar(boton('Etiquetas'), `${cod}-etiquetas-BORRADOR.pdf`);
  ver(/BORRADOR/.test(tb.nombre) && texto(tb.r).split('\f').slice(0, -1).every((h) => /BORRADOR · NO CORTAR/.test(h)), 'la carpeta del taller dice BORRADOR · NO CORTAR en todas las hojas');
  ver(texto(eb.r).split('\f').slice(0, -1).every((h) => /BORRADOR/.test(h)), 'las etiquetas también'); ver(/^"?BORRADOR · NO CORTAR/.test(c0.cabeza[0]), 'y el CSV, en la primera fila');

  // ---------- lo que contesta una persona ----------
  punto = 'Equipos y zona húmeda'; await revisar(p); const LLEVA = { M3: 'cliente', M6: ['cliente', 'no'], M8: 'cliente', M14: 'no' };
  if (cod === 'CLN-F') {
    for (const [m, q] of Object.entries(LLEVA)) for (const [i, v] of [q].flat().entries()) await p.locator('[data-parte=equipos] .campo').filter({ has: p.locator('label', { hasText: new RegExp(`^${m} ·`) }) }).locator('select').nth(i).selectOption(v);
    await foto('05-revision');
  }
  await paso('Cotización');
  for (const e of await p.locator('.precio').all()) { const i = e.locator('input'); if (await i.inputValue() === '0') { const n = await e.locator('label').textContent(); await i.fill(String(P.accesorios[n] ?? 50000)); await i.press('Enter'); } }
  await foto('06-cotizacion');

  // ---------- 9. propuesta ----------
  punto = '9. Propuesta comercial'; const valor = await total(); await paso('Entregar');
  await escribir(p.getByLabel('Presentación'), ref.propuesta.presentacion); const g = p.getByRole('group', { name: 'Imágenes de la propuesta' }); for (const n of ['abiert', 'arriba']) { const x = g.getByLabel(new RegExp(n, 'i')).first(); if (await x.count()) await x.check(); }
  igual(await p.locator('.propuesta .aviso li').allInnerTexts(), [], 'no le falta nada');
  if (cod === 'CLN-F') {
    const poza = () => p.locator('[data-parte=equipos] .campo').filter({ has: p.locator('label', { hasText: /^M6 · Lavaplatos/ }) }).locator('select');
    await poza().selectOption('taller'); const con = texto((await bajar(p.getByRole('button', { name: /^Descargar (propuesta|borrador)$/ }), 'con-poza.pdf')).r).replace(/\s+/g, ' '), si = /Incluye estos equipos: (.*?)\. No incluye: (.*?)\./.exec(con) ?? [];
    ver(/Lavaplatos/.test(si[1]) && !/Nevera|Estufa|Campana|Grifería/.test(si[1]) && !/Lavaplatos de/.test(si[2]), `si la poza la pone el taller, esa y solo esa sale incluida: ${si[1]}`); await poza().selectOption('cliente'); await guardado(p);
  }
  const pr = await bajar(boton('Descargar propuesta'), `${cod}-propuesta.pdf`), s = texto(pr.r), junto = s.replace(/\s+/g, ' ');
  ver(!/BORRADOR/.test(s + pr.nombre) && !/NaN|undefined|null|\[object/.test(s), 'sale sin marca de borrador y sin basura');
  ver(junto.includes(ref.cliente.nombre) && junto.includes(t.nombre) && junto.split(`$ ${valor.toLocaleString('es-CO')}`).length === 3, `trae cliente, taller y el mismo valor de la cotización (${valor})`);
  ver(imagenes(pr.r) >= 4, `lleva ${imagenes(pr.r)} imágenes`); ver(/No incluye impuestos/.test(junto), 'dice qué pasa con los impuestos');
  if (cod === 'CLN-F') {
    // las condiciones del encargo dicen que no van equipos ni poza: lo que se contestó dice lo mismo
    ver(!/Incluye estos equipos/.test(junto), 'no dice que incluya ningún equipo');
    const no = /No incluye: (.*?)\. No incluye impuestos/.exec(junto)?.[1] ?? '';
    ver(['Nevera', 'Lavaplatos', 'Grifería', 'Estufa', 'Campana'].every((x) => new RegExp(x, 'i').test(no)), `y nombra los cinco que no van: ${no}`);
    ver(/Que se vean ahí no quiere decir que estén incluidos/.test(junto), 'y aclara que verse en el dibujo no es estar incluido');
  }

  // ---------- 14. aprobación ----------
  punto = '14. Aprobación'; await boton('Aprobar para el taller').click();
  ver(await p.getByRole('dialog').getByText('anclaje contra vuelco').isVisible() && !(await p.getByRole('dialog').getByRole('button', { name: 'Aprobar' }).count()), 'con el anclaje pendiente no hay botón para aprobar'); await foto('07-anclaje-pendiente');
  await p.getByRole('dialog').getByRole('button', { name: 'Cerrar' }).click(); await anclar(p);
  await boton('Aprobar para el taller').click(); const dlg = p.getByRole('dialog'), marcas = dlg.locator('input[type=checkbox]'), cuantas = await marcas.count();
  for (let i = 0; i < cuantas - 1; i++) await marcas.nth(i).check(); ver(await dlg.getByRole('button', { name: 'Aprobar' }).isDisabled(), 'sin confirmar lo que los planos no traen, no aprueba');
  await marcas.nth(cuantas - 1).check(); await dlg.getByRole('button', { name: 'Aprobar' }).click(); await guardado(p); await foto('08-aprobado');

  // ---------- 10, 11 y 12 ----------
  const papeles = async (x) => ({ t: await bajar(boton('PDF para el taller'), `${cod}-taller${x}.pdf`), e: await bajar(boton('Etiquetas'), `${cod}-etiquetas${x}.pdf`), c: await bajar(boton('Descargar CSV (Excel)'), `${cod}-lista-de-corte${x}.csv`) });
  const L = await papeles(''), tt = texto(L.t.r, '-layout'), lis = tt.replace(/\s+/g, ' '), csv = leerCSV(L.c.r), cods = Object.keys(csv.piezas).sort();
  punto = '10. PDF de taller'; ver(!/BORRADOR/.test(tt) && /Aprobado para el taller/.test(tt), 'aprobado, sin marca de borrador'); ver(!/NaN|undefined|\[object/.test(tt), 'sin basura');
  igual([...new Set(tt.match(/\bM\d+-\d\d\b/g))].sort(), cods, `las ${cods.length} piezas del CSV están en la carpeta, ni una más`);
  ver(ref.modulos.filter((m) => m.tipo !== 'equipo').every((m) => lis.includes(`${m.codigo} · ${m.nombre}`)), 'cada mueble tiene su plano'); ver(/Ana Ruiz, instaladora/.test(lis) && /Solución de prueba escrita por la responsable/.test(lis), 'el anclaje sale con quien lo definió');
  ver(/Referencia de prueba B-1/.test(lis), 'salen las referencias de herrajes del taller');
  if (cod === 'CLN-F') { ver(/Blanco Nevado RH/.test(tt) && /Silicona neutra/.test(lis) && /Protector de aluminio/.test(lis) && /el sifón lo conecta el plomero/.test(lis), 'la zona húmeda sale con RH, sellado, protector y alcance'); ver(csv.herrajes.some((x) => /Sellado/.test(x)) && csv.herrajes.some((x) => /Protector/.test(x)) && Object.values(csv.piezas).some((x) => /RH/.test(x)), 'y está en la lista de corte y de herrajes'); }
  else { ver(/Barras de colgar/.test(tt) && (tt.match(/B1\s+nivel [12]\s+1\.?800/g) ?? []).length === 2, 'las dos barras salen en la tabla con nivel y altura'); ver((lis.match(/B1 a 1\.?800/g) ?? []).length >= 4, 'y rotuladas en los planos'); }
  punto = '11. Etiquetas'; igual((texto(L.e.r).match(/\bM\d+-\d\d\b/g) ?? []).sort(), cods, 'una etiqueta por pieza, con los mismos códigos'); { const q = texto(L.e.r).replace(/\s+/g, ' '); ver(ref.modulos.filter((m) => cods.some((k) => k.startsWith(`${m.codigo}-`))).every((m) => q.includes(`${m.nombre} · ${ref.nombre}`)), 'con el nombre del mueble y del proyecto completos'); } ver(!/BORRADOR/.test(texto(L.e.r)), 'sin marca de borrador');
  punto = '12. CSV'; ver(/APROBADO PARA EL TALLER/.test(csv.cabeza[0]) && /Fecha de aprobación/.test(csv.cabeza[1]) && /Identificación del diseño: \w{4}-/.test(csv.cabeza[2]), `arriba trae aprobación, fecha e identificación: ${csv.cabeza.slice(0, 3).join(' | ')}`);
  ver(tt.includes(/Identificación del diseño: ([\w-]+)/.exec(csv.cabeza[2])[1]), 'la misma identificación está en la carpeta');

  // ---------- 6, 7, 8 y 13 ----------
  punto = '6. Guardado y recarga'; const antes = await actual(); await p.reload(); await p.locator('.pasos-nav').waitFor(); igual(await actual(), antes, 'al recargar queda idéntico y aprobado');
  punto = '7. Exportar e importar'; const cop = await bajar(boton('Guardar copia (JSON)'), `${cod}.json`), { id: _, ...sin } = antes;
  await p.goto(PAGINA + '#/'); await p.getByLabel('Archivo del proyecto').setInputFiles(cop.r); await p.waitForSelector('.diseno'); { const { id, nombre, ...x } = await actual(), { nombre: _n, ...y } = sin; igual(x, y, 'importado aquí mismo entra aparte e idéntico'); }
  punto = '8. Navegador limpio'; const o = await abrir(); await o.getByLabel('Archivo del proyecto').setInputFiles(cop.r); await o.waitForSelector('.diseno'); { const { id, ...x } = await actual(o); igual(x, sin, 'en un navegador limpio entra idéntico'); }
  await irAPaso(o, 'Entregar'); ver(await o.getByText('Aprobado para el taller el').isVisible(), 'y sigue aprobado'); await o.context().close();
  punto = '13. Copia general'; await p.goto(PAGINA + '#/'); const todo = await bajar(boton('Guardar copia de todo'), `${cod}-copia-general.json`), l = await abrir();
  await l.getByLabel('Archivo de la copia').setInputFiles(todo.r); await l.getByRole('dialog').getByRole('button', { name: 'Traer la copia' }).click(); await l.getByText(ref.nombre).first().waitFor();
  const dep = (q) => q.evaluate(() => Object.fromEntries(Object.entries(localStorage).filter(([k]) => /^mueblefacil2\.(proyecto|parametros|taller|precios|configuracion|acabados|familias)/.test(k)).map(([k, v]) => [k, JSON.parse(v)]).filter(([, v]) => !v.ejemplo))); // cada equipo nuevo trae su propio ejemplo
  igual(await dep(l), await dep(p), 'trae proyectos, precios, parámetros, datos y configuración del taller'); await l.goto(PAGINA + '#/configuracion'); igual([...new Set(await l.locator('[data-punto-config]').evaluateAll((q) => q.map((e) => e.dataset.estado)))], ['listo'], 'y la configuración sigue lista'); await l.context().close();

  // ---------- 4 y 5 ----------
  punto = '4. Cambio y restablecimiento'; await p.goto(PAGINA + `#/${antes.id}/diseno`); await p.waitForSelector('.diseno');
  const que = ref.modulos.find((m) => /gavet/i.test(m.nombre)), ancho = async (v) => { await paso('Diseño'); await p.locator('.muebles button').filter({ hasText: que.nombre }).first().click(); await campo(await bloque('Medidas'), 'Ancho', v); await guardado(p); };
  await ancho(que.ancho - 50); igual((await actual()).modulos.find((m) => m.codigo === que.codigo).ancho, que.ancho - 50, `${que.codigo} pasa de ${que.ancho} a ${que.ancho - 50}`);
  punto = '14. Aprobación'; await paso('Entregar'); ver(await p.getByText('cambió después de aprobar').isVisible(), 'al cambiar el diseño la aprobación se cae y lo dice');
  punto = '5. Actualización'; const C = await papeles('-cambiado'), ct = texto(C.t.r, '-layout'), cc = leerCSV(C.c.r), v2 = await total(); await paso('Entregar');
  const otras = Object.keys(csv.piezas).filter((k) => csv.piezas[k] !== cc.piezas[k]); ver(otras.length > 0 && otras.every((k) => k.startsWith(`${que.codigo}-`)), `cambian ${otras.length} piezas y todas son de ${que.codigo}`);
  ver(v2 !== valor, `el valor pasa de ${valor} a ${v2}`); if (cod === 'KLA-F') ver(!isDeepStrictEqual(cc.herrajes, csv.herrajes), 'cambian los herrajes: el tubo es más corto'); else ver(cc.herrajes.join() !== csv.herrajes.join(), 'cambian los herrajes: perfil y mesón son más cortos');
  ver(/BORRADOR · NO CORTAR/.test(ct) && /cambió después de aprobarlo/.test(ct.replace(/\s+/g, ' ')) && /BORRADOR · NO CORTAR/.test(cc.cabeza[0]), 'carpeta y CSV vuelven a BORRADOR y dicen por qué');
  ver(ct.split('\f').some((h) => h.includes(`${que.codigo} · `) && new RegExp(`(^|\\D)${que.ancho - 50}(\\D|$)`).test(h)), 'el plano lleva la medida nueva');
  punto = '4. Cambio y restablecimiento'; await ancho(que.ancho); await paso('Entregar'); const vuelta = leerCSV((await bajar(boton('Descargar CSV (Excel)'), 'vuelta.csv')).r); igual([vuelta.piezas, vuelta.herrajes, await total()], [csv.piezas, csv.herrajes, valor], 'al volver a la medida, piezas, herrajes y valor quedan como estaban');

  // ---------- sin 3D ----------
  punto = 'Sin WebGL'; const n = await abrir(SIN_3D); await n.getByLabel('Archivo del proyecto').setInputFiles(cop.r); await n.waitForSelector('.diseno'); await irAPaso(n, 'Entregar');
  const s3 = await bajar(boton('Descargar propuesta', n), `${cod}-propuesta-sin-3D.pdf`, n), ts = texto(s3.r); ver(!/BORRADOR/.test(ts + s3.nombre) && imagenes(s3.r) >= 3 && /lleva planos en vez de imágenes/.test(ts.replace(/\s+/g, ' ')), 'la propuesta sale definitiva, con planos 2D'); await n.context().close();
  punto = 'Sin internet'; igual(pedidos, [], 'todo se hizo sin internet y sin pedir nada afuera'); igual(errores.filter((e) => !/WebGL/i.test(e)), [], 'sin errores en la consola');
  punto = 'Hojas'; for (const f of [pr.r, L.t.r, L.e.r, s3.r]) { const h = texto(f, '-layout').split('\f').slice(0, -1); ver(h.length === paginas(f) && h.every((x) => x.replace(/\s/g, '').length > 60), `${path.basename(f)}: ${h.length} hojas, ninguna vacía`); }
  writeFileSync(path.join(SALIDA, 'resultado.json'), JSON.stringify({ proyecto: ref.nombre, valor, hojas: { propuesta: paginas(pr.r), taller: paginas(L.t.r), etiquetas: paginas(L.e.r) }, piezas: cods.length, comprobaciones: res }, null, 1));
  await p.context().close(); return res;
}

(async () => {
  const l = process.argv.slice(2).length ? process.argv.slice(2) : ['CLN-F', 'KLA-F'], t0 = Date.now(), nav = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const r = await Promise.all(l.map((c) => visita(nav, c).catch((e) => { console.log(`${c} ✗ se detuvo: ${e.stack.slice(0, 900)}`); return [{ bien: false, que: `${c} se detuvo` }]; })));
  await nav.close(); const todas = r.flat(), mal = todas.filter((q) => !q.bien);
  console.log(`\n${todas.length - mal.length} bien, ${mal.length} mal, ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(mal.length ? 1 : 0);
})();
