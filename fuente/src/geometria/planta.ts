// La planta del cuarto: un rectángulo, o una L si se le quita una esquina.
// Las paredes se recorren en el sentido del reloj; «u» es la distancia a lo
// largo de una pared, de izquierda a derecha mirándola desde adentro.
import type { Caja3D } from './cajas';

export type Giro = 0 | 90 | 180 | 270;
export type Esquina = 'fondo-izquierda' | 'fondo-derecha' | 'entrada-derecha' | 'entrada-izquierda';
export interface Forma { ancho: number; fondo: number; entrante: { esquina: Esquina; ancho: number; fondo: number } | null }
export interface Punto2D { x: number; z: number }
export interface Pared { id: string; nombre: string; giro: Giro; largo: number; x: number; z: number }

export function contorno({ ancho: A, fondo: F, entrante: e }: Forma): Punto2D[] {
  const p = (x: number, z: number): Punto2D => ({ x, z });
  const esquinas: Record<Esquina, Punto2D[]> = { 'fondo-izquierda': [p(0, 0)], 'fondo-derecha': [p(A, 0)], 'entrada-derecha': [p(A, F)], 'entrada-izquierda': [p(0, F)] };
  if (e) {
    const w = e.ancho, d = e.fondo;
    esquinas[e.esquina] = {
      'fondo-izquierda': [p(0, d), p(w, d), p(w, 0)], 'fondo-derecha': [p(A - w, 0), p(A - w, d), p(A, d)],
      'entrada-derecha': [p(A, F - d), p(A - w, F - d), p(A - w, F)], 'entrada-izquierda': [p(w, F), p(w, F - d), p(0, F - d)],
    }[e.esquina];
  }
  return [...esquinas['fondo-izquierda'], ...esquinas['fondo-derecha'], ...esquinas['entrada-derecha'], ...esquinas['entrada-izquierda']];
}

const NOMBRES: Record<Giro, [string, string]> = { 0: ['fondo', 'Pared del fondo'], 90: ['izquierda', 'Pared izquierda'], 180: ['entrada', 'Pared de la entrada'], 270: ['derecha', 'Pared derecha'] };

/** Primero las cuatro de siempre y después las dos del entrante. */
export function paredes(f: Forma): Pared[] {
  const c = contorno(f);
  const l = c.map((a, i): Pared => {
    const b = c[(i + 1) % c.length];
    const giro: Giro = b.x > a.x ? 0 : b.z > a.z ? 270 : b.x < a.x ? 180 : 90;
    const orilla = giro === 0 ? a.z === 0 : giro === 270 ? a.x === f.ancho : giro === 180 ? a.z === f.fondo : a.x === 0;
    const [id, nombre] = NOMBRES[giro];
    return { id: orilla ? id : `${id}-2`, nombre: orilla ? nombre : `${nombre} (entrante)`, giro, largo: Math.abs(b.x - a.x) + Math.abs(b.z - a.z), x: a.x, z: a.z };
  });
  const orden = ['fondo', 'izquierda', 'derecha', 'entrada'];
  const puesto = (p: Pared) => orden.indexOf(p.id.replace('-2', '')) + (p.id.endsWith('-2') ? 10 : 0);
  return l.sort((a, b) => puesto(a) - puesto(b));
}

/** Una caja pegada a la pared: a lo largo, en alto y hacia adentro del cuarto. */
export function cajaEnPared(p: Pared, u: number, ancho: number, y: number, alto: number, prof: number): Caja3D {
  const base = { y, dy: alto };
  switch (p.giro) {
    case 0: return { ...base, x: p.x + u, z: p.z, dx: ancho, dz: prof };
    case 270: return { ...base, x: p.x - prof, z: p.z + u, dx: prof, dz: ancho };
    case 180: return { ...base, x: p.x - u - ancho, z: p.z - prof, dx: ancho, dz: prof };
    default: return { ...base, x: p.x, z: p.z - u - ancho, dx: prof, dz: ancho };
  }
}

/** El pedazo que le falta al rectángulo, de piso a techo. */
export function cajaEntrante(f: Forma, alto: number): Caja3D | null {
  const e = f.entrante;
  if (!e) return null;
  return { x: e.esquina.endsWith('derecha') ? f.ancho - e.ancho : 0, z: e.esquina.startsWith('entrada') ? f.fondo - e.fondo : 0, y: 0, dx: e.ancho, dz: e.fondo, dy: alto };
}

/** Un punto del cuarto dicho desde la pared: a lo largo y hacia adentro (negativo = hacia el muro). */
export function puntoEnPared(p: Pared, u: number, d: number): [number, number] {
  return p.giro === 0 ? [p.x + u, p.z + d] : p.giro === 270 ? [p.x - d, p.z + u] : p.giro === 180 ? [p.x - u, p.z - d] : [p.x + d, p.z - u];
}

/** Una caja del cuarto mirada desde la pared: desde y hasta dónde va, y a qué distancia está. */
export function vistaDesde(p: Pared, c: Caja3D): { u0: number; u1: number; d: number } {
  const x0 = c.x - p.x, x1 = x0 + c.dx, z0 = c.z - p.z, z1 = z0 + c.dz;
  return p.giro === 0 ? { u0: x0, u1: x1, d: z0 } : p.giro === 270 ? { u0: z0, u1: z1, d: -x1 } : p.giro === 180 ? { u0: -x1, u1: -x0, d: -z1 } : { u0: -z1, u1: -z0, d: x0 };
}
