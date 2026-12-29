// Lo común de la batería de regresión.
import { mkdirSync, writeFileSync } from 'node:fs';
import * as M from '../../src/motor';

export type Clase = 'division' | 'entrepano' | 'puertas' | 'cajones';
export const CASO = { ...M.DATOS_PERSONALIZADO, nombre: 'Mueble de prueba', ancho: 1200, alto: 1800, fondo: 450, espesor: 18 };
export const proyecto = (d: Partial<M.DatosPersonalizado> = {}) => { const p = M.proyectoNuevo({ nombre: 'Regresión' }); return { p, m: M.agregarPersonalizado(p, { ...CASO, ...d }) }; };
export const con = (m: M.Modulo, clase: Clase, c: Partial<M.Componente> = {}): [M.Modulo, string] => { const r = M.agregarComponente(m, clase); if ('no' in r) throw new Error(r.no); return [M.cambiarComponente(r.m, r.id, c), r.id]; };
export const a = (valor: number, desde: 'inicio' | 'fin' | 'parte' = 'inicio') => ({ pos: { desde, valor } });
export const de = (m: M.Modulo, clase: string) => M.componentesDe(m).find((c) => c.clase === clase)!;
export const comp = (m: M.Modulo, id: string) => M.componentesDe(m).find((c) => c.id === id)!;
export const pieza = (m: M.Modulo, id: string) => M.armar(m).piezas.find((p) => p.id.endsWith(`-${M.pad2(comp(m, id).n)}`))!;
export const errores = (m: M.Modulo) => M.armar(m).avisos.filter((q) => q.nivel === 'error').map((q) => q.texto);
export const recorte = (c: Partial<M.Recorte> = {}): M.Recorte => ({ ...M.recorteNuevo(), ancho: 120, alto: 80, ...c });
export const diagonal = (c: Partial<M.Diagonal> = {}): M.Diagonal => ({ ...M.diagonalNueva(), ...c });
export const trabajar = (m: M.Modulo, id: string, ...l: M.Operacion[]) => M.conOperaciones(m, id, () => l);
/** El caso ya comprobado: 1200 × 1800 × 450, una división, dos entrepaños y un recorte de 120 × 80. */
export const caso = () => {
  const { p, m: m0 } = proyecto(); let m = m0, d, i, e;
  [m, d] = con(m, 'division', a(573)); [m, i] = con(m, 'entrepano', { ...a(500), lados: { de: de(m, 'costadoIzq').id, a: d } }); [m, e] = con(m, 'entrepano', { ...a(900), lados: { de: d, a: de(m, 'costadoDer').id } });
  m = trabajar(m, i, recorte({ desde: { a: 'fin', b: 'inicio' }, a: 200 }));
  return { p: poner(p, m), m, division: d, izq: i, der: e };
};
export const poner = (p: M.Proyecto, m: M.Modulo): M.Proyecto => ({ ...p, modulos: p.modulos.map((q) => (q.id === m.id ? m : q)) });
/** Todo contestado, como lo dejaría una persona: anclaje, preguntas y pendientes. */
export const aprobar = (p0: M.Proyecto): M.Proyecto => {
  const p = { ...p0, modulos: p0.modulos.map((m) => (M.pideAnclaje(m) ? { ...m, anclaje: { definido: true, muro: 'Concreto', solucion: 'Solución de prueba', observaciones: 'Prueba', responsable: 'Persona ficticia', pared: M.paredDe(m, p0.ambiente).id } } : m)) } as M.Proyecto;
  return { ...p, aprobado: { cuando: '2026-12-25T00:00:00.000Z', huella: M.huellaTaller(p), definido: true, respuestas: Object.fromEntries(M.preguntasTaller(p).map((q) => [q.texto, 'Sin canto'])) } };
};
export const ida = (p: M.Proyecto) => M.leerTextoProyecto(JSON.stringify(p));
/** El mismo mueble sin mirar identificadores. */
export const sinIds = (m: M.Modulo) => { const l = M.componentesDe(m), n = (id?: string) => l.find((c) => c.id === id)?.n ?? id; return l.map(({ id: _, ...c }) => ({ ...c, lados: c.lados && [n(c.lados.de), n(c.lados.a)], altos: c.altos && [n(c.altos.de), n(c.altos.a)], operaciones: c.operaciones.map(({ id: _i, ...o }) => o) })); };

// ---------- azar que se puede repetir ----------
export const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** SEMILLA=17 repite una; SEMILLAS=2000 corre más. */
export const semillas = (n: number) => (process.env.SEMILLA ? [Number(process.env.SEMILLA)] : Array.from({ length: Number(process.env.SEMILLAS ?? n) }, (_, i) => i + 1));
/** Un mueble cualquiera, sin diagonales. */
export function muebleAlAzar(s: number): { p: M.Proyecto; m: M.Modulo; r: () => number } {
  const r = azar(s), n = (x: number, y: number) => Math.round(x + r() * (y - x)), una = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)];
  const { p, m: m0 } = proyecto({ ancho: n(500, 2000), alto: n(400, 2300), fondo: n(280, 650), espesor: una([15, 18]), trasero: una(['ranurado', 'sobrepuesto', 'ninguno'] as const) }); let m = m0;
  for (let k = n(1, 5); k > 0; k--) { const q = M.agregarComponente(m, una(['division', 'entrepano', 'entrepano', 'puertas', 'cajones'] as const)); if ('m' in q) m = q.m; }
  for (const c of M.componentesDe(m)) if (M.admiteOperaciones(c) && r() < 0.25) m = M.conOperaciones(m, c.id, () => [recorte({ desde: { a: una(['inicio', 'fin'] as const), b: una(['inicio', 'fin'] as const) }, a: una([0, n(0, 200)]), b: una([0, n(0, 200)]), ancho: n(20, 200), alto: n(20, 200) })]);
  return { p: poner(p, m), m, r };
}
/** Deja el caso en un archivo para poderlo abrir en la aplicación. */
export function guardarFallido(prueba: string, semilla: number, p: M.Proyecto, porque: string[]) {
  const d = new URL('./fallidos/', import.meta.url); mkdirSync(d, { recursive: true });
  writeFileSync(new URL(`${prueba}-semilla-${semilla}.json`, d), JSON.stringify({ ...p, notas: `Semilla ${semilla} de ${prueba}: ${porque.join(' · ')}` }, null, 1));
}
