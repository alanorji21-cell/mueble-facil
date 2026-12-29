// Azar que se repite: la misma semilla da siempre el mismo caso.
import { mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { RESULTADOS } from './rutas.mjs';
export const azar = (s) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
/** SEMILLA=17 repite una; SEMILLAS=2000 corre más. */
export const semillas = (cuantas) => (process.env.SEMILLA ? [Number(process.env.SEMILLA)] : Array.from({ length: Number(process.env.SEMILLAS ?? cuantas) }, (_, i) => i + 1));
export const FALLIDOS = path.resolve(process.env.FALLIDOS ?? path.join(RESULTADOS, 'fallidos'));
/** Deja el caso como archivo de proyecto: se abre con «Importar proyecto». */
export function guardarFallido(prueba, semilla, proyecto, porque) { mkdirSync(FALLIDOS, { recursive: true }); writeFileSync(path.join(FALLIDOS, `${prueba}-semilla-${semilla}.json`), JSON.stringify({ ...proyecto, notas: `Semilla ${semilla} de ${prueba}: ${porque}`.slice(0, 1500) }, null, 1)); }
