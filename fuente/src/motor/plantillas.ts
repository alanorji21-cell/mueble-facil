import { REGLAS_TALLER } from './reglas';
import type { Holguras, Modulo, Nivel, TipoModulo, Zona } from './tipos';
import { copiar, nuevoId } from './util';

export const NOMBRE_TIPO: Record<TipoModulo, string> = {
  base: 'Módulo base', aereo: 'Módulo aéreo', torre: 'Torre', closet: 'Clóset', librero: 'Librero',
  escritorio: 'Escritorio', tv: 'Mueble de TV', bano: 'Mueble de baño', cama: 'Cama',
  equipo: 'Equipo', remate: 'Remate', personalizado: 'Mueble personalizado',
};

const HOLGURAS: Holguras = { borde: 2, junta: 4, rielLado: 13.5, rielFondo: 27, entrepanoLado: 0, entrepanoRetiro: 20 };

export const nivelNuevo = (extra: Partial<Nivel> = {}): Nivel => ({
  alto: null, contenido: 'abierto', puertas: 2, bisagra: 'izq', cajones: 3, reparto: 'iguales', entrepanos: 0, posiciones: null, tubo: false, ...extra,
});

/** Como se describía un espacio en la primera versión: cajones arriba o abajo y el resto. */
export interface ZonaSencilla {
  ancho: number | null; hueco: boolean; entrepanos: number; posiciones: number[] | null; tubo: boolean; puertas: 0 | 1 | 2; bisagra: 'izq' | 'der';
  cajones: number; altoCajones: number | null; cajonesArriba: boolean; reparto: 'iguales' | 'primeroBajo';
}
/** Atajo para el caso común, y conversión de los proyectos de la primera versión. */
export function zonaNueva(z: Partial<ZonaSencilla> = {}): Zona {
  const base = { ancho: z.ancho ?? null, hueco: z.hueco ?? false };
  const resto = nivelNuevo({ contenido: z.puertas ? 'puertas' : 'abierto', puertas: z.puertas || 2, bisagra: z.bisagra ?? 'izq', entrepanos: z.entrepanos ?? 0, posiciones: z.posiciones ?? null, tubo: z.tubo ?? false });
  if (base.hueco) return { ...base, niveles: [nivelNuevo()] };
  if (!z.cajones) return { ...base, niveles: [resto] };
  const cajones = nivelNuevo({ alto: z.altoCajones ?? null, contenido: 'cajones', cajones: z.cajones, reparto: z.reparto ?? 'iguales' });
  if (cajones.alto === null) return { ...base, niveles: [cajones] };
  return { ...base, niveles: z.cajonesArriba ? [resto, cajones] : [cajones, resto] };
}

const COMUN: Omit<Modulo, 'id' | 'tipo' | 'nombre' | 'ancho' | 'alto' | 'fondo' | 'zonas'> = {
  codigo: 'M1', familia: null, x: 0, y: 0, z: 0, giro: 0, espesor: 18, espesorFrente: 18, apoyo: 'patas', zocalo: 100, retiroZocalo: 50,
  caja: 'costados', techo: 'tapa', cubierta: 'ninguna', espesorCubierta: 20, vueloCubierta: 20,
  trasero: 'ranurado', espesorTrasero: 6, fondoCajon: 'delgado', materialCaja: 'blanco', materialFrente: 'rovere',
  vetaFrente: 'vertical', apertura: 'manija', holguras: HOLGURAS, reglas: REGLAS_TALLER, rango: null,
};

export interface Plantilla { clave: string; nombre: string; para: string; modulo: Omit<Modulo, 'id'> }

export const plantilla = (clave: string, tipo: TipoModulo, nombre: string, para: string, datos: Partial<Modulo> & Pick<Modulo, 'ancho' | 'alto' | 'fondo' | 'zonas'>): Plantilla =>
  ({ clave, nombre, para, modulo: { ...COMUN, tipo, nombre, ...datos } });

export const PLANTILLAS: Plantilla[] = [
  plantilla('base', 'base', 'Módulo base', 'Cocina o lavandería, con puertas y mesón', {
    ancho: 800, alto: 900, fondo: 560, techo: 'amarres', cubierta: 'piedra', zonas: [zonaNueva({ puertas: 2, entrepanos: 1 })],
  }),
  plantilla('cajonera', 'base', 'Cajonera', 'Base de cocina con tres cajones', {
    ancho: 600, alto: 900, fondo: 560, techo: 'amarres', cubierta: 'piedra', zonas: [zonaNueva({ cajones: 3, reparto: 'primeroBajo' })],
  }),
  plantilla('aereo', 'aereo', 'Módulo aéreo', 'Va colgado encima del mesón', {
    ancho: 800, alto: 700, fondo: 320, y: 1500, apoyo: 'colgado', zocalo: 0, caja: 'tapas', zonas: [zonaNueva({ puertas: 2, entrepanos: 1 })],
  }),
  plantilla('torre', 'torre', 'Torre', 'Despensa o mueble alto', {
    ancho: 600, alto: 2200, fondo: 560, apoyo: 'costados', zonas: [zonaNueva({ puertas: 2, entrepanos: 4 })],
  }),
  plantilla('closet', 'closet', 'Clóset', 'Con tubo, maletero y cajones', {
    ancho: 1600, alto: 2400, fondo: 600, apoyo: 'costados', zocalo: 80,
    zonas: [zonaNueva({ puertas: 2, tubo: true, entrepanos: 1 }), zonaNueva({ puertas: 2, tubo: true, entrepanos: 1, cajones: 3, altoCajones: 600 })],
  }),
  plantilla('librero', 'librero', 'Librero', 'Estantería abierta para libros', {
    ancho: 900, alto: 2000, fondo: 300, apoyo: 'costados', zocalo: 80, materialCaja: 'rovere', holguras: { ...HOLGURAS, entrepanoRetiro: 0 },
    zonas: [zonaNueva({ entrepanos: 5 })],
  }),
  plantilla('escritorio', 'escritorio', 'Escritorio', 'Con cajonera y espacio para las piernas', {
    ancho: 1400, alto: 750, fondo: 600, apoyo: 'costados', zocalo: 60, caja: 'tapas', materialCaja: 'rovere', materialFrente: 'blanco',
    zonas: [zonaNueva({ hueco: true }), zonaNueva({ ancho: 400, cajones: 3 })],
  }),
  plantilla('tv', 'tv', 'Mueble de TV', 'Bajo, con puertas, cajones y espacio abierto', {
    ancho: 1800, alto: 500, fondo: 400, zocalo: 60, caja: 'tapas',
    zonas: [zonaNueva({ cajones: 2 }), zonaNueva({ entrepanos: 1 }), zonaNueva({ puertas: 2, entrepanos: 1 })],
  }),
  plantilla('bano', 'bano', 'Mueble de baño', 'Colgado, abierto atrás para la tubería', {
    ancho: 800, alto: 550, fondo: 460, y: 350, apoyo: 'colgado', zocalo: 0, techo: 'amarres', cubierta: 'piedra', trasero: 'ninguno',
    zonas: [zonaNueva({ puertas: 2 })],
  }),
];

export function moduloNuevo(clave: string): Modulo {
  const p = PLANTILLAS.find((q) => q.clave === clave);
  if (!p) throw new Error(`No existe la plantilla ${clave}`);
  return { id: nuevoId(), ...copiar(p.modulo) };
}

export function nombreLibre(nombre: string, usados: string[]): string {
  if (!usados.includes(nombre)) return nombre;
  // «Módulo base 2» sigue en 3, pero «Apto 302» no es el apto 303
  const sinNumero = nombre.replace(/ \d+$/, '');
  const raiz = usados.includes(sinNumero) ? sinNumero : nombre;
  let k = 2;
  while (usados.includes(`${raiz} ${k}`)) k++;
  return `${raiz} ${k}`;
}
