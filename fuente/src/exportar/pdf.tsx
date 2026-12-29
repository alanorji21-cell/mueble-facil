// La propuesta comercial: portada, muebles, acabados, imágenes, planos, valor y condiciones.
import { armar, cotizar, equiposProyecto, textoImpuesto, textoSuministro, discontinuidades, revisionDe, faltasPropuesta, material, mm, paredDe, paredes, planosCliente, planosElegidos, TALLER_VACIO, tomasElegidas, venceEl, type Proyecto } from '../motor';
import { fotografiar } from '../tres/escena';
import { fotoDe } from '../tres/texturas';
import { Frontal, Planta, PlanoMueble } from '../planos/Planos';
import { fecha, pesos } from '../planos/formato';
import { dibujoAImagen, muestraJPEG } from './archivos';
import { colores, describir } from './describir';
import { BLANCO, Documento, GRIS, H, M, TINTA, VERDE, W, type Columna, type RGB } from './documento';

const rgb = (hex: string): RGB => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as RGB;

export interface PropuestaHecha { archivo: ArrayBuffer; borrador: boolean; sin3D: boolean }
export async function crearPDF(p: Proyecto): Promise<PropuestaHecha> {
  const q = p.propuesta, t = p.taller ?? TALLER_VACIO, hoy = new Date(), vence = fecha(venceEl(hoy, q.validez).toISOString());
  const o = new Documento([p.nombre, t.nombre].filter(Boolean).join(' · ')), { d } = o;
  const elegidas = tomasElegidas(p);
  let sin3D = false;
  const fotos = p.modulos.length && elegidas.length ? await fotografiar(p, elegidas, 1600, 1000).catch((e) => { console.warn(e); sin3D = true; return [] as string[]; }) : [];
  // sin imágenes en 3D la propuesta vale igual: los planos tienen las mismas medidas
  const borrador = faltasPropuesta(p).length > 0;
  if (borrador) o.marca = p.ejemplo ? 'EJEMPLO · NO ES UNA OFERTA' : 'BORRADOR · PROPUESTA SIN TERMINAR';
  // sin foto, la portada lleva el dibujo de la pared con más muebles
  const cuantos = (id: string) => p.modulos.filter((m) => paredDe(m, p.ambiente).id === id).length;
  const pared = [...paredes(p.ambiente)].sort((x, z) => cuantos(z.id) - cuantos(x.id))[0].id;
  const dibujo = fotos[0] || !p.modulos.length ? null : await dibujoAImagen(<Frontal proyecto={p} medidas={q.tecnico} materiales pared={pared} porDentro={false} />, 2000);
  const c = q.precio ? cotizar(p) : null;

  const hayEquipos = equiposProyecto(p).length > 0;

  // ---------- portada ----------
  d.setFillColor(...VERDE); d.rect(0, 0, W, 4, 'F');
  let y = 18;
  if (t.logo) {
    const i = d.getImageProperties(t.logo), k = Math.min(50 / i.width, 24 / i.height);
    d.addImage(t.logo, 'PNG', M, y - 4, i.width * k, i.height * k);
    y += i.height * k + 5;
  }
  if (t.nombre) { o.letra(13, TINTA, true); d.text(d.splitTextToSize(t.nombre, 110)[0], M, y); }
  o.letra(9.5, GRIS); d.text(fecha(hoy.toISOString()), W - M, 18, { align: 'right' });
  y = Math.max(y + 16, 52);
  o.letra(10.5, VERDE, true); d.text('PROPUESTA DE MUEBLES', M, y);
  o.letra(25, TINTA, true);
  const nombre = (d.splitTextToSize(p.nombre, W - 2 * M) as string[]).slice(0, 2);
  d.text(nombre, M, y + 11); y += 11 + nombre.length * 10;
  if (p.cliente.nombre) { o.letra(12, GRIS); d.text(d.splitTextToSize(`Para ${p.cliente.nombre}`, W - 2 * M)[0], M, y); y += 7; }
  const an = W - 2 * M;
  if (fotos[0]) { d.addImage(fotos[0], 'JPEG', M, y, an, an * 0.625); y += an * 0.625 + 5; o.letra(8, GRIS); d.text('Imagen del modelo en 3D de este proyecto. Los colores reales pueden variar un poco.' + (hayEquipos ? ' Los equipos son ilustrativos.' : ''), M, y); y += 9; }
  if (dibujo) {
    const al = Math.min(an * dibujo.razon, 112), w = al / dibujo.razon;
    d.addImage(dibujo.url, 'JPEG', M + (an - w) / 2, y, w, al); y += al + 5;
    o.letra(8, GRIS); d.text(sin3D ? 'Esta propuesta lleva planos en vez de imágenes en 3D. El dibujo tiene las medidas del diseño.' : 'Dibujo de frente, con las medidas del diseño.', M, y); y += 9;
  }
  const datos: [string, string][] = [
    ['Válida hasta', `${vence} (${q.validez} ${q.validez === 1 ? 'día' : 'días'})`], ...(c && !c.conError.length && !c.sinPrecio.length && !c.deMuestra.length && !c.sinLamina ? [['Valor', pesos(c.total)] as [string, string]] : []),
    ['Cliente', [p.cliente.nombre, p.cliente.telefono, p.cliente.direccion].filter(Boolean).join(' · ')], ['Contacto', [t.telefono, t.correo, t.web].filter(Boolean).join(' · ')], ['', [t.direccion, t.nit && `NIT o cédula: ${t.nit}`].filter(Boolean).join(' · ')],
  ];
  for (const [k, v] of datos) { if (!v || y > H - 20) continue; o.letra(10, GRIS); d.text(k, M, y); o.letra(10); const l = (d.splitTextToSize(v, an - 28) as string[]).slice(0, 2); d.text(l, M + 28, y); y += l.length * 5 + 0.8; }

  // ---------- qué se propone ----------
  o.pagina();
  if (q.presentacion) { o.titulo('Presentación'); o.parrafo(q.presentacion, 10); o.y += 4; }
  o.titulo('Muebles', 30);
  const a = p.ambiente;
  if (q.tecnico) o.parrafo(`Ambiente de ${mm(a.ancho)} de ancho × ${mm(a.fondo)} de fondo × ${mm(a.alto)} de alto (mm)${a.entrante ? `, en L: le falta una esquina de ${mm(a.entrante.ancho)} × ${mm(a.entrante.fondo)}` : ''}.`, 9.5, GRIS);
  if (p.notas) o.parrafo(p.notas, 9.5, GRIS);
  o.y += 2;
  const cols: Columna[] = q.tecnico ? [{ titulo: 'Mueble', ancho: 46 }, { titulo: 'Ancho × alto × fondo (mm)', ancho: 44 }, { titulo: 'Qué lleva', ancho: 46 }, { titulo: 'Acabado', ancho: 46 }] : [{ titulo: 'Mueble', ancho: 60 }, { titulo: 'Qué lleva', ancho: 62 }, { titulo: 'Acabado', ancho: 60 }];
  o.tabla(cols, p.modulos.map((m) => [m.nombre, ...(q.tecnico ? [`${mm(m.ancho)} × ${mm(m.alto)} × ${mm(m.fondo)}`] : []), describir(m), colores(m)]), 9);
  if (q.tecnico) o.parrafo('El fondo no cuenta las puertas.', 8.5, GRIS);

  const equipos = equiposProyecto(p);
  if (equipos.length) {
    o.titulo('Equipos y grifería: quién los pone', 30);
    o.parrafo('Los equipos salen en las imágenes y en los planos para mostrar cómo queda el espacio. Que se vean ahí no quiere decir que estén incluidos: vale lo que dice esta tabla.', 9.5, GRIS);
    o.tabla([{ titulo: 'Equipo', ancho: 82 }, { titulo: 'Va en', ancho: 50 }, { titulo: 'Quién lo pone', ancho: 50 }], equipos.map((e) => [e.nombre, e.modulo.nombre, textoSuministro(e.quien)]), 9);
  }
  const cortes = discontinuidades(p);
  if (cortes.length) {
    o.titulo('Mesón y espacios entre muebles', 20);
    for (const x of cortes) { const r = revisionDe(p, x); o.parrafo(`· ${x.texto} ${r ? `Va así${r.nota ? `: ${r.nota}` : ''}.` : 'Por revisar.'}`, 9.5, r ? TINTA : [176, 58, 40]); }
  }

  // acabados que de verdad se ven en las piezas
  const usados = [...new Set(p.modulos.flatMap((m) => armar(m).piezas.map((z) => z.material)))].map(material);
  if (usados.length) {
    o.titulo('Acabados', 44);
    const lado = 27, paso = 31;
    for (let i = 0; i < usados.length; i++) {
      const k = i % 6;
      if (!k) o.sitio(lado + 14);
      const x = M + k * paso, foto = fotoDe(usados[i].clave), img = foto ? await muestraJPEG(foto).catch(() => null) : null;
      if (img) d.addImage(img, 'JPEG', x, o.y - 2, lado, lado); else { d.setFillColor(...rgb(usados[i].color)); d.rect(x, o.y - 2, lado, lado, 'F'); }
      d.setDrawColor(200, 205, 202); d.setLineWidth(0.2); d.rect(x, o.y - 2, lado, lado);
      o.letra(8.5); d.text((d.splitTextToSize(usados[i].nombre, lado + 2) as string[]).slice(0, 2), x, o.y + lado + 2);
      if (k === 5 || i === usados.length - 1) o.y += lado + 12;
    }
  }

  // ---------- imágenes (la primera va en la portada) ----------
  const alto = an * 0.625;
  for (let i = 1; i < fotos.length; i++) {
    if (i === 1) { o.titulo('Imágenes del diseño', alto + 16); } else o.sitio(alto + 8);
    d.addImage(fotos[i], 'JPEG', M, o.y - 2, an, alto); o.y += alto + 2;
    o.letra(8.5, GRIS); d.text(elegidas[i].nombre, M, o.y); o.y += 9;
  }

  // ---------- planos ----------
  const ids = planosElegidos(p), ver = q.tecnico;
  for (const s of planosCliente(p).filter((x) => ids.includes(x.id))) {
    const de = s.de, m = 'mueble' in de ? p.modulos.find((x) => x.id === de.mueble)! : null;
    await o.dibujo('planta' in de ? <Planta proyecto={p} medidas={ver} materiales /> : 'pared' in de ? <Frontal proyecto={p} medidas={ver} materiales pared={de.pared} porDentro={false} /> : <PlanoMueble m={m!} medidas={ver} materiales />, 112, `${s.nombre}${ver ? ' (medidas en mm)' : ''}`);
  }

  // ---------- valor y condiciones ----------
  if (c) {
    o.titulo('Valor', 40);
    if (c.conError.length) o.parrafo(`Falta corregir medidas en ${c.conError.join(', ')} para poder dar el valor.`, 10);
    else {
      d.setFillColor(...VERDE); d.rect(M, o.y - 3, an, 16, 'F');
      o.letra(11, BLANCO); d.text('Valor total', M + 5, o.y + 6.5);
      o.letra(17, BLANCO, true); d.text(pesos(c.total), W - M - 5, o.y + 7, { align: 'right' });
      o.y += 20;
      const mios = c.equipos.map((r) => r.nombre), ajenos = equiposProyecto(p).filter((e) => !mios.includes(e.nombre));
      if (mios.length) o.parrafo(`Incluye estos equipos: ${mios.join(', ')}.`, 9.5);
      if (ajenos.length) o.parrafo(`No incluye: ${ajenos.map((e) => `${e.nombre} (${textoSuministro(e.quien).toLowerCase()})`).join(', ')}.`, 9.5);
      o.parrafo(`${textoImpuesto(p.precios.impuesto)}${c.impuesto ? ` Antes de impuestos: ${pesos(c.subtotal)}. Impuestos: ${pesos(c.impuesto)}.` : ''}`, 9.5);
      if (c.deMuestra.length) o.parrafo('Este valor está hecho con precios de ejemplo. No es una oferta.', 9.5, [176, 58, 40], true);
      if (c.sinPrecio.length || c.sinLamina) o.parrafo('Valor parcial: falta el precio de algunos materiales, el definitivo será mayor.', 9.5, [176, 58, 40], true);
    }
  }
  o.titulo('Condiciones', 24);
  if (q.condiciones) o.parrafo(q.condiciones, 10);
  o.parrafo(`Esta propuesta vale hasta el ${vence}.`, 10);
  o.sitio(40); o.y += 22;
  d.setDrawColor(...GRIS); d.setLineWidth(0.2);
  [['Firma del cliente', p.cliente.nombre], ['Firma del taller', t.nombre]].forEach(([s, n], i) => { const x = M + i * 98; d.line(x, o.y, x + 84, o.y); o.letra(9, GRIS); d.text(s, x, o.y + 5); if (n) { o.letra(9); d.text(d.splitTextToSize(n, 84)[0], x, o.y + 10); } });
  return { archivo: o.cerrar(), borrador, sin3D };
}
