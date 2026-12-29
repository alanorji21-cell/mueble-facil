// Lo del taller, vivo en la pantalla: datos, precios, parámetros y configuración.
import { useSyncExternalStore } from 'react';
import type { DelTaller } from '../motor';
import { delTaller, guardarConfiguracion, guardarPrecios, guardarTaller } from './guardado';
import { useParametros } from './parametros';

let serie = 0, antes: { serie: number; v: DelTaller } | null = null;
const oyentes = new Set<() => void>(), avisar = () => { serie++; oyentes.forEach((f) => f()); };
window.addEventListener('storage', avisar);
const ver = () => { if (antes?.serie !== serie) antes = { serie, v: delTaller() }; return antes!.v; };
export function useDelTaller(): DelTaller {
  const parametros = useParametros();
  // al montar la pantalla se vuelve a leer: los precios también cambian desde un proyecto
  const v = useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, ver);
  return { ...v, parametros };
}
export const refrescarTaller = avisar;
/** Devuelve si de verdad quedó guardado. */
export function guardarDelTaller(c: Partial<Pick<DelTaller, 'taller' | 'precios' | 'config'>>): boolean {
  const bien = (!c.taller || guardarTaller(c.taller)) && (!c.precios || guardarPrecios(c.precios)) && (!c.config || guardarConfiguracion(c.config));
  avisar();
  return bien;
}
