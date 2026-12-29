// Los colores y maderas que agrega el taller. Cada uno tiene una clave que no
// se repite y no cambia de contenido: si se edita, nace otro con clave nueva.
// Así un proyecto viejo sigue viéndose como se vendió.
import { material, registrarPropios } from './materiales';
import type { Acabado, Modulo, Proyecto } from './tipos';
import { nuevoId } from './util';

export const CLAVE_PROPIA = /^propio-[a-z0-9]{6,60}$/;
export function acabadoNuevo(d: Omit<Acabado, 'clave'>): Acabado {
  const a = { ...d, nombre: d.nombre.trim() || 'Acabado sin nombre', clave: `propio-${nuevoId()}` };
  registrarPropios([a]);
  return a;
}
type ConAcabado = Pick<Modulo, 'materialCaja' | 'materialFrente' | 'aMedida'>;
const deModulo = (m: ConAcabado) => [m.materialCaja, m.materialFrente, ...(m.aMedida?.componentes ?? []).flatMap((c) => c.material ?? [])];

/** Los propios que usan estos muebles, completos. */
export function acabadosUsados(ms: ConAcabado[]): Acabado[] {
  return [...new Set(ms.flatMap(deModulo))].filter((k) => CLAVE_PROPIA.test(k)).sort().map((k) => {
    const m = material(k);
    return { clave: k, nombre: m.nombre, color: m.color, veta: m.veta, imagen: m.imagen ?? null };
  });
}
/** El proyecto lleva consigo sus acabados propios: se abre igual en otro equipo. */
export function conAcabados(p: Proyecto): Proyecto {
  const l = acabadosUsados([...p.modulos, ...p.familias.map((f) => f.modulo)]);
  return l.map((a) => a.clave).join() === p.acabados.map((a) => a.clave).join() ? p : { ...p, acabados: l };
}
