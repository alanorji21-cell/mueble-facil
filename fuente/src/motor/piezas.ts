// Cada pieza con su nombre propio para el taller: código, medida de corte,
// en qué lados lleva canto y si se puede girar en la lámina.
import { armar } from './armado';
import { material } from './materiales';
import type { Ajustes, Caja3D, Cantos, DiagonalPieza, Modulo, Pieza, Proyecto, RectanguloPieza, RecortePieza } from './tipos';
import { areaCon, contornos, sobrante, type Hueco2, type Punto2 } from '../geometria/recortes';
import { cortarContornos, dentroDe, rectangulo } from '../geometria/diagonales';
import { EJES_CARA } from './personalizado';
import { mm, red1 } from './util';

export const util = (a: Ajustes) => ({ largo: a.laminaLargo - a.refilado, ancho: a.laminaAncho - a.refilado });

export const grosorCanto = (p: Pieza, a: Ajustes) => (p.vista ? a.cantoFrente : a.cantoCaja);
/** Lo que se corta en la sierra: la medida terminada menos los cantos que lleva. */
export function medidaCorte(p: Pieza, a: Ajustes): { corteLargo: number; corteAncho: number } {
  const g = grosorCanto(p, a), { l1, l2, a1, a2 } = p.cantos;
  return { corteLargo: red1(p.largo - (Number(a1) + Number(a2)) * g), corteAncho: red1(p.ancho - (Number(l1) + Number(l2)) * g) };
}

export function cabeEnLamina(largo: number, ancho: number, gira: boolean, a: Ajustes): boolean {
  const u = util(a);
  return (largo <= u.largo && ancho <= u.ancho) || (gira && ancho <= u.largo && largo <= u.ancho);
}

export const claveGiro = (moduloId: string, p: Pick<Pieza, 'nombre'>) => `${moduloId}|${p.nombre}`;
/** Con veta la pieza no se gira, salvo que el taller diga lo contrario para esa pieza. */
export const puedeGirar = (p: Pieza, moduloId: string, a: Ajustes): boolean => a.girar[claveGiro(moduloId, p)] ?? !material(p.material).veta;

/** El número sale del orden en que se arma el mueble: M1-01, M1-02… */
export const codigoPieza = (m: Pick<Modulo, 'codigo'>, p: Pieza) => `${m.codigo}-${p.id.slice(p.id.lastIndexOf('-') + 1).padStart(2, '0')}`;

/** Cómo se llama cada borde con la pieza puesta en el mueble. */
export function ladosPieza(p: Pieza, m: Pick<Modulo, 'alto'>): Record<keyof Cantos, string> {
  const ancho = (['x', 'y', 'z'] as const).find((e) => e !== p.eje && Math.abs(p.caja[`d${e}`] - p.ancho) < 0.06 && !(Math.abs(p.caja[`d${e}`] - p.espesor) < 0.06 && Math.abs(p.ancho - p.espesor) > 0.06)) ?? 'z';
  const pares = { x: ['derecho', 'izquierdo'], y: ['arriba', 'abajo'], z: ['frente', 'atrás'] };
  let [l1, l2] = pares[ancho];
  const [a1, a2] = pares[p.eje];
  // tiras colgadas de la tapa: se les ve el borde de abajo
  if (p.rol === 'faldon' || (p.rol === 'refuerzo' && p.caja.y > m.alto / 2)) [l1, l2] = [l2, l1];
  return { l1, l2, a1, a2 };
}
export function nombreCantos(p: Pieza, m: Pick<Modulo, 'alto'>): string {
  const n = ladosPieza(p, m), si = (['l1', 'l2', 'a1', 'a2'] as const).filter((k) => p.cantos[k]);
  return si.length === 4 ? 'Los 4 lados' : si.length ? si.map((k) => n[k]).join(', ') : 'Sin canto';
}

export interface PiezaTaller {
  codigo: string;
  modulo: Modulo;
  pieza: Pieza;
  corteLargo: number;
  corteAncho: number;
  grosorCanto: number;
  gira: boolean;
}
/** Todas las piezas de tablero, una por una. */
export const piezasDeModulo = (m: Modulo, a: Ajustes): PiezaTaller[] =>
  armar(m).piezas.filter((p) => !p.fueraDeCorte).map((pieza) => ({ codigo: codigoPieza(m, pieza), modulo: m, pieza, ...medidaCorte(pieza, a), grosorCanto: grosorCanto(pieza, a), gira: puedeGirar(pieza, m.id, a) }));
export const piezasDelProyecto = (p: Pick<Proyecto, 'modulos' | 'ajustes'>): PiezaTaller[] => p.modulos.flatMap((m) => piezasDeModulo(m, p.ajustes));

// ---------- la pieza terminada, con sus recortes ----------
export const rectosDe = (p: Pieza) => (p.recortes ?? []).filter((r): r is RectanguloPieza => r.tipo === 'rectangulo');
export const diagonalesDe = (p: Pieza) => (p.recortes ?? []).filter((r): r is DiagonalPieza => r.tipo === 'diagonal');
const enCara = (p: Pieza) => { const cara = p.recortes![0].cara, [a, b] = EJES_CARA[cara]; return { cara, a, b, w: p.caja[`d${a}`], h: p.caja[`d${b}`], l: rectosDe(p).map((r): Hueco2 => ({ x: r.caja[a] - p.caja[a], y: r.caja[b] - p.caja[b], w: r.caja[`d${a}`], h: r.caja[`d${b}`] })) }; };
/** La pieza en cajas, sin sus recortes rectangulares. Una diagonal no se puede decir con cajas: para esa está contornoPieza. */
export function solidosPieza(p: Pieza): Caja3D[] {
  if (!p.recortes?.length) return [p.caja];
  const { a, b, w, h, l } = enCara(p);
  return sobrante(w, h, l).map((q) => ({ ...p.caja, [a]: p.caja[a] + q.x, [`d${a}`]: q.w, [b]: p.caja[b] + q.y, [`d${b}`]: q.h }) as Caja3D);
}
/** El borde de su cara, en medidas del mueble: a es el eje acostado y b el otro. */
export function contornoPieza(p: Pieza): { cara: 'x' | 'y' | 'z'; a: 'x' | 'y' | 'z'; b: 'x' | 'y' | 'z'; lineas: Punto2[][] } | null {
  if (!p.recortes?.length) return null;
  const { cara, a, b, w, h, l } = enCara(p);
  return { cara, a, b, lineas: diagonalesDe(p).reduce((s, d) => cortarContornos(s, d.p, d.q), contornos(w, h, l)).map((q) => q.map(([x, y]): Punto2 => [x + p.caja[a], y + p.caja[b]])) };
}
/** Los recortes en el rectángulo que sale de la sierra, sin el canto: con la pieza acostada, el borde l1 arriba y la punta a1 a la derecha. */
export function recortesEnCorte(q: PiezaTaller, girada: boolean): Hueco2[] {
  const p = q.pieza, c = p.cantos, g = q.grosorCanto, W = q.corteLargo, H = q.corteAncho;
  return rectosDe(p).map((r) => {
    // el canto se pega después: lo que toca un borde con canto llega hasta el filo del corte
    const x0 = Math.max(0, r.enPieza.x - (c.a2 ? g : 0)), x1 = Math.min(W, r.enPieza.x + r.enPieza.w - (c.a2 ? g : 0)), y0 = Math.max(0, r.enPieza.y - (c.l2 ? g : 0)), y1 = Math.min(H, r.enPieza.y + r.enPieza.h - (c.l2 ? g : 0));
    const y = H - y1;
    return girada ? { x: y, y: W - x1, w: y1 - y0, h: x1 - x0 } : { x: x0, y, w: x1 - x0, h: y1 - y0 };
  });
}
/** Lo que quita un trabajo, en la pieza acostada y terminada: x a lo largo desde la punta a2, y a lo ancho desde el borde l2. */
export const quitadoEnPieza = (p: Pieza, r: RecortePieza): Punto2[] => (r.tipo === 'rectangulo' ? rectangulo(r.enPieza.x, r.enPieza.y, r.enPieza.w, r.enPieza.h) : r.quitado.map(([x, y]): Punto2 => (p.eje === EJES_CARA[r.cara][0] ? [x, y] : [y, x])));
/** Lo mismo sobre el rectángulo que sale de la sierra, sin el canto y con el borde l1 arriba. */
export function quitadoEnCorte(q: PiezaTaller, girada: boolean): { r: RecortePieza; puntos: Punto2[] }[] {
  const c = q.pieza.cantos, g = q.grosorCanto, W = q.corteLargo, H = q.corteAncho;
  return (q.pieza.recortes ?? []).map((r) => {
    let l = quitadoEnPieza(q.pieza, r);
    if (areaCon(l) < 0) l = [...l].reverse();
    return { r, puntos: dentroDe(l.map(([x, y]): Punto2 => [x - (c.a2 ? g : 0), y - (c.l2 ? g : 0)]), 0, 0, W, H).map(([x, y]): Punto2 => (girada ? [H - y, W - x] : [x, H - y])) };
  });
}
/** Los milímetros cuadrados de la pieza terminada, ya sin sus recortes. */
export const areaTerminada = (p: Pieza): number => (p.recortes?.length ? contornoPieza(p)!.lineas.reduce((s, l) => s + areaCon(l), 0) : p.largo * p.ancho);
/** «un recorte y una diagonal» */
export function cuantosTrabajos(l: readonly { tipo: string }[]): string {
  const n = (t: (k: string) => boolean, uno: string, varios: string) => { const c = l.filter((r) => t(r.tipo)).length; return c ? [c === 1 ? uno : `${c} ${varios}`] : []; };
  const s = [...n((k) => k === 'rectangulo', 'un recorte', 'recortes'), ...n((k) => k === 'diagonal', 'una diagonal', 'diagonales'), ...n((k) => k !== 'rectangulo' && k !== 'diagonal', 'un trabajo sin resolver', 'trabajos sin resolver')];
  return s.length > 1 ? `${s.slice(0, -1).join(', ')} y ${s[s.length - 1]}` : s[0] ?? '';
}
/** Un trabajo en pocas palabras, para donde no cabe el dibujo. */
export const trabajoCorto = (r: RecortePieza): string => (r.tipo === 'rectangulo' ? `recorte de ${mm(r.ancho)} × ${mm(r.alto)}` : r.corto);
