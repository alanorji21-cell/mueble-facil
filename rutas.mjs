// Qué aplicación se prueba y con cuál código fuente. En el ZIP van dentro; en el repositorio, al lado.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const AQUI = path.dirname(fileURLToPath(import.meta.url));
const primera = (...l) => l.map((x) => path.resolve(AQUI, x)).find(existsSync) ?? path.resolve(AQUI, l[0]);
/** HTML=ruta prueba otro archivo. */
export const HTML = process.env.HTML ? path.resolve(process.env.HTML) : primera('aplicacion/mueble-facil-5.4.1.html', '../app-nueva/listo/mueble-facil.html');
/** FUENTE=carpeta usa otro código para las unitarias. */
export const FUENTE = process.env.FUENTE ? path.resolve(process.env.FUENTE) : primera('fuente', '../app-nueva');
export const EVALUACIONES = primera('evaluaciones', '../evaluaciones');
export const VERSIONES = {
  '5.2.6': path.join(EVALUACIONES, '2026-12-25-mueble-personalizado/original/mueble-facil-5.2.6.html'),
  '5.3.0': path.join(EVALUACIONES, '2026-12-25-corte-en-diagonal/original/mueble-facil-5.3.0.html'),
};
export const RESULTADOS = process.env.RESULTADOS ? path.resolve(process.env.RESULTADOS) : path.join(AQUI, 'resultados');
export const DATOS = path.join(AQUI, 'datos');
export const sha = (f) => createHash('sha256').update(readFileSync(f)).digest('hex');
export const pagina = (f = HTML) => new URL(`file://${encodeURI(f)}`).href;
