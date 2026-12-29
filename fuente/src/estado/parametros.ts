// Los parámetros del taller, guardados en este navegador.
import { useSyncExternalStore } from 'react';
import { conParametros, leerParametros, moduloDeFamilia, type Familia, type Modulo, type Parametros } from '../motor';

const CLAVE = 'mueblefacil2.parametros';
function leer(): Parametros { try { return leerParametros(JSON.parse(localStorage.getItem(CLAVE) ?? 'null')); } catch { return leerParametros(null); } }
let actuales = leer();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
window.addEventListener('storage', (e) => { if (e.key === CLAVE) { actuales = leer(); avisar(); } });

export const verParametros = () => actuales;
export const useParametros = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, verParametros);
/** Devuelve si de verdad quedó guardado. */
export function guardarParametros(p: Parametros): boolean {
  try { localStorage.setItem(CLAVE, JSON.stringify(p)); } catch { return false; }
  actuales = p;
  avisar();
  return true;
}
/** Un mueble de la aplicación sale como trabaja el taller. Los propios ya traen su manera de armarse. */
export const alEstiloDelTaller = (f: Familia): Partial<Modulo> => {
  if (f.propia) return {};
  const { id: _, codigo: _c, familia: _f, nombre: _n, x: _x, z: _z, giro: _g, ...m } = conParametros(moduloDeFamilia(f), actuales);
  return m;
};
