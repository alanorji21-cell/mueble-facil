// Los parámetros del taller: cómo trabaja la casa. Se usan en todo mueble de la
// biblioteca al insertarlo. Los de fábrica dejan los muebles como vienen.
import { MARCAS } from './herrajes';
import { REGLAS_TALLER } from './reglas';
import type { Holguras, Marca, Modulo, Reglas } from './tipos';

export interface Parametros {
  rev: 2;
  espesor: number;
  espesorFrente: number;
  espesorTrasero: number;
  /** null: como viene cada mueble. */
  caja: Modulo['caja'] | null;
  /** null: como viene cada mueble (la biblioteca lo trae grueso). */
  fondoCajon: Modulo['fondoCajon'] | null;
  /** null: como viene cada mueble (gola en bajos y torres, sin manija en altos, manija en lo demás). */
  apertura: 'manija' | 'push' | null;
  marca: Marca;
  holguras: Holguras;
  reglas: Reglas;
  medidas: Medidas;
}
export interface Medidas {
  altoBajo: number; fondoBajo: number; zocaloCocina: number; espesorCubierta: number;
  altoAlto: number; fondoAlto: number; alturaAltos: number;
  altoTorre: number; altoCloset: number; fondoCloset: number; zocaloCloset: number;
}
export const PARAMETROS: Parametros = {
  rev: 2, espesor: 18, espesorFrente: 18, espesorTrasero: 6, caja: null, fondoCajon: null, apertura: null, marca: 'ninguna',
  holguras: { borde: 2, junta: 4, rielLado: 13.5, rielFondo: 27, entrepanoLado: 0, entrepanoRetiro: 20 }, reglas: REGLAS_TALLER,
  medidas: {
    altoBajo: 900, fondoBajo: 560, zocaloCocina: 100, espesorCubierta: 20, altoAlto: 700, fondoAlto: 320, alturaAltos: 1500,
    altoTorre: 2200, altoCloset: 2400, fondoCloset: 600, zocaloCloset: 80,
  },
};

/** Al escoger marca se traen las medidas que pide su riel. */
export const holgurasDeMarca = (marca: Marca): Pick<Holguras, 'rielLado' | 'rielFondo'> => ({ rielLado: MARCAS[marca].rielLado, rielFondo: MARCAS[marca].rielFondo });

/** De lo que trae el mueble, solo cambia lo que el taller cambió. */
const loCambiado = <T extends object>(suyo: T, taller: T, fabrica: T): T => {
  const r = { ...suyo };
  for (const k of Object.keys(taller) as (keyof T)[]) if (taller[k] !== fabrica[k]) r[k] = taller[k];
  return r;
};
/** Cómo se construye, sin tocar el tamaño. */
export function conConstruccion(m: Modulo, p: Parametros): Partial<Modulo> {
  if (m.tipo === 'equipo') return {};
  const D = PARAMETROS, conLinea = !!m.linea;
  const comun = {
    espesor: p.espesor, espesorFrente: p.espesorFrente, espesorTrasero: m.trasero === 'embutido' ? p.espesor : p.espesorTrasero, marca: p.marca, caja: m.tipo === 'personalizado' ? m.caja : p.caja ?? m.caja,
    // un remate no se abre; el resto, como diga el taller
    fondoCajon: p.fondoCajon ?? m.fondoCajon, apertura: m.tipo === 'remate' && m.remate !== 'frenteEquipo' ? m.apertura : p.apertura ?? m.apertura,
    ...(m.remate === 'panel' ? { ancho: p.espesorFrente, ...(m.rango ? { rango: { ...m.rango, ancho: [p.espesorFrente, p.espesorFrente] as [number, number] } } : {}) } : {}),
  };
  // la biblioteca manda: el taller solo pisa lo que cambió en sus parámetros
  if (conLinea) return { ...comun, holguras: loCambiado(m.holguras, p.holguras, D.holguras), reglas: loCambiado(m.reglas, p.reglas, D.reglas) };
  return {
    ...comun, reglas: { ...p.reglas },
    // el librero lleva los entrepaños al ras
    holguras: { ...p.holguras, entrepanoRetiro: m.holguras.entrepanoRetiro === 0 ? 0 : p.holguras.entrepanoRetiro },
  };
}

/** Las medidas del taller reemplazan a las de fábrica; un mueble con medida especial la conserva. */
export function conMedidas(m: Modulo, p: Parametros): Partial<Modulo> {
  const f = PARAMETROS.medidas, q = p.medidas, c: Partial<Modulo> = {};
  if (m.tipo === 'personalizado') return c; // sus medidas las escribió una persona
  if (m.tipo === 'equipo' && m.equipo?.startsWith('campana')) return { y: m.y + q.altoBajo - f.altoBajo };
  const cambiar = (k: 'alto' | 'fondo' | 'zocalo' | 'y' | 'espesorCubierta', de: keyof Medidas) => { if (m[k] === f[de]) c[k] = q[de]; };
  if (m.y === 0) { cambiar('alto', 'altoBajo'); cambiar('alto', 'altoTorre'); cambiar('zocalo', 'zocaloCocina'); if (m.tipo !== 'equipo') cambiar('fondo', 'fondoBajo'); }
  else if (m.apoyo === 'colgado' && m.y + m.alto === f.alturaAltos + f.altoAlto) {
    // los altos van alineados por arriba, aunque uno sea más bajito
    cambiar('alto', 'altoAlto'); cambiar('fondo', 'fondoAlto');
    c.y = q.alturaAltos + q.altoAlto - (c.alto ?? m.alto);
  }
  if (m.tipo === 'closet') { cambiar('alto', 'altoCloset'); cambiar('fondo', 'fondoCloset'); cambiar('zocalo', 'zocaloCloset'); }
  if (m.cubierta === 'piedra') cambiar('espesorCubierta', 'espesorCubierta');
  return c;
}
export const conParametros = (m: Modulo, p: Parametros): Modulo => ({ ...m, ...conMedidas(m, p), ...conConstruccion(m, p) });
