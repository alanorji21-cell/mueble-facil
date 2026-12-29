// Huecos entre los muebles bajos y sitios donde el mesón se corta. La
// aplicación no adivina qué falta: lo dice y alguien lo tiene que reconocer.
import { cajaMundo, enPared, fondoTotal, lejosDe, macizos, paredDe, paredes, vistaDesde } from './ambiente';
import type { Modulo, Proyecto } from './tipos';
import { mm } from './util';

export interface Discontinuidad {
  /** Lleva la medida: si el hueco cambia, el reconocimiento ya no vale. */
  clave: string;
  tipo: 'hueco' | 'corte' | 'altura' | 'escalon' | 'material';
  texto: string;
  modulos: string[];
}

/** Menos que esto es ajuste de obra. */
const AJUSTE = 2;
/** Un sobrante así de chico contra la pared se queda sin usar y sin tapar; más grande es cuarto libre. */
const SOBRANTE = 300;
const enPiso = (m: Modulo) => m.y < 500;
const conMeson = (m: Modulo) => m.cubierta !== 'ninguna';
/** Lo que hace parte de la línea de bajos: muebles de cocina, y equipos o remates con el mesón por encima. */
const deLinea = (m: Modulo) => enPiso(m) && (m.tipo === 'base' || ((m.tipo === 'equipo' || m.tipo === 'remate') && conMeson(m)));

export function discontinuidades(p: Pick<Proyecto, 'ambiente' | 'modulos'>): Discontinuidad[] {
  const a = p.ambiente, out: Discontinuidad[] = [], piso = p.modulos.filter(enPiso);
  const n = (m: Modulo) => `${m.codigo} «${m.nombre}»`;
  for (const w of paredes(a)) {
    const suyos = piso.filter((m) => paredDe(m, a).id === w.id), filas: Modulo[][] = [];
    // una isla no se junta con lo que está contra la pared
    for (const m of [...suyos].sort((x, y) => lejosDe(x, w) - lejosDe(y, w))) { const f = filas.find((l) => Math.abs(lejosDe(l[0], w) - lejosDe(m, w)) < 150); if (f) f.push(m); else filas.push([m]); }
    for (const fila of filas) {
      if (!fila.some(deLinea)) continue;
      const u = (m: Modulo) => enPared(m, a), fin = (m: Modulo) => u(m) + m.ancho, lejos = lejosDe(fila[0], w);
      const l = [...fila].sort((x, y) => u(x) - u(y));
      // lo de la otra pared o una columna también llenan el sitio
      const otros = [...piso.filter((m) => !fila.includes(m)).map(cajaMundo), ...macizos(a).filter((q) => q.caja.y < 500).map((q) => q.caja)].map((c) => vistaDesde(w, c)).filter((v) => v.d < lejos + 300 && v.d > lejos - 300);
      const libre = (desde: number, hasta: number): number => {
        let mayor = 0, x = desde;
        for (const v of otros.filter((q) => q.u1 > desde && q.u0 < hasta).sort((q, r) => q.u0 - r.u0)) { mayor = Math.max(mayor, v.u0 - x); x = Math.max(x, v.u1); }
        return Math.round(Math.max(mayor, hasta - x) * 10) / 10;
      };
      const poner = (tipo: Discontinuidad['tipo'], ms: Modulo[], medida: number, texto: string) => out.push({ clave: [tipo, ...ms.map((m) => m.id), mm(medida)].join('|'), tipo, texto, modulos: ms.map((m) => m.id) });
      l.slice(1).forEach((b, i) => {
        const q = l[i];
        if (!deLinea(q) && !deLinea(b)) return;
        const hueco = libre(fin(q), u(b));
        if (hueco > AJUSTE) { poner('hueco', [q, b], hueco, `Entre ${n(q)} y ${n(b)} queda un hueco de ${mm(hueco)} mm${conMeson(q) && conMeson(b) ? ' y el mesón se corta ahí' : ''}.`); return; }
        if (!conMeson(q) || !conMeson(b) || q.remate === 'rincon' || b.remate === 'rincon' || u(b) - fin(q) > AJUSTE) return;
        const alto = Math.abs(q.y + q.alto - b.y - b.alto), sale = Math.abs(lejosDe(q, w) + fondoTotal(q) - lejosDe(b, w) - fondoTotal(b));
        if (alto > 0.5) poner('altura', [q, b], alto, `Entre ${n(q)} y ${n(b)} el mesón cambia de altura ${mm(alto)} mm.`);
        else if (sale > AJUSTE) poner('escalon', [q, b], sale, `Entre ${n(q)} y ${n(b)} el borde del mesón hace un escalón de ${mm(sale)} mm.`);
        else if (q.cubierta !== b.cubierta || q.espesorCubierta !== b.espesorCubierta) poner('material', [q, b], q.espesorCubierta - b.espesorCubierta, `Entre ${n(q)} y ${n(b)} el mesón cambia de material o de espesor.`);
      });
      // entre dos con mesón, algo que no lo lleva
      const tapa = l.filter((m) => deLinea(m) && conMeson(m));
      tapa.slice(1).forEach((b, i) => {
        const q = tapa[i], medio = l.slice(l.indexOf(q) + 1, l.indexOf(b));
        if (medio.length) poner('corte', [q, ...medio, b], u(b) - fin(q), `El mesón se corta ${mm(u(b) - fin(q))} mm entre ${n(q)} y ${n(b)}: ahí ${medio.length === 1 ? 'va' : 'van'} ${medio.map(n).join(', ')}, sin mesón.`);
      });
      if (lejos > 150) continue;
      for (const [m, d] of [[l[0], libre(0, u(l[0]))], [l[l.length - 1], libre(fin(l[l.length - 1]), w.largo)]] as const)
        if (deLinea(m) && d > AJUSTE && d <= SOBRANTE) poner('hueco', [m], d, `Entre ${n(m)} y la pared queda un hueco de ${mm(d)} mm, sin relleno.`);
    }
  }
  return out;
}

export const revisionDe = (p: Pick<Proyecto, 'revisiones'>, d: Discontinuidad) => p.revisiones?.find((r) => r.clave === d.clave);
/** Las que nadie ha reconocido todavía. */
export const sinReconocer = (p: Proyecto) => discontinuidades(p).filter((d) => !revisionDe(p, d));
