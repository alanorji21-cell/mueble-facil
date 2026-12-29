// Los acabados propios del taller, guardados en este navegador.
import { useSyncExternalStore } from 'react';
import { leerAcabados, type Acabado } from '../motor';

const CLAVE = 'mueblefacil2.acabados';
function leer(): Acabado[] { try { return leerAcabados(JSON.parse(localStorage.getItem(CLAVE) ?? '[]')); } catch { return []; } }
let lista = leer();
const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
window.addEventListener('storage', (e) => { if (e.key === CLAVE) { lista = leer(); avisar(); } });

export const useAcabados = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => lista);
/** Devuelve si de verdad quedó guardado. */
function poner(l: Acabado[]): boolean {
  try { localStorage.setItem(CLAVE, JSON.stringify(l)); } catch { return false; }
  lista = l;
  avisar();
  return true;
}
export function agregarAcabados(l: Acabado[]): boolean {
  const n = l.filter((a) => !lista.some((q) => q.clave === a.clave));
  return !n.length || poner([...lista, ...n]);
}
export const quitarAcabado = (clave: string) => poner(lista.filter((a) => a.clave !== clave));
