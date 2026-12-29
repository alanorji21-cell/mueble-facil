// Recorrido completo en el navegador, sobre el archivo ya compilado y abierto
// con doble clic (file://): los 11 criterios de aceptación.
//   npm run build && npm run recorrido
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, rmSync, writeFileSync } = require('node:fs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');
const { isDeepStrictEqual } = require('node:util');

const PAGINA = 'file://' + path.resolve(__dirname, '../dist/index.html');
const SALIDA = path.resolve(__dirname, 'salida');
rmSync(SALIDA, { recursive: true, force: true });
mkdirSync(SALIDA, { recursive: true });

/** Los dibujos van como líneas, así que el peso ya no dice nada: se mira que estén los planos. */
const carpetaCompleta = (pdf) => { const t = execFileSync('pdftotext', ['-', '-'], { input: pdf, maxBuffer: 1e8 }).toString(); return ['Plano general', 'Piezas separadas', 'Paso 1 de', 'Plan de corte'].every((s) => t.includes(s)); };
let bien = 0;
const fallas = [];
const ver = (si, que) => { if (si) bien++; else { fallas.push(que); console.log('  ✗', que); } };
const plano = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));
const igual = (a, b, que) => ver(isDeepStrictEqual(plano(a), plano(b)), `${que}: salió ${JSON.stringify(a)}, se esperaba ${JSON.stringify(b)}`);

/** Busca un mueble en la lista de la izquierda y lo agrega. */
const agregar = async (p, nombre) => {
  const b = p.getByLabel('Buscar mueble');
  await b.fill(nombre);
  await p.locator('.biblioteca').getByRole('button', { name: nombre, exact: true }).click();
  await p.locator('.ve-dibujo, .ve-muebles, .ve-ajustes').waitFor();
  if (await b.isVisible()) await b.fill('');
};

const partes = {
  async principal(nav) {
    const { p, errores } = await nav({ width: 1440, height: 900 });
    const campo = (n) => p.locator('.panel').getByLabel(n, { exact: true });
    const poner = async (n, v) => { await campo(n).fill(String(v)); await campo(n).press('Enter'); };
    const paso = async (n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await p.waitForTimeout(100); };
    const guardado = () => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
    const proyecto = () => p.evaluate(() => {
      const id = location.hash.split('/')[1];
      return JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${id}`));
    });
    const foto3d = async () => { await p.waitForTimeout(500); return (await p.locator('[data-vista="3d"] canvas').screenshot()).toString('base64'); };
    const vista = (n) => p.locator('.herramientas').getByRole('button', { name: n, exact: true }).click();
    const bajar = async (boton, nombre) => {
      const [d] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: boton }).click()]);
      await d.saveAs(path.join(SALIDA, nombre));
      return readFileSync(path.join(SALIDA, nombre));
    };

    // 1 y 2. proyecto y ambiente
    await p.goto(PAGINA);
    ver(await p.getByText('Ejemplo: apartaestudio').isVisible(), 'el ejemplo está desde el primer día');
    await p.getByRole('button', { name: 'Crear proyecto' }).click();
    const dlg = p.getByRole('dialog');
    await dlg.getByLabel('Nombre del proyecto').fill('Alcoba y cocina');
    await dlg.getByLabel('Cliente').fill('Cliente Ñandú');
    await dlg.getByLabel('Ancho').fill('4000');
    await dlg.getByLabel('Fondo').fill('-5'); await dlg.getByLabel('Alto').click();
    ver(await dlg.getByText('no sirve').isVisible(), 'un ambiente negativo se rechaza con mensaje');
    await dlg.getByLabel('Fondo').fill('3500');
    await dlg.getByRole('button', { name: 'Crear proyecto' }).click();
    await p.waitForSelector('.diseno');
    await guardado();
    igual((await proyecto()).ambiente, { entrante: null, aberturas: [], obstaculos: [], puntos: [], ancho: 4000, fondo: 3500, alto: 2400 }, 'ambiente');

    // 3. varios tipos de mueble
    for (const n of ['Nevera', 'Bajo de lavaplatos', 'Módulo aéreo']) await agregar(p, n);
    await guardado();
    igual((await proyecto()).modulos.map((m) => m.tipo), ['equipo', 'base', 'aereo'], 'se insertan muebles y equipos de la biblioteca');
    for (let k = 0; k < 3; k++) await p.getByRole('button', { name: 'Deshacer' }).click();
    ver(await p.getByText('Toque un mueble de arriba').isVisible(), 'deshacer los quita todos');
    for (const n of ['Módulo base', 'Módulo aéreo', 'Clóset']) await agregar(p, n);
    await p.locator('.muebles').getByText('Módulo base', { exact: true }).click();

    // 4 y 5. cambiar medidas y componentes: cambian el 3D y los dibujos
    const antes3d = await foto3d();
    await poner('Ancho', 700);
    const luego3d = await foto3d();
    ver(antes3d !== luego3d, 'el 3D cambia con el ancho');
    await p.getByRole('button', { name: 'Agregar: ¿Cuántos entrepaños?' }).click();
    await p.locator('.panel').getByRole('group', { name: '¿Cuántas puertas?', exact: true }).getByText('Una').click();
    ver(luego3d !== (await foto3d()), 'el 3D cambia con las puertas');
    await vista('Frente');
    const cotas = () => p.locator('.lienzo svg [data-cota]').evaluateAll((l) => l.map((x) => x.dataset.cota));
    ver((await cotas()).includes('700'), 'la vista frontal acota 700');
    await vista('Arriba');
    ver((await cotas()).includes('700') && (await cotas()).includes('4000'), 'la planta acota el mueble y el cuarto');
    await poner('Ancho', 750);
    ver((await cotas()).includes('750') && !(await cotas()).includes('700'), 'la planta se actualiza sola');
    await poner('Ancho', -20);
    ver(await p.locator('.panel [role=alert]').getByText('no sirve').isVisible(), 'un ancho negativo se rechaza con mensaje');
    igual(await campo('Ancho').inputValue(), '750', 'y conserva el anterior');
    await vista('Mueble');
    ver((await cotas()).includes('750'), 'el plano del mueble acota 750');

    // imposible: avisa y no lo calla en el corte
    await p.locator('.panel').getByRole('group', { name: 'Este nivel lleva' }).getByText('Cajones').click();
    await campo('Alto').fill('720'); await campo('Alto').press('Enter');
    for (let k = 0; k < 5; k++) await p.getByRole('button', { name: 'Agregar: ¿Cuántos cajones?' }).click();
    ver(await p.locator('.panel [role=alert]').getByText('No se hizo el cambio').isVisible(), 'ocho cajones en un bajo de 720 no se aplican y se explica');
    const van = (await proyecto()).modulos[0].zonas[0].niveles[0].cajones;
    ver(van >= 2 && van < 8 && (await p.locator('.muebles em.error').count()) === 0, 'el mueble queda como estaba');
    await poner('Alto', 260);
    ver(await p.locator('.panel .aviso.error').first().isVisible() && await p.locator('.muebles em.error').isVisible(), 'si por las medidas ya no cabe, avisa y lo marca en la lista');
    await p.getByRole('button', { name: 'Deshacer' }).click();
    igual(await p.locator('.muebles em.error').count(), 0, 'deshacer quita el error');
    await p.getByRole('button', { name: 'Rehacer' }).click();
    igual(await campo('Alto').inputValue(), '260', 'rehacer lo vuelve a poner');
    while ((await campo('Alto').inputValue()) !== '900' || (await p.getByRole('button', { name: 'Agregar: ¿Cuántos cajones?' }).count())) await p.getByRole('button', { name: 'Deshacer' }).click();

    // mover con el imán, en planta
    await vista('Arriba');
    const g = p.locator('.lienzo svg [data-mueble="Clóset"]');
    const c = await g.boundingBox();
    await p.mouse.move(c.x + c.width / 2, c.y + c.height - 8);
    await p.mouse.down(); await p.mouse.move(c.x + c.width / 2 + 40, c.y + 60, { steps: 6 }); await p.mouse.move(c.x + c.width / 2 + 400, c.y + c.height - 4, { steps: 8 }); await p.mouse.up();
    await guardado();
    let q = await proyecto();
    const closet = q.modulos.find((m) => m.tipo === 'closet');
    igual([closet.x, closet.z], [2400, 0], 'el clóset se pega a la esquina derecha');
    await p.getByRole('button', { name: 'Deshacer' }).click(); await guardado();
    ver((await proyecto()).modulos.find((m) => m.tipo === 'closet').x !== 2400, 'todo el arrastre se deshace de una vez');
    await p.getByRole('button', { name: 'Rehacer' }).click();

    // solapar y sacar: avisa
    await p.locator('.muebles').getByText('Clóset', { exact: true }).click();
    await poner('Desde la esquina izquierda', 300);
    ver(await p.locator('.panel .aviso.error').getByText('se montan').first().isVisible(), 'avisa el choque');
    await p.getByRole('button', { name: 'A la derecha' }).click();
    igual(await p.locator('.panel .aviso.error').count(), 0, 'sin choque no hay aviso');
    await poner('Ancho', 1700);
    ver(await p.locator('.panel .aviso.error').getByText('se sale').isVisible(), 'avisa si se sale del cuarto');
    await poner('Ancho', 1600);

    // tocar y arrastrar en 3D
    await vista('3D'); await p.waitForTimeout(400);
    await p.locator('.encuadres').getByText('Frente').click(); await p.waitForTimeout(300);
    const l = await p.locator('[data-vista="3d"]').boundingBox();
    await p.mouse.click(l.x + 12, l.y + 12);
    ver(await p.getByText('Elija un mueble en el dibujo').isVisible(), 'tocar afuera quita la selección');
    await p.mouse.click(l.x + l.width / 2 + 120, l.y + l.height / 2);
    ver(await p.locator('.panel').isVisible(), 'tocar un mueble en 3D lo elige');

    // duplicar y eliminar
    await p.locator('.muebles').getByText('Módulo aéreo', { exact: true }).click();
    await p.locator('.panel').getByRole('button', { name: 'Duplicar' }).click();
    ver(await p.locator('.muebles').getByText('Módulo aéreo 2').isVisible(), 'duplicar crea otro con su nombre');
    await p.keyboard.press('Delete');
    igual(await p.locator('.muebles li').count(), 3, 'suprimir lo elimina');

    // 6. la lista de corte sigue al mueble
    await paso('Lista de corte');
    const seccion = p.locator('.mueble-corte').filter({ hasText: 'Módulo base' });
    const fila = async (n) => (await seccion.locator('tr').filter({ has: p.getByRole('cell', { name: n, exact: true }) }).locator('td').allTextContents()).slice(1, 5);
    igual(await fila('Entrepaño'), ['2', '714', '542', '18'], 'entrepaños del bajo de 750');
    igual(await fila('Puerta'), ['1', '728', '746', '18'], 'puerta única del bajo de 750');
    igual(await fila('Refuerzo trasero'), ['1', '714', '100', '18'], 'refuerzo de atrás');
    const total = await p.evaluate(() => [...document.querySelectorAll('.mueble-corte td b')].reduce((s, x) => s + Number(x.textContent), 0));
    await p.getByRole('button', { name: 'Todo junto' }).click();
    const junto = await p.evaluate(() => [...document.querySelectorAll('.desliza td b')].reduce((s, x) => s + Number(x.textContent), 0));
    igual(junto, total, 'el total tiene las mismas piezas que los muebles');
    const csv = (await bajar('Descargar CSV', 'corte.csv')).toString('utf8');
    ver(csv.includes('Módulo base;Entrepaño;2;714;542;18;Blanco Nevado'), 'el CSV trae el entrepaño correcto');

    // cotización
    await paso('Cotización');
    ver(await p.getByText('Falta el precio de:').isVisible(), 'avisa que faltan precios');
    igual(await p.locator('[data-total]').textContent(), '$ 0', 'sin precios vale cero');
    const antes = await p.getByLabel('Mano de obra general').inputValue();
    igual(antes, '0', 'mano de obra en cero');
    await p.getByLabel('Mano de obra general').fill('1.000.000'); await p.getByLabel('Mano de obra general').press('Enter');
    igual((await p.locator('[data-total]').textContent()).replace(/\s/g, ' '), '$ 1.300.000', 'mano de obra más 30 % de ganancia');
    await p.getByRole('button', { name: 'Agregar otro costo' }).click();
    await p.getByLabel('Qué es').fill('Transporte'); await p.getByLabel('Valor de cada uno').fill('100000'); await p.getByLabel('Valor de cada uno').press('Enter');
    igual((await p.locator('[data-total]').textContent()).replace(/\s/g, ' '), '$ 1.430.000', 'otro costo entra en la cuenta');

    // 7. recargar
    await paso('Diseño'); await guardado();
    q = await proyecto();
    await p.reload(); await p.waitForSelector('.diseno');
    igual(await p.locator('.muebles li').count(), 3, 'al recargar siguen los muebles');
    igual(await proyecto(), q, 'y nada cambió');
    // recargar enseguida de un cambio, sin esperar al guardado
    await p.locator('.muebles').getByText('Módulo base', { exact: true }).click();
    await poner('Alto', 910); await p.reload(); await p.waitForSelector('.diseno');
    igual((await proyecto()).modulos[0].alto, 910, 'un cambio de último segundo no se pierde');

    // 8. exportar
    await paso('Entregar');
    const json = JSON.parse((await bajar('Guardar copia', 'proyecto.json')).toString('utf8'));
    igual(json, await proyecto(), 'el JSON es el proyecto');
    const pdf = await bajar(/^Descargar (propuesta|borrador)$/, 'ficha.pdf');
    ver(pdf.subarray(0, 5).toString() === '%PDF-' && pdf.length > 50000, 'el PDF sale con imagen');
    const jpg = await bajar('Descargar imagen', 'diseno.jpg');
    ver(jpg[0] === 0xff && jpg[1] === 0xd8 && jpg.length > 30000, 'la imagen sale');

    // presentación
    await p.getByRole('button', { name: 'Presentar' }).click();
    ver(await p.locator('.presentacion').getByRole('heading', { name: 'Alcoba y cocina' }).isVisible(), 'presentación con el nombre');
    igual(await p.locator('.panel, .lado-izq, .barra').count(), 0, 'sin controles de diseño');
    await p.waitForTimeout(600); await p.screenshot({ path: path.join(SALIDA, 'presentacion.png') });
    await p.keyboard.press('Escape');

    // proyectos: renombrar, duplicar, eliminar, importar
    await p.getByRole('button', { name: 'Volver a mis proyectos' }).click();
    const li = (n) => p.locator('.proyectos li').filter({ has: p.getByText(n, { exact: true }) });
    await li('Alcoba y cocina').getByText('Renombrar').click();
    await p.getByRole('dialog').getByLabel('Nombre').fill('Apto 302'); await p.getByRole('button', { name: 'Guardar nombre' }).click();
    await li('Apto 302').getByText('Duplicar').click();
    igual(await p.locator('.proyectos li').count(), 3, 'duplicar proyecto');
    const taller = await p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.precios')));
    igual([taller.manoObraFija, taller.margen, taller.accesorios], [1000000, 30, {}], 'solo se recuerdan los precios que el taller escribió');
    await li('Apto 302 2').getByText('Eliminar').click(); await p.getByRole('dialog').getByRole('button', { name: 'Eliminar proyecto' }).click();
    igual(await p.locator('.proyectos li').count(), 2, 'eliminar proyecto');
    await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, 'proyecto.json'));
    await p.waitForSelector('.diseno');
    igual((await proyecto()).modulos, json.modulos, 'importar devuelve los mismos muebles');
    await p.getByRole('button', { name: 'Volver a mis proyectos' }).click();
    writeFileSync(path.join(SALIDA, 'malo.json'), '{"hola":1}');
    await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, 'malo.json'));
    ver(await p.getByText('no es un proyecto de esta aplicación').waitFor({ timeout: 5000 }).then(() => true, () => false), 'un archivo ajeno se rechaza con mensaje');
    igual(errores, [], 'sin errores en la consola');
  },

  async cadaMueble(nav) {
    const { p, errores } = await nav({ width: 1366, height: 768 });
    await p.goto(PAGINA);
    await p.getByRole('button', { name: 'Crear proyecto' }).click();
    await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click();
    await p.waitForSelector('.diseno');
    // cada mueble de la biblioteca se inserta sin avisos; se fotografía uno de cada clase
    const nombres = [];
    const grupos = p.locator('.grupo-titulo');
    for (let g = 0; g < await grupos.count(); g++) { await grupos.nth(g).click(); nombres.push(...(await p.locator('.biblioteca button').allTextContents())); }
    ver(nombres.length > 90 && new Set(nombres).size === nombres.length, `la biblioteca trae ${nombres.length} muebles`);
    await grupos.last().click();
    await p.locator('.herramientas').getByRole('button', { name: 'Mueble', exact: true }).click();
    const b = p.getByLabel('Buscar mueble');
    const conAviso = [];
    for (const [k, q] of nombres.entries()) {
      await b.fill(q); await p.locator('.biblioteca').getByRole('button', { name: q, exact: true }).click();
      await p.locator('.panel').waitFor();
      if (await p.locator('.panel .aviso').count()) conAviso.push(`${q}: ${await p.locator('.panel .aviso').first().textContent()}`);
      if (k % 6 === 0) await p.locator('.lienzo').screenshot({ path: path.join(SALIDA, `mueble-${k + 1}.png`) });
      await p.getByRole('button', { name: 'Deshacer' }).click();
    }
    // los que la propia biblioteca pide así y conviene advertir
    igual(conAviso.map((q) => q.split(':')[0]), ['Puerta que sube', 'Cómoda de 3 cajones', 'Cama con cajón', 'Escobero'], 'solo advierten los cuatro que la biblioteca trae así');
    // el ejemplo abre, y con puertas abiertas también
    await p.goto(PAGINA); await p.getByText('Ejemplo: apartaestudio').click(); await p.waitForSelector('.diseno');
    igual(await p.locator('.muebles em').count(), 0, 'el ejemplo no tiene avisos');
    await p.locator('.herramientas .marca select').selectOption('abiertos'); await p.waitForTimeout(2500);
    await p.locator('.lienzo').screenshot({ path: path.join(SALIDA, 'ejemplo-abierto.png') });
    // centímetros
    await p.locator('.barra').getByText('cm', { exact: true }).click();
    await p.locator('.muebles button').first().click();
    igual(await p.locator('.panel').getByLabel('Ancho', { exact: true }).inputValue(), '75', 'en centímetros se ve 75');
    await p.locator('.panel').getByLabel('Ancho', { exact: true }).fill('55,5'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
    igual(await p.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`)).modulos[0].ancho), 555, 'y por dentro son 555 mm');
    igual(errores, [], 'sin errores en la consola');
  },

  // fase 1: familias propias
  async biblioteca(nav) {
    const { p, errores } = await nav({ width: 1440, height: 900 });
    const lista = (n) => p.locator('[data-lista="propias"] li').filter({ hasText: n });
    const panel = p.locator('.panel');
    const poner = async (n, v) => { const c = panel.getByLabel(n, { exact: true }); await c.fill(String(v)); await c.press('Enter'); };
    const leer = () => p.evaluate(() => { const id = location.hash.split('/')[1]; return JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${id}`)); });
    const guardado = () => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
    const propias = () => p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.familias')));
    await p.goto(PAGINA); await p.getByRole('link', { name: 'Mi biblioteca' }).click(); await p.waitForSelector('[data-lista="base"]');
    ver(await p.locator('[data-lista="base"] li').count() > 90, 'la biblioteca trae las familias de la aplicación');
    igual(await p.locator('[data-lista="base"]').getByText('Editar').count(), 0, 'las de la aplicación no se editan');
    await p.getByRole('button', { name: 'Crear variante de Módulo base' }).click();
    await p.waitForSelector('.ficha');
    await p.getByLabel('Nombre de la familia').fill('Bajo de prueba'); await p.getByLabel('Categoría').fill('Bajos especiales'); await p.getByLabel('Descripción').fill('Con tablero de 15');
    writeFileSync(path.join(SALIDA, 'foto.png'), Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64'));
    await p.getByLabel('Foto de la familia').setInputFiles(path.join(SALIDA, 'foto.png'));
    await p.locator('.foto-familia img').waitFor();
    await panel.locator('summary').getByText('Cómo se arma').click(); await panel.getByLabel('Tablero del mueble').selectOption('15');
    await panel.locator('summary').getByText('Reglas de taller').click(); await poner('Ancho de amarres', 120);
    await p.screenshot({ path: path.join(SALIDA, 'familia-editor.png') });
    await p.locator('.herramientas').getByRole('button', { name: 'Piezas' }).click();
    ver((await p.locator('.lienzo tr').filter({ hasText: 'Refuerzo trasero' }).textContent()).includes('770120'), 'la regla del amarre se ve en las piezas');
    await p.getByRole('button', { name: 'Guardar familia' }).click(); await lista('Bajo de prueba').waitFor();
    ver((await lista('Bajo de prueba').textContent()).includes('Variante de «Módulo base»'), 'la variante dice de dónde sale');
    await p.screenshot({ path: path.join(SALIDA, 'biblioteca.png') });
    await p.reload(); ver(await lista('Bajo de prueba').isVisible(), 'la familia sigue al recargar');
    // proyecto nuevo con la familia
    await p.getByRole('link', { name: 'Mis proyectos' }).click(); await p.getByRole('button', { name: 'Crear proyecto' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click();
    await p.waitForSelector('.diseno'); await p.locator('.filtro select').selectOption('mias');
    await agregar(p, 'Bajo de prueba');
    const ir = async (n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await p.waitForTimeout(80); };
    await poner('Ancho', 1000); await ir('Lista de corte');
    ver((await p.locator('.mueble-corte tr').filter({ hasText: 'Refuerzo trasero' }).textContent()).includes('970120'), 'al cambiar el ancho cambia el despiece');
    await ir('Diseño'); await guardado();
    const antes = await leer();
    igual([antes.modulos[0].espesor, antes.modulos[0].familia.nombre, antes.familias.length], [15, 'Bajo de prueba', 1], 'el proyecto guarda la versión de la familia');
    // editar la familia no toca el proyecto
    const url = p.url();
    await p.getByRole('link', { name: 'Administrar mi biblioteca' }).click(); await lista('Bajo de prueba').getByText('Editar').click(); await p.waitForSelector('.ficha');
    await panel.locator('summary').getByText('Cómo se arma').click(); await panel.getByLabel('Tablero del mueble').selectOption('25'); await p.getByRole('button', { name: 'Guardar familia' }).click(); await lista('Bajo de prueba').waitFor();
    await p.goto(url); await p.waitForSelector('.diseno');
    igual((await leer()).modulos, antes.modulos, 'editar la familia no cambia el mueble ya puesto');
    await p.locator('.muebles button').first().click();
    await p.getByRole('button', { name: 'Traerla a este mueble' }).click(); await guardado();
    const m = (await leer()).modulos[0]; igual([m.espesor, m.ancho], [25, 1000], 'traer la versión nueva es a pedido y respeta el ancho');
    await p.getByRole('button', { name: 'Deshacer' }).click(); await guardado();
    // guardar un mueble del proyecto como familia
    await p.locator('.panel').getByRole('button', { name: 'Guardar en mi biblioteca' }).click(); await p.getByRole('dialog').getByLabel('Nombre').fill('Bajo de un metro'); await p.getByRole('dialog').getByRole('button', { name: 'Guardar', exact: true }).click();
    igual((await propias()).map((f) => [f.nombre, f.modulo.ancho, f.modulo.espesor]), [['Bajo de prueba', 800, 25], ['Bajo de un metro', 1000, 15]], 'guardar un mueble como familia');
    // borrar la familia no daña el proyecto
    await p.getByRole('link', { name: 'Administrar mi biblioteca' }).click(); await p.getByRole('button', { name: 'Eliminar Bajo de prueba' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Eliminar familia' }).click();
    await p.goto(url); await p.waitForSelector('.diseno');
    igual([(await leer()).modulos[0].espesor, await p.locator('.muebles em.error').count()], [15, 0], 'borrar la familia no daña el proyecto');
    // acabados propios: crear, usar en una familia, cambiar y quitar
    await p.getByRole('link', { name: 'Administrar mi biblioteca' }).click();
    const acabados = () => p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.acabados') ?? '[]').map((x) => x.nombre));
    for (const n of ['Rojo teja', 'Azul noche']) { await p.getByRole('button', { name: 'Agregar acabado' }).click(); await p.getByLabel('Nombre del acabado').fill(n); await p.getByRole('button', { name: 'Guardar acabado' }).click(); await p.getByRole('dialog').waitFor({ state: 'detached' }); }
    await lista('Bajo de un metro').getByText('Editar').click(); await p.waitForSelector('.ficha'); await panel.locator('.muestras [aria-label="Rojo teja"]').first().evaluate((x) => { x.closest('details').open = true; x.click(); });
    await p.getByRole('button', { name: 'Guardar familia' }).click(); await lista('Bajo de un metro').waitFor();
    await p.getByRole('button', { name: 'Quitar Rojo teja' }).click(); ver(await p.getByText('No se quitó: lo usa la familia Bajo de un metro').isVisible(), 'no deja quitar un acabado que usa una familia');
    await p.getByRole('button', { name: 'Cambiar Azul noche' }).click(); await p.getByLabel('Nombre del acabado').fill('Azul mar'); await p.getByRole('button', { name: 'Guardar acabado' }).click(); await p.getByRole('dialog').waitFor({ state: 'detached' });
    igual(await acabados(), ['Rojo teja', 'Azul mar'], 'cambiar un acabado');
    const [arch] = await Promise.all([p.waitForEvent('download'), p.getByRole('button', { name: 'Exportar biblioteca' }).click()]); await arch.saveAs(path.join(SALIDA, 'biblioteca.json'));
    const otro = await nav({ width: 1440, height: 900 }); await otro.p.goto(PAGINA + '#/biblioteca'); await otro.p.getByLabel('Archivo de biblioteca').setInputFiles(path.join(SALIDA, 'biblioteca.json')); await otro.p.locator('[data-lista="propias"] li').waitFor();
    igual(await otro.p.evaluate(() => JSON.parse(localStorage.getItem('mueblefacil2.acabados')).map((x) => x.nombre)), ['Rojo teja'], 'la biblioteca exportada lleva el acabado de sus familias');
    igual(errores, [], 'sin errores en la consola');
  },

  // la biblioteca del taller: equipos, herrajes por marca y parámetros
  async cocina(nav) {
    const { p, errores } = await nav({ width: 1440, height: 950 });
    const panel = p.locator('.panel');
    const leer = async () => { await p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado'); return p.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`))); };
    const nivel = panel.getByRole('group', { name: 'Este nivel lleva' });
    await p.goto(PAGINA); await p.getByRole('button', { name: 'Crear proyecto' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
    await agregar(p, 'Bajo de una puerta');
    const viejo = (await leer()).modulos[0];
    // parámetros: cambian lo que se agrega después, no lo que ya está
    await p.getByRole('link', { name: 'Parámetros del taller' }).click();
    await p.getByLabel('Tablero del mueble').selectOption('15'); await p.getByLabel('Marca de herrajes').selectOption('hettich');
    igual(await p.getByLabel('Riel, a cada lado').inputValue(), '12,7', 'la marca trae las medidas de su riel');
    const alto = p.getByLabel('Alto de los bajos, con mesón'); await alto.fill('5000'); await alto.press('Enter');
    ver(await p.getByText('no sirve').isVisible(), 'una medida imposible se rechaza');
    await alto.fill('920'); await alto.press('Enter');
    await p.reload(); igual(await alto.inputValue(), '920', 'los parámetros siguen al recargar');
    await p.goBack(); await p.waitForSelector('.diseno');
    igual((await leer()).modulos[0], viejo, 'lo ya diseñado no cambió');
    await agregar(p, 'Cajonera');
    let m = (await leer()).modulos[1];
    igual([m.alto, m.espesor, m.marca], [920, 15, 'hettich'], 'el mueble nuevo sale como trabaja el taller');
    await p.getByRole('button', { name: 'Armar todos como mi taller' }).click();
    m = (await leer()).modulos[0]; igual([m.alto, m.espesor, m.marca], [900, 15, 'hettich'], 'los de antes se pueden pasar, sin cambiar de tamaño');
    // horno en un mueble cualquiera
    await p.locator('.muebles button').first().click();
    await nivel.getByText('Horno').click();
    ver(await panel.getByText('No se hizo el cambio').isVisible(), 'en 450 de ancho no cabe un horno y se explica');
    await panel.getByLabel('Ancho', { exact: true }).fill('700'); await p.keyboard.press('Enter');
    await nivel.getByText('Horno').click();
    ver(await panel.getByText('calado de 560').isVisible(), 'a 700 lleva panel y dice el calado');
    await nivel.getByText('Extraíble').click(); await panel.getByLabel('Extraíble', { exact: true }).selectOption('botellero');
    igual((await leer()).modulos[0].zonas[0].niveles[0].extraible, 'botellero', 'extraíble');
    await nivel.getByText('Puertas').click(); await panel.getByLabel('Las puertas abren').selectOption('una');
    igual((await leer()).modulos[0].zonas[0].niveles[0].sube, 'una', 'puerta que sube');
    await panel.getByLabel('Las puertas abren').selectOption('lado');
    // lavaplatos en el mesón
    await panel.locator('summary').getByText('Estufa o lavaplatos en el mesón').click();
    await panel.getByLabel('En el mesón va').selectOption('submontar_54');
    ver(await panel.getByText('recorte de 510').isVisible(), 'dice el recorte del mesón');
    // equipo suelto y remate
    await agregar(p, 'Nevera'); await panel.getByLabel('Equipo', { exact: true }).selectOption('nevecon');
    igual((await leer()).modulos[2].ancho, 910, 'cambiar de equipo trae sus medidas');
    await agregar(p, 'Panel lateral'); igual((await leer()).modulos[3].ancho, 18, 'panel');
    await p.locator('.pasos-nav').getByText('Lista de corte').click(); await p.waitForSelector('.mueble-corte');
    igual(await p.locator('.mueble-corte').filter({ hasText: 'Nevera' }).locator('tbody tr').count(), 0, 'la nevera no va al corte');
    ver(await p.getByText('Hettich KA 4532').first().isVisible(), 'los herrajes salen con marca y referencia');
    // búsqueda por código
    await p.locator('.pasos-nav').getByText('Diseño').click(); await p.getByLabel('Buscar mueble').fill('tl03');
    igual(await p.locator('.biblioteca button').allTextContents(), ['Torre de horno y microondas'], 'se busca por el código del taller');
    igual(errores, [], 'sin errores en la consola');
  },

  // fase 2: cuarto en L, puerta, columna, y mueble por dentro a la medida
  async cuartoLibre(nav) {
    const { p, errores } = await nav({ width: 1440, height: 900 });
    const poner = async (donde, n, v) => { const c = donde.getByLabel(n, { exact: true }); await c.fill(String(v)); await c.press('Enter'); };
    const leer = async () => { await p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado'); return p.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`))); };
    const ir = async (n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await p.waitForTimeout(80); };
    await p.goto(PAGINA); await p.getByRole('button', { name: 'Crear proyecto' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
    await ir('Ambiente');
    const hoja = p.locator('main.hoja');
    await hoja.getByText('En L', { exact: true }).click();
    await poner(hoja, 'Ancho', 4000); await poner(hoja, 'Ancho que le falta', 1500); await poner(hoja, 'Fondo que le falta', 1200);
    await p.getByRole('button', { name: 'Agregar puerta' }).click(); await p.getByRole('button', { name: 'Agregar ventana' }).click();
    await p.getByRole('button', { name: 'Agregar columna' }).click(); await p.getByRole('button', { name: 'Agregar viga' }).click(); await p.getByRole('button', { name: 'Agregar desagüe' }).click(); await p.getByRole('button', { name: 'Agregar toma eléctrica' }).click();
    const col = p.locator('.objeto').filter({ hasText: 'ColumnaNombre' });
    await poner(col, 'Desde la izquierda', 2200); await poner(col, 'Desde el fondo', 0);
    const viga = p.locator('.objeto').filter({ hasText: 'VigaNombre' });
    const a = (await leer()).ambiente;
    igual([a.entrante.ancho, a.aberturas.map((o) => [o.tipo, o.pared]), a.obstaculos.map((o) => [o.tipo, o.x]), a.puntos.length], [1500, [['puerta', 'entrada'], ['ventana', 'fondo']], [['columna', 2200], ['viga', 0]], 2], 'el cuarto guarda todo lo que tiene');
    igual(await p.locator('.lienzo-fijo [data-abertura], .lienzo-fijo [data-obstaculo], .lienzo-fijo [data-punto]').count(), 6, 'la planta dibuja todo');
    await p.screenshot({ path: path.join(SALIDA, 'cuarto.png') });
    // una puerta que no cabe se explica
    const pta = p.locator('.objeto').filter({ hasText: 'Puerta 1' });
    await poner(pta, 'Desde la esquina', 3900); ver(await hoja.getByText('La puerta no cabe en').isVisible(), 'una puerta que no cabe se explica'); await poner(pta, 'Desde la esquina', 100);
    await viga.getByRole('button', { name: 'Quitar Viga' }).click();
    // familia propia en el cuarto
    await ir('Diseño'); const url = p.url();
    await p.getByRole('link', { name: 'Administrar mi biblioteca' }).click(); await p.getByRole('button', { name: 'Crear variante de Módulo base' }).click(); await p.waitForSelector('.ficha');
    await p.getByLabel('Nombre de la familia').fill('Bajo libre'); await p.getByLabel('Nombre de la familia').press('Enter'); await p.getByRole('button', { name: 'Guardar familia' }).click(); await p.locator('[data-lista="propias"] li').waitFor();
    await p.goto(url);
    await p.waitForSelector('.diseno'); await agregar(p, 'Bajo libre');
    const panel = p.locator('.panel');
    await poner(panel, 'Ancho', 1200);
    await panel.getByRole('button', { name: 'Partir en dos' }).click();
    await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText('Cajones').click();
    await panel.getByRole('group', { name: /Espacio que va a cambiar/ }).getByText('1').click();
    await poner(panel, 'La división de su derecha queda a (desde el borde izquierdo)', 718);
    await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText('Abierto').click();
    while (await panel.getByRole('button', { name: 'Quitar: ¿Cuántos entrepaños?' }).isEnabled()) await panel.getByRole('button', { name: 'Quitar: ¿Cuántos entrepaños?' }).click();
    await poner(panel, 'Poner un entrepaño a esta altura', 325); await panel.getByRole('button', { name: 'Poner', exact: true }).click();
    let m = (await leer()).modulos[0];
    igual(m.zonas[0].niveles[0].posiciones, [325], 'el entrepaño queda a 325 exactos');
    await p.locator('.herramientas').getByRole('button', { name: 'Mueble', exact: true }).click();
    const cotas = await p.locator('.lienzo svg [data-cota]').evaluateAll((l) => l.map((x) => x.dataset.cota));
    ver(['700', '446', '325'].every((v) => cotas.includes(v)), 'el plano acota 700, 446 y 325');
    // arrastrar el entrepaño en el dibujo
    const ag = await p.locator('[data-agarre="Entrepaño 1.1.1"]').boundingBox();
    await p.mouse.move(ag.x + ag.width / 2, ag.y + ag.height / 2); await p.mouse.down(); await p.mouse.move(ag.x + ag.width / 2, ag.y - 30, { steps: 5 }); await p.mouse.up();
    m = (await leer()).modulos[0]; ver(m.zonas[0].niveles[0].posiciones[0] > 340, 'el entrepaño se arrastra en el dibujo');
    await p.screenshot({ path: path.join(SALIDA, 'mueble-libre.png') });
    await p.getByRole('button', { name: 'Deshacer' }).click(); igual((await leer()).modulos[0].zonas[0].niveles[0].posiciones, [325], 'y se deshace de una vez');
    // nivel nuevo con puertas encima
    await panel.getByRole('group', { name: /Espacio que va a cambiar/ }).getByText('2').click(); await panel.getByRole('button', { name: 'Agregar nivel encima' }).click();
    ver(await panel.getByText(/Con gola, una caja de cajón queda de/).first().isVisible(), 'tres cajones con gola en medio mueble no caben, y lo explica'); igual((await leer()).modulos[0].zonas[1].niveles.length, 1, 'y no lo parte');
    await panel.getByRole('button', { name: 'Quitar: ¿Cuántos cajones?' }).click(); await panel.getByRole('button', { name: 'Agregar nivel encima' }).click(); await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText('Puertas').click();
    igual((await leer()).modulos[0].zonas[1].niveles.map((n) => n.contenido), ['cajones', 'puertas'], 'cajones abajo y puertas arriba');
    await p.locator('.herramientas').getByRole('button', { name: '3D', exact: true }).click(); await p.waitForTimeout(500); await p.screenshot({ path: path.join(SALIDA, 'cuarto-3d.png') });
    await p.locator('.herramientas').getByRole('button', { name: 'Frente', exact: true }).click(); await p.screenshot({ path: path.join(SALIDA, 'cuarto-frente.png') });
    // contra la columna: error; se deshace
    await poner(panel, 'Desde la esquina izquierda', 1200); ver(await panel.getByText('se cruza con «Columna»').isVisible(), 'avisa el choque con la columna'); await p.getByRole('button', { name: 'Deshacer' }).click();
    await ir('Lista de corte');
    const fila = (n) => p.locator('.mueble-corte tr').filter({ has: p.getByRole('cell', { name: n, exact: true }) }).first().textContent();
    ver((await fila('Entrepaño')).includes('700542'), 'la lista de corte trae el entrepaño de 700 × 542');
    ver((await p.locator('main').textContent()).includes('Riel para cajón'), 'y los rieles de los cajones');
    igual(errores, [], 'sin errores en la consola');
  },

  // fase 3: carpeta del taller sobre el ejemplo
  async taller(nav) {
    const { p, errores } = await nav({ width: 1440, height: 1000 });
    await p.goto(PAGINA); await p.getByText('Ejemplo: apartaestudio').click(); await p.waitForSelector('.diseno');
    await p.locator('.pasos-nav').getByText('Lista de corte').click();
    const ver3 = async (n) => { await p.locator('.titulo-fila').getByRole('button', { name: n, exact: true }).click(); };
    await p.waitForSelector('.mueble-corte .codigos');
    const listas = await p.locator('.mueble-corte .codigos').allTextContents();
    const codigos = listas.flatMap((t) => t.split(' '));
    igual(new Set(codigos).size, codigos.length, 'ningún código se repite');
    await ver3('Plan de corte');
    ver(await p.locator('[data-plan="bien"]').isVisible(), 'el plan coincide con la lista');
    const enPlan = await p.locator('[data-pieza]').evaluateAll((l) => l.map((x) => x.dataset.pieza));
    igual([...enPlan].sort(), [...codigos].sort(), 'cada pieza de la lista está una vez en las láminas');
    await p.screenshot({ path: path.join(SALIDA, 'plan.png') });
    const laminas = await p.locator('[data-material="blanco|18"] figure').count();
    // más sierra y más refilado nunca gastan menos
    const campo = async (n, v) => { const c = p.getByLabel(n, { exact: true }); await c.fill(String(v)); await c.press('Enter'); };
    await campo('Refilado, los dos lados', 200); await campo('Corte de la sierra', 12);
    ver(await p.locator('[data-plan="bien"]').isVisible() && (await p.locator('[data-material="blanco|18"] figure').count()) >= laminas, 'con más refilado y sierra el plan se rehace');
    await p.getByRole('button', { name: 'Deshacer' }).click(); await p.getByRole('button', { name: 'Deshacer' }).click();
    await ver3('Pieza por pieza');
    await p.getByLabel('Girar M4-01').click(); ver(!(await p.getByLabel('Girar M4-02').isChecked()), 'prohibir girar los costados');
    await ver3('Planos y armado'); await p.waitForTimeout(200);
    igual(await p.locator('.pasos-armado').count(), 12, 'hay armado para cada mueble que se fabrica');
    await p.screenshot({ path: path.join(SALIDA, 'armado.png') });
    const bajar = async (b, n) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.getByRole('button', { name: b, exact: true }).click()]); await d.saveAs(path.join(SALIDA, n)); return readFileSync(path.join(SALIDA, n)); };
    ver((await bajar('Etiquetas', 'etiquetas.pdf')).subarray(0, 5).toString() === '%PDF-', 'etiquetas');
    const t = Date.now(); const pdf = await bajar('PDF para el taller', 'taller.pdf');
    ver(carpetaCompleta(pdf), 'carpeta del taller'); console.log(`  (carpeta de taller: ${((Date.now() - t) / 1000).toFixed(1)} s, ${(pdf.length / 1e6).toFixed(1)} MB)`);
    // cobrar por láminas completas
    await p.locator('.pasos-nav').getByText('Cotización').click(); await p.getByText('Por láminas completas').click();
    igual((await p.locator('.precio').first().locator('span').first().textContent()).trim(), `${laminas} láminas`, 'la cotización cobra las láminas del plan');
    igual(errores, [], 'sin errores en la consola');
  },

  // biblioteca 102 y ampliación: un proyecto viejo, y las variantes nuevas de punta a punta
  async ampliacion(nav) {
    const { p, errores } = await nav({ width: 1440, height: 950 });
    const ir = async (n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await p.waitForTimeout(100); };
    const guardado = () => p.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado');
    const leer = () => p.evaluate(() => { const id = location.hash.split('/')[1]; return JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${id}`)); });
    const bajar = async (b, n) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.getByRole('button', { name: b, exact: true }).click()]); await d.saveAs(path.join(SALIDA, n)); return readFileSync(path.join(SALIDA, n)); };
    const panel = p.locator('.panel');
    // proyecto de la 3.0
    await p.goto(PAGINA);
    const viejo = path.resolve(__dirname, 'biblioteca/proyecto-3.0.json');
    await p.getByLabel('Archivo del proyecto').setInputFiles(viejo); await p.waitForSelector('.diseno'); await guardado();
    const antes = JSON.parse(readFileSync(viejo, 'utf8'));
    igual((await leer()).modulos, antes.modulos, 'un proyecto de la versión 3.0 abre con los mismos muebles');
    const k = antes.modulos.findIndex((m) => m.familia?.id === 'base:cajonera' || m.familia?.id === 'base:base');
    await p.locator('.muebles button').nth(k).click();
    ver(await panel.getByText('sigue la Biblioteca paramétrica').isVisible(), 'ofrece la receta nueva y no la pone sola');
    await panel.getByRole('button', { name: 'Traerla a este mueble' }).click(); await guardado();
    const n = (await leer()).modulos[k];
    igual([n.linea, n.familia.version, n.ancho, n.x], ['bajo', 2, antes.modulos[k].ancho, antes.modulos[k].x], 'al aceptarla cambia la receta y conserva sitio y ancho');
    await p.getByRole('button', { name: 'Deshacer' }).click(); await guardado();
    igual((await leer()).modulos, antes.modulos, 'deshacer la devuelve');
    // las 19 variantes en un cuarto grande
    await p.goto(PAGINA); await p.getByRole('button', { name: 'Crear proyecto' }).click();
    const d = p.getByRole('dialog'); await d.getByLabel('Nombre del proyecto').fill('Variantes'); await d.getByLabel('Ancho').fill('14000'); await d.getByLabel('Alto').fill('2700');
    await d.getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno');
    const codigos = Array.from({ length: 19 }, (_, i) => `AM${String(i + 1).padStart(2, '0')}`);
    const b = p.getByLabel('Buscar mueble');
    const mal = [];
    for (const c of codigos) {
      await b.fill(c); const boton = p.locator('.biblioteca button'); await p.waitForTimeout(60);
      if (await boton.count() !== 1) { mal.push(`${c}: ${await boton.count()} resultados`); continue; }
      await boton.click(); await panel.waitFor();
      if (await panel.locator('.aviso.error').count()) mal.push(`${c}: ${await panel.locator('.aviso.error').first().textContent()}`);
    }
    igual(mal, [], 'las 19 variantes se buscan por código y entran sin errores');
    await b.fill(''); await guardado();
    // configurar: cajones uno por uno y bandeja
    await p.locator('.muebles button').first().click();
    await panel.getByLabel('Frente 3 (arriba)').fill('180'); await panel.getByLabel('Frente 3 (arriba)').press('Enter');
    await panel.getByLabel('Bandeja de cubiertos en el de arriba').check(); await guardado();
    const caj = (await leer()).modulos[0].zonas[0].niveles[0];
    ver(caj.cubertero === true && Math.abs(caj.frentes[2] - 180) < 0.2, 'se cambia un frente y los otros se reparten');
    await panel.getByLabel('Ancho', { exact: true }).fill('1300'); await panel.getByLabel('Ancho', { exact: true }).press('Enter');
    ver(await panel.getByText('se hace de 300 a 1200 mm de ancho').isVisible(), 'fuera de rango se rechaza y dice cuánto puede medir');
    await p.getByRole('button', { name: 'Deshacer' }).click(); await guardado();
    // 2D y 3D
    for (const v of ['3D', 'Frente', 'Arriba', 'Mueble']) { const q = p.locator('.herramientas').getByRole('button', { name: v, exact: true }); if (await q.count()) { await q.click(); await p.waitForTimeout(900); await p.locator('.lienzo').screenshot({ path: path.join(SALIDA, `variantes-${v}.png`) }); } }
    // corte, plan, planos, etiquetas y propuesta
    const pr = await leer();
    await ir('Lista de corte'); ver((await p.locator('.mueble-corte').count()) >= 19, 'todas salen en la lista de corte');
    const tab = (t) => p.locator('.titulo-fila').getByRole('button', { name: t, exact: true }).click();
    await tab('Plan de corte'); ver(await p.locator('[data-plan="bien"]').isVisible(), 'el plan de corte cuadra');
    await tab('Planos y armado'); igual(await p.locator('.pasos-armado').count(), 19, 'cada una tiene su armado');
    ver((await bajar('Etiquetas', 'variantes-etiquetas.pdf')).subarray(0, 5).toString() === '%PDF-', 'etiquetas de las variantes');
    ver(carpetaCompleta(await bajar('PDF para el taller', 'variantes-taller.pdf')), 'carpeta del taller de las variantes');
    await ir('Cotización'); ver(await p.getByText('Perfil gola L').first().isVisible(), 'la gola se cotiza');
    await ir('Entregar');
    const csv = (await bajar('Descargar CSV (Excel)', 'variantes.csv')).toString('utf8');
    ver(csv.includes('Bandeja de cubiertos') && csv.includes('Perfil gola C'), 'los herrajes nuevos van en el archivo de Excel');
    ver((await bajar(/^Descargar (propuesta|borrador)$/, 'variantes-propuesta.pdf')).subarray(0, 5).toString() === '%PDF-', 'propuesta de las variantes');
    const copia = await bajar('Guardar copia (JSON)', 'variantes.json');
    igual(JSON.parse(copia).modulos, pr.modulos, 'la copia lleva todo');
    await p.goto(PAGINA); await p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, 'variantes.json')); await p.waitForSelector('.diseno'); await guardado();
    igual((await leer()).modulos, pr.modulos, 'al importarla vuelve igual');
    await p.reload(); await p.waitForSelector('.diseno'); igual((await leer()).modulos, pr.modulos, 'y al cerrar y abrir también');
    igual(errores, [], 'sin errores en la consola');
  },

  // fase 4: acabado propio, vista guardada, taller y propuesta; luego en otro equipo
  async comercial(nav) {
    const { p, errores } = await nav({ width: 1440, height: 950 });
    const ir = async (q, n) => { await q.locator('.pasos-nav').getByText(n).click(); await q.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await q.waitForTimeout(80); };
    const leer = async (q) => { await q.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado'); return q.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`))); };
    const lienzo = async (q) => { await q.waitForTimeout(500); return (await q.locator('[data-vista="3d"] canvas').screenshot()).toString('base64'); };
    const bajar = async (q, b, n) => { const [d] = await Promise.all([q.waitForEvent('download', { timeout: 60000 }), q.getByRole('button', { name: b, exact: true }).click()]); await d.saveAs(path.join(SALIDA, n)); return path.join(SALIDA, n); };
    await p.goto(PAGINA); await p.getByText('Ejemplo: apartaestudio').click(); await p.waitForSelector('.diseno');
    // foto de prueba: rayas de dos colores, hecha aquí mismo
    const png = Buffer.from(await p.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 200; const x = c.getContext('2d'); for (let i = 0; i < 10; i++) { x.fillStyle = i % 2 ? '#2f6f4f' : '#7fbf8f'; x.fillRect(i * 20, 0, 20, 200); } return c.toDataURL('image/png').split(',')[1]; }), 'base64');
    writeFileSync(path.join(SALIDA, 'lamina.png'), png);
    await p.locator('.muebles li').filter({ hasText: 'Despensa' }).click();
    const colores = p.locator('.bloque').filter({ hasText: 'Colores' }).first(); if (!(await colores.getAttribute('open').then((v) => v !== null))) await colores.locator('summary').click();
    const antes = await lienzo(p);
    await p.locator('.muestras .mas').last().click();
    await p.getByLabel('Nombre del acabado').fill('Verde selva'); await p.getByLabel('Foto del acabado').setInputFiles(path.join(SALIDA, 'lamina.png'));
    await p.getByRole('dialog').getByRole('button', { name: 'Quitar foto' }).waitFor(); await p.getByRole('dialog').getByLabel('Tiene veta').check();
    await p.screenshot({ path: path.join(SALIDA, 'acabado.png') });
    await p.getByRole('button', { name: 'Guardar acabado' }).click();
    let q = await leer(p); const propio = q.acabados[0];
    igual([q.acabados.length, propio?.nombre, propio?.veta, !!propio?.imagen, (({ materialCaja, materialFrente }) => [materialCaja, materialFrente])(q.modulos.find((m) => m.nombre === 'Despensa')).includes(propio?.clave)], [1, 'Verde selva', true, true, true], 'el acabado propio queda en el mueble y en el proyecto');
    ver(antes !== (await lienzo(p)), 'el 3D muestra el acabado propio');
    // vista guardada: se mueve la cámara, se guarda, se va a otra y se vuelve
    await p.keyboard.press('Escape');
    const c = await p.locator('[data-vista="3d"] canvas').boundingBox();
    await p.mouse.move(c.x + 30, c.y + 60); await p.mouse.down(); await p.mouse.move(c.x + 230, c.y + 90, { steps: 4 }); await p.mouse.up();
    await p.locator('.herramientas select').last().selectOption('abiertos'); await p.waitForTimeout(700);
    const guardada = await lienzo(p);
    await p.getByRole('button', { name: 'Guardar vista' }).click();
    const nombre = p.getByLabel('Nombre de Vista'); await nombre.fill('Rincón del cliente'); await nombre.press('Enter');
    await p.locator('.encuadres').getByText('Arriba').click(); await p.locator('.herramientas select').last().selectOption('cerrados'); await p.waitForTimeout(700);
    ver(guardada !== (await lienzo(p)), 'la cámara se fue a otro lado');
    await p.getByRole('button', { name: 'Rincón del cliente', exact: true }).click(); await p.waitForTimeout(2500);
    q = await leer(p); igual([q.vistas.length, q.vistas[0]?.nombre, q.vistas[0]?.frentes], [1, 'Rincón del cliente', 'abiertos'], 'la vista queda guardada');
    const volvio = await p.evaluate(async ([a, b]) => { const px = async (s) => { const i = new Image(); i.src = 'data:image/png;base64,' + s; await i.decode(); const k = document.createElement('canvas'); k.width = i.width; k.height = i.height; const x = k.getContext('2d'); x.drawImage(i, 0, 0); return x.getImageData(0, 0, i.width, i.height).data; }; const [u, v] = [await px(a), await px(b)]; let n = 0; for (let k = 0; k < u.length; k += 4) if (Math.abs(u[k] - v[k]) > 24) n++; return n / (u.length / 4); }, [guardada, await lienzo(p)]);
    ver(volvio < 0.02, `la vista guardada se ve igual (cambió ${(volvio * 100).toFixed(2)} %)`);
    // propuesta
    await ir(p, 'Entregar');
    const texto = async (n, v) => { const k = p.getByLabel(n, { exact: true }); await k.fill(v); await k.blur(); };
    await p.getByLabel('Logo del taller').setInputFiles(path.join(SALIDA, 'lamina.png'));
    await texto('Nombre del taller o profesional', 'Taller de Prueba'); await texto('Teléfono del taller', '000 000'); await texto('Presentación', 'Le proponemos estos muebles.');
    await p.getByRole('button', { name: 'Poner unas de ejemplo para cambiarlas' }).click();
    ver(await p.getByText('quedó un espacio «__» por llenar').isVisible(), 'avisa de las condiciones sin llenar');
    await texto('Condiciones', 'Mitad para empezar y mitad al entregar.');
    await texto('La propuesta vale por', '20');
    const img = p.getByRole('group', { name: 'Imágenes de la propuesta' }), pl = p.getByRole('group', { name: 'Planos de la propuesta' });
    await img.getByLabel('Rincón del cliente').check(); await img.getByLabel('Pared del fondo').check(); await pl.getByLabel('Despensa').check(); await pl.getByLabel('Vista superior').uncheck();
    await p.screenshot({ path: path.join(SALIDA, 'propuesta.png'), fullPage: true });
    await bajar(p, /^Descargar (propuesta|borrador)$/, 'propuesta.pdf');
    await p.getByLabel('Mostrar el valor').uncheck(); await p.getByLabel('Mostrar medidas y detalles técnicos').uncheck();
    await bajar(p, /^Descargar (propuesta|borrador)$/, 'propuesta-sin.pdf');
    const { execFileSync } = require('node:child_process');
    let leePDF = null; try { leePDF = (f) => execFileSync('pdftotext', ['-layout', path.join(SALIDA, f), '-']).toString(); leePDF('propuesta.pdf'); } catch { console.log('  (sin pdftotext: no se revisa el texto de la propuesta)'); leePDF = null; }
    if (leePDF) {
      const a = leePDF('propuesta.pdf'), b = leePDF('propuesta-sin.pdf');
      for (const s of ['Taller de Prueba', 'Cliente de ejemplo', 'Le proponemos', 'Verde selva', 'Rincón del cliente', 'Pared del fondo', 'Mitad para empezar', '(20 días)', 'Valor total', '600 × 2200 × 580']) ver(a.includes(s), `la propuesta dice «${s}»`);
      ver(a.includes('Valor parcial'), 'si falta un precio, la propuesta lo dice');
      ver(!a.includes('Vista superior'), 'el plano que se quitó no sale');
      ver(!b.includes('Valor total') && !/\$ ?\d/.test(b) && !b.includes('600 × 2200') && !b.includes('Ambiente de'), 'sin valor ni medidas cuando se quitan');
    }
    // presentación: sin todos los precios no se ofrece mostrar el valor
    await p.getByRole('button', { name: 'Presentar' }).click();
    igual(await p.locator('.mandos').getByLabel('Valor').count(), 0, 'con un acabado sin precio no se muestra el valor');
    await p.keyboard.press('Escape'); await ir(p, 'Cotización');
    const sinPrecio = p.locator('.precio').filter({ hasText: 'Verde selva' }).locator('input');
    for (let i = 0; i < (await sinPrecio.count()); i++) { await sinPrecio.nth(i).fill('250000'); await sinPrecio.nth(i).press('Enter'); }
    await ir(p, 'Entregar'); q = await leer(p);
    await p.getByRole('button', { name: 'Presentar' }).click(); await p.locator('.vistas').getByText('Rincón del cliente').click(); await p.getByLabel('Valor').check(); await p.waitForTimeout(700);
    ver(await p.locator('.cartela img').isVisible() && await p.locator('.cartela .valor').isVisible(), 'la presentación lleva el logo y el valor');
    igual(await p.locator('.presentacion input:not([type=checkbox]), .presentacion [aria-label^="Quitar"]').count(), 0, 'la presentación no deja editar');
    await p.screenshot({ path: path.join(SALIDA, 'presentacion-cliente.png') });
    // otro equipo: navegador limpio
    await p.keyboard.press('Escape'); const json = await bajar(p, 'Guardar copia (JSON)', 'comercial.json');
    const otro = await nav({ width: 1440, height: 950 });
    await otro.p.goto(PAGINA); await otro.p.getByLabel('Archivo del proyecto').setInputFiles(json); await otro.p.waitForSelector('.diseno');
    const r = await leer(otro.p);
    igual([r.modulos, r.acabados, r.vistas, r.taller, r.propuesta], [q.modulos, q.acabados, q.vistas, q.taller, q.propuesta], 'en otro equipo llega todo, con acabado, vista, logo y propuesta');
    await otro.p.locator('.muebles li').filter({ hasText: 'Despensa' }).click();
    ver(await otro.p.locator('.muestras [aria-label="Verde selva"]').count() > 0, 'el acabado que llegó con el proyecto se puede usar');
    igual([...errores, ...otro.errores], [], 'sin errores en la consola');
  },

  // verificación final: los 14 pasos seguidos, sobre un solo proyecto
  async integrado(nav) {
    const { p, errores } = await nav({ width: 1440, height: 950 });
    const paso = (n, si, que) => ver(si, `paso ${n}: ${que}`);
    const poner = async (donde, n, v) => { const c = donde.getByLabel(n, { exact: true }); await c.fill(String(v)); await c.press('Enter'); };
    const leerDe = async (q) => { await q.waitForFunction(() => document.querySelector('.guardado')?.textContent === 'Guardado'); return q.evaluate(() => JSON.parse(localStorage.getItem(`mueblefacil2.proyecto.${location.hash.split('/')[1]}`))); };
    const leer = () => leerDe(p);
    const ir = async (n) => { await p.locator('.pasos-nav').getByText(n).click(); await p.locator('.pasos-nav [aria-current]').filter({ hasText: n }).waitFor(); await p.waitForTimeout(80); };
    const bajar = async (b, n) => { const [d] = await Promise.all([p.waitForEvent('download', { timeout: 60000 }), p.getByRole('button', { name: b, exact: true }).click()]); await d.saveAs(path.join(SALIDA, n)); return readFileSync(path.join(SALIDA, n)); };
    const panel = p.locator('.panel'), hoja = p.locator('main.hoja');
    // 1 y 2. familia propia, a la biblioteca
    await p.goto(PAGINA); await p.getByRole('link', { name: 'Mi biblioteca' }).click(); await p.getByRole('button', { name: 'Crear variante de Módulo base' }).click(); await p.waitForSelector('.ficha');
    await p.getByLabel('Nombre de la familia').fill('Bajo de la casa'); await p.getByLabel('Nombre de la familia').press('Enter'); await poner(panel, 'Ancho', 900);
    await p.getByRole('button', { name: 'Guardar familia' }).click(); const li = p.locator('[data-lista="propias"] li').filter({ hasText: 'Bajo de la casa' }); await li.waitFor();
    paso(1, true, 'familia creada'); await p.reload(); await li.waitFor(); paso(2, (await li.textContent()).includes('900 × 900 × 560'), 'la familia queda en la biblioteca con su medida');
    // 3 y 4. cuarto en L con puerta, ventana y columna
    await p.getByRole('link', { name: 'Mis proyectos' }).click(); await p.getByRole('button', { name: 'Crear proyecto' }).click();
    await p.getByRole('dialog').getByLabel('Nombre del proyecto').fill('Prueba integrada'); await p.getByRole('dialog').getByLabel('Cliente').fill('Cliente de prueba');
    await p.getByRole('dialog').getByRole('button', { name: 'Crear proyecto' }).click(); await p.waitForSelector('.diseno'); await ir('Ambiente');
    await hoja.getByText('En L', { exact: true }).click(); await poner(hoja, 'Ancho', 4200); await poner(hoja, 'Ancho que le falta', 1200); await poner(hoja, 'Fondo que le falta', 1000);
    await p.getByRole('button', { name: 'Agregar puerta' }).click(); await p.getByRole('button', { name: 'Agregar ventana' }).click(); await p.getByRole('button', { name: 'Agregar columna' }).click();
    await poner(p.locator('.objeto').filter({ hasText: 'ColumnaNombre' }), 'Desde la izquierda', 2400); await poner(p.locator('.objeto').filter({ hasText: 'ColumnaNombre' }), 'Desde el fondo', 0);
    let q = await leer();
    paso(3, q.ambiente.entrante?.ancho === 1200 && q.ambiente.ancho === 4200, 'cuarto en L'); paso(4, q.ambiente.aberturas.length === 2 && q.ambiente.obstaculos.length === 1, 'puerta, ventana y columna');
    // 5. la familia propia, configurada
    await ir('Diseño'); await agregar(p, 'Bajo de la casa'); await poner(panel, 'Ancho', 1200);
    q = await leer(); paso(5, q.modulos[0].familia.nombre === 'Bajo de la casa' && q.modulos[0].ancho === 1200, 'familia puesta con otro ancho');
    // 6. por dentro: dos espacios desiguales, cajones a un lado, entrepaño a su altura al otro
    await panel.getByRole('button', { name: 'Partir en dos' }).click(); await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText('Cajones').click();
    await panel.getByRole('group', { name: /Espacio que va a cambiar/ }).getByText('1').click(); await poner(panel, 'La división de su derecha queda a (desde el borde izquierdo)', 718);
    await panel.getByRole('group', { name: 'Este nivel lleva' }).getByText('Abierto').click();
    const menos = panel.getByRole('button', { name: 'Quitar: ¿Cuántos entrepaños?' }); while (await menos.isEnabled()) await menos.click();
    await poner(panel, 'Poner un entrepaño a esta altura', 325); await panel.getByRole('button', { name: 'Poner', exact: true }).click();
    q = await leer(); paso(6, q.modulos[0].zonas.length === 2 && q.modulos[0].zonas[0].niveles[0].posiciones[0] === 325 && q.modulos[0].zonas[1].niveles[0].contenido === 'cajones', 'interior a la medida');
    igual(await p.locator('.muebles em.error').count(), 0, 'paso 6: sin errores');
    // 7. vistas técnicas
    const vista = (n) => p.locator('.herramientas').getByRole('button', { name: n, exact: true }).click();
    await vista('Mueble'); let cotas = await p.locator('.lienzo svg [data-cota]').evaluateAll((l) => l.map((x) => x.dataset.cota)); paso(7, ['1200', '700', '446', '325'].every((v) => cotas.includes(v)), 'el plano del mueble acota lo que se puso');
    await vista('Arriba'); igual(await p.locator('.lienzo [data-abertura], .lienzo [data-obstaculo]').count(), 3, 'paso 7: la planta dibuja puerta, ventana y columna');
    await vista('Frente'); cotas = await p.locator('.lienzo svg [data-cota]').evaluateAll((l) => l.map((x) => x.dataset.cota)); paso(7, cotas.includes('1200'), 'el alzado acota el mueble');
    await vista('3D');
    // 8. lista de corte y herrajes, contra cuentas hechas a mano
    await ir('Lista de corte');
    const celdas = async (n) => (await p.locator('.mueble-corte tr').filter({ has: p.getByRole('cell', { name: n, exact: true }) }).first().locator('td').allTextContents()).map((t) => t.trim());
    // base = 1200 − 2 × 18 = 1164; entrepaño = 718 − 18 = 700 de luz
    paso(8, (await celdas('Base')).join('|').includes('1164') && (await celdas('Entrepaño')).join('|').includes('700'), 'base de 1164 y entrepaño de 700');
    const main = await p.locator('main').textContent(); paso(8, /Riel para cajón/.test(main) && /Soporte de entrepaño/.test(main) && /Pata niveladora/.test(main), 'rieles, soportes y patas');
    // 9. etiquetas y plan
    const codigos = (await p.locator('.mueble-corte .codigos').allTextContents()).join(' ').split(' ').sort();
    await p.locator('.titulo-fila').getByRole('button', { name: 'Plan de corte', exact: true }).click();
    igual((await p.locator('[data-pieza]').evaluateAll((l) => l.map((x) => x.dataset.pieza))).sort(), codigos, 'paso 9: el plan tiene las mismas piezas de la lista'); paso(9, await p.locator('[data-plan="bien"]').isVisible(), 'plan revisado');
    const eti = await bajar('Etiquetas', 'int-etiquetas.pdf'), carpeta = await bajar('PDF para el taller', 'int-taller.pdf'); paso(9, eti.length > 3000 && carpetaCompleta(carpeta), 'etiquetas y carpeta');
    // 10. cotización
    await ir('Cotización'); const campos = p.locator('.precio input'); const cuantos = await campos.count();
    for (let i = 0; i < cuantos; i++) { await campos.nth(i).fill('10000'); await campos.nth(i).press('Enter'); }
    paso(10, cuantos > 5 && (await p.getByText('sin precio').count()) === 0, 'todo tiene precio');
    // 11. imágenes y propuesta
    await ir('Diseño'); await p.getByRole('button', { name: 'Guardar vista' }).click(); await ir('Entregar');
    await poner(p.locator('.propuesta'), 'Nombre del taller o profesional', 'Taller integrado'); await p.getByRole('group', { name: 'Imágenes de la propuesta' }).getByLabel('Vista', { exact: true }).check();
    const jpg = await bajar('Descargar imagen', 'int-imagen.jpg'), prop = await bajar(/^Descargar (propuesta|borrador)$/, 'int-propuesta.pdf'); paso(11, jpg[0] === 0xff && jpg.length > 30000 && prop.length > 100000, 'imagen y propuesta');
    // 12. cerrar, volver a abrir
    q = await leer(); const url = p.url(); await p.goto('about:blank'); await p.goto(url); await p.waitForSelector('.propuesta'); igual(await leer(), q, 'paso 12: al volver a abrir está todo igual');
    // 13. exportar e importar en otro navegador
    await bajar('Guardar copia (JSON)', 'int-copia.json'); const otro = await nav({ width: 1440, height: 950 });
    await otro.p.goto(PAGINA); await otro.p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, 'int-copia.json')); await otro.p.waitForSelector('.diseno');
    const r = await leerDe(otro.p); const sin = ({ id, ...x }) => x; igual(sin(r), sin(q), 'paso 13: el proyecto importado es idéntico');
    // 14. los de la versión anterior
    for (const f of ['ejemplo', 'variado']) {
      const viejo = JSON.parse(readFileSync(path.join(__dirname, 'version-anterior', `${f}.json`), 'utf8')), cual = viejo.proyecto ?? viejo;
      writeFileSync(path.join(SALIDA, 'viejo.json'), JSON.stringify(cual));
      await otro.p.goto(PAGINA + '#/'); await otro.p.getByLabel('Archivo del proyecto').setInputFiles(path.join(SALIDA, 'viejo.json')); await otro.p.waitForSelector('.diseno');
      const v = await leerDe(otro.p); igual(v.modulos.map((m) => [m.nombre, m.ancho, m.alto, m.fondo]), cual.modulos.map((m) => [m.nombre, m.ancho, m.alto, m.fondo]), `paso 14: abre «${f}», de la versión anterior`);
      await otro.p.locator('.pasos-nav').getByText('Lista de corte').click(); await otro.p.locator('.titulo-fila').getByRole('button', { name: 'Plan de corte', exact: true }).click(); paso(14, await otro.p.locator('[data-plan="bien"]').isVisible(), `«${f}» tiene plan de corte`);
    }
    igual([...errores, ...otro.errores], [], 'sin errores en la consola');
  },

  async celular(nav) {
    const { p, errores } = await nav({ width: 390, height: 780 }, { hasTouch: true, isMobile: true });
    const sinDesborde = async (d) => ver(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${d}: nada se sale de la pantalla`);
    await p.goto(PAGINA); await sinDesborde('inicio');
    await p.screenshot({ path: path.join(SALIDA, 'celular-inicio.png') });
    await p.getByRole('link', { name: 'Mi biblioteca' }).tap(); await sinDesborde('biblioteca'); await p.getByRole('link', { name: 'Parámetros del taller' }).tap(); await sinDesborde('parámetros'); await p.getByRole('button', { name: 'Volver', exact: true }).tap(); await p.getByRole('link', { name: 'Mis proyectos' }).tap();
    await p.getByText('Ejemplo: apartaestudio').tap(); await p.waitForSelector('.diseno'); await p.waitForTimeout(1200);
    await sinDesborde('diseño'); await p.screenshot({ path: path.join(SALIDA, 'celular-dibujo.png') });
    await p.locator('.movil').getByText('Muebles').tap(); await p.locator('.muebles button').nth(1).tap();
    ver(await p.locator('.panel').isVisible(), 'al tocar un mueble se abren sus ajustes');
    await p.screenshot({ path: path.join(SALIDA, 'celular-ajustes.png') });
    for (const [n, s] of [['Ambiente', 'ambiente'], ['Lista de corte', 'corte'], ['Cotización', 'cotizacion'], ['Entregar', 'entrega']]) {
      await p.locator('.pasos-nav').getByText(n).tap(); await p.waitForTimeout(150); await sinDesborde(n);
      await p.screenshot({ path: path.join(SALIDA, `celular-${s}.png`) });
      if (s === 'corte') for (const t of ['Pieza por pieza', 'Plan de corte', 'Planos y armado']) { await p.locator('.titulo-fila').getByRole('button', { name: t, exact: true }).tap(); await p.waitForTimeout(150); await sinDesborde(t); await p.screenshot({ path: path.join(SALIDA, `celular-${t.split(' ').pop()}.png`) }); }
    }
    await p.getByRole('button', { name: 'Presentar' }).tap(); await p.waitForTimeout(1000);
    await p.screenshot({ path: path.join(SALIDA, 'celular-presentacion.png') });
    igual(errores, [], 'sin errores en la consola');
  },
};

(async () => {
  // un navegador por parte: así cada una dibuja el 3D en su propio proceso
  const abrir = () => chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const navDe = (b) => async (viewport, extra = {}) => {
    const c = await b.newContext({ viewport, acceptDownloads: true, ...extra });
    const p = await c.newPage();
    p.setDefaultTimeout(15000);
    const errores = [];
    p.on('pageerror', (e) => errores.push(e.message));
    p.on('console', (m) => { if (m.type() === 'error') errores.push(m.text()); });
    return { p, errores };
  };
  const pedidas = process.argv.slice(2); // sin nada: todas
  await Promise.all(Object.entries(partes).filter(([n]) => !pedidas.length || pedidas.includes(n)).map(async ([n, f]) => {
    const t = Date.now();
    const b = await abrir();
    try { await f(navDe(b)); } catch (e) { fallas.push(`${n}: ${e.message}`); console.log(`  ✗ ${n} se detuvo:`, e.message.slice(0, 900)); }
    await b.close();
    console.log(`${n}: ${((Date.now() - t) / 1000).toFixed(1)} s`);
  }));
  console.log(`\n${bien} comprobaciones bien, ${fallas.length} mal`);
  process.exit(fallas.length ? 1 : 0);
})();
