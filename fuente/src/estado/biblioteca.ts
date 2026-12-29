// Las familias propias del taller, guardadas en este navegador.
import { useSyncExternalStore } from 'react';
import { acabadosUsados, FAMILIAS_BASE, leerFamilia, type Familia } from '../motor';
import { agregarAcabados } from './acabados'; // primero: las familias nombran acabados propios

const CLAVE = 'mueblefacil2.familias';
function leer(): Familia[] {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? '[]');
    return Array.isArray(v) ? v.flatMap((f) => { try { return [leerFamilia(f)]; } catch { return []; } }) : [];
  } catch { return []; }
}
let propias = leer();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
window.addEventListener('storage', (e) => { if (e.key === CLAVE) { propias = leer(); avisar(); } });

export const familiasPropias = () => propias;
export const usePropias = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, familiasPropias);
export const buscarFamilia = (id: string) => propias.find((f) => f.id === id) ?? FAMILIAS_BASE.find((f) => f.id === id) ?? null;
export const nombresFamilias = () => [...FAMILIAS_BASE, ...propias].map((f) => f.nombre);

/** Devuelve si de verdad quedó guardado. */
function poner(l: Familia[]): boolean {
  if (!agregarAcabados(acabadosUsados(l.map((f) => f.modulo)))) return false;
  try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { return false; }
  propias = l;
  avisar();
  return true;
}
export const guardarFamilia = (f: Familia) => poner(propias.some((q) => q.id === f.id) ? propias.map((q) => (q.id === f.id ? f : q)) : [...propias, f]);
export const borrarFamilia = (id: string) => poner(propias.filter((f) => f.id !== id));
export const agregarFamilias = (l: Familia[]) => poner([...propias, ...l]);
