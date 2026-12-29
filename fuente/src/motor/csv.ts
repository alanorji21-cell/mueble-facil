// La lista de corte para Excel. Dice adentro si se puede cortar o no.
import { calcularDespiece, type FilaCorte } from './despiece';
import { estadoTaller, idDiseno, queCambio } from './entrega';
import { diagonalesDe, piezasDelProyecto } from './piezas';
import type { Proyecto } from './tipos';
import { mm } from './util';

const cuando = (s: string) => new Date(s).toLocaleString('es-CO', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit' }).replace(/\s/g, ' ');

/** Para Excel en español: punto y coma, coma decimal y marca de acentos. */
export function despieceCSV(p: Proyecto): string {
  const d = calcularDespiece(p);
  const celda = (v: string | number) => {
    if (typeof v === 'number') return mm(v);
    const s = /^[=+\-@\t\r]/.test(v) ? `'${v}` : v; // que Excel no lo tome por fórmula
    return /[;"\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const fila = (v: (string | number)[]) => v.map(celda).join(';');
  // la columna solo existe si hay recortes: las listas de siempre no cambian
  const conRecortes = d.total.some((f) => f.recortes || f.sinHacer), conDiagonal = piezasDelProyecto(p).some((q) => diagonalesDe(q.pieza).length > 0);
  const encabezado = ['Módulo', 'Pieza', 'Cantidad', 'Largo terminado (mm)', 'Ancho terminado (mm)', 'Espesor (mm)', 'Material', 'Veta',
    'Canto largo 1', 'Canto largo 2', 'Canto ancho 1', 'Canto ancho 2', 'Grosor del canto (mm)', 'Largo de corte (mm)', 'Ancho de corte (mm)', 'Revisar', 'Códigos', 'Dónde va el canto', ...(conRecortes ? [conDiagonal ? 'Recorte o diagonal después de cortar el rectángulo' : 'Recorte después de cortar el rectángulo'] : [])];
  const si = (b: boolean) => (b ? 'Sí' : 'No');
  const linea = (donde: string, f: FilaCorte, revisar: string) => {
    const conCanto = Object.values(f.cantos).some(Boolean);
    return fila([donde, f.nombre, f.cantidad, f.largo, f.ancho, f.espesor, f.material, f.veta, si(f.cantos.l1), si(f.cantos.l2), si(f.cantos.a1), si(f.cantos.a2),
      conCanto ? String(f.grosorCanto).replace('.', ',') : '', f.corteLargo, f.corteAncho, [f.aviso, revisar].filter(Boolean).join(' · '), f.codigos.join(' '), f.lados, ...(conRecortes ? [[...(f.sinHacer ?? []).map((s) => `NO CORTAR: lleva ${s}, sin resolver`), ...(f.recortes ?? []).map((s) => `${s}. Medidas sobre la pieza terminada.`)].join(' · ')] : [])]);
  };
  const conError = new Map(d.porModulo.map((x) => [x.modulo.nombre, x.avisos.filter((a) => a.nivel === 'error').map((a) => a.texto).join(' ')]));
  const e = estadoTaller(p);
  const lineas = [
    // va adentro: el nombre del archivo se puede cambiar
    ...(e === 'aprobado' ? [fila(['APROBADO PARA EL TALLER']), fila([`Fecha de aprobación: ${cuando(p.aprobado!.cuando)}`])]
      : [fila(['BORRADOR · NO CORTAR']), fila([e === 'cambio' ? `${queCambio(p)} después de aprobarlo el ${cuando(p.aprobado!.cuando)}.` : 'Este diseño no está aprobado para el taller.'])]),
    fila([`Identificación del diseño: ${idDiseno(p)}`]), fila(['Antes de cortar, revise las medidas definitivas del sitio y las fichas de los equipos.']),
    fila([`Lista de corte: ${p.nombre}`]), fila([`Cliente: ${p.cliente.nombre || 'sin registrar'}`]), '',
    fila(['POR MÓDULO']), fila(encabezado),
    ...d.porModulo.flatMap((x) => {
      const mal = conError.get(x.modulo.nombre) ?? '';
      if (!x.filas.length) return [fila([x.modulo.nombre, 'SIN PIEZAS', 0, '', '', '', '', '', '', '', '', '', '', '', '', mal])];
      return x.filas.map((f) => linea(x.modulo.nombre, f, mal && `NO CORTAR: ${mal}`));
    }), '',
    fila(['TODO EL PROYECTO']), fila(encabezado),
    ...d.total.map((f) => linea(f.donde.map((q) => `${q.modulo} (${q.cantidad})`).join(', '), f, f.donde.some((q) => conError.get(q.modulo)) ? 'NO CORTAR: hay un módulo con errores' : '')), '',
    fila(['MATERIAL', 'Espesor (mm)', 'Área (m²)', 'Láminas aproximadas', ...(conDiagonal ? ['Área terminada, sin lo que se retira (m²)'] : [])]),
    ...d.materiales.map((r) => fila([r.material, r.espesor, r.area.toFixed(2).replace('.', ','), r.laminas.toFixed(1).replace('.', ','), ...(conDiagonal ? [(r.terminada ?? r.area).toFixed(2).replace('.', ',')] : [])])), '',
    fila(['HERRAJES Y ACCESORIOS', 'Cantidad', 'Unidad']),
    ...d.accesorios.map((a) => fila([a.nombre, a.unidad === 'm²' || a.unidad === 'm' ? a.cantidad.toFixed(2).replace('.', ',') : a.cantidad, a.unidad])),
  ];
  return `\uFEFF${lineas.join('\r\n')}\r\n`;
}
