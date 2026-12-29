// Los precios del proyecto de ejemplo. No son de nadie: se marcan para que no
// terminen en una propuesta de verdad.
import type { Precios } from './tipos';
import { copiar, nuevoId } from './util';

const LAMINAS: Record<string, number> = { 'blanco|18': 210000, 'rovere|18': 320000, 'blanco|6': 95000, 'rovere|6': 130000 };
const ACCESORIOS: Record<string, number> = {
    'Bisagra recta': 4500, 'Bisagra semiacodada': 4800, Manija: 9000, 'Pata niveladora': 2500, 'Soporte de entrepaño': 300, 'Cubierta de piedra': 480000,
    'Perfil gola L': 38000, 'Perfil gola C': 42000, 'Escuadra de gola': 2500, 'Fijación de gola': 1800, 'Herraje de cuelgue para alto': 9000,
    'Riel para cajón de 500 mm': 42000, 'Riel para cajón de 450 mm': 38000, 'Riel para cajón de 550 mm': 46000, 'Riel para cajón de 400 mm': 34000,
    'Puerta de vidrio con marco': 380000, 'Kit extraíble de condimentero para 164 mm': 165000, 'Platero con bandeja para 764 mm': 190000,
    'Riel para cajón de 350 mm': 30000, 'Riel para cajón de 300 mm': 27000,
  };
const SUELTOS = { cantoCajaMetro: 900, cantoFrenteMetro: 2200, manoObraModulo: 180000, manoObraFija: 350000 } as const;
const EXTRAS: Record<string, number> = { Transporte: 120000 };

/** Todo lo que es de muestra, con la misma clave que lleva en `Precios.muestra`. */
const MUESTRA = new Map<string, number>([
  ...Object.entries(LAMINAS).map(([k, v]): [string, number] => [`laminas.${k}`, v]), ...Object.entries(ACCESORIOS).map(([k, v]): [string, number] => [`accesorios.${k}`, v]),
  ...Object.entries(SUELTOS), ...Object.entries(EXTRAS).map(([k, v]): [string, number] => [`extras.${k}`, v]),
]);
const valor = (p: Precios, k: string): number | undefined =>
  (k.startsWith('laminas.') ? p.laminas[k.slice(8)] : k.startsWith('accesorios.') ? p.accesorios[k.slice(11)] : k.startsWith('extras.') ? p.extras.find((x) => x.nombre === k.slice(7))?.valor : p[k as keyof typeof SUELTOS]);
/** ¿Ese precio sigue siendo el de la muestra? */
export const esDeMuestra = (p: Precios, k: string) => MUESTRA.has(k) && valor(p, k) === MUESTRA.get(k);
/** Uno o dos iguales pueden ser casualidad; ocho no. */
export function reconocerMuestra(p: Precios): string[] { const l = [...MUESTRA.keys()].filter((k) => esDeMuestra(p, k)); return l.length >= 8 ? l : []; }
export const preciosDeMuestra = (): Precios => ({ laminas: copiar(LAMINAS), accesorios: copiar(ACCESORIOS), ...SUELTOS, margen: 30, extras: Object.entries(EXTRAS).map(([nombre, v]) => ({ id: nuevoId(), nombre, cantidad: 1, valor: v })), muestra: [...MUESTRA.keys()] });

/** Lo que el taller escribe deja de ser de muestra. */
export function quitarMarcas(antes: Precios, ahora: Precios): Precios {
  if (!ahora.muestra) return ahora;
  const muestra = ahora.muestra.filter((k) => valor(antes, k) === valor(ahora, k));
  const { muestra: _, ...r } = ahora;
  return muestra.length ? { ...r, muestra } : r;
}
/** Deja en cero lo que es de muestra. */
export function sinMuestras(p: Precios): Precios {
  const { muestra: m = [], ...r } = p, son = new Set(m), q = copiar(r) as Precios;
  if (!son.size) return q;
  q.laminas = Object.fromEntries(Object.entries(q.laminas).filter(([k]) => !son.has(`laminas.${k}`))); q.accesorios = Object.fromEntries(Object.entries(q.accesorios).filter(([k]) => !son.has(`accesorios.${k}`)));
  q.extras = q.extras.filter((x) => !son.has(`extras.${x.nombre}`));
  for (const k of Object.keys(SUELTOS) as (keyof typeof SUELTOS)[]) if (son.has(k)) q[k] = 0;
  return q;
}
