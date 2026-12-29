import type { Acabado } from './tipos';

export interface Material {
  clave: string;
  nombre: string;
  color: string;
  /** Solo la madera tiene veta: manda cómo se corta y cómo se dibuja. */
  veta: boolean;
  /** Tiene foto de la lámina (src/activos/<clave>.jpg). */
  foto: boolean;
  /** La foto de un acabado propio viene con él. */
  imagen?: string | null;
}

const liso = (clave: string, nombre: string, color: string): Material => ({ clave, nombre, color, veta: false, foto: false });
const madera = (clave: string, nombre: string, color: string): Material => ({ clave, nombre, color, veta: true, foto: true });
const piedra = (clave: string, nombre: string, color: string): Material => ({ clave, nombre, color, veta: false, foto: true });

export const MATERIALES: Material[] = [
  liso('blanco', 'Blanco Nevado', '#f7f7f4'),
  liso('capri', 'Capri', '#d5c8bf'),
  liso('taupe', 'Taupé', '#afa397'),
  liso('agave', 'Agave', '#919c8b'),
  liso('burdeos', 'Burdeos', '#5c231c'),
  liso('plomo', 'Plomo', '#575757'),
  liso('antracita', 'Gris Antracita', '#3b3b3d'),
  madera('rovere', 'Rovere', '#c5a989'),
  madera('duna', 'Duna', '#bc9d7e'),
  madera('fresno_europeo', 'Panela', '#cda472'),
  madera('macadamia', 'Macadamia', '#a98971'),
  madera('cartagena', 'Cartagena', '#c7b798'),
  madera('artiko', 'Ártiko', '#dad2c1'),
  madera('niebla', 'Niebla', '#e0dcd1'),
  madera('ceniza', 'Ceniza', '#b0a299'),
  madera('positano', 'Positano', '#a79f96'),
  madera('avellana', 'Avellana', '#785d46'),
  madera('bellota', 'Bellota', '#685041'),
  madera('gales', 'Gales', '#65483a'),
  madera('nogal_europeo', 'Fume', '#3f2a19'),
  madera('roble_negro', 'Kraft Negro', '#232524'),
  piedra('tivoli', 'Tívoli', '#cbc1ba'),
  piedra('onix', 'Ónix', '#44494d'),
];

const PIEDRA_CUBIERTA: Material = { clave: 'piedra', nombre: 'Piedra', color: '#d9d8d4', veta: false, foto: false };
const VIDRIO: Material = { clave: 'vidrio', nombre: 'Vidrio', color: '#cfdfe2', veta: false, foto: false };
const ALUMINIO: Material = { clave: 'aluminio', nombre: 'Aluminio', color: '#b9bdc0', veta: false, foto: false };
const POR_CLAVE = new Map([...MATERIALES, PIEDRA_CUBIERTA, VIDRIO, ALUMINIO].map((m) => [m.clave, m]));

const PROPIOS = new Map<string, Material>();
/** Los acabados propios se dan a conocer antes de leer los muebles que los usan. El primero que llega con una clave queda. */
export function registrarPropios(l: Acabado[]) { for (const a of l) if (!PROPIOS.has(a.clave)) PROPIOS.set(a.clave, { ...a, foto: !!a.imagen }); }

export const existeMaterial = (clave: string) => PROPIOS.has(clave) || MATERIALES.some((m) => m.clave === clave);
const RH = '+rh';
/** El mismo tablero en RH: otra lámina y otro precio, con el mismo color. */
export const conRH = (clave: string) => (clave.endsWith(RH) ? clave : clave + RH);
export const sinRH = (clave: string) => (clave.endsWith(RH) ? clave.slice(0, -RH.length) : clave);
export const material = (clave: string): Material => {
  const de = sinRH(clave), m = POR_CLAVE.get(de) ?? PROPIOS.get(de) ?? MATERIALES[0];
  return de === clave ? m : { ...m, clave, nombre: `${m.nombre} RH` };
};

export const ESPESORES = [15, 18, 25];
export const ESPESORES_DELGADOS = [3, 4, 5.5, 6, 9];
export const ESPESORES_CUBIERTA = [15, 18, 20, 25, 30, 36];
