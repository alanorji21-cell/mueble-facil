// La copia de todo lo del equipo: proyectos, biblioteca, parámetros, precios y datos del taller.
import { ArchivoInvalido, leerProyecto, nombreLibre, nuevoId, type Proyecto } from '../motor';
import { abrirGuardado, guardarProyecto, listarProyectos } from './guardado';

const RAIZ = 'mueblefacil2.', TIPO = 'mueble-facil-copia';
/** Lo del taller, tal como se guarda. */
const TALLER = ['parametros', 'taller', 'precios', 'configuracion'] as const, LISTAS = [['acabados', 'clave'], ['familias', 'id']] as const;

export interface Copia { tipo: string; version: number; fecha: string; proyectos: unknown[]; [k: string]: unknown }
const leer = (k: string): unknown => { try { return JSON.parse(localStorage.getItem(RAIZ + k) ?? 'null'); } catch { return null; } };
function poner(k: string, v: unknown): boolean {
  const t = JSON.stringify(v);
  try { localStorage.setItem(RAIZ + k, t); } catch { return false; }
  if (localStorage.getItem(RAIZ + k) !== t) return false;
  window.dispatchEvent(new StorageEvent('storage', { key: RAIZ + k })); // la pantalla se pone al día sola
  return true;
}

export function hacerCopia(): Copia {
  const c: Copia = { tipo: TIPO, version: 1, fecha: new Date().toISOString(), proyectos: listarProyectos().flatMap((f) => (f.mal ? [] : [abrirGuardado(f.id)])) };
  for (const k of [...TALLER, ...LISTAS.map(([q]) => q)]) c[k] = leer(k);
  return c;
}
export const marcarCopia = () => { try { localStorage.setItem(`${RAIZ}ultimaCopia`, new Date().toISOString()); } catch { /* no es vital */ } };
export const ultimaCopia = (): string | null => { try { return localStorage.getItem(`${RAIZ}ultimaCopia`); } catch { return null; } };

export function leerCopia(texto: string): Copia {
  let v: unknown;
  try { v = JSON.parse(texto); } catch { v = null; }
  const c = v as Copia | null;
  if (!c || typeof c !== 'object' || c.tipo !== TIPO || !Array.isArray(c.proyectos)) throw new ArchivoInvalido('Este archivo no es una copia de todo. Si es un solo proyecto, use «Importar proyecto».');
  if (c.version > 1) throw new ArchivoInvalido('Esta copia se hizo con una versión más nueva de la aplicación.');
  return c;
}

/** Trae la copia sin borrar nada: lo que ya está y es distinto entra aparte. */
export function traerCopia(c: Copia, taller: boolean): { nuevos: number; iguales: number; aparte: number; malos: number; noCaben: number; tallerBien: boolean } {
  const r = { nuevos: 0, iguales: 0, aparte: 0, malos: 0, noCaben: 0, tallerBien: true };
  // primero los acabados: los proyectos y las familias los nombran
  for (const [k, id] of LISTAS) {
    const mios = (Array.isArray(leer(k)) ? leer(k) : []) as Record<string, unknown>[], suyos = (Array.isArray(c[k]) ? c[k] : []) as Record<string, unknown>[];
    const faltan = suyos.filter((x) => !mios.some((y) => y[id] === x[id]));
    if (faltan.length && !poner(k, [...mios, ...faltan])) r.tallerBien = false;
  }
  if (taller) for (const k of TALLER) if (c[k] && !poner(k, c[k])) r.tallerBien = false;
  const nombres = listarProyectos().map((f) => f.nombre);
  for (const q of c.proyectos) {
    let p: Proyecto;
    try { p = leerProyecto(q); } catch { r.malos++; continue; }
    const mio = abrirGuardado(p.id);
    if (mio && JSON.stringify(mio) === JSON.stringify(p)) { r.iguales++; continue; }
    const otro = mio || listarProyectos().some((f) => f.id === p.id);
    if (otro) p = { ...p, id: nuevoId(), nombre: nombreLibre(p.nombre, nombres) };
    if (!guardarProyecto(p)) { r.noCaben++; continue; }
    nombres.push(p.nombre);
    if (otro) r.aparte++; else r.nuevos++;
  }
  return r;
}
