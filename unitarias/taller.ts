// Arma muebles con las mismas funciones que usan los botones, y mide con cuentas propias que no usan las del programa.
import * as M from '@motor';
export { M };
export type XY = readonly [number, number];
/** Diferencia aceptada en milímetros y en mm²: solo redondeo. */
export const TOL_MM = 0.05, TOL_MM2 = 0.5;

export const mueble = (d: Partial<M.DatosPersonalizado> = {}) => { const p = M.proyectoNuevo({ nombre: 'Unitarias' }), m = M.agregarPersonalizado(p, { ...M.DATOS_PERSONALIZADO, nombre: 'Mueble', ancho: 900, alto: 1200, fondo: 400, espesor: 18, ...d }); return { p, m }; };
export const con = (m: M.Modulo, clase: 'division' | 'entrepano' | 'puertas' | 'cajones', c: Partial<M.Componente> = {}): [M.Modulo, string] => { const r = M.agregarComponente(m, clase); if ('no' in r) throw new Error(r.no); return [M.cambiarComponente(r.m, r.id, c), r.id]; };
export const de = (m: M.Modulo, clase: string) => M.componentesDe(m).find((c) => c.clase === clase)!;
export const pieza = (m: M.Modulo, id: string) => { const n = M.pad2(M.componentesDe(m).find((c) => c.id === id)!.n); return M.armar(m).piezas.find((p) => p.id.endsWith(`-${n}`))!; };
export const errores = (m: M.Modulo) => M.armar(m).avisos.filter((q) => q.nivel === 'error').map((q) => q.texto);
export const R = (c: Partial<M.Recorte> = {}): M.Recorte => ({ ...M.recorteNuevo(), a: 0, b: 0, ancho: 120, alto: 80, ...c });
export const D = (c: Partial<M.Diagonal> = {}): M.Diagonal => ({ ...M.diagonalNueva(), a: 200, b: 300, ...c });
export const trabajar = (m: M.Modulo, id: string, ...l: M.Operacion[]) => M.conOperaciones(m, id, () => l);
export const enProyecto = (p: M.Proyecto, m: M.Modulo): M.Proyecto => ({ ...p, modulos: [m] });

// ---------- cuentas aparte ----------
export const zapatero = (l: readonly XY[]) => Math.abs(l.reduce((s, [x, y], i) => { const [u, v] = l[(i + 1) % l.length]; return s + x * v - u * y; }, 0)) / 2;
/** La figura que queda, con las coordenadas de la pieza: x desde «inicio» de su primer lado, y desde «inicio» del segundo. */
export const figura = (p: M.Pieza): XY[][] => { const c = M.contornoPieza(p)!; return c.lineas.map((l) => l.map(([x, y]) => [x - p.caja[c.a], y - p.caja[c.b]] as const)); };
export const puntos = (l: readonly XY[]) => l.map(([x, y]) => `${Math.round(x * 10) / 10},${Math.round(y * 10) / 10}`).sort();
/** ¿Está el punto en lo que queda? Cuenta cruces, sin usar nada del programa. */
export const dentro = (ls: readonly (readonly XY[])[], x: number, y: number) => ls.reduce((n, l) => n + l.reduce((k, [x1, y1], i) => { const [x2, y2] = l[(i + 1) % l.length]; return k + (y1 > y !== y2 > y && x < ((x2 - x1) * (y - y1)) / (y2 - y1) + x1 ? 1 : 0); }, 0), 0) % 2 === 1;
