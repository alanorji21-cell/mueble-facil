// Arma docs/MATRIZ-Y-COMPARACION.pdf con lo que dejó pruebas/matriz.mjs en docs/MATRIZ.json.
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const D = path.resolve(import.meta.dirname, '../docs'), { cuentas, biblioteca, ampliacion, otros } = JSON.parse(readFileSync(path.join(D, 'MATRIZ.json'), 'utf8'));
const x = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const tabla = (cab, filas, clase = '') => `<table class="${clase}"><thead><tr>${cab.map((h) => `<th>${h}</th>`).join('')}</tr></thead><tbody>${filas.map((f) => `<tr>${f.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
const lista = (l) => `<ul>${l.map((q) => `<li>${q}</li>`).join('')}</ul>`;
const NOMBRE = { minima: 'Mín.', intermedia: 'Media', maxima: 'Máx.' };
const evidencia = (q) => {
  const d = q.tamanos.dibujo, r = [`<b>${d.talla}: ${d.piezas} piezas</b>`];
  for (const k of ['minima', 'intermedia', 'maxima']) { const t = q.tamanos[k]; r.push(t.rechaza ? `${NOMBRE[k]} ${t.talla}: la rechaza. <i>${x(t.rechaza.split(/[.:] /)[0])}</i>` : `${NOMBRE[k]} ${t.talla}: ${t.piezas}${t.fuera ? `, y avisa que ${t.fuera} no ${t.fuera === 1 ? 'sale' : 'salen'} de la lámina` : ''}`); }
  return r.join('<br>');
};
const TRAE = {
  MI11: 'La caja de 709 choca con la gola: hay que rebajarle las puntas', MI10: 'La caja de 709 choca con la gola: hay que rebajarle las puntas', MI09: 'La caja de 709 choca con la gola: hay que rebajarle las puntas',
  MI03: 'La caja que da la biblioteca es 5 mm más alta que el sitio libre con gola C', MS06: 'A 600 de ancho, la puerta de 730 no tiene elevable conocido: la aplicación avisa', HB07: 'Cajones de más de 800 de ancho: la aplicación avisa',
  HB09: 'La biblioteca da un solo cajón, aunque el nombre dice uno por cada lado', HB10: 'La biblioteca no trae el frente ni la tapa que levanta', MS10: 'La biblioteca no le pone puertas: queda abierto para la campana. Antes, en la app, sí las traía', BI06: 'La biblioteca pide una sola puerta muy ancha: la aplicación avisa', TR13: 'Falta el radio de la curva', E03: 'Falta decir cómo se apoya el entrepaño en el lado ciego', TL05: 'Faltan las medidas de la nevera',
};
const filas102 = biblioteca.map((q) => {
  const mod = `<b>${q.codigo}</b> ${x(q.suNombre)}<br><small>pág. ${q.pagina}${q.nombre && q.nombre !== q.suNombre ? ` · en la app: ${x(q.nombre)}` : ''}</small>`, ficha = q.marcas.includes('Ficha pendiente');
  if (q.clase === 'pendiente') return [mod, 'No', '—', '—', `<b>Pendiente.</b> ${x(q.falta)}`, '—', 'No se ofrece en la aplicación'];
  if (q.clase === 'reserva') return [mod, 'Sí', '—', '—', `${ficha ? 'Ficha del equipo. ' : ''}La biblioteca solo reserva el sitio`, '—', 'Se pone como equipo, sin piezas que cortar'];
  return [mod, q.estaba ? 'Sí' : 'No', q.estaba ? '—' : 'Sí', q.estaba ? 'Revisión 2: fórmulas de la biblioteca' : '—', [ficha ? 'Ficha del equipo o herraje' : '', TRAE[q.codigo] ?? ''].filter(Boolean).join('. ') || '—', '—', evidencia(q)];
});
const CAB = ['Módulo o variante', 'Ya existía', 'Añadido', 'Modificado', 'Pendiente', 'No compatible', 'Evidencia de pruebas'];
const R = ([a, b]) => (a === b ? String(a) : `${a}–${b}`);
const filasAM = ampliacion.map((q) => [`<b>${q.codigo}</b> ${x(q.nombre)}`, 'No', `Sí, versión ${q.version}`, '—', x(q.confirmar ?? '—'), '—', evidencia(q)]);
const registro = ampliacion.map((q) => [`<b>${q.codigo}</b> ${x(q.nombre)}`, q.familia, `${R(q.rango.ancho)} × ${R(q.rango.alto)} × ${R(q.rango.fondo)}<br>${x(q.opciones)}`, `${x(q.referencia.tipo)}, pág. ${q.referencia.pagina}`, x(q.geometria), x(q.herrajes)]);
const NO = 'No', F = '—';
const otras = [
  ['Bajo con cajón interior detrás de un frente (UI2DA), pág. 3', 'Pendiente', 'Falta cómo se fija el frente a dos cajones que salen por separado'],
  ['Media esquina con cajón, pág. 3', 'Pendiente', 'Falta el relleno y el recorrido junto a la otra pared'],
  ['Alto para campana delgada (WDAF), págs. 23 a 26', 'Pendiente', 'Falta la ficha de la campana'],
  ['Revestimiento entre mesón y altos, y guardaescobas del mesón, pág. 7', 'Pendiente', 'Falta material, grosor y fijación'],
  ['Lámina contra la humedad, pág. 30', 'Pendiente', 'Falta referencia y precio local'],
  ['Alto mínimo del cuarto para parar una torre armada, págs. 34 y 35', 'Pendiente', 'La cuenta se puede hacer; falta el aviso en pantalla'],
  ['Carrusel y herrajes giratorios de esquina, pág. 3', 'Ficha', 'Hueco, giro y peso salen de la ficha del herraje'],
  ['Despensas extraíbles, págs. 10 a 21', 'Ficha', 'Alto, peso y riel salen de la ficha del herraje'],
  ['Sistemas de basura, págs. 31 a 33', 'Ficha', 'Son conjuntos de marca con medidas propias'],
  ['Neveras integradas: huecos de 880, 1230, 1450 y 1580 a 1940, págs. 10 y 11', 'Ficha', 'Ventilación, bisagras y peso del frente salen de la ficha del equipo'],
  ['Puertas plegables corredizas y de bisagra paralela, págs. 23 a 26', 'Ficha', 'Herraje sin equivalente en la biblioteca'],
  ['Caja de 16 mm y fondo de 561', 'No', 'Su biblioteca arma en 18 y con 560: no se cambia'],
  ['Cajones metálicos', 'No', 'Su biblioteca corta el cajón en tablero'],
  ['Zócalo de 20 mm', 'No', 'No cabe la pata de su sistema'],
].map(([t, c, por]) => [t, NO, NO, F, c === 'Pendiente' ? x(por) : c === 'Ficha' ? `Necesita ficha. ${x(por)}` : F, c === 'No' ? x(por) : F, 'Sin pruebas: no se hizo']);
const rec1 = biblioteca.filter((q) => q.clase === 'receta').length, res1 = biblioteca.filter((q) => q.clase === 'reserva').length;
const filasOtros = otros.map((q) => [`<b>${x(q.nombre)}</b>${q.codigo ? ` ${q.codigo}` : ''}`, 'Sí', '—', '—', q.tamanos.dibujo.piezas ? '—' : 'Ficha del equipo', '—', q.tamanos.dibujo.piezas ? evidencia(q) : 'Se pone como equipo, sin piezas que cortar']);
if (rec1 + res1 + ampliacion.length + otros.length !== cuentas.visibles) throw new Error('las cuentas no cuadran');
const cuadre = `<h2>Por qué se ven ${cuentas.visibles} muebles y la biblioteca tiene 102</h2>${tabla(['De dónde sale', 'Se ven en la aplicación'], [
  ['Módulos de su biblioteca que se arman', rec1], ['Módulos de su biblioteca que solo reservan el sitio de un equipo (MI06, EL06 y TL04)', res1], ['Variantes nuevas AM01 a AM19', ampliacion.length],
  [`Muebles que la aplicación ya traía y no son un módulo aparte de su PDF: ${otros.map((q) => x(q.nombre)).join(', ')}`, otros.length], ['<b>Total que se ve</b>', `<b>${cuentas.visibles}</b>`]])}
<p>${rec1} + ${res1} + 3 pendientes = 102. Los pendientes (E01, E04 y CL23) aparecen en «Mi biblioteca», en una lista aparte, con lo que les falta. No se borró ninguno: los ${cuentas.antes} muebles de versiones anteriores siguen (${cuentas.siguen} de ${cuentas.antes}).</p>
<p><b>CL23, vestidor en L.</b> El PDF da un solo tamaño (1000 × 1000 × 2400), sin fórmulas para otras medidas, y él mismo anota «pendiente: barra en L y entrepaño en L». Armarlo sería inventar esas dos piezas. Para resolverlo, el taller debe decir cómo dobla el tubo en la esquina y cómo corta y apoya el entrepaño en L.</p>`;
const rec = biblioteca.filter((q) => q.clase === 'receta'), nuevas = rec.filter((q) => !q.estaba).length;
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Mueble Fácil 5.0: matriz de cobertura y comparación</title><style>
@page{size:A4 landscape;margin:12mm}body{font:9.5pt/1.4 Helvetica,Arial,sans-serif;color:#1d2623;margin:0}h1{font-size:21pt;margin:0 0 2mm}h2{font-size:14pt;color:#234f43;margin:8mm 0 2mm;break-after:avoid}h3{font-size:11pt;margin:4mm 0 1mm;break-after:avoid}p{margin:0 0 2.5mm;max-width:230mm}ul{margin:0 0 3mm;padding-left:5mm;max-width:235mm}li{margin-bottom:.8mm}
table{border-collapse:collapse;width:100%;font-size:7.8pt;line-height:1.3;margin-bottom:3mm}th{background:#234f43;color:#fff;text-align:left;padding:1.4mm}td{border-bottom:.3mm solid #cfd8d3;padding:1.2mm 1.4mm;vertical-align:top}tr{break-inside:avoid}thead{display:table-header-group}small{color:#5b6864}i{font-style:normal;color:#8a4b12}.m th:nth-child(1){width:46mm}.m th:nth-child(2),.m th:nth-child(3){width:17mm}.m th:nth-child(4){width:30mm}.m th:nth-child(6){width:30mm}.m th:nth-child(7){width:78mm}</style>
<h1>Mueble Fácil 5.0: matriz de cobertura</h1><p>Biblioteca paramétrica, versión 2.0 · Ampliación, versión 2.1 · 24 de diciembre de 2026</p>
${tabla(['Grupo', 'Cuántos', 'Qué quiere decir'], [
  ['Módulos de su biblioteca que se arman pieza por pieza', rec.length, `Coinciden con la tabla de piezas del PDF. ${nuevas} no estaban en la versión 3.0`],
  ['Módulos que solo reservan el sitio de un equipo', biblioteca.filter((q) => q.clase === 'reserva').length, 'MI06, EL06 y TL04: no llevan piezas'],
  ['Módulos pendientes', biblioteca.filter((q) => q.clase === 'pendiente').length, 'E01, E04 y CL23: la biblioteca no trae sus piezas completas'],
  ['Variantes nuevas', ampliacion.length, 'AM01 a AM19. Pasan completas en mínima, intermedia y máxima']])}
<p><b>Ningún módulo está aprobado para fabricar.</b> Las pruebas confirman que las cuentas cuadran; no reemplazan un mueble de prueba ni las fichas de equipos y herrajes.</p>
<h3>Qué quiere decir la columna de evidencia</h3><p>En cada medida se revisó que el modelo, la lista de corte, el plan de corte y el armado tengan las mismas piezas, sin repetir ni cruzarse; que los herrajes sean los mismos en la cotización; y que nada cambie al guardar y abrir. «La rechaza» es lo esperado cuando esa medida no se puede construir: la aplicación explica por qué. Los rangos de la biblioteca son anchos y no todas sus puntas sirven para todos los módulos.</p>
<p>Las variantes nuevas se pusieron además juntas en un proyecto, en la pantalla: se vieron en 2D y 3D y se sacaron lista, plan de corte, planos, etiquetas, cotización, propuesta y copia, que volvió igual al importarla.</p>
${cuadre}
<h2>1. Los 102 módulos de su biblioteca</h2>${tabla(CAB, filas102, 'm')}
<h2>2. Variantes nuevas</h2>${tabla(CAB, filasAM, 'm')}
<h3>Registro de cada variante</h3><p>Medidas en milímetros: ancho × alto × fondo. En los bajos el alto es sin mesón. «Familia» es el módulo suyo del que toma las reglas; la referencia es la lista de Nobilia.</p>${tabla(['Variante', 'Familia', 'Valores permitidos', 'Nobilia', 'Geometría y despiece', 'Herrajes'], registro)}
<h3>Los otros muebles que la aplicación ya traía</h3>${tabla(CAB, filasOtros, 'm')}
<h2>3. Lo de Nobilia que no se agregó</h2>${tabla(CAB, otras, 'm')}
<h2>4. Comparación con Nobilia</h2>
<h3>Lo que su biblioteca ya cubría</h3>${lista(['Bajos de una y dos puertas, cajoneros, caceroleros, cajón con puerta, abiertos, canecas, botellero y esquina ciega.', 'Lavaplatos, estufa y horno bajo el mesón.', 'Torres de despensa, limpieza, horno, horno con microondas y nevera.', 'Altos de una, dos y tres puertas, abiertos, plateros, elevables, sobre nevera y sobre campana.'])}
<h3>Medidas de Nobilia que ya caben en sus rangos</h3><p>No necesitan otro módulo: se escriben en la medida.</p>${lista(['Altos de 360, 576, 720, 792 y 864 (págs. 22 a 26): su rango va de 300 a 1100.', 'Torres de 2016, 2088, 2160 y 2232 (págs. 10 a 21): su rango va de 1600 a 2500.', 'Zócalos de 70, 150 y 200 (págs. 34 y 35): se escriben en «Alto del zócalo».', 'Anchos de 30 a 120 cm en bajos (pág. 3).'])}
<h3>Donde Nobilia es distinta y manda su biblioteca</h3>${tabla(['Tema', 'Nobilia', 'Su biblioteca, sin cambios'], [['Tablero de la caja', '16 mm', '18 mm'], ['Fondo de los bajos', '561 mm', '560 mm'], ['Cajón de arriba en la estufa (AM08)', 'Frente de 141', 'Frente de 177: con 141 no queda caja que sirva'], ['Repisa de pared (AM17)', 'Hasta 2580', 'Hasta 1200: no hay ficha del soporte'], ['Rincón (AM10)', 'Relleno de 70 × 70', '72 vistos por lado, con el tablero de 18']])}
<h2>5. Lo que encontré dentro de su biblioteca</h2><p>No lo cambié. Le toca decidir al taller.</p>${lista([...new Set(Object.entries(TRAE).map(([, v]) => v))].map((v) => `<b>${Object.entries(TRAE).filter(([, w]) => w === v).map(([k]) => k).join(', ')}.</b> ${v}.`))}
<h2>6. Información que falta</h2>${lista(['E01, E04 y CL23: medidas de los dos brazos, puertas y entrepaños en L.', 'Fichas de lavavajillas, hornos, microondas, neveras y campanas que de verdad instala: medidas, aire y peso.', 'Referencias y precios de la gola, sus escuadras y fijaciones. La medida del cajeado: 26 × 74.', 'Alto de las patas y fuerza de los pistones de la cama.', 'Peso que aguantan el soporte de la repisa y el cuelgue de los altos.', 'De la orden anterior no encontré las «53 recetas», ni su archivo de datos, ni la lista de fallas conocidas. Trabajé con los 102 módulos del PDF.'])}
</html>`;
const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html);
await p.pdf({ path: path.join(D, 'MATRIZ-Y-COMPARACION.pdf'), format: 'A4', landscape: true, printBackground: true, preferCSSPageSize: true, displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: '<div style="font-size:7pt;width:100%;text-align:right;padding-right:12mm;color:#777"><span class="pageNumber"></span> de <span class="totalPages"></span></div>' });
await b.close();
