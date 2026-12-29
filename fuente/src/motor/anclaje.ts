// Anclaje contra vuelco. La aplicación dice cuáles lo piden y guarda lo que el
// responsable decidió. No propone ninguno: depende del muro y del herraje.
import type { Anclaje, Modulo } from './tipos';
import { mm } from './util';

export const MUROS = ['Sin identificar', 'Concreto', 'Ladrillo macizo', 'Bloque o ladrillo hueco', 'Drywall con estructura metálica', 'Madera', 'Otro'] as const;
/** Alto desde el que se pide. Los sueltos, desde 60 cm (docs/PLAN-FAMILIAS-MODULOS.md); los que van en línea con otros, desde 1,20 m. */
export const ANCLAJE_DESDE = { suelto: 600, enLinea: 1200 };
const SUELTOS: Modulo['tipo'][] = ['closet', 'librero', 'tv', 'personalizado'];

export function pideAnclaje(m: Modulo): boolean {
  if (m.y >= 1 || m.apoyo === 'colgado' || m.tipo === 'equipo' || m.tipo === 'cama') return false;
  // el relleno y el tapón van atornillados al mueble de al lado; un panel de piso a techo queda parado solo
  if (m.tipo === 'remate' && m.remate !== 'panel') return false;
  return SUELTOS.includes(m.tipo) ? m.alto > ANCLAJE_DESDE.suelto : m.alto >= ANCLAJE_DESDE.enLinea;
}
export const ANCLAJE_VACIO: Anclaje = { definido: false, muro: 'Sin identificar', solucion: '', observaciones: '', responsable: '', pared: '' };
/** Lo que falta para darlo por definido. Marcarlo no basta: hay que decir con qué y quién lo dijo. */
export function faltaAnclaje(m: Modulo): string[] {
  if (!pideAnclaje(m)) return [];
  const a = m.anclaje;
  if (!a?.definido) return ['está pendiente'];
  return [...(a.solucion.trim() ? [] : ['falta con qué se fija']), ...(a.responsable.trim() ? [] : ['falta quién lo definió'])];
}
export const anclajeListo = (m: Modulo) => pideAnclaje(m) && !faltaAnclaje(m).length;
export const textoAnclaje = (m: Modulo): string[] => (m.anclaje ? [`Muro o soporte: ${m.anclaje.muro === 'Sin identificar' ? 'sin identificar, confírmelo antes de perforar' : m.anclaje.muro}`, `Lo definió: ${m.anclaje.responsable}`, ...(m.anclaje.observaciones.trim() ? [`Observaciones: ${m.anclaje.observaciones}`] : [])] : []);
export const porQueAnclaje = (m: Modulo) => `${mm(m.alto)} mm de alto y apoyado en el piso`;
