// Versiones anteriores de cada proyecto, aparte del guardado normal (IndexedDB).
// Si el navegador no deja usarla, todo lo demás sigue funcionando.
import type { Proyecto } from '../motor';

export interface Version { clave: number; proyecto: string; nombre: string; modificado: string; muebles: number; texto: string }
const POR_PROYECTO = 10;

let base: Promise<IDBDatabase | null> | null = null;
const abrir = () => (base ??= new Promise((bien) => {
  try {
    const r = indexedDB.open('mueblefacil2', 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('versiones', { keyPath: 'clave', autoIncrement: true }).createIndex('proyecto', 'proyecto'); };
    r.onsuccess = () => bien(r.result);
    r.onerror = r.onblocked = () => bien(null);
  } catch { bien(null); }
}));
const espera = <T>(r: IDBRequest<T>) => new Promise<T>((bien, mal) => { r.onsuccess = () => bien(r.result); r.onerror = () => mal(r.error); });

/** Aparta una versión. No repite la última si es la misma. */
export function archivar(p: Proyecto) {
  const v = { proyecto: p.id, nombre: p.nombre, modificado: p.modificado, muebles: p.modulos.length, texto: JSON.stringify(p) };
  void (async () => {
    const b = await abrir();
    if (!b) return;
    const s = b.transaction('versiones', 'readwrite').objectStore('versiones');
    const l = (await espera(s.index('proyecto').getAll(p.id))) as Version[];
    if (l.at(-1)?.texto === v.texto) return;
    s.add(v);
    for (const q of l.slice(0, Math.max(0, l.length + 1 - POR_PROYECTO))) s.delete(q.clave);
  })().catch(() => { /* sin historial */ });
}

/** Todas, de la más nueva a la más vieja. */
export async function versiones(): Promise<Version[]> {
  try {
    const b = await abrir();
    if (!b) return [];
    return ((await espera(b.transaction('versiones').objectStore('versiones').getAll())) as Version[]).reverse();
  } catch { return []; }
}
