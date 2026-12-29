// Números del taller. Vienen de la aplicación anterior
// (js/02-tipos-reglas-estado.js y js/02b-herrajes.js), pasados a milímetros.

import type { Modulo, Reglas, Remate } from './tipos';

/** Las que se pueden cambiar en cada familia. */
export const REGLAS_TALLER: Reglas = {
  ranura: 6, amarre: 80, apoyoCada: 900, tuboBajoTablero: 60, cajaBajoFrente: 30, cajaSobreFrente: 20, luzEntrepano: null, anchoPuertaMax: 600, anchoCajonMax: 800,
};

/** Las que no cambian. */
export const REGLAS = {
  faldon: 300,               // alto del tablero de atrás del escritorio
  tuboHolgura: 10,
  entrepanosSobreTubo: 350,  // luz de los maleteros cuando hay tubo
  cajaMinima: 60,
  espesorCajonMax: 18,
  fondoRopa: 500,
  altoRopa: 900,
  /** Del centro de la barra a lo que tenga encima: para meter y sacar el gancho. Es el menor de «Tubo, bajo el tablero». */
  barraMinimo: 30,
  retiroBisagras: 80,        // un cajón detrás de una puerta se mete esto
  separador: 100,
};

/** Números fijos de la Biblioteca paramétrica (versión del 23-dic-2026). */
export const BIBLIOTECA = {
  gola: {
    L: { descuento: 52, alto: 72, fondo: 26, nombre: 'Perfil gola L' }, // debajo del mesón
    C: { descuento: 30, alto: 74, fondo: 26, nombre: 'Perfil gola C' }, // entre dos frentes
  },
  libreGola: 4,             // aire entre la gola y la caja del cajón que pasa por encima o por debajo
  sinGola: 35,              // sin gola, el frente de un bajo termina esto debajo del mesón
  terminacion: 75,
  puertaLarga: 10,          // lo que baja la puerta de un alto para tomarla con la mano
  cajon: 53,                // la caja mide esto menos que su sitio
  frenteMueble: 3,          // el frente de cajón de un mueble mide esto menos que su sitio
  retiroPuerta: 80,         // entrepaños detrás de una puerta, en clósets y muebles
  refuerzos: 3,
  colaPato: 80,
  detrasPanel: 20,          // el panel lateral tapa también el canto de las puertas
  amarreHorno: { arriba: 80, suma: 180 },
  liston: { ancho: 27, luz: 13 },
};

/** Luz máxima de un entrepaño antes de que se cuelgue. */
export const luzMaximaEntrepano = (espesor: number) => (espesor >= 25 ? 1200 : espesor >= 18 ? 900 : 750);

export const LIMITES = {
  ancho: [150, 4000], alto: [150, 3000], fondo: [150, 1200], zocalo: [0, 300],
} as const;
type Medidas = Record<'ancho' | 'alto' | 'fondo' | 'zocalo', readonly [number, number]>;
/** Un panel mide de ancho lo que mide su tablero; una campana es más baja que un mueble. */
export function limitesDe(m: Pick<Modulo, 'tipo' | 'remate'>): Medidas {
  if (m.tipo === 'equipo') return { ...LIMITES, ancho: [300, 1500], alto: [50, 3000] };
  if (m.tipo === 'cama') return { ...LIMITES, ancho: [300, 2100], fondo: [300, 2100] };
  if (m.tipo === 'remate') return { ...LIMITES, ...DE_REMATE[m.remate ?? 'tapon'] };
  return LIMITES;
}
const DE_REMATE: Record<Remate, Partial<Medidas>> = {
  panel: { ancho: [15, 40] }, relleno: { ancho: [20, 300] }, tapon: { ancho: [150, 1000] },
  barra: { ancho: [400, 2400] }, listones: { ancho: [100, 2400], fondo: [30, 50] }, cabecera: { ancho: [200, 450] },
  rincon: { ancho: [400, 900], fondo: [400, 900] }, frenteEquipo: { ancho: [400, 650] },
  respaldo: { ancho: [250, 2000], fondo: [15, 40] }, repisa: { ancho: [250, 2580], alto: [15, 40], fondo: [150, 400] },
};
