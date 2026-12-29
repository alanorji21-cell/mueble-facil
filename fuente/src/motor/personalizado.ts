// Muebles creados desde cero. Cada tablero guarda sus relaciones (de qué
// tablero a qué tablero llega y a cuánto está), no sus medidas: esas salen de
// aquí cada vez. Nada se corrige en silencio: lo que no cuadra se dice, con el
// nombre del componente.
import { seCruzan } from '../geometria/cajas';
import { areaCon, contornos, regiones, resistencia, type Punto2 } from '../geometria/recortes';
import { anchoMinimo, comparten, cortarContornos, cortarConvexo, cuello, dentroDe, lado, puntas, rectangulo } from '../geometria/diagonales';
import { existeMaterial } from './materiales';
import { ESPACIO_MINIMO, NIVEL_MINIMO } from './medidas';
import { nivelNuevo, plantilla } from './plantillas';
import { LIMITES, luzMaximaEntrepano } from './reglas';
import type { Accesorio, Caja3D, Cantos, ClaseComponente, Componente, Diagonal, DiagonalPieza, Entre, Extremo, Modulo, Nivel, Operacion, Pata, Pieza, Posicion, Recorte, RecortePieza, RolPieza, ZonaCalculada } from './tipos';
import { copiar, mm, nuevoId, red1 } from './util';

export const NOMBRE_CLASE: Record<ClaseComponente, string> = {
  costadoIzq: 'Costado izquierdo', costadoDer: 'Costado derecho', piso: 'Base', techo: 'Tapa', trasero: 'Trasero', zocalo: 'Zócalo',
  division: 'División', entrepano: 'Entrepaño', puertas: 'Puertas', cajones: 'Cajones',
};
/** De estas solo va una por mueble. */
export const UNICAS: ClaseComponente[] = ['costadoIzq', 'costadoDer', 'piso', 'techo', 'trasero', 'zocalo'];
export const pad2 = (n: number) => String(n).padStart(2, '0');
export const nombreComponente = (c: Pick<Componente, 'nombre' | 'clase' | 'n'>) => c.nombre.trim() || `${NOMBRE_CLASE[c.clase] ?? 'Componente'}${UNICAS.includes(c.clase) ? '' : ` ${pad2(c.n)}`}`;
export const componentesDe = (m: Modulo): Componente[] => m.aMedida?.componentes ?? [];
export const esRecorte = (o: Operacion): o is Recorte => o.tipo === 'rectangulo';
/** Una diagonal con su geometría. Las que solo son una nota de la 5.3.0 no lo son: siguen bloqueadas. */
export const esDiagonal = (o: Operacion): o is Diagonal => o.tipo === 'diagonal' && 'forma' in o;
/** Lo que hoy no se sabe hacer y se puede dejar anotado. */
export const NO_SOPORTADAS = { arco: 'Arco o curva', otro: 'Otro trabajo' } as const;
const NOMBRE_NOTA: Record<string, string> = { ...NO_SOPORTADAS, diagonal: 'Corte en diagonal' };

// ---------- dónde queda cada tablero ----------
export interface Tablero { c: Componente; x0: number; x1: number; y0: number; y1: number; z0: number; z1: number; /** Hacia dónde da la cara. */ cara: 'x' | 'y' | 'z'; e: number }
export interface Problema { componente?: string; texto: string }
export interface Interior { x0: number; x1: number; y0: number; y1: number; z0: number }
export interface Resuelto { tableros: Map<string, Tablero>; dentro: Interior; problemas: Problema[]; avisos: Problema[] }

export const grosor = (m: Modulo, c: Componente) => (c.clase === 'trasero' ? m.espesorTrasero : c.espesor ?? m.espesor);
export const altoZocalo = (m: Modulo) => (m.apoyo === 'colgado' ? 0 : m.zocalo);
const una = (m: Modulo, k: ClaseComponente) => componentesDe(m).find((c) => c.clase === k);

export function interiorDe(m: Modulo): Interior {
  const izq = una(m, 'costadoIzq'), der = una(m, 'costadoDer'), piso = una(m, 'piso'), techo = una(m, 'techo'), t = una(m, 'trasero') ? m.espesorTrasero : 0;
  return {
    x0: izq ? grosor(m, izq) : 0, x1: m.ancho - (der ? grosor(m, der) : 0), y0: piso ? altoZocalo(m) + grosor(m, piso) : 0, y1: m.alto - (techo ? grosor(m, techo) : 0),
    z0: m.trasero === 'ranurado' ? m.espesor + t : t,
  };
}
/** Entre qué medidas puede ir una división o un entrepaño, contadas desde un lado. */
export function rangoPosicion(m: Modulo, c: Componente): number {
  const d = interiorDe(m);
  return red1((c.clase === 'division' ? d.x1 - d.x0 : d.y1 - d.y0) - grosor(m, c));
}
/** A cuánto queda del inicio (izquierda o abajo), en milímetros. */
export function desdeInicio(m: Modulo, c: Componente): number | null {
  const v = c.pos?.valor, r = rangoPosicion(m, c);
  return v === null || v === undefined ? null : red1(c.pos!.desde === 'inicio' ? v : c.pos!.desde === 'fin' ? r - v : (r * v) / 100);
}
/** La misma posición dicha de otra manera: el tablero no se mueve. */
export function dichaDesde(m: Modulo, c: Componente, desde: Posicion['desde']): Posicion {
  const v = desdeInicio(m, c), r = rangoPosicion(m, c);
  return { desde, valor: v === null ? null : desde === 'inicio' ? v : desde === 'fin' ? red1(r - v) : r > 0 ? Math.round((v / r) * 10000) / 100 : 0 };
}

const T = 0.05;
export function resolver(m: Modulo): Resuelto {
  const cs = componentesDe(m), tableros = new Map<string, Tablero>(), problemas: Problema[] = [], avisos: Problema[] = [], d = interiorDe(m), A = m.ancho, F = m.fondo;
  const mal = (texto: string, c?: Componente) => problemas.push({ texto, ...(c ? { componente: c.id } : {}) });
  const nom = (id: string) => { const c = cs.find((q) => q.id === id); return c ? `«${nombreComponente(c)}»` : 'un tablero que ya no está'; };
  if (!cs.length) mal('El mueble no tiene ningún tablero. Agregue los costados, la base y la tapa.');
  // ---------- lo que no puede faltar ni repetirse ----------
  const ids = new Set<string>(), numeros = new Set<number>();
  for (const c of cs) {
    if (!(c.clase in NOMBRE_CLASE)) mal(`El archivo trae un componente que esta aplicación no conoce («${c.clase}»). Se guarda como vino y no se puede fabricar.`, c);
    if (ids.has(c.id) || numeros.has(c.n)) mal(`${nom(c.id)} tiene el mismo código que otro componente (${m.codigo}-${pad2(c.n)}). Bórrelo y agréguelo de nuevo.`, c);
    ids.add(c.id); numeros.add(c.n);
    if (!Number.isInteger(c.n) || c.n < 1 || c.n >= m.aMedida!.siguiente) mal(`${nom(c.id)} no tiene un número de código válido.`, c);
    if (UNICAS.includes(c.clase) && cs.find((q) => q.clase === c.clase) !== c) mal(`Hay dos veces «${NOMBRE_CLASE[c.clase]}». Quite uno.`, c);
    if (c.clase !== 'puertas' && c.clase !== 'cajones') {
      const e = grosor(m, c);
      if (!Number.isFinite(e) || e < 2 || e > 60) mal(`${nom(c.id)} no tiene un espesor válido.`, c);
      if (!existeMaterial(c.material ?? (c.clase === 'zocalo' ? m.materialFrente : m.materialCaja))) mal(`${nom(c.id)} no tiene material: escoja uno. Sin él no hay lista de corte ni precio.`, c);
    }
  }
  const izq = una(m, 'costadoIzq'), der = una(m, 'costadoDer'), piso = una(m, 'piso'), techo = una(m, 'techo'), trasero = una(m, 'trasero'), zocalo = una(m, 'zocalo'), zoc = altoZocalo(m);
  const poner = (c: Componente, cara: Tablero['cara'], x0: number, x1: number, y0: number, y1: number, z0: number, z1: number) => { if (!tableros.has(c.id)) tableros.set(c.id, { c, cara, e: grosor(m, c), x0: red1(x0), x1: red1(x1), y0: red1(y0), y1: red1(y1), z0: red1(z0), z1: red1(z1) }); };
  // ---------- la caja ----------
  const zA = m.trasero === 'sobrepuesto' && trasero ? m.espesorTrasero : 0, yPie = m.apoyo === 'costados' ? 0 : zoc;
  if (m.apoyo === 'patas' && !(zoc > 0)) mal('Va sobre patas, pero el alto de las patas y el zócalo está en cero. Escriba cuánto miden o escoja «Los costados llegan al piso».');
  if (izq) poner(izq, 'x', 0, grosor(m, izq), yPie, m.alto, zA, F);
  if (der) poner(der, 'x', A - grosor(m, der), A, yPie, m.alto, zA, F);
  if (piso) poner(piso, 'y', d.x0, d.x1, zoc, zoc + grosor(m, piso), zA, F);
  if (techo) poner(techo, 'y', d.x0, d.x1, m.alto - grosor(m, techo), m.alto, zA, F);
  if (piso && !izq && !der) mal('La base no tiene ningún costado que la sostenga.', piso);
  if (techo && !izq && !der) mal('La tapa no tiene ningún costado que la sostenga.', techo);
  if ((m.trasero !== 'ninguno') !== !!trasero) mal('No está claro si el mueble lleva trasero. Quítelo o vuelva a ponerlo.', trasero);
  if (trasero) {
    const t = m.espesorTrasero, r = m.reglas.ranura, falta = [!izq && 'el costado izquierdo', !der && 'el costado derecho', !piso && 'la base', !techo && 'la tapa'].filter(Boolean);
    if (m.trasero !== 'sobrepuesto' && falta.length) mal(`El trasero ${m.trasero} va metido entre cuatro tableros y falta ${falta.join(', ')}. Póngalo sobrepuesto o complete la caja.`, trasero);
    if (m.trasero === 'sobrepuesto') poner(trasero, 'z', 1, A - 1, zoc + 1, m.alto - 1, 0, t);
    else if (m.trasero === 'ranurado') {
      poner(trasero, 'z', d.x0 - r, d.x1 + r, d.y0 - r, d.y1 + r, m.espesor, m.espesor + t);
      for (const c of [izq, der, piso, techo]) if (c && r >= grosor(m, c)) mal(`La ranura de ${mm(r)} mm para el trasero atraviesa ${nom(c.id)}, de ${mm(grosor(m, c))}.`, c);
    } else poner(trasero, 'z', d.x0, d.x1, d.y0, d.y1, 0, t);
  }
  if (zocalo) {
    if (!(zoc > 0)) mal(m.apoyo === 'colgado' ? 'Un mueble colgado no lleva zócalo. Quítelo.' : 'El zócalo tiene alto cero. Escriba su alto o quítelo.', zocalo);
    else { const z1 = F - m.retiroZocalo; poner(zocalo, 'z', m.apoyo === 'patas' ? 0 : d.x0, m.apoyo === 'patas' ? A : d.x1, 0, zoc, z1 - grosor(m, zocalo), z1); }
  }
  // ---------- divisiones y entrepaños: primero dónde van, después hasta dónde llegan ----------
  const sueltos = cs.filter((c) => c.clase === 'division' || c.clase === 'entrepano'), sitio = new Map<string, number>();
  for (const c of sueltos) {
    const vertical = c.clase === 'division', v = desdeInicio(m, c), max = rangoPosicion(m, c), dicho = vertical ? 'la izquierda, por dentro' : piso ? 'la base' : 'el suelo';
    if (v === null || !c.pos) { mal(`${nom(c.id)} no tiene posición. Escriba a cuánto va.`, c); continue; }
    if (v < -T || v > max + T) mal(max < 0 ? `${nom(c.id)} no cabe: por dentro quedan ${mm(max + grosor(m, c))} mm y el tablero mide ${mm(grosor(m, c))}.` : `${nom(c.id)} se sale del mueble: quedaría a ${mm(v)} mm de ${dicho}, y va de 0 a ${mm(max)}.`, c);
    sitio.set(c.id, (vertical ? d.x0 : d.y0) + v);
  }
  const esVertical = (id: string) => { const c = cs.find((q) => q.id === id); return !!c && (c.clase === 'division' || c.clase === 'costadoIzq' || c.clase === 'costadoDer'); };
  const esAcostado = (id: string) => { const c = cs.find((q) => q.id === id); return !!c && (c.clase === 'entrepano' || c.clase === 'piso' || c.clase === 'techo'); };
  /** Las dos caras de un tablero acostado (o parado), sin saber todavía su largo. */
  const caras = (id: string): [number, number] | null => {
    const c = cs.find((q) => q.id === id)!, t = tableros.get(id);
    if (t) return t.cara === 'x' ? [t.x0, t.x1] : [t.y0, t.y1];
    const s = sitio.get(id);
    return s === undefined ? null : [s, s + grosor(m, c)];
  };
  const llega = (c: Componente, que: Entre | null, sirve: (id: string) => boolean, lados: [string, string]): [number, number] | null => {
    if (!que) { mal(`${nom(c.id)} no dice de qué tablero a qué tablero va.`, c); return null; }
    for (const [k, i] of [['de', 0], ['a', 1]] as const) if (!sirve(que[k]) || que[k] === c.id) { mal(`${nom(c.id)} no tiene en qué apoyarse ${lados[i]}: llegaba a ${nom(que[k])}. Escoja otro tablero.`, c); return null; }
    const p = que.de === 'suelo' ? [0, 0] : caras(que.de), q = caras(que.a);
    if (!p || !q) return null;
    if (q[0] - p[1] < 1) { mal(`${nom(c.id)} no cabe: entre ${que.de === 'suelo' ? 'el suelo' : nom(que.de)} y ${nom(que.a)} hay ${mm(Math.max(0, q[0] - p[1]))} mm.`, c); return null; }
    return [p[1], q[0]];
  };
  const adelante = (c: Componente) => {
    const r = c.retiro ?? (c.clase === 'entrepano' && !c.fijo ? m.holguras.entrepanoRetiro : 0);
    if (!Number.isFinite(r) || r < 0 || F - r - d.z0 < 50) mal(`${nom(c.id)} está metido ${mm(r)} mm desde el frente y el mueble tiene ${mm(F - d.z0)} de fondo por dentro. Baje esa medida.`, c);
    return F - r;
  };
  for (const c of sueltos) {
    const s = sitio.get(c.id);
    if (s === undefined) continue;
    if (c.clase === 'division') {
      const y = llega(c, c.altos, (id) => esAcostado(id) || (id === 'suelo' && c.altos?.de === 'suelo'), ['por debajo', 'por encima']);
      if (c.altos?.de === 'suelo' && piso) mal(`${nom(c.id)} llega hasta el suelo y atravesaría la base. Apóyela en la base.`, c);
      if (y) poner(c, 'x', s, s + grosor(m, c), y[0], y[1], d.z0, adelante(c));
    } else {
      const x = llega(c, c.lados, esVertical, ['a la izquierda', 'a la derecha']);
      if (x) poner(c, 'y', x[0], x[1], s, s + grosor(m, c), d.z0, adelante(c));
    }
  }
  // ---------- apoyos en círculo: ninguno se puede armar de primero ----------
  const apoyos = (c: Componente) => { const q = c.clase === 'division' ? c.altos : c.lados; return q ? [...new Set([q.de, q.a])].filter((id) => sueltos.some((s) => s.id === id)) : []; }, vistos = new Set<string>();
  const seguir = (id: string, camino: string[]): void => {
    const i = camino.indexOf(id);
    if (i >= 0) { const l = camino.slice(i), c = cs.find((q) => q.id === l.reduce((a, b) => (numero(b) > numero(a) ? b : a)))!; mal(`Los apoyos van en círculo: ${[...l, id].map(nom).join(' llega a ')}. Ninguno se puede armar primero: haga que uno llegue a otro tablero.`, c); return; }
    if (vistos.has(id)) return;
    vistos.add(id);
    for (const o of apoyos(cs.find((q) => q.id === id)!)) seguir(o, [...camino, id]);
  };
  const numero = (id: string) => cs.find((q) => q.id === id)!.n;
  for (const c of sueltos) if (!vistos.has(c.id)) seguir(c.id, []);
  // ---------- que el tablero de al lado sí esté a esa altura ----------
  const apoya = (c: Componente, id: string, desde: number, hasta: number, eje: 'x' | 'y') => {
    const o = tableros.get(id);
    if (!o || id === 'suelo') return;
    const [p, q] = eje === 'y' ? [o.y0, o.y1] : [o.x0, o.x1];
    if (desde < p - T || hasta > q + T) mal(`${nom(c.id)} llega a ${nom(id)}, pero ahí ${nom(id)} no está: va de ${mm(p)} a ${mm(q)} mm ${eje === 'y' ? 'de alto' : 'desde la izquierda'} y se necesita de ${mm(desde)} a ${mm(hasta)}. Muévalo o haga que llegue a otro tablero.`, c);
  };
  for (const c of sueltos) {
    const t = tableros.get(c.id);
    // si ya se salió del mueble, eso es lo que hay que corregir
    if (!t || t.x0 < d.x0 - T || t.x1 > d.x1 + T || t.y0 < d.y0 - T || t.y1 > d.y1 + T) continue;
    const que = c.clase === 'division' ? c.altos! : c.lados!, eje = c.clase === 'division' ? 'x' as const : 'y' as const;
    for (const id of [que.de, que.a]) {
      apoya(c, id, eje === 'y' ? t.y0 : t.x0, eje === 'y' ? t.y1 : t.x1, eje);
      const o = tableros.get(id);
      if (!o) continue;
      if (c.clase === 'division' && o.c.clase === 'entrepano' && !o.c.fijo) mal(`${nom(c.id)} se une a ${nom(id)}, que es móvil. Póngalo fijo.`, c);
      if (o.z1 < t.z1 - T) avisos.push({ componente: c.id, texto: `${nom(c.id)} sobresale ${mm(t.z1 - o.z1)} mm por delante de ${nom(id)}.` });
    }
  }
  return { tableros, dentro: d, problemas, avisos };
}

/** Los espacios libres, vistos de frente. */
export function compartimentos(r: Pick<Resuelto, 'tableros' | 'dentro'>): Interior[] {
  const d = r.dentro, l = [...r.tableros.values()].filter((t) => t.c.clase === 'division' || t.c.clase === 'entrepano').map((t) => ({ x: t.x0 - d.x0, y: t.y0 - d.y0, w: t.x1 - t.x0, h: t.y1 - t.y0 }));
  if (!(d.x1 > d.x0 && d.y1 > d.y0)) return [];
  return regiones(d.x1 - d.x0, d.y1 - d.y0, l).map((q) => ({ x0: red1(d.x0 + q.x), x1: red1(d.x0 + q.x + q.w), y0: red1(d.y0 + q.y), y1: red1(d.y0 + q.y + q.h), z0: d.z0 }));
}
/** Los cuatro tableros que encierran un espacio. */
export function vecinosDe(r: Resuelto, q: Interior): { izq?: Tablero; der?: Tablero; abajo?: Tablero; arriba?: Tablero } {
  const l = [...r.tableros.values()], cubre = (a0: number, a1: number, b0: number, b1: number) => a0 <= b0 + 1 && a1 >= b1 - 1;
  return {
    izq: l.find((t) => t.cara === 'x' && Math.abs(t.x1 - q.x0) < 0.2 && cubre(t.y0, t.y1, q.y0, q.y1)), der: l.find((t) => t.cara === 'x' && Math.abs(t.x0 - q.x1) < 0.2 && cubre(t.y0, t.y1, q.y0, q.y1)),
    abajo: l.find((t) => t.cara === 'y' && Math.abs(t.y1 - q.y0) < 0.2 && cubre(t.x0, t.x1, q.x0, q.x1)), arriba: l.find((t) => t.cara === 'y' && Math.abs(t.y0 - q.y1) < 0.2 && cubre(t.x0, t.x1, q.x0, q.x1)),
  };
}

// ---------- los bordes de una pieza, con palabras ----------
type Eje = 'x' | 'y' | 'z';
export const EJES_CARA: Record<Eje, [Eje, Eje]> = { x: ['z', 'y'], y: ['x', 'z'], z: ['x', 'y'] };
const BORDE: Record<Eje, Record<Extremo, string>> = { x: { inicio: 'izquierdo', fin: 'derecho' }, y: { inicio: 'de abajo', fin: 'de arriba' }, z: { inicio: 'de atrás', fin: 'de adelante' } };
const HACIA: Record<Eje, string> = { x: 'a lo ancho', y: 'en alto', z: 'en fondo' };
export const caraDe = (clase: ClaseComponente): Eje => (clase === 'costadoIzq' || clase === 'costadoDer' || clase === 'division' ? 'x' : clase === 'trasero' || clase === 'zocalo' ? 'z' : 'y');
export const bordePieza = (clase: ClaseComponente, cual: 'a' | 'b', e: Extremo) => BORDE[EJES_CARA[caraDe(clase)][cual === 'a' ? 0 : 1]][e];
export const haciaPieza = (clase: ClaseComponente, cual: 'a' | 'b') => HACIA[EJES_CARA[caraDe(clase)][cual === 'a' ? 0 : 1]];
export const admiteOperaciones = (c: Componente) => c.clase !== 'puertas' && c.clase !== 'cajones';
export const textoRecorte = (clase: ClaseComponente, r: Pick<Recorte, 'desde' | 'a' | 'b' | 'ancho' | 'alto'>) => {
  const n = (v: number | null) => (v === null ? '?' : mm(v));
  return `Recorte rectangular de ${n(r.ancho)} ${haciaPieza(clase, 'a')} × ${n(r.alto)} ${haciaPieza(clase, 'b')}, a ${n(r.a)} del borde ${bordePieza(clase, 'a', r.desde.a)} y a ${n(r.b)} del borde ${bordePieza(clase, 'b', r.desde.b)}`;
};
const LUGAR: Record<string, string> = { izquierdo: 'a la izquierda', derecho: 'a la derecha', 'de abajo': 'abajo', 'de arriba': 'arriba', 'de atrás': 'atrás', 'de adelante': 'adelante' };
/** «arriba, adelante» */
export const lugarEsquina = (clase: ClaseComponente, a: Extremo, b: Extremo) => `${LUGAR[bordePieza(clase, 'b', b)]}, ${LUGAR[bordePieza(clase, 'a', a)]}`;
/** «la parte de arriba» */
export const parteDe = (clase: ClaseComponente, cual: 'a' | 'b', e: Extremo) => { const s = bordePieza(clase, cual, e); return `la parte ${s.startsWith('de ') ? s : LUGAR[s].replace('a la ', 'de la ')}`; };
const opuesto = (e: Extremo): Extremo => (e === 'inicio' ? 'fin' : 'inicio');
/** De qué punto a qué punto va y qué se retira. Las mismas palabras en la pantalla, la lista, el CSV, la carpeta y el plano. */
export function textoDiagonal(clase: ClaseComponente, r: Omit<Diagonal, 'id' | 'tipo'>): string {
  const n = (v: number | null) => (v === null ? '?' : mm(v)), { a, b } = r.desde, B = (q: 'a' | 'b', e: Extremo) => bordePieza(clase, q, e);
  if (r.forma === 'esquina') return `Corte en diagonal de ${n(r.a)} ${haciaPieza(clase, 'a')} × ${n(r.b)} ${haciaPieza(clase, 'b')} en la esquina «${lugarEsquina(clase, a, b)}»: va del borde ${B('b', b)}, a ${n(r.a)} del borde ${B('a', a)}, al borde ${B('a', a)}, a ${n(r.b)} del borde ${B('b', b)}. ${r.retira === 'cerca' ? 'Se retira la esquina y se conserva el resto.' : 'Se conserva la esquina y se retira el resto.'}`;
  const q = r.forma, o = q === 'a' ? 'b' as const : 'a' as const, e = r.desde[o], sale = r.retira === 'cerca' ? e : opuesto(e);
  return `Corte en diagonal de borde a borde: va del borde ${B(q, 'inicio')}, a ${n(r.a)} del borde ${B(o, e)}, al borde ${B(q, 'fin')}, a ${n(r.b)} del borde ${B(o, e)}. Se retira ${parteDe(clase, o, sale)} y se conserva ${parteDe(clase, o, opuesto(sale))}.`;
}
export function cortoDiagonal(clase: ClaseComponente, r: Omit<Diagonal, 'id' | 'tipo'>): string {
  const n = (v: number | null) => (v === null ? '?' : mm(v));
  if (r.forma === 'esquina') return `diagonal de ${n(r.a)} ${haciaPieza(clase, 'a')} × ${n(r.b)} ${haciaPieza(clase, 'b')}, ${lugarEsquina(clase, r.desde.a, r.desde.b)}${r.retira === 'lejos' ? '; queda la esquina' : ''}`;
  const o = r.forma === 'a' ? 'b' as const : 'a' as const, e = r.desde[o];
  return `diagonal de ${n(r.a)} a ${n(r.b)} del borde ${bordePieza(clase, o, e)}, se quita ${parteDe(clase, o, r.retira === 'cerca' ? e : opuesto(e)).replace('la parte ', 'lo ')}`;
}
/** Lo que trae anotado una operación que no se sabe hacer. */
export const textoNoSoportada = (o: Operacion) => {
  const d = 'datos' in o ? o.datos : {}, nombre = NOMBRE_NOTA[o.tipo] ?? `«${o.tipo}»`, texto = typeof d.texto === 'string' ? d.texto.trim() : '';
  const mas = Object.entries(d).flatMap(([k, v]) => (k !== 'texto' && (typeof v === 'number' || typeof v === 'string') ? [`${k} ${v}`] : [])).join(', ');
  return `${nombre}${texto || mas ? ` (${[texto, mas].filter(Boolean).join('; ')})` : ''}`;
};

// ---------- del diseño a las piezas ----------
type Lado = 'dx' | 'dy' | 'dz';
interface Rect { x0: number; x1: number; y0: number; y1: number }
/** Lo que presta armar(): las mismas reglas y la misma cuenta de todos los muebles. */
export interface Banco {
  piezas: Pieza[]; patas: Pata[]; zonas: ZonaCalculada[];
  pieza(rol: RolPieza, nombre: string, caja: Caja3D, largo: Lado, ancho: Lado, cantos: Cantos, extra?: Partial<Pieza>): void;
  accesorio(nombre: string, cantidad: number, unidad?: Accesorio['unidad']): void;
  error(t: string): void; aviso(t: string): void; pedir(t: string, pide?: string): void;
  puertas(z: Nivel, i: number, donde: string, fr: Rect, compartida: (lado: 'izq' | 'der') => boolean): void;
  cajones(z: Nivel, i: number, nivel: number, donde: string, dentro: Rect, fr: Rect, zFondo: number): void;
  /** Lo que se haga adentro sale con el número de ese componente. */
  de(c: Componente, varias: boolean, f: () => void): void;
}
const ROL: Partial<Record<ClaseComponente, [RolPieza, string]>> = { costadoIzq: ['costado', 'Costado'], costadoDer: ['costado', 'Costado'], piso: ['base', 'Base'], techo: ['tapa', 'Tapa'], trasero: ['trasero', 'Trasero'], zocalo: ['zocalo', 'Zócalo'], division: ['division', 'División vertical'] };
const SIN: Cantos = { l1: false, l2: false, a1: false, a2: false }, FRENTE: Cantos = { ...SIN, l1: true };

export function armarPersonalizado(m: Modulo, b: Banco): void {
  const r = resolver(m), cs = componentesDe(m), R = m.reglas, H = m.holguras, zoc = altoZocalo(m);
  const de = (id: string | undefined) => cs.find((c) => c.id === id);
  const conDueno = (p: Problema, f: (t: string) => void) => { const c = de(p.componente); if (c) b.de(c, false, () => f(p.texto)); else f(p.texto); };
  r.problemas.forEach((p) => conDueno(p, b.error));
  r.avisos.forEach((p) => conDueno(p, b.aviso));

  // ---------- tableros ----------
  for (const { c, cara, e, ...t } of r.tableros.values()) b.de(c, false, () => {
    if (r.problemas.some((p) => p.componente === c.id && /material|espesor válido/.test(p.texto))) return;
    const lado = c.clase === 'entrepano' && !c.fijo ? H.entrepanoLado : 0, caja: Caja3D = { x: t.x0 + lado, y: t.y0, z: t.z0, dx: t.x1 - t.x0 - 2 * lado, dy: t.y1 - t.y0, dz: t.z1 - t.z0 };
    const [rol, nombre] = c.clase === 'entrepano' ? (c.fijo ? ['cierre', 'Entrepaño fijo'] as const : ['entrepano', 'Entrepaño'] as const) : ROL[c.clase]!;
    const costado = rol === 'costado', cantos: Cantos = rol === 'trasero' ? SIN : costado ? { ...FRENTE, a1: m.y + m.alto < 1800, a2: m.apoyo === 'colgado' } : FRENTE;
    b.pieza(rol, c.nombre.trim() || nombre, caja, cara === 'x' || rol === 'trasero' ? 'dy' : 'dx', cara === 'x' ? 'dz' : rol === 'trasero' ? 'dx' : cara === 'z' ? 'dy' : 'dz', cantos, {
      material: c.material ?? (rol === 'zocalo' ? m.materialFrente : m.materialCaja), espesor: red1(e), ...(rol === 'zocalo' ? { vista: true } : {}), ...(rol === 'trasero' ? { enRanura: m.trasero === 'ranurado' } : {}),
    });
    if (c.clase === 'entrepano' && !c.fijo) b.accesorio('Soporte de entrepaño', 4);
    const luz = R.luzEntrepano ?? luzMaximaEntrepano(e), W = t.x1 - t.x0;
    if (c.clase === 'entrepano' && W > luz) b.aviso(`«${nombreComponente(c)}» tiene ${mm(W)} mm de luz y con tablero de ${mm(e)} se puede colgar. Ponga una división vertical.`);
  });
  // apoyos del zócalo y patas: la regla de siempre
  const zocalo = cs.find((c) => c.clase === 'zocalo'), tz = zocalo && r.tableros.get(zocalo.id);
  if (tz && m.apoyo === 'costados') b.de(zocalo!, true, () => {
    const cuantos = Math.ceil((tz.x1 - tz.x0) / R.apoyoCada) - 1, zA = m.trasero === 'sobrepuesto' ? m.espesorTrasero : 0;
    for (let k = 1; k <= cuantos; k++) b.pieza('apoyoZocalo', 'Apoyo del zócalo', { x: red1(tz.x0 + ((tz.x1 - tz.x0) * k) / (cuantos + 1) - m.espesor / 2), y: 0, z: zA, dx: m.espesor, dy: zoc, dz: tz.z0 - zA }, 'dz', 'dy', SIN);
  });
  if (m.apoyo === 'patas' && zoc > 0) {
    const tramos = Math.max(1, Math.ceil(m.ancho / R.apoyoCada));
    for (let k = 0; k <= tramos; k++) for (const z of [60, m.fondo - m.retiroZocalo - 60]) b.patas.push({ x: 50 + ((m.ancho - 100) * k) / tramos, z, alto: zoc });
    b.accesorio('Pata niveladora', b.patas.length);
  }

  // ---------- espacios ----------
  for (const q of compartimentos(r)) {
    const v = vecinosDe(r, q), W = q.x1 - q.x0, A = q.y1 - q.y0, huecos = [{ y0: q.y0, y1: q.y1 }];
    b.zonas.push({ x0: q.x0, x1: q.x1, y0: q.y0, y1: q.y1, huecos, niveles: [{ y0: q.y0, y1: q.y1, huecos }] });
    const entre = (p: Tablero | undefined, o: Tablero | undefined, que: string, medida: number, minimo: number, f: (t: string) => void) => {
      const dueno = [p, o].find((t) => t && !UNICAS.includes(t.c.clase)) ?? p ?? o, texto = `Entre ${p ? `«${nombreComponente(p.c)}»` : 'un borde'} y ${o ? `«${nombreComponente(o.c)}»` : 'el otro'} quedan ${mm(medida)} mm de ${que}, y el espacio necesita al menos ${minimo}.`;
      if (dueno) b.de(dueno.c, false, () => f(texto)); else f(texto);
    };
    if (W < ESPACIO_MINIMO) entre(v.izq, v.der, 'ancho', W, ESPACIO_MINIMO, b.error);
    if (A < NIVEL_MINIMO) entre(v.abajo, v.arriba, 'alto', A, NIVEL_MINIMO, b.error);
    else if (A < 100) entre(v.abajo, v.arriba, 'alto', A, 100, b.aviso);
  }

  // ---------- puertas y cajones: con las reglas de los demás muebles ----------
  for (const c of cs) if (c.clase === 'puertas' || c.clase === 'cajones') b.de(c, true, () => {
    const yo = `«${nombreComponente(c)}»`, [i, d, ab, ar] = [c.lados?.de, c.lados?.a, c.altos?.de, c.altos?.a].map((id) => (id ? r.tableros.get(id) : undefined));
    if (!i || !d || !ab || !ar || i.cara !== 'x' || d.cara !== 'x' || ab.cara !== 'y' || ar.cara !== 'y') { b.error(`${yo} necesita un espacio cerrado por cuatro tableros, y falta ${[!i && 'el de la izquierda', !d && 'el de la derecha', !ab && 'el de abajo', !ar && 'el de arriba'].filter(Boolean).join(', ') || 'uno'}. Escoja otro espacio.`); return; }
    const q = { x0: i.x1, x1: d.x0, y0: ab.y1, y1: ar.y0 };
    if (q.x1 - q.x0 < ESPACIO_MINIMO || q.y1 - q.y0 < NIVEL_MINIMO) { b.error(`${yo} no cabe: su espacio mide ${mm(Math.max(0, q.x1 - q.x0))} × ${mm(Math.max(0, q.y1 - q.y0))} mm.`); return; }
    for (const t of [i, d]) if (t.y0 > q.y0 + T || t.y1 < q.y1 - T) { b.error(`${yo} se apoya en «${nombreComponente(t.c)}», que no llega de abajo a arriba de ese espacio.`); return; }
    for (const t of [ab, ar]) {
      if (t.x0 > q.x0 + T || t.x1 < q.x1 - T) { b.error(`${yo} se apoya en «${nombreComponente(t.c)}», que no llega de lado a lado de ese espacio.`); return; }
      if (t.c.clase === 'entrepano' && !t.c.fijo) { b.error(`${yo} termina en «${nombreComponente(t.c)}», que es móvil. Póngalo fijo.`); return; }
    }
    // el frente tapa el borde de la caja o la mitad del tablero que comparte
    const fr = {
      x0: i.c.clase === 'costadoIzq' ? H.borde : (i.x0 + i.x1) / 2 + H.junta / 2, x1: d.c.clase === 'costadoDer' ? m.ancho - H.borde : (d.x0 + d.x1) / 2 - H.junta / 2,
      y0: ab.c.clase === 'piso' ? ab.y0 + H.borde : (ab.y0 + ab.y1) / 2 + H.junta / 2, y1: ar.c.clase === 'techo' ? ar.y1 - H.borde : (ar.y0 + ar.y1) / 2 - H.junta / 2,
    };
    if (!Number.isInteger(c.cuantos) || c.cuantos < 1 || c.cuantos > 20) { b.error(`${yo}: la cantidad de cajones va de 1 a 20.`); return; }
    if (c.clase === 'puertas') b.puertas(nivelNuevo({ contenido: 'puertas', puertas: c.hojas, bisagra: c.bisagra }), c.n, ` de ${yo}`, fr, (l) => (l === 'izq' ? i : d).c.clase === 'division');
    else b.cajones(nivelNuevo({ contenido: 'cajones', cajones: c.cuantos, reparto: c.reparto }), c.n, 0, ` de ${yo}`, q, fr, r.dentro.z0);
  });

  // ---------- recortes ----------
  for (const c of cs) if (c.operaciones.length) b.de(c, false, () => recortar(m, c, b));

  // ---------- dos piezas en el mismo sitio ----------
  const suyo = (p: Pieza) => cs.find((c) => pad2(c.n) === p.id.slice(p.id.lastIndexOf('-') + 1).split('.')[0]), dichos = new Set<string>();
  b.piezas.forEach((p, k) => b.piezas.slice(k + 1).forEach((q) => {
    if (p.enRanura || q.enRanura || !seCruzan(p.caja, q.caja, 0.2)) return;
    const x = suyo(p), y = suyo(q);
    if (!x || !y || dichos.has(`${x.id}|${y.id}`)) return;
    dichos.add(`${x.id}|${y.id}`);
    const dos = x === y ? `Dos piezas de «${nombreComponente(x)}» quedan` : `«${nombreComponente(x)}» y «${nombreComponente(y)}» quedan`;
    b.de(UNICAS.includes(y.clase) ? x : y, false, () => b.error(`${dos} en el mismo sitio. Mueva uno de los dos.`));
  }));

  // ---------- lo que alguien tiene que decidir ----------
  if (!cs.some((c) => c.clase === 'trasero')) b.pedir('No lleva trasero: la aplicación no pone refuerzos en un mueble personalizado. Diga con qué queda a escuadra.', 'Cómo se amarra');
  if (m.apoyo === 'colgado' || m.y > 0) b.pedir(`Va a ${mm(m.y)} mm del piso: la aplicación no define cómo se cuelga un mueble personalizado.`, 'Con qué se cuelga');
}

/** Pone los recortes y las diagonales en su pieza, o dice por qué no se pueden hacer. */
function recortar(m: Modulo, c: Componente, b: Banco) {
  const yo = `«${nombreComponente(c)}»`, p = b.piezas.find((q) => q.id.endsWith(`-${pad2(c.n)}`)), sabe = (o: Operacion): o is Recorte | Diagonal => esRecorte(o) || esDiagonal(o);
  for (const o of c.operaciones) if (!sabe(o) && p) (p.sinHacer ??= []).push(textoNoSoportada(o));
  for (const o of c.operaciones) if (!sabe(o)) b.error(o.tipo === 'diagonal' ? `${yo} lleva una diagonal anotada sin medidas: ${textoNoSoportada(o)}. Agréguela con «Agregar corte en diagonal» y quite la nota. Mientras esté, no hay plan de corte ni se puede aprobar.` : `${yo} lleva un trabajo que la aplicación todavía no sabe hacer: ${textoNoSoportada(o)}. No se cambió por un recorte rectangular. Mientras esté, no hay plan de corte ni se puede aprobar.`);
  const l = c.operaciones.filter(sabe), rs = l.filter(esRecorte), ds = l.filter(esDiagonal);
  if (!l.length) return;
  if (!admiteOperaciones(c)) { b.error(`${yo} no admite recortes: solo los tableros de la caja, las divisiones, los entrepaños, el trasero y el zócalo.`); return; }
  if (!p) return;
  const cara = caraDe(c.clase), [ea, eb] = EJES_CARA[cara], d = (e: Eje) => p.caja[`d${e}`], A = d(ea), B = d(eb), buenos: RecortePieza[] = [], planos: { x: number; y: number; w: number; h: number }[] = [];
  let mal = false;
  // mientras no esté bien, la pieza no se puede cortar por su rectángulo
  const falla = (t: string, que = 'un recorte con medidas por corregir') => { b.error(t); if (!p.sinHacer?.includes(que)) (p.sinHacer ??= []).push(que); };
  rs.forEach((r, k) => {
    const cual = rs.length > 1 ? `el recorte ${k + 1}` : 'el recorte', no = (s: string) => { mal = true; falla(`${yo}: ${cual} ${s}`); };
    if ([r.a, r.b, r.ancho, r.alto].some((v) => v === null || !Number.isFinite(v))) { no('tiene una medida sin escribir.'); return; }
    const [a, v, w, h] = [r.a!, r.b!, r.ancho!, r.alto!];
    if (!(w > 0) || !(h > 0)) { no(`mide ${mm(w)} × ${mm(h)}: las dos medidas deben ser mayores que cero.`); return; }
    if (a < 0 || v < 0) { no(`empieza por fuera de la pieza: está a ${mm(a)} y ${mm(v)} mm de los bordes. Las distancias no pueden ser negativas.`); return; }
    if (a + w > A + T || v + h > B + T) { no(`se sale de la pieza: necesita ${mm(a + w)} × ${mm(v + h)} mm desde esa esquina y la pieza mide ${mm(A)} × ${mm(B)}.`); return; }
    if (w > A - T && h > B - T) { no('se lleva la pieza entera.'); return; }
    const x = r.desde.a === 'inicio' ? a : A - a - w, y = r.desde.b === 'inicio' ? v : B - v - h;
    if (planos.some((q) => x < q.x + q.w - T && q.x < x + w - T && y < q.y + q.h - T && q.y < y + h - T)) { no('se monta sobre otro recorte de la misma pieza. Haga uno solo o sepárelos.'); return; }
    planos.push({ x, y, w, h });
    const caja = { ...p.caja, [ea]: red1(p.caja[ea] + x), [`d${ea}`]: w, [eb]: red1(p.caja[eb] + y), [`d${eb}`]: h } as Caja3D;
    const largo = p.eje === ea ? { x, y, w, h } : { x: y, y: x, w: h, h: w };
    buenos.push({ tipo: 'rectangulo', id: r.id, clave: `R${k + 1}`, texto: textoRecorte(c.clase, r), caja, cara, desde: r.desde, a, b: v, ancho: w, alto: h, enPieza: largo });
  });
  const unaMal = 'una diagonal con medidas por corregir', hechas: DiagonalPieza[] = [];
  ds.forEach((r, k) => {
    const cual = ds.length > 1 ? `la diagonal ${k + 1}` : 'la diagonal', no = (s: string) => { mal = true; falla(`${yo}: ${cual} ${s}`, unaMal); };
    if ([r.a, r.b].some((v) => v === null || !Number.isFinite(v))) { no('tiene una medida sin escribir.'); return; }
    const [a, v] = [r.a!, r.b!], borde = (q: 'a' | 'b', e: Extremo) => bordePieza(c.clase, q, e);
    if (a < 0 || v < 0) { no(`empieza por fuera de la pieza: sus distancias son ${mm(a)} y ${mm(v)} mm, y no pueden ser negativas.`); return; }
    let P: [number, number], Q: [number, number];
    if (r.forma === 'esquina') {
      if (a > A + T || v > B + T) { no(`se sale de la pieza: pide ${mm(a)} ${haciaPieza(c.clase, 'a')} × ${mm(v)} ${haciaPieza(c.clase, 'b')} y la pieza mide ${mm(A)} × ${mm(B)}.`); return; }
      if (a < T && v < T) { no('no se forma: sus dos puntos quedan en la misma esquina. Escriba las dos distancias.'); return; }
      if (a < T || v < T) { no(`no se forma: con una distancia en cero, los dos puntos quedan sobre el borde ${a < T ? borde('a', r.desde.a) : borde('b', r.desde.b)} y no se corta nada.`); return; }
      const cx = r.desde.a === 'inicio' ? 0 : A, cy = r.desde.b === 'inicio' ? 0 : B;
      P = [r.desde.a === 'inicio' ? a : A - a, cy]; Q = [cx, r.desde.b === 'inicio' ? v : B - v];
    } else {
      const otro = r.forma === 'a' ? 'b' as const : 'a' as const, tope = r.forma === 'a' ? B : A, e = r.desde[otro];
      if (a > tope + T || v > tope + T) { no(`se sale de la pieza: sus puntos quedan a ${mm(a)} y ${mm(v)} mm del borde ${borde(otro, e)}, y hasta el otro borde hay ${mm(tope)}.`); return; }
      if (Math.abs(a - v) < T) { no(`no se forma: sus dos puntos quedan a ${mm(a)} mm del borde ${borde(otro, e)} y el corte sale derecho. Para eso cambie la medida del tablero.`); return; }
      const w = (x: number) => (e === 'inicio' ? x : tope - x);
      [P, Q] = r.forma === 'a' ? [[0, w(a)], [A, w(v)]] : [[w(a), 0], [w(v), B]];
    }
    // la esquina o el borde de referencia queda de un lado; se guarda en el orden que deja lo que se conserva a la izquierda
    const ref: [number, number] = r.forma === 'esquina' ? [r.desde.a === 'inicio' ? 0 : A, r.desde.b === 'inicio' ? 0 : B] : r.forma === 'a' ? [A / 2, r.desde.b === 'inicio' ? -1 : B + 1] : [r.desde.a === 'inicio' ? -1 : A + 1, B / 2];
    const [p1, q1] = lado(P, Q, ref) > 0 === (r.retira === 'lejos') ? [P, Q] : [Q, P], quitado = cortarConvexo(rectangulo(0, 0, A, B), q1, p1), largo = Math.hypot(P[0] - Q[0], P[1] - Q[1]);
    hechas.push({ tipo: 'diagonal', id: r.id, clave: `D${k + 1}`, texto: `${textoDiagonal(c.clase, r)} El corte mide ${mm(largo)}`, corto: cortoDiagonal(c.clase, r), cara, forma: r.forma, desde: r.desde, a, b: v, retira: r.retira, p: p1, q: q1, quitado, largo });
  });
  if (mal) return;
  // un trabajo sobre otro no se adivina: las medidas quedarían desde un borde que ya no está
  hechas.forEach((h, k) => {
    const cual = ds.length > 1 ? `la diagonal ${k + 1}` : 'la diagonal', no = (s: string) => { mal = true; falla(`${yo}: ${cual} ${s}`, unaMal); };
    planos.forEach((q, i) => {
      const comun = comparten(h.quitado, rectangulo(q.x, q.y, q.w, q.h)), r = rs.length > 1 ? `el recorte ${i + 1}` : 'el recorte';
      if (comun > q.w * q.h - 1) no(`se lleva completo ${r}: quedaría sin hacer nada. Quite uno de los dos.`); else if (comun > 1) no(`se monta sobre ${r} de la misma pieza. Sepárelos.`);
    });
    if (hechas.slice(0, k).some((o) => comparten(h.quitado, o.quitado) > 1)) no('se monta sobre otra diagonal de la misma pieza. Sepárelas.');
  });
  if (mal) return;
  const { pedazos, tira } = resistencia(A, B, planos);
  if (rs.length && pedazos > 1) { falla(`${yo}: con ${rs.length > 1 ? 'esos recortes' : 'ese recorte'} la pieza queda partida en ${pedazos}. Hágalo más pequeño o muévalo.`); return; }
  if (rs.length && tira < p.espesor - T) { falla(`${yo}: ${rs.length > 1 ? 'los recortes dejan' : 'el recorte deja'} una tira de ${mm(tira)} mm, más angosta que el grueso del tablero (${mm(p.espesor)}): se parte. Llévelo hasta el borde o déjele más material.`); return; }
  if (hechas.length) {
    const lineas = hechas.reduce((s, h) => cortarContornos(s, h.p, h.q), contornos(A, B, planos)), fuera = lineas.filter((s) => areaCon(s) > 1), cortes = hechas.map((h): [Punto2, Punto2] => [h.p, h.q]), las = hechas.length > 1 ? 'las diagonales' : 'la diagonal';
    if (!fuera.length) { falla(`${yo}: con ${las} no queda nada de la pieza. Cambie las medidas o la parte que se retira.`, unaMal); return; }
    if (fuera.length > 1) { falla(`${yo}: con ${las} la pieza queda partida en ${fuera.length}. Cambie las medidas o muévala.`, unaMal); return; }
    const flaco = anchoMinimo(fuera[0]), angosto = flaco < p.espesor - T ? flaco : cuello(lineas, cortes, p.espesor - T);
    if (angosto !== null) { falla(`${yo}: con ${las} queda una tira de ${mm(angosto)} mm, más angosta que el grueso del tablero (${mm(p.espesor)}): se parte. Déjele más material.`, unaMal); return; }
    const aguda = Math.min(180, ...puntas(lineas, cortes));
    if (aguda < 30) b.aviso(`${yo}: con ${las} queda una punta de ${mm(aguda)}°. Es frágil y se puede astillar al cortar o al ponerle canto.`);
  }
  buenos.push(...hechas);
  p.recortes = buenos;
  const codigo = `${m.codigo}-${pad2(c.n)}`;
  for (const r of buenos) {
    const diag = r.tipo === 'diagonal';
    b.pedir(diag ? `${codigo} ${yo}. ${r.texto}: diga si el borde nuevo lleva canto. Ese canto no está en la cuenta ni en el precio.` : `${codigo} ${yo}. ${r.texto}: diga si los bordes cortados llevan canto. Ese canto no está en la cuenta ni en el precio.`, diag ? 'Canto de la diagonal' : 'Canto del recorte');
    // ¿se come la unión con otra pieza, el sitio del riel o el de la bisagra?
    const que = diag ? 'la diagonal' : 'el recorte', Que = diag ? 'La diagonal' : 'El recorte', arregle = diag ? 'Muévala o hágala más pequeña.' : 'Muévalo o hágalo más pequeño.';
    /** Lo que comparten las dos piezas sobre la cara de esta, y cuánto de eso se quita. */
    const toque = (q: Caja3D, k: number) => {
      if (Math.min(p.caja[cara] + d(cara) + k, q[cara] + q[`d${cara}`]) <= Math.max(p.caja[cara] - k, q[cara])) return null;
      const tramo = (e: Eje) => [Math.max(p.caja[e] - k, q[e]) - p.caja[e], Math.min(p.caja[e] + d(e) + k, q[e] + q[`d${e}`]) - p.caja[e]], [x0, x1] = tramo(ea), [y0, y1] = tramo(eb);
      if (x1 <= x0 || y1 <= y0) return null;
      const z = rectangulo(x0, y0, x1 - x0, y1 - y0), pierde = r.tipo === 'diagonal' ? cortarConvexo(z, r.q, r.p) : dentroDe(z, r.caja[ea] - p.caja[ea] - k, r.caja[eb] - p.caja[eb] - k, r.caja[`d${ea}`] + 2 * k, r.caja[`d${eb}`] + 2 * k);
      return (pierde.length ? Math.abs(areaCon(pierde)) : 0) / ((x1 - x0) * (y1 - y0));
    };
    for (const q of b.piezas) {
      if (q === p) continue;
      const riel = q.rol === 'cajonCostado' && cara === 'x', bisagra = q.rol === 'puerta' && cara === 'x' && q.abre?.como === 'puerta' && Math.abs((q.abre.bisagra === 'izq' ? q.caja.x : q.caja.x + q.caja.dx) - p.caja.x - p.caja.dx / 2) < p.caja.dx + 5;
      if (q.abre && !riel && !bisagra) continue;
      const parte = toque(q.caja, riel ? m.holguras.rielLado + 1 : bisagra ? 5 : q.rol === 'entrepano' ? m.holguras.entrepanoLado + 0.6 : 0.6);
      if (parte === null || parte <= 0.02) continue;
      const otro = `${m.codigo}-${q.id.slice(q.id.lastIndexOf('-') + 1)} «${q.nombre}»`, sitio = riel ? `el sitio del riel de ${otro}` : bisagra ? `el borde donde van las bisagras de ${otro}` : `la unión con ${otro}`;
      if (parte > 0.98) b.error(riel || bisagra ? `${yo}: ${que} se lleva todo ${sitio}. ${arregle}` : `${yo}: ${que} se lleva toda ${sitio}, que queda sin apoyo. ${arregle}`);
      else if (diag) b.pedir(`${codigo} ${yo}. La diagonal quita el ${Math.max(1, Math.round(parte * 100))} % de ${sitio.replace(/^el /, 'EL ')}: revise tornillos, soportes y ranura en ese sitio. La otra pieza no se corta sola.`.replace('de EL ', 'del '));
      else b.pedir(`${codigo} ${yo}. ${Que} quita parte de ${sitio.replace(/^el /, 'EL ')}: revise tornillos, soportes y ranura en ese sitio.`.replace('de EL ', 'del '));
    }
  }
}

// ---------- crear y cambiar ----------
export interface DatosPersonalizado { nombre: string; ancho: number; alto: number; fondo: number; espesor: number; material: string; frente?: string; costados: boolean; piso: boolean; techo: boolean; trasero: Modulo['trasero']; espesorTrasero: number; apoyo: Modulo['apoyo']; zocalo: number; conZocalo: boolean }
export const DATOS_PERSONALIZADO: DatosPersonalizado = { nombre: '', ancho: 1000, alto: 1800, fondo: 400, espesor: 18, material: 'blanco', costados: true, piso: true, techo: true, trasero: 'ranurado', espesorTrasero: 6, apoyo: 'costados', zocalo: 80, conZocalo: true };

const componente = (n: number, clase: ClaseComponente, extra: Partial<Componente> = {}): Componente =>
  ({ id: nuevoId(), n, clase, nombre: '', espesor: null, material: null, pos: null, lados: null, altos: null, retiro: null, fijo: false, hojas: 1, bisagra: 'izq', cuantos: 1, reparto: 'iguales', operaciones: [], ...extra });

/** Un mueble desde cero, sin familia: no sale de la biblioteca. */
export function moduloPersonalizado(d: DatosPersonalizado): Modulo {
  const base = plantilla('', 'personalizado', d.nombre.trim() || 'Mueble personalizado', '', { ancho: d.ancho, alto: d.alto, fondo: d.fondo, zonas: [] }).modulo;
  const clases: ClaseComponente[] = [...(d.costados ? ['costadoIzq', 'costadoDer'] as const : []), ...(d.piso ? ['piso'] as const : []), ...(d.techo ? ['techo'] as const : []), ...(d.trasero !== 'ninguno' ? ['trasero'] as const : []), ...(d.conZocalo && d.zocalo > 0 && d.apoyo !== 'colgado' ? ['zocalo'] as const : [])];
  return {
    ...copiar(base), id: nuevoId(), espesor: d.espesor, espesorFrente: d.espesor, materialCaja: d.material, materialFrente: d.frente ?? d.material, trasero: d.trasero, espesorTrasero: d.trasero === 'embutido' ? d.espesor : d.espesorTrasero,
    apoyo: d.apoyo, zocalo: d.apoyo === 'colgado' || (d.apoyo === 'costados' && !d.conZocalo) ? 0 : d.zocalo, y: d.apoyo === 'colgado' ? 1500 : 0, techo: 'tapa', caja: 'costados', cubierta: 'ninguna',
    aMedida: { siguiente: clases.length + 1, componentes: clases.map((k, i) => componente(i + 1, k)) },
  };
}
const con = (m: Modulo, componentes: Componente[], siguiente = m.aMedida!.siguiente): Modulo => ({ ...m, aMedida: { siguiente, componentes } });
export const cambiarComponente = (m: Modulo, id: string, c: Partial<Componente>): Modulo => con(m, componentesDe(m).map((q) => (q.id === id ? { ...q, ...c } : q)));

/** Los mismos tableros con identificadores nuevos: una copia no comparte ninguno con el original. */
export function renovarIds(v: NonNullable<Modulo['aMedida']>): NonNullable<Modulo['aMedida']> {
  const l = copiar(v.componentes), de = new Map(l.map((c) => [c.id, nuevoId()])), a = (q: Entre | null) => q && { de: de.get(q.de) ?? q.de, a: de.get(q.a) ?? q.a };
  return { siguiente: v.siguiente, componentes: l.map((c) => ({ ...c, id: de.get(c.id)!, lados: a(c.lados), altos: a(c.altos), operaciones: c.operaciones.map((o) => ({ ...o, id: nuevoId() })) })) };
}
/** El espacio más grande: ahí se propone lo nuevo. */
const mayorEspacio = (r: Resuelto, sirve: (q: Interior) => boolean = () => true) => compartimentos(r).filter(sirve).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0];
export type Agregado = { m: Modulo; id: string } | { no: string };
/** Agrega una pieza suelta en la mitad del espacio más grande donde quepa, o en el que se diga. */
export function agregarComponente(m: Modulo, clase: 'division' | 'entrepano' | 'puertas' | 'cajones', en?: Interior, parecido?: Componente): Agregado {
  const todo = resolver(m), e = parecido ? grosor(m, parecido) : m.espesor, n = m.aMedida!.siguiente, frente = clase === 'puertas' || clase === 'cajones';
  // un frente pasa por delante de los entrepaños móviles: su espacio termina en los tableros fijos
  const movil = (t: Tablero) => t.c.clase === 'entrepano' && !t.c.fijo, r = frente ? { ...todo, tableros: new Map([...todo.tableros].filter(([, t]) => !movil(t))) } : todo;
  if (frente && en) en = compartimentos(r).find((q) => q.x0 <= en!.x0 + 1 && q.x1 >= en!.x1 - 1 && q.y0 <= en!.y0 + 1 && q.y1 >= en!.y1 - 1);
  const conMovil = (q: Interior) => clase === 'cajones' && [...todo.tableros.values()].some((t) => movil(t) && t.x0 < q.x1 && t.x1 > q.x0 && t.y0 < q.y1 && t.y1 > q.y0), ocupado = (q: Interior) => frente && componentesDe(m).some((c) => { const v = vecinosDe(r, q); return (c.clase === 'puertas' || c.clase === 'cajones') && c.lados?.de === v.izq?.c.id && c.lados?.a === v.der?.c.id && c.altos?.de === v.abajo?.c.id; });
  const cabe = (q: Interior) => { const v = vecinosDe(r, q); return clase === 'division' ? q.x1 - q.x0 > e && !!v.arriba && (!!v.abajo || q.y0 < 1) : clase === 'entrepano' ? q.y1 - q.y0 > e && !!v.izq && !!v.der : !!(v.izq && v.der && v.abajo && v.arriba) && !conMovil(q) && !ocupado(q); };
  const q = en && cabe(en) ? en : en ? undefined : mayorEspacio(r, cabe);
  if (!q) return { no: clase === 'division' ? 'No hay dónde poner una división: necesita un tablero arriba y otro abajo.' : clase === 'entrepano' ? 'No hay dónde poner un entrepaño: necesita un tablero a cada lado.' : `${clase === 'cajones' ? 'Los cajones van' : 'Las puertas van'} en un espacio cerrado por cuatro tableros fijos${clase === 'cajones' ? ', sin entrepaños móviles' : ''} y sin otro frente. No hay ninguno así${en ? ' ahí' : ''}.` };
  const v = vecinosDe(r, q), d = r.dentro, lados = v.izq && v.der ? { de: v.izq.c.id, a: v.der.c.id } : null, altos = v.arriba ? { de: v.abajo?.c.id ?? 'suelo', a: v.arriba.c.id } : null;
  const mitad = (a: number, b: number, o: number): Posicion => ({ desde: 'inicio', valor: Math.round((a + b - e) / 2 - o) });
  const c = componente(n, clase, { ...(clase === 'division' ? { altos, pos: mitad(q.x0, q.x1, d.x0) } : clase === 'entrepano' ? { lados, pos: mitad(q.y0, q.y1, d.y0) } : { lados, altos, hojas: q.x1 - q.x0 > 600 ? 2 : 1, cuantos: clase === 'cajones' ? 3 : 1 }),
    ...(parecido ? { espesor: parecido.espesor, material: parecido.material, retiro: parecido.retiro, fijo: parecido.fijo, operaciones: copiar(parecido.operaciones).map((o) => ({ ...o, id: nuevoId() })) } : {}) });
  return { m: con(m, [...componentesDe(m), c], n + 1), id: c.id };
}
/** Una parte de la caja que no estaba. */
export function agregarParte(m: Modulo, clase: ClaseComponente): Agregado {
  if (una(m, clase)) return { no: `Ya tiene «${NOMBRE_CLASE[clase]}».` };
  const n = m.aMedida!.siguiente, c = componente(n, clase), cs = componentesDe(m);
  let q = con(m, [...cs, c], n + 1);
  if (clase === 'trasero') q = { ...q, trasero: m.trasero === 'ninguno' ? (['costadoIzq', 'costadoDer', 'piso', 'techo'] as const).every((k) => una(m, k)) ? 'ranurado' : 'sobrepuesto' : m.trasero };
  if (clase === 'zocalo') { if (m.apoyo === 'colgado') return { no: 'Un mueble colgado no lleva zócalo.' }; if (!(m.zocalo > 0)) q = { ...q, zocalo: 80 }; }
  return { m: q, id: c.id };
}
export function copiarComponente(m: Modulo, id: string): Agregado {
  const c = componentesDe(m).find((q) => q.id === id);
  if (!c || (c.clase !== 'division' && c.clase !== 'entrepano')) return { no: 'Solo se copian divisiones y entrepaños. Las demás partes van una vez.' };
  // junto al original si hay sitio; si no, en el espacio más grande
  const r = resolver(m), t = r.tableros.get(id), cerca = t && compartimentos(r).filter((q) => (c.clase === 'entrepano' ? Math.abs(q.y0 - t.y1) < 0.2 || Math.abs(q.y1 - t.y0) < 0.2 : Math.abs(q.x0 - t.x1) < 0.2 || Math.abs(q.x1 - t.x0) < 0.2)).sort((a, b) => (b.x1 - b.x0) * (b.y1 - b.y0) - (a.x1 - a.x0) * (a.y1 - a.y0))[0];
  const junto = cerca ? agregarComponente(m, c.clase, cerca, c) : null;
  return junto && 'm' in junto ? junto : agregarComponente(m, c.clase, undefined, c);
}
/** Quién llega a este tablero. */
export const dependientes = (m: Modulo, id: string) => componentesDe(m).filter((c) => c.id !== id && [c.lados?.de, c.lados?.a, c.altos?.de, c.altos?.a].includes(id));
/**
 * Quita un tablero. Con «estirar», lo que llegaba a él llega ahora al tablero que él tenía a ese lado;
 * sin eso, se quita también. Si no hay a dónde llegar, la relación queda rota y el mueble lo dice.
 */
export function quitarComponente(m: Modulo, id: string, estirar: boolean): Modulo {
  const c = componentesDe(m).find((q) => q.id === id);
  if (!c) return m;
  let cs = componentesDe(m).filter((q) => q.id !== id);
  if (!estirar) { const van = new Set([id]); for (let mas = true; mas;) { mas = false; for (const q of cs) if (!van.has(q.id) && [q.lados?.de, q.lados?.a, q.altos?.de, q.altos?.a].some((k) => k && van.has(k))) { van.add(q.id); mas = true; } } cs = cs.filter((q) => !van.has(q.id)); }
  else {
    const r = resolver(m), t = r.tableros.get(id);
    const otro = (q: Componente, k: 'de' | 'a', eje: 'lados' | 'altos') => {
      const s = r.tableros.get(q.id), l = [...r.tableros.values()].filter((o) => o.c.id !== id && o.c.id !== q.id && o.cara === (eje === 'lados' ? 'x' : 'y'));
      if (!t) return id;
      const [p0, p1, c0, c1] = eje === 'lados' ? ['x0', 'x1', 'y0', 'y1'] as const : ['y0', 'y1', 'x0', 'x1'] as const;
      const cubre = l.filter((o) => !s || (o[c0] <= s[c0] + T && o[c1] >= s[c1] - T)), va = k === 'de' ? cubre.filter((o) => o[p1] <= t[p0] + T).sort((a, b) => b[p1] - a[p1])[0] : cubre.filter((o) => o[p0] >= t[p1] - T).sort((a, b) => a[p0] - b[p0])[0];
      return va?.c.id ?? (eje === 'altos' && k === 'de' ? 'suelo' : id);
    };
    const cambia = (q: Componente, eje: 'lados' | 'altos'): Entre | null => { const v = q[eje]; return v && (v.de === id || v.a === id) ? { de: v.de === id ? otro(q, 'de', eje) : v.de, a: v.a === id ? otro(q, 'a', eje) : v.a } : v; };
    cs = cs.map((q) => ({ ...q, lados: cambia(q, 'lados'), altos: cambia(q, 'altos') }));
  }
  return { ...con(m, cs), ...(c.clase === 'trasero' ? { trasero: 'ninguno' as const } : {}) };
}
export const recorteNuevo = (): Recorte => ({ id: nuevoId(), tipo: 'rectangulo', desde: { a: 'inicio', b: 'inicio' }, a: 0, b: 0, ancho: 100, alto: 100 });
export const diagonalNueva = (): Diagonal => ({ id: nuevoId(), tipo: 'diagonal', forma: 'esquina', desde: { a: 'fin', b: 'fin' }, a: 100, b: 100, retira: 'cerca' });
export const noSoportadaNueva = (tipo: string, texto: string): NoSoportadaDe => ({ id: nuevoId(), tipo, datos: { texto } });
type NoSoportadaDe = Exclude<Operacion, Recorte | Diagonal>;
export const conOperaciones = (m: Modulo, id: string, f: (l: Operacion[]) => Operacion[]): Modulo => con(m, componentesDe(m).map((c) => (c.id === id ? { ...c, operaciones: f(c.operaciones) } : c)));
/** Los tableros a los que puede llegar uno, de izquierda a derecha o de abajo a arriba. */
export function posiblesApoyos(m: Modulo, c: Componente, eje: 'lados' | 'altos'): Componente[] {
  const r = resolver(m);
  return [...r.tableros.values()].filter((t) => t.c.id !== c.id && t.cara === (eje === 'lados' ? 'x' : 'y') && (t.c.clase !== 'zocalo')).sort((a, b) => (eje === 'lados' ? a.x0 - b.x0 : a.y0 - b.y0)).map((t) => t.c);
}
export const LIMITES_PERSONALIZADO = LIMITES;

// ---------- leer de un archivo: lo que no se entiende se conserva y se dice; nada se acomoda ----------
type Suelto = Record<string, unknown>;
const objeto = (v: unknown): v is Suelto => typeof v === 'object' && v !== null && !Array.isArray(v);
export function leerAMedida(v: unknown, danado: (s: string) => never): NonNullable<Modulo['aMedida']> {
  if (!objeto(v) || !Array.isArray(v.componentes)) return danado('no trae sus tableros');
  if (v.componentes.length > 300) return danado('trae más de 300 componentes');
  const num = (x: unknown): number | null => (typeof x === 'number' && Number.isFinite(x) ? x : null), entre = (x: unknown): Entre | null => (objeto(x) && typeof x.de === 'string' && typeof x.a === 'string' ? { de: x.de, a: x.a } : null);
  const extremo = (x: unknown): Extremo | null => (x === 'inicio' || x === 'fin' ? x : null);
  const operacion = (x: unknown): Operacion => {
    if (!objeto(x) || typeof x.tipo !== 'string') return danado('trae un recorte dañado');
    const id = typeof x.id === 'string' && x.id ? x.id : nuevoId(), a = objeto(x.desde) ? extremo(x.desde.a) : null, b = objeto(x.desde) ? extremo(x.desde.b) : null;
    if (x.tipo === 'rectangulo') return a && b ? { id, tipo: 'rectangulo', desde: { a, b }, a: num(x.a), b: num(x.b), ancho: num(x.ancho), alto: num(x.alto) } : danado('trae un recorte que no dice desde qué esquina se mide');
    const { id: _, tipo, datos, ...resto } = x;
    // la 5.3.0 no conoce la diagonal: la guarda entera dentro de «datos», y aquí se recupera
    const g = 'forma' in x ? x : objeto(datos) ? datos : {};
    if (tipo === 'diagonal' && (g.forma === 'esquina' || g.forma === 'a' || g.forma === 'b') && (g.retira === 'cerca' || g.retira === 'lejos') && objeto(g.desde)) {
      const p = extremo(g.desde.a), q = extremo(g.desde.b);
      if (p && q) return { id, tipo: 'diagonal', forma: g.forma, desde: { a: p, b: q }, a: num(g.a), b: num(g.b), retira: g.retira };
    }
    // si a la diagonal le falta algo, se conserva como vino y bloquea
    if (tipo === 'diagonal') return { id, tipo, datos: { ...(objeto(datos) ? datos : {}), ...Object.fromEntries(Object.entries(resto).map(([k, v]) => [k === 'forma' ? 'forma_desconocida' : k, v])) } };
    return { id, tipo, datos: { ...(objeto(datos) ? datos : {}), ...resto } };
  };
  const componentes = v.componentes.map((x): Componente => {
    if (!objeto(x) || typeof x.id !== 'string' || !x.id || typeof x.clase !== 'string') return danado('trae un componente dañado');
    const pos = objeto(x.pos) && (x.pos.desde === 'inicio' || x.pos.desde === 'fin' || x.pos.desde === 'parte') ? { desde: x.pos.desde, valor: num(x.pos.valor) } as Posicion : null;
    if (x.espesor !== null && x.espesor !== undefined && num(x.espesor) === null) danado('trae un espesor que no se entiende');
    if (x.material !== null && x.material !== undefined && typeof x.material !== 'string') danado('trae un material que no se entiende');
    return {
      id: x.id, n: num(x.n) ?? 0, clase: x.clase as ClaseComponente, nombre: typeof x.nombre === 'string' ? x.nombre.slice(0, 60) : '', espesor: num(x.espesor), material: typeof x.material === 'string' ? x.material : null, pos, lados: entre(x.lados), altos: entre(x.altos),
      retiro: num(x.retiro), fijo: x.fijo === true, hojas: x.hojas === 2 ? 2 : 1, bisagra: x.bisagra === 'der' ? 'der' : 'izq', cuantos: num(x.cuantos) ?? 1, reparto: x.reparto === 'primeroBajo' ? 'primeroBajo' : 'iguales', operaciones: (Array.isArray(x.operaciones) ? x.operaciones : []).map(operacion),
    };
  });
  // el contador nunca baja: un número borrado no se vuelve a dar
  return { siguiente: Math.max(num(v.siguiente) ?? 1, 1 + Math.max(0, ...componentes.map((c) => c.n))), componentes };
}
