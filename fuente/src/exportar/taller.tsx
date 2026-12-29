// Lo que se imprime para el taller: la carpeta de fabricación y las etiquetas.
import { jsPDF } from 'jspdf';
import { armar, planBloqueado, trabajosDespues, trabajoCorto, quitadoEnPieza, cajonesDe, calcularDespiece, cantidadHerraje, discontinuidades, equiposProyecto, textoSuministro, revisionDe, codigoPieza, enPared, estadoTaller, dondeBarra, REFERENCIAS, type Referencia, idDiseno, pideHumeda, textoHumeda, anclajesPendientes, pideAnclaje, porQueAnclaje, faltasTaller, ladosPieza, material, mecanizados, mm, NOMBRE_PUNTO, nombreCantos, paredDe, paredes, pasosArmado, pendientesTaller, preguntasTaller, piezasDeModulo, piezasDelProyecto, planCorte, queCambio, porDefinir, sitioPieza, suma, verificarPlan, type Accesorio, type DespieceModulo, type Modulo, type PasoArmado, type Pieza, type Proyecto } from '../motor';
import { CajonSeparado, coloresPaso, FiguraPaso, LaminaMueble, LaminaSeparadas, LETRA_HERRAJE, numeroPieza, separadasAparte } from '../planos/Armado';
import { cifra, fecha, fechaHora } from '../planos/formato';
import { colorDe } from '../planos/isometrico';
import { Frontal, Planta } from '../planos/Planos';
import { PiezaRecortada } from '../planos/Recorte';
import { PlanoLamina } from '../planos/Taller';
import { BLANCO, Documento, GRIS, H, M, TINTA, VERDE, W, type Columna, type RGB } from './documento';
import { dibujoAlPDF } from './vector';

const ROJO: RGB = [176, 58, 40], NARANJA: RGB = [138, 84, 0];
const NUM = (titulo: string, ancho: number): Columna => ({ titulo, ancho, derecha: true });

const altoFigura = (m: Modulo, q: PasoArmado, f: number) => f * (m.tipo === 'remate' ? 32 : m.alto > 1.7 * Math.max(m.ancho, m.fondo) && q.cajon !== 'suelto' ? 56 : 46);
/** Un paso: la figura a la izquierda; a la derecha qué hacer y cada pieza con su número, medida y sitio. */
function pasoArmado(o: Documento, m: Modulo, pasos: PasoArmado[], i: number, f: number, pintar: boolean): number {
  const { d } = o, q = pasos[i], piezas = armar(m).piezas, cajones = cajonesDe(m, piezas), color = coloresPaso(m, q.piezas, q.cajon === 'suelto');
  const alto = altoFigura(m, q, f), fw = 66, tx = M + fw + 5, tw = W - M - tx;
  const cajonDe = (p: Pieza) => (q.cajon === 'suelto' ? cajones.find((c) => c.piezas.includes(p) || c.piezas.some((z) => z.id === p.id)) : undefined);
  // cajón por cajón, para no buscar
  const l = q.cajon === 'suelto' ? cajones.flatMap((c) => q.piezas.filter((p) => c.piezas.some((z) => z.id === p.id))) : q.piezas;
  o.letra(8.2);
  const lineas = [
    ...l.map((p) => ({ marca: p.fueraDeCorte ? LETRA_HERRAJE : numeroPieza(m, p), color: color.get(p)!, s: `${p.fueraDeCorte ? '' : `${codigoPieza(m, p)}  `}${[p.nombre, cajonDe(p)?.clave, sitioPieza(p, m, piezas)].filter(Boolean).join(', ')} · ${mm(p.largo)} × ${mm(p.ancho)}` })),
    ...q.detalles.map((s, j) => (q.cajon === 'montar' ? { marca: cajones[j].clave, color: colorDe(j), s: s.replace(/^C\d+ · /, '') } : { marca: /^Barra (B\d+)/.exec(s)?.[1] ?? '·', color: '#6b7073', s })),
  ].map((x) => ({ ...x, t: d.splitTextToSize(x.s, tw - 6.5) as string[] }));
  o.letra(8.8); const texto = d.splitTextToSize(q.texto, tw) as string[]; o.letra(8.4, TINTA, true); const herr = q.herrajes.length ? (d.splitTextToSize(`Herrajes: ${q.herrajes.join(', ')}.`, tw) as string[]) : [];
  const altoTexto = 6 + texto.length * 3.9 + 1.5 + suma(lineas.map((x) => x.t.length * 3.5 + 1)) + herr.length * 3.7 + 2, h = Math.max(alto, altoTexto) + 4;
  if (!pintar) return h;
  if (o.y + h > H - 12) o.pagina();
  const y0 = o.y - 3;
  dibujoAlPDF(d, <FiguraPaso m={m} i={i} w={fw} h={alto} />, () => ({ x: M, y: y0, w: fw }));
  d.setDrawColor(214, 204, 184); d.setLineWidth(0.2); d.rect(M, y0, fw, alto);
  let y = y0 + 4;
  o.letra(10.5, TINTA, true); d.text(`Paso ${i + 1} de ${pasos.length}: ${q.titulo}`, tx, y); y += 4.8;
  o.letra(8.8); d.text(texto, tx, y, { lineHeightFactor: 1.26 }); y += texto.length * 3.9 + 1.5;
  for (const x of lineas) {
    d.setFillColor(x.color); d.circle(tx + 2, y - 1, 2, 'F'); o.letra(6.3, BLANCO, true); d.text(x.marca, tx + 2, y - 0.2, { align: 'center' });
    o.letra(8.2); for (const s of x.t) { d.text(s, tx + 5.5, y); y += 3.5; } y += 1;
  }
  if (herr.length) { y += 0.4; o.letra(8.4, TINTA, true); d.text(herr, tx, y, { lineHeightFactor: 1.25 }); }
  o.y += h; d.setDrawColor(225, 218, 204); d.setLineWidth(0.2); d.line(M, o.y - 5, W - M, o.y - 5);
  return h;
}

/** El plano de armado de un mueble: vistas, piezas, herrajes, mecanizados, lo que falta y los pasos. */
function planoArmado(o: Documento, p: Proyecto, x: DespieceModulo) {
  const m = x.modulo, cajones = cajonesDe(m), medidas = `${mm(m.ancho)} × ${mm(m.alto)} × ${mm(m.fondo)} mm (ancho × alto × fondo)`, nombre = `${m.codigo} · ${m.nombre}`;
  const pieza = piezasDeModulo(m, p.ajustes), chico = pieza.length <= 3;
  o.alPasar = null;
  // la tabla y la figura de un remate caben con su plano; los demás empiezan hoja
  const alto1 = 84 + pieza.length * 6 + (x.accesorios.length ? 24 : 0) + (x.notas.length ? 20 : 0) + (armar(m).confirmar.length ? 20 : 0) + pasosArmado(m).length * 36;
  if (o.y > M + 5) { if (chico && o.y + alto1 < H - 12) o.y += 4; else o.pagina(); }
  o.franja(nombre, medidas);
  o.alPasar = () => o.franja(`${nombre} (sigue)`, medidas, true);
  const sobre = [m.tipo === 'remate' ? '' : `Mueble en ${material(m.materialCaja).nombre} de ${mm(m.espesor)} mm; frentes en ${material(m.materialFrente).nombre} de ${mm(m.espesorFrente)} mm. ${m.trasero === 'ninguno' ? 'Va sin fondo. ' : ''}La profundidad no cuenta las puertas.`, m.y > 0 ? `Va colgado: borde de abajo a ${mm(m.y)} mm del piso.` : ''].filter(Boolean).join(' ');
  if (sobre) o.parrafo(sobre, 8.8, GRIS);
  for (const a of x.avisos) o.parrafo(`${a.nivel === 'error' ? 'CORREGIR' : 'Revisar'}: ${a.texto}`, 9, a.nivel === 'error' ? ROJO : NARANJA);
  if (!pieza.length) { o.parrafo('Este mueble no tiene piezas para cortar.', 9, ROJO, true); return; }
  const alto = chico ? 58 : H - 20 - o.y - (cajones.length || armar(m).piezas.some((q) => q.fueraDeCorte) ? 9 : 0), aparte = separadasAparte(m);
  o.vector(<LaminaMueble m={m} h={alto} />, alto);
  if (aparte) { o.pagina(); o.titulo('Piezas separadas', 116); o.vector(<LaminaSeparadas m={m} h={108} />, 108); }
  const sinCodigo = [...new Set(armar(m).piezas.filter((q) => q.fueraDeCorte).map((q) => q.nombre))];
  if (sinCodigo.length) o.parrafo(`${LETRA_HERRAJE}: no se corta de tablero, va en los herrajes (${sinCodigo.join(', ')}).${cajones.length ? ' C1, C2…: la caja de cada cajón, ya armada.' : ''}`, 8.5, GRIS);
  else if (cajones.length) o.parrafo('C1, C2…: la caja de cada cajón, ya armada. Más abajo está pieza por pieza.', 8.5, GRIS);

  const seccion = (s: string, junto: number) => { if (o.y + junto > H - 16) o.pagina(); o.titulo(s, junto); };
  if (!chico) seccion(`Piezas de ${m.codigo}`, Math.min(60, 16 + pieza.length * 6));
  o.tabla([{ titulo: 'Código', ancho: 15 }, { titulo: 'Pieza', ancho: 33 }, NUM('Terminado', 26), NUM('Corte', 26), NUM('Esp.', 9), { titulo: 'Material', ancho: 32 }, { titulo: 'Veta', ancho: 16 }, { titulo: 'Canto', ancho: 25 }],
    pieza.map((q) => [q.codigo, `${q.pieza.nombre}${m.tipo !== 'remate' && q.pieza.rol === 'costado' ? ` ${sitioPieza(q.pieza, m).replace('a la ', '')}`.replace('izquierda', 'izquierdo').replace('derecha', 'derecho') : ''}`, `${mm(q.pieza.largo)} × ${mm(q.pieza.ancho)}`, `${mm(q.corteLargo)} × ${mm(q.corteAncho)}`, mm(q.pieza.espesor), material(q.pieza.material).nombre, material(q.pieza.material).veta ? 'A lo largo' : 'Sin veta', nombreCantos(q.pieza, m) + (Object.values(q.pieza.cantos).some(Boolean) ? ` (${String(q.grosorCanto).replace('.', ',')})` : '')]), 7.8);
  if (cajones.length) {
    const de = (c: (typeof cajones)[number], rol: string, k = 0) => { const l = c.piezas.filter((q) => q.rol === rol).sort((a, b) => a.caja.x - b.caja.x)[k]; return l ? (l.fueraDeCorte ? l.nombre : codigoPieza(m, l)) : ''; };
    seccion(cajones.length > 1 ? 'Cajones: qué pieza va en cada uno' : 'El cajón, pieza por pieza', 62 + 12 + cajones.length * 6);
    o.vector(<CajonSeparado m={m} />, 54);
    o.tabla([{ titulo: '', ancho: 20 }, { titulo: 'Costado izq.', ancho: 27 }, { titulo: 'Costado der.', ancho: 27 }, { titulo: 'Frente interior', ancho: 27 }, { titulo: 'Espaldar', ancho: 27 }, { titulo: 'Fondo', ancho: 27 }, { titulo: 'Frente', ancho: 27 }],
      cajones.map((c) => [`${c.clave}`, de(c, 'cajonCostado'), de(c, 'cajonCostado', 1), de(c, 'cajonFrente'), de(c, 'cajonAtras'), de(c, 'cajonFondo'), de(c, 'frenteCajon')]), 8);
    if (cajones.length > 1) o.parrafo('El dibujo muestra C1, el de más abajo. Los demás llevan las mismas piezas, con las medidas de la tabla.', 8.5, GRIS);
  }
  if (x.accesorios.length) { seccion(`Herrajes de ${m.codigo}`, 22); herrajes(o, x.accesorios); }
  const mec = mecanizados(m), dichas = new Set(mec.map((q) => q.texto)), pide = armar(m).confirmar, notas = x.notas.filter((s) => !dichas.has(s) && !pide.some((q) => q.texto === s));
  if (mec.length) { seccion('Ranuras, rebajes y calados', 20); for (const q of mec) o.parrafo(`${q.texto}${q.codigos.length ? ` Piezas: ${q.codigos.join(', ')}.` : ''}`, 8.8); }
  const recortadas = armar(m).piezas.filter((q) => q.recortes);
  if (recortadas.length) { seccion(`Piezas de ${m.codigo} con ${recortadas.some((q) => q.recortes!.some((r) => r.tipo === 'diagonal')) ? 'recortes o diagonales' : 'recorte'}`, 92); recortadas.forEach((q) => o.vector(<PiezaRecortada p={q} codigo={codigoPieza(m, q)} proporcion={2.2} />, 80)); }
  if (notas.length) { seccion('Tenga en cuenta', 18); for (const s of notas) o.parrafo(`· ${s}`, 8.8); }
  if (pide.length) {
    const ok = estadoTaller(p) === 'aprobado', r = p.aprobado?.respuestas;
    seccion(ok ? 'Confirmado al aprobar' : 'Confirmar antes de cortar', 14 + pide.length * 5);
    for (const q of pide) o.parrafo(`· ${q.texto}${ok && q.pide ? ` ${q.pide}: ${r![q.texto]}` : ''}`, 8.8, ok ? TINTA : NARANJA);
  }
  const falta = porDefinir(m);
  if (falta.length && !chico) { seccion('Falta definir en el taller', 14 + falta.length * 5); for (const s of falta) o.parrafo(`· ${s}`, 8.8, NARANJA); }
  const pasos = pasosArmado(m), alturas = (f: number) => pasos.map((_, i) => pasoArmado(o, m, pasos, i, f, false));
  // achica un poco las figuras si así se ahorra una hoja con un paso suelto
  const hojas = (f: number) => { const l = alturas(f); let y = o.y + 12, n = 0; if (y + l[0] > H - 12) { n++; y = 36; } for (const h of l) { if (y + h > H - 12) { n++; y = 25; } y += h; } return n; };
  const f = [1, 0.94, 0.88, 0.82].reduce((a, b) => (hojas(b) < hojas(a) ? b : a), 1);
  if (chico) o.y += 1; else seccion(`Armado de ${m.codigo}, paso a paso`, alturas(f)[0] + 8);
  pasos.forEach((_, i) => pasoArmado(o, m, pasos, i, f, true));
  o.alPasar = null;
}

const herrajes = (o: Documento, l: Accesorio[]) => o.tabla([{ titulo: 'Herraje', ancho: 140 }, NUM('Cantidad', 42)], l.map((a) => [a.nombre, `${cantidadHerraje(a)} ${a.unidad}`]), 8.5);

export async function pdfTaller(p: Proyecto): Promise<ArrayBuffer> {
  const o = new Documento(`${p.nombre} · Taller`), d = calcularDespiece(p), plan = planCorte(p), mal = verificarPlan(p, plan);
  const falta = faltasTaller(p), pendiente = pendientesTaller(p), estado = estadoTaller(p), aprobado = estado === 'aprobado' && !falta.length;
  o.letra(18, VERDE, true); o.d.text(o.d.splitTextToSize(p.nombre, 180)[0], 14, o.y + 2); o.y += 10;
  o.parrafo(`Carpeta para el taller · ${fecha(new Date().toISOString())}${p.cliente.nombre ? ` · Cliente: ${p.cliente.nombre}` : ''}`, 10, GRIS);
  // el ejemplo se saca de una pieza que sí está en este proyecto
  const una = p.modulos.flatMap((m) => piezasDeModulo(m, p.ajustes))[0]?.codigo, ej = una ? `: ${una.split('-')[1]} en ${una.split('-')[0]} es la ${una}, igual que en la etiqueta y en la lista de corte` : '';
  o.parrafo(`Medidas en milímetros. «Terminado» es la pieza con el canto pegado; «Corte» ya descuenta el canto. El número de cada círculo es el final del código${ej}. Si cambia un mueble, imprima todo de nuevo.`, 9, GRIS);
  if (aprobado) o.parrafo(`Aprobado para el taller el ${fechaHora(p.aprobado!.cuando).replace(/\.$/, '')}. Identificación del diseño: ${idDiseno(p)}.`, 10, VERDE, true);
  else {
    o.marca = 'BORRADOR · NO CORTAR';
    o.parrafo(estado === 'cambio' ? `BORRADOR: ${queCambio(p).replace(/^./, (c) => c.toLowerCase())} después de aprobarlo. Sirve para revisar, no para cortar.` : 'BORRADOR: este diseño no se ha aprobado para el taller. Sirve para revisar, no para cortar.', 10.5, ROJO, true);
  }
  if (!aprobado) o.parrafo(`Identificación del diseño: ${idDiseno(p)}.`, 9, GRIS);
  for (const s of falta) o.parrafo(`Falta corregir: ${s}`, 10, ROJO, true);
  for (const s of mal) if (!falta.some((q) => q.includes(s))) o.parrafo(`El plan de corte no coincide: ${s}`, 10, ROJO, true);
  o.y += 3;
  o.titulo('Muebles y dónde va cada uno');
  const sitio = (m: Modulo) => [paredDe(m, p.ambiente).nombre.replace('Pared del ', '').replace('Pared de la ', '').replace('Pared ', ''), mm(enPared(m, p.ambiente)), mm(m.y), mm(m.y + m.alto)];
  o.tabla([{ titulo: 'Código', ancho: 14 }, { titulo: 'Mueble', ancho: 46 }, { titulo: 'Ancho × alto × fondo', ancho: 36 }, NUM('Piezas', 12), { titulo: 'Pared', ancho: 20 }, NUM('Desde la izq.', 20), NUM('Borde abajo', 17), NUM('Borde arriba', 17)],
    d.porModulo.map((x) => [x.modulo.codigo, x.modulo.nombre, `${mm(x.modulo.ancho)} × ${mm(x.modulo.alto)} × ${mm(x.modulo.fondo)}`, x.modulo.tipo === 'equipo' ? 'equipo' : String(suma(x.filas.map((f) => f.cantidad))), ...sitio(x.modulo)]), 8);
  o.parrafo('«Desde la izq.» se mide desde la esquina izquierda de la pared, mirándola de frente. Los bordes, desde el piso terminado.', 8.5, GRIS);
  if (p.ambiente.puntos.length) {
    o.titulo('Agua, desagüe, gas y tomas', 24);
    o.tabla([{ titulo: 'Punto', ancho: 62 }, { titulo: 'Pared', ancho: 60 }, NUM('Desde la izq.', 30), NUM('Altura', 30)], [...p.ambiente.puntos].sort((a, b) => a.tipo.localeCompare(b.tipo) || a.desde - b.desde).map((q) => [NOMBRE_PUNTO[q.tipo], paredes(p.ambiente).find((w) => w.id === q.pared)?.nombre ?? '', mm(q.desde), mm(q.altura)]), 8);
  }
  for (const x of d.porModulo) if (x.modulo.tipo === 'equipo') for (const s of x.notas) o.parrafo(`${x.modulo.codigo} · ${x.modulo.nombre}. ${s}`, 8.8, GRIS);
  const equipos = equiposProyecto(p);
  if (equipos.length) {
    o.titulo('Equipos: quién los pone', 24);
    o.tabla([{ titulo: 'Mueble', ancho: 16 }, { titulo: 'Equipo', ancho: 106 }, { titulo: 'Quién lo pone', ancho: 60 }], equipos.map((e) => [e.modulo.codigo, e.nombre, textoSuministro(e.quien)]), 8);
  }
  const barras = p.modulos.flatMap((m) => armar(m).tubos.map((t) => ({ m, t })));
  if (barras.length) {
    o.titulo('Barras de colgar', 24);
    o.tabla([{ titulo: 'Mueble', ancho: 56 }, { titulo: 'Barra', ancho: 14 }, { titulo: 'Va en', ancho: 36 }, NUM('Centro, desde el piso', 32), NUM('Largo', 20), NUM('Libre debajo', 24)], barras.map(({ m, t }) => [`${m.codigo} · ${m.nombre}`, t.clave, dondeBarra(m, t), mm(t.piso), mm(t.largo), mm(t.libre)]), 8);
  }
  const anclar = p.modulos.filter(pideAnclaje), sinAnclar = anclajesPendientes(p);
  if (anclar.length) {
    o.titulo('Anclaje contra vuelco', 30);
    o.parrafo('La aplicación no calcula ni recomienda fijaciones. Aquí va lo que definió el responsable, que debe confirmar en el sitio el muro y el herraje.', 8.8, GRIS);
    o.tabla([{ titulo: 'Mueble', ancho: 36 }, { titulo: 'Muro o soporte', ancho: 32 }, { titulo: 'Solución', ancho: 48 }, { titulo: 'Observaciones', ancho: 38 }, { titulo: 'Lo definió', ancho: 28 }],
      anclar.map((m) => { const mal = sinAnclar.find((q) => q.modulo.id === m.id), a = m.anclaje; return [`${m.codigo} · ${m.nombre}`, a?.muro ?? '', mal ? `PENDIENTE: ${mal.porque}` : a!.solucion, a?.observaciones || (mal ? porQueAnclaje(m) : ''), a?.responsable ?? '']; }), 8);
  }
  for (const m of p.modulos.filter(pideHumeda)) {
    o.titulo(`Zona húmeda de ${m.codigo} · ${m.nombre}`, 32);
    for (const s of textoHumeda(m)) o.parrafo(`· ${s}`, 8.8, /PENDIENTE|^Falta/.test(s) ? ROJO : TINTA);
  }
  const cortes = discontinuidades(p);
  if (cortes.length) {
    o.titulo('Huecos y cortes del mesón', 20);
    for (const x of cortes) { const r = revisionDe(p, x); o.parrafo(`· ${x.texto} ${r ? `Revisado el ${fechaHora(r.cuando).replace(/\.$/, '')}: va así${r.nota ? `, ${r.nota}` : ''}.` : 'SIN REVISAR.'}`, 8.8, r ? TINTA : ROJO); }
  }
  if (pendiente.length) {
    o.titulo('Lo que estos planos no traen', 20 + pendiente.length * 6);
    o.parrafo(aprobado ? 'Al aprobar, el taller confirmó que ya definió lo siguiente:' : 'La aplicación no tiene la regla o la ficha para dibujarlo. Hay que definirlo antes de cortar, y confirmarlo al aprobar:', 9, aprobado ? TINTA : NARANJA, true);
    for (const q of pendiente) o.parrafo(`· ${q.texto} (${q.codigos.join(', ')})`, 8.8);
  }
  const preguntas = preguntasTaller(p);
  if (preguntas.length) {
    o.titulo(aprobado ? 'Lo que el taller confirmó al aprobar' : 'Por confirmar antes de cortar', 20 + preguntas.length * 6);
    for (const q of preguntas) o.parrafo(`· ${q.texto} (${q.codigos.join(', ')})${aprobado && q.pide ? ` ${q.pide}: ${p.aprobado!.respuestas![q.texto]}` : ''}`, 8.8, aprobado ? TINTA : NARANJA);
  }

  // ---------- plano general ----------
  if (p.modulos.length) {
    o.vector(<Planta proyecto={p} medidas materiales={false} taller />, 112, 'Plano general desde arriba: a rayas, lo que va colgado');
    for (const w of paredes(p.ambiente).filter((v) => p.modulos.some((m) => paredDe(m, p.ambiente).id === v.id))) {
      o.pagina();
      o.franja(`Plano general · ${w.nombre}`, 'medidas en mm, alturas desde el piso');
      o.vector(<Frontal proyecto={p} medidas materiales={false} taller pared={w.id} porDentro={false} />, 102, 'Con puertas');
      o.vector(<Frontal proyecto={p} medidas materiales={false} taller pared={w.id} porDentro />, 102, 'Sin puertas');
    }
  }

  for (const x of d.porModulo) if (x.modulo.tipo !== 'equipo') planoArmado(o, p, x);

  o.pagina();
  o.titulo('Lista de corte de todo el proyecto');
  o.tabla([{ titulo: 'Pieza', ancho: 34 }, NUM('Cant.', 11), NUM('Corte', 28), NUM('Esp.', 10), { titulo: 'Material', ancho: 32 }, { titulo: 'Canto', ancho: 22 }, { titulo: 'Códigos', ancho: 45 }],
    d.total.map((f) => [`${f.nombre}${f.sinHacer ? ' (NO CORTAR)' : f.recortes ? ` (con ${f.recortes.map((s) => (s.startsWith('Corte en diagonal') ? 'diagonal' : 'recorte')).filter((s, i, l) => l.indexOf(s) === i).join(' y ')})` : ''}`, String(f.cantidad), `${mm(f.corteLargo)} × ${mm(f.corteAncho)}`, mm(f.espesor), f.material, f.lados, f.codigos.join(' ')]), 7.5);
  o.titulo('Herrajes de todo el proyecto', 24); herrajes(o, d.accesorios);
  const refs = (Object.keys(REFERENCIAS) as Referencia[]).filter((k) => p.referencias?.[k]);
  if (refs.length) { o.titulo('Marcas y referencias que usa el taller', 24); o.tabla([{ titulo: 'Para', ancho: 60 }, { titulo: 'Marca y referencia', ancho: 122 }], refs.map((k) => [REFERENCIAS[k], p.referencias![k]!]), 8); }
  o.titulo('Canto', 24);
  o.tabla([{ titulo: 'Canto', ancho: 140 }, NUM('Metros', 42)], [[`Delgado (${String(p.ajustes.cantoCaja).replace('.', ',')} mm)`, cifra(d.cantoCaja, 1)], [`Grueso (${String(p.ajustes.cantoFrente).replace('.', ',')} mm)`, cifra(d.cantoFrente, 1)]], 8.5);

  o.pagina();
  o.titulo('Plan de corte');
  const bloqueo = planBloqueado(p);
  if (bloqueo.length) {
    o.parrafo('No hay plan de corte: hay piezas que todavía no se pueden cortar. Corrija esto primero:', 10, ROJO, true);
    for (const s of bloqueo) o.parrafo(`· ${s}`, 9.5, ROJO);
    return o.cerrar();
  }
  const despues = trabajosDespues(plan);
  if (despues.length) {
    o.parrafo(`Las piezas con ${despues.some((q) => q.clave.startsWith('D')) ? 'recorte o diagonal' : 'recorte'} se cortan primero como un rectángulo completo. Lo que está a rayas se quita después; ese pedazo no se cuenta como retal.`, 9, NARANJA, true);
    for (const q of despues) o.parrafo(`${q.codigo} ${q.clave}: ${q.texto}`, 8.8);
  }
  o.parrafo(`Lámina de ${mm(p.ajustes.laminaLargo)} × ${mm(p.ajustes.laminaAncho)}, refilado de ${mm(p.ajustes.refilado / 2)} por cada lado y sierra de ${mm(p.ajustes.sierra)}. Todos los cortes van de lado a lado.`, 9, GRIS);
  o.tabla([{ titulo: 'Tablero', ancho: 62 }, NUM('Láminas', 22), NUM('Piezas m²', 26), NUM('Retales m²', 26), NUM('Perdido m²', 26), NUM('Se usa', 20)],
    plan.map((g) => [`${g.material} de ${mm(g.espesor)} mm`, String(g.hojas.length), cifra(g.piezas, 2), cifra(g.retales, 2), cifra(g.perdido, 2), g.hojas.length ? `${Math.round((100 * g.piezas) / (g.piezas + g.retales + g.perdido))} %` : '']), 8.5);
  for (const g of plan) {
    for (const q of g.fuera) o.parrafo(`${q.codigo} (${q.pieza.nombre}, ${mm(q.corteLargo)} × ${mm(q.corteAncho)}) no sale de la lámina.`, 9.5, ROJO, true);
    for (let i = 0; i < g.hojas.length; i++) o.vector(<PlanoLamina hoja={g.hojas[i]} a={p.ajustes} titulo="" />, 112, `${g.material} de ${mm(g.espesor)} mm · lámina ${i + 1} de ${g.hojas.length}`);
  }
  return o.cerrar();
}

/** Hoja A4 de 24 etiquetas (3 × 8, de 70 × 37 mm). Una por pieza. */
export function pdfEtiquetas(p: Proyecto): ArrayBuffer {
  const d = new jsPDF({ unit: 'mm', format: 'a4', compress: true });
  d.setProperties({ title: `${p.nombre} · Etiquetas` });
  const borrador = estadoTaller(p) !== 'aprobado';
  piezasDelProyecto(p).forEach((q, i) => {
    const k = i % 24;
    if (i && !k) d.addPage();
    const x = (k % 3) * 70, y = Math.floor(k / 3) * 37 + 0.5, z = q.pieza;
    const letra = (n: number, negrita = false, c: RGB = TINTA) => { d.setFont('helvetica', negrita ? 'bold' : 'normal'); d.setFontSize(n); d.setTextColor(...c); };
    // si no cabe, letra más chica (hasta 5,5); si ni así, se corta y se ve que sigue
    const texto = (s: string, dy: number, ancho = 60) => {
      const n = d.getFontSize(), cabe = Math.max(Math.min(n, 5.5), Math.min(n, (n * ancho) / Math.max(d.getTextWidth(s), 0.1)));
      d.setFontSize(cabe); let t = s; while (t.length > 1 && d.getTextWidth(t === s ? t : `${t}...`) > ancho + 0.01) t = t.slice(0, -1);
      d.text(t === s ? s : `${t.trimEnd()}...`, x + 5, y + dy); d.setFontSize(n);
    };
    const diag = !z.sinHacer && z.recortes?.some((r) => r.tipo === 'diagonal');
    letra(16, true); texto(codigoPieza(q.modulo, z), diag ? 8 : 9);
    if (borrador) { letra(7, true, ROJO); d.text('BORRADOR', x + 65, y + 5, { align: 'right' }); }
    letra(9, true); texto(z.nombre, diag ? 11.8 : 14, 36);
    letra(7.5, false, GRIS); texto(`${q.modulo.nombre} · ${p.nombre}`, diag ? 14.8 : 18, 38);
    if (z.sinHacer) { letra(6, true, ROJO); texto('NO CORTAR: falta resolver un trabajo', 20.3, 38); }
    else if (diag) {
      // la diagonal necesita más palabras: hasta cuatro renglones, y si no alcanzan lo dice
      letra(5.5, true, NARANJA);
      const l = z.recortes!.flatMap((r) => d.splitTextToSize(`${r.clave} ${trabajoCorto(r)}`, 38) as string[]), van = l.length > 4 ? [...l.slice(0, 3), 'Hay más: mire el plano de la pieza'] : l;
      van.forEach((s, n) => d.text(s, x + 5, y + 17.3 + n * 2.05));
    } else if (z.recortes) { letra(6, true, NARANJA); texto(`Después, ${z.recortes.map(trabajoCorto).join(' y ').replaceAll(' y recorte de ', ' y ')}`, 20.3, 38); }
    letra(9.5, true); texto(`${mm(q.corteLargo)} × ${mm(q.corteAncho)}`, diag ? 26.6 : 24, 40);
    letra(7.5); texto(`Terminada ${mm(z.largo)} × ${mm(z.ancho)}`, diag ? 29.5 : 27.8, 40);
    texto(`${material(z.material).nombre} de ${mm(z.espesor)} mm`, diag ? 32.2 : 31.2, 40);
    texto(`Canto: ${nombreCantos(z, q.modulo)}`, diag ? 34.9 : 34.4, 62);
    // la pieza acostada: raya gruesa donde lleva canto, flecha en el sentido de la veta
    const an = 20, al = Math.max(4, Math.min(16, (an * z.ancho) / z.largo)), px = x + 45, py = y + 16 - al / 2, lados = ladosPieza(z, q.modulo);
    d.setDrawColor(...GRIS); d.setLineWidth(0.15); d.rect(px, py, an, al);
    // dónde va cada recorte en la pieza terminada
    for (const r of z.recortes ?? []) {
      const l = quitadoEnPieza(z, r).map(([u, v]): [number, number] => [px + (u * an) / z.largo, py + ((z.ancho - v) * al) / z.ancho]);
      d.setFillColor(243, 217, 194); d.lines(l.slice(1).map(([u, v], n) => [u - l[n][0], v - l[n][1]]), l[0][0], l[0][1], [1, 1], 'FD', true);
    }
    d.setDrawColor(...TINTA); d.setLineWidth(0.9);
    if (z.cantos.l1) d.line(px, py, px + an, py);
    if (z.cantos.l2) d.line(px, py + al, px + an, py + al);
    if (z.cantos.a1) d.line(px + an, py, px + an, py + al);
    if (z.cantos.a2) d.line(px, py, px, py + al);
    letra(5.5, false, GRIS); d.text(lados.l1, px + an / 2, py - 1.2, { align: 'center' });
    if (material(z.material).veta) { d.setLineWidth(0.2); d.line(px + 4, py + al / 2, px + an - 4, py + al / 2); d.line(px + an - 4, py + al / 2, px + an - 5.5, py + al / 2 - 0.8); d.line(px + an - 4, py + al / 2, px + an - 5.5, py + al / 2 + 0.8); }
  });
  return d.output('arraybuffer');
}
