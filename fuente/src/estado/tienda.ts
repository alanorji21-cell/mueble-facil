import { useSyncExternalStore } from 'react';
import { conAcabados, type Modulo, type Proyecto } from '../motor';
import { abrirGuardado, guardarProyecto, guardarUnidad, idDeClave, leerUnidad } from './guardado';
import type { Unidad } from '../planos/formato';
import { aplicarBorradores, unionActual } from './borradores';
import { archivar } from './historial';

export interface Estado {
  proyecto: Proyecto | null;
  seleccion: string | null;
  /** En un mueble personalizado: el componente escogido, el espacio escogido y el que se pidió eliminar. */
  componente: string | null;
  espacio: { x: number; y: number } | null;
  quitando: string | null;
  pasado: Proyecto[];
  futuro: Proyecto[];
  guardado: 'si' | 'pendiente' | 'fallo';
  unidad: Unidad;
  mensaje: { texto: string; serie: number } | null;
}

const SIN_COMPONENTE = { componente: null, espacio: null, quitando: null };
let estado: Estado = { proyecto: null, seleccion: null, ...SIN_COMPONENTE, pasado: [], futuro: [], guardado: 'si', unidad: leerUnidad(), mensaje: null };
const oyentes = new Set<() => void>();
const poner = (c: Partial<Estado>) => { estado = { ...estado, ...c }; oyentes.forEach((f) => f()); };
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

export const verEstado = () => estado;
export function useEstado<T>(elegir: (e: Estado) => T): T {
  return useSyncExternalStore(suscribir, () => elegir(estado));
}
export const useProyecto = () => useEstado((e) => e.proyecto)!;

// ---------- guardado automático ----------
let reloj: ReturnType<typeof setTimeout> | undefined;
export function guardarYa() {
  clearTimeout(reloj);
  reloj = undefined;
  if (!estado.proyecto || estado.guardado === 'si') return;
  const p = estado.proyecto, bien = guardarProyecto(p);
  poner({ guardado: bien ? 'si' : 'fallo' });
  if (bien && Date.now() - archivado > 10 * 60000) { archivado = Date.now(); archivar(p); }
}
/** La última versión que se apartó en el historial. */
let archivado = 0;
/** Antes de irse: mete lo que esté a medio escribir y guarda. */
export function guardarTodo() { aplicarBorradores(); guardarYa(); }
function guardarPronto() { clearTimeout(reloj); reloj = setTimeout(guardarYa, 250); }
if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', guardarTodo);
  window.addEventListener('beforeunload', (e) => { guardarTodo(); if (estado.proyecto && estado.guardado === 'fallo') e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') guardarTodo(); });
  // el mismo proyecto abierto en otra pestaña: se muestra lo último guardado
  window.addEventListener('storage', (e) => {
    const id = idDeClave(e.key);
    if (!id || id !== estado.proyecto?.id) return;
    const p = abrirGuardado(id);
    if (p && estado.guardado !== 'si') { // los dos cambiaron: queda este, y el otro se aparta
      archivar(p);
      decir('Este proyecto también se cambió en otra pestaña. Queda lo de esta; lo otro está en «Versiones anteriores».');
      return;
    }
    if (p) { poner({ proyecto: p, pasado: [], futuro: [] }); decir('Se actualizó con los cambios hechos en otra pestaña.'); }
  });
}

// ---------- proyecto abierto ----------
export function abrir(p: Proyecto) {
  guardarTodo();
  unionAntes = null;
  poner({ proyecto: p, seleccion: null, ...SIN_COMPONENTE, pasado: [], futuro: [], guardado: 'si' });
  archivado = Date.now();
  archivar(p); // como estaba antes de tocarlo
}
export function cerrar() {
  guardarTodo();
  if (estado.proyecto && estado.guardado === 'si') archivar(estado.proyecto);
  poner({ guardado: 'si', proyecto: null, seleccion: null, ...SIN_COMPONENTE, pasado: [], futuro: [] });
}

let gesto: Proyecto | null = null, unionAntes: object | null = null;
const firmar = (p: Proyecto): Proyecto => ({ ...conAcabados(p), modificado: new Date().toISOString() });

export function cambiar(f: (p: Proyecto) => Proyecto) {
  const antes = estado.proyecto;
  if (!antes) return;
  const p = f(antes);
  if (p === antes) return;
  const union = unionActual(), enGesto = gesto !== null || (union !== null && union === unionAntes);
  unionAntes = union;
  poner({ proyecto: firmar(p), guardado: 'pendiente', ...(enGesto ? {} : { pasado: [...estado.pasado.slice(-99), antes], futuro: [] }) });
  guardarPronto();
}
/** Mientras se arrastra, todos los pasos cuentan como un solo cambio. */
export function empezarGesto() { gesto = estado.proyecto; }
export function terminarGesto() {
  const antes = gesto;
  gesto = null;
  if (antes && antes !== estado.proyecto) poner({ pasado: [...estado.pasado.slice(-99), antes], futuro: [] });
}

function ir(p: Proyecto, c: Partial<Estado>) {
  unionAntes = null;
  const sel = p.modulos.some((m) => m.id === estado.seleccion) ? estado.seleccion : null;
  poner({ proyecto: firmar(p), seleccion: sel, guardado: 'pendiente', ...c });
  guardarPronto();
}
export function deshacer() {
  const { pasado, futuro, proyecto } = estado;
  if (!pasado.length || !proyecto || gesto) return;
  ir(pasado[pasado.length - 1], { pasado: pasado.slice(0, -1), futuro: [proyecto, ...futuro] });
}
export function rehacer() {
  const { pasado, futuro, proyecto } = estado;
  if (!futuro.length || !proyecto || gesto) return;
  ir(futuro[0], { pasado: [...pasado, proyecto], futuro: futuro.slice(1) });
}

export const seleccionar = (id: string | null) => { if (id !== estado.seleccion) poner({ seleccion: id, ...SIN_COMPONENTE }); };
export const escogerComponente = (componente: string | null) => { if (componente !== estado.componente) poner({ componente, quitando: null }); };
export const escogerEspacio = (espacio: Estado['espacio']) => poner({ espacio });
export const pedirQuitar = (quitando: string | null) => poner({ quitando });
export const cambiarModulo = (id: string, c: Partial<Modulo> | ((m: Modulo) => Partial<Modulo>)) =>
  cambiar((p) => ({ ...p, modulos: p.modulos.map((m) => (m.id === id ? { ...m, ...(typeof c === 'function' ? c(m) : c) } : m)) }));
/** Para funciones del motor que modifican el proyecto en sitio. */
export function conCopia<T>(f: (p: Proyecto) => T): T {
  let r!: T;
  cambiar((p) => { const q = { ...p, modulos: [...p.modulos] }; r = f(q); return q; });
  return r;
}

export function ponerUnidad(unidad: Unidad) { guardarUnidad(unidad); poner({ unidad }); }

let serie = 0;
export function decir(texto: string) {
  const s = ++serie;
  poner({ mensaje: { texto, serie: s } });
  setTimeout(() => { if (estado.mensaje?.serie === s) poner({ mensaje: null }); }, 5000);
}
