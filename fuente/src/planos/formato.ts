import { mm } from '../motor';
export type Unidad = 'mm' | 'cm';

const COP = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 0 });
export const pesos = (v: number) => `$ ${COP.format(Math.round(v))}`;
export const cifra = (v: number, dec = 1) => new Intl.NumberFormat('es-CO', { maximumFractionDigits: dec }).format(v);
export const fecha = (iso: string) => new Date(iso).toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
export const fechaHora = (iso: string) => new Date(iso).toLocaleString('es-CO', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' });
export const medida = (v: number, u: Unidad) => (u === 'cm' ? mm(v / 10) : mm(v));

/** «1.200», «1200», «120,5» y «120.5» se entienden. Vacío o letras: null. */
export function leerNumero(s: string): number | null {
  const t = s.trim().replace(/\s/g, '');
  if (!/^-?[\d.,]+$/.test(t) || !/\d/.test(t)) return null;
  const limpio = /^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(',', '.');
  const v = Number(limpio);
  return Number.isFinite(v) ? v : null;
}
