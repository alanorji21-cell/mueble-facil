// Todo se guarda en este navegador. Nada sale del equipo.
import { leerConfiguracion, quitarMarcas, type Configuracion, type DelTaller, ArchivoInvalido, leerPrecios, leerTaller, leerTextoProyecto, PRECIOS, type Precios, type Proyecto, type Taller } from '../motor';

import { verParametros } from './parametros';
import type { Unidad } from '../planos/formato';

const RAIZ = 'mueblefacil2.';
const CLAVE = `${RAIZ}proyecto.`;

export interface FichaProyecto { id: string; nombre: string; cliente: string; modificado: string; muebles: number; ejemplo?: true;
  /** Por qué no se puede abrir. */ mal?: string }

export function listarProyectos(): FichaProyecto[] {
  const out: FichaProyecto[] = [];
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (!k.startsWith(CLAVE)) continue;
      const id = k.slice(CLAVE.length), t = localStorage.getItem(k) ?? '';
      let p: Proyecto;
      try { p = leerTextoProyecto(t); } catch (e) { // dañado: se muestra, para poder recuperarlo
        const dato = (c: string) => /^(?:[^"\\]|\\.)*/.exec(t.split(`"${c}":"`)[1] ?? '')![0];
        out.push({ id, nombre: dato('nombre') || 'Proyecto sin nombre', cliente: '', modificado: '', muebles: 0, mal: e instanceof ArchivoInvalido ? e.message : 'Está dañado.' });
        continue;
      }
      out.push({ id, nombre: p.nombre, cliente: p.cliente.nombre, modificado: p.modificado, muebles: p.modulos.length, ...(p.ejemplo ? { ejemplo: true as const } : {}) });
    }
  } catch { /* sin almacenamiento: lista vacía, y la pantalla lo avisa */ }
  return out.sort((a, b) => b.modificado.localeCompare(a.modificado));
}

export function abrirGuardado(id: string): Proyecto | null {
  try {
    const t = localStorage.getItem(CLAVE + id);
    return t ? { ...leerTextoProyecto(t), id } : null;
  } catch { return null; }
}

/** Devuelve si de verdad quedó guardado: lo vuelve a leer y lo compara. */
export function guardarProyecto(p: Proyecto): boolean {
  const t = JSON.stringify(p);
  try { localStorage.setItem(CLAVE + p.id, t); return localStorage.getItem(CLAVE + p.id) === t; } catch { return false; }
}
/** Lo que haya quedado, tal cual, aunque esté dañado. */
export const textoGuardado = (id: string) => { try { return localStorage.getItem(CLAVE + id) ?? ''; } catch { return ''; } };
export function borrarProyecto(id: string) { try { localStorage.removeItem(CLAVE + id); } catch { /* nada que borrar */ } }
export const idDeClave = (k: string | null) => (k?.startsWith(CLAVE) ? k.slice(CLAVE.length) : null);

export function hayAlmacenamiento(): boolean {
  try { localStorage.setItem(`${RAIZ}prueba`, '1'); localStorage.removeItem(`${RAIZ}prueba`); return true; } catch { return false; }
}

const leer = (k: string) => { try { return localStorage.getItem(RAIZ + k); } catch { return null; } };
const poner = (k: string, v: string) => { try { localStorage.setItem(RAIZ + k, v); } catch { /* preferencia que no es vital */ } };

export const primeraVez = () => leer('yaAbrio') === null;
export const marcarAbierta = () => poner('yaAbrio', '1');

export const leerUnidad = (): Unidad => (leer('unidad') === 'cm' ? 'cm' : 'mm');
export const guardarUnidad = (u: Unidad) => poner('unidad', u);

/** Los datos del taller pasan de un proyecto al siguiente. */
export function tallerGuardado(): Taller | null { try { return leerTaller(JSON.parse(leer('taller') ?? 'null')); } catch { return null; } }
export function guardarTaller(t: Taller): boolean { try { localStorage.setItem(`${RAIZ}taller`, JSON.stringify(t)); return true; } catch { return false; } }

/** Los precios del taller pasan de un proyecto al siguiente. */
export function preciosTaller(): Precios | undefined {
  const t = leer('precios');
  if (!t) return undefined;
  try { return leerPrecios(JSON.parse(t)); } catch { return undefined; }
}
/** Solo se recuerda lo que el taller escribió: los precios de muestra del ejemplo no pasan a otros proyectos. */
export function recordarPrecios(antes: Precios, ahora: Precios) {
  const t = preciosTaller() ?? PRECIOS;
  const nuevos = (a: Record<string, number>, b: Record<string, number>) => Object.fromEntries(Object.entries(b).filter(([k, v]) => a[k] !== v));
  const sueltos = (['cantoCajaMetro', 'cantoFrenteMetro', 'manoObraModulo', 'manoObraFija', 'margen'] as const).filter((k) => antes[k] !== ahora[k]);
  const decidido = (['transporte', 'instalacion', 'margenDecidido', 'impuesto'] as const).filter((k) => ahora[k] !== undefined && JSON.stringify(antes[k]) !== JSON.stringify(ahora[k]));
  guardarPrecios(quitarMarcas(t, {
    ...t, ...Object.fromEntries([...sueltos, ...decidido].map((k) => [k, ahora[k]])), extras: [],
    laminas: { ...t.laminas, ...nuevos(antes.laminas, ahora.laminas) }, accesorios: { ...t.accesorios, ...nuevos(antes.accesorios, ahora.accesorios) },
  }));
}
export function guardarPrecios(p: Precios): boolean { try { localStorage.setItem(`${RAIZ}precios`, JSON.stringify(p)); return true; } catch { return false; } }

/** Lo que el taller contestó en «Configuración inicial». */
export function configuracionTaller(): Configuracion { try { return leerConfiguracion(JSON.parse(leer('configuracion') ?? 'null')); } catch { return leerConfiguracion(null); } }
export function guardarConfiguracion(c: Configuracion): boolean { try { localStorage.setItem(`${RAIZ}configuracion`, JSON.stringify(c)); return true; } catch { return false; } }
/** Todo lo del taller, para revisar qué falta o llevarlo a un proyecto. */
export const delTaller = (): DelTaller => ({ taller: tallerGuardado(), precios: preciosTaller() ?? PRECIOS, parametros: verParametros(), config: configuracionTaller() });
