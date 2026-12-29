// El nicho de la nevera: dónde se apoya, cuánto mide y cuánto aire necesita.
// Las medidas de la nevera y el aire salen de su ficha; aquí no se suponen.
import type { Modulo, Nivel, NichoNevera } from './tipos';

export const NICHO_NEVERA: NichoNevera = { modo: 'piso', porque: '', ancho: null, alto: null, fondo: null, arriba: null, lados: null, atras: null };
/** Las torres de nevera de antes de la 5.2 no decían que el nicho era de nevera. */
export const nichoNevera = (m: Modulo, i: number, k: number): NichoNevera | null => {
  const q = m.zonas[i]?.niveles[k];
  if (!q || m.zonas[i].hueco || q.contenido !== 'abierto') return null;
  return q.nevera ?? (m.familia?.id === 'base:torre_nevera' && i === 0 && k === 0 ? { ...NICHO_NEVERA, modo: 'elevada' } : null);
};
export const nichosNevera = (m: Modulo) => m.zonas.flatMap((z, i) => z.niveles.flatMap((_, k) => { const q = nichoNevera(m, i, k); return q ? [{ i, k, nicho: q, declarado: !!z.niveles[k].nevera }] : []; }));
/** En el piso no lleva base ni zócalo: solo se puede si el nicho es lo de abajo y ocupa todo el ancho. */
export const enElPiso = (m: Modulo) => m.y < 1 && m.zonas.length === 1 && nichoNevera(m, 0, 0)?.modo === 'piso';
const CAMPOS = ['ancho', 'alto', 'fondo', 'arriba', 'lados', 'atras'] as const;
export const faltaNevera = (q: NichoNevera): string[] => [CAMPOS.slice(0, 3).some((c) => q[c] === null) && 'las medidas de la nevera', CAMPOS.slice(3).some((c) => q[c] === null) && 'el aire que pide alrededor'].filter((s): s is string => !!s);

/** Cambia el apoyo sin mover el entrepaño de encima: el nicho gana o pierde lo que miden zócalo y base. */
export function conModoNevera(m: Modulo, i: number, k: number, modo: NichoNevera['modo']): Modulo['zonas'] {
  const q = nichoNevera(m, i, k)!, d = q.modo === modo ? 0 : (modo === 'piso' ? 1 : -1) * (m.zocalo + m.espesor);
  const poner = (n: Nivel): Nivel => ({ ...n, alto: n.alto === null ? null : n.alto + d, nevera: { ...q, modo } });
  return m.zonas.map((z, a) => (a !== i ? z : { ...z, niveles: z.niveles.map((n, b) => (b === k ? poner(n) : n)) }));
}
