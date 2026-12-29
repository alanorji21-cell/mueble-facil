// Una familia es la receta de un mueble. Al insertarla, el mueble se lleva una
// copia completa y el proyecto guarda la versión usada: editar o borrar la
// familia no toca lo ya diseñado.
import { AMPLIACION, type DeAmpliacion } from './ampliacion';
import { BIBLIOTECA_102 } from './biblioteca';
import { CATALOGO, type EnCatalogo } from './catalogo';
import { conModoNevera } from './nevera';
import { nombreLibre, PLANTILLAS } from './plantillas';
import type { AmbienteFamilia, Familia, Modulo, Proyecto } from './tipos';
import { renovarIds } from './personalizado';
import { copiar, nuevoId } from './util';

export const AMBIENTES: AmbienteFamilia[] = ['Cocina', 'Alcoba', 'Sala', 'Estudio', 'Baño', 'Otro'];
const LUGAR: Record<string, [AmbienteFamilia, string, string?]> = {
  base: ['Cocina', 'Bajos', 'MI02'], cajonera: ['Cocina', 'Bajos', 'MI03'], aereo: ['Cocina', 'Altos', 'MS02'], torre: ['Cocina', 'Torres', 'TL01'], closet: ['Alcoba', 'Clósets'],
  librero: ['Estudio', 'Bibliotecas', 'BI01'], escritorio: ['Estudio', 'Escritorios'], tv: ['Sala', 'Muebles de TV'], bano: ['Baño', 'Lavamanos', 'BA01'],
};

const familia = ({ p, ambiente, categoria, ref }: Omit<EnCatalogo, 'ref'> & { ref?: string }, version: number): Familia => {
  const { codigo: _c, familia: _f, ...modulo } = copiar(p.modulo);
  return {
    id: `base:${p.clave}`, version, nombre: p.nombre, ambiente, categoria, descripcion: p.para, ...(ref ? { ref } : {}),
    imagen: null, varianteDe: null, propia: false, modulo, modificada: '2026-12-24T00:00:00.000Z',
  };
};
/** Versión 1: las recetas de la aplicación 3.0. No cambian: con ellas se hicieron proyectos. */
export const FAMILIAS_V1: Familia[] = [
  ...PLANTILLAS.map((p) => ({ p, ambiente: LUGAR[p.clave][0], categoria: LUGAR[p.clave][1], ref: LUGAR[p.clave][2] })), ...CATALOGO,
].map((q) => familia(q, 1));
/** Los bajos de cocina no llevan fondo (pedido del taller): los que no están en la Biblioteca paramétrica suben de versión sin él. */
const sinFondo = (f: Familia): Familia => (f.ambiente === 'Cocina' && f.modulo.tipo === 'base' && f.modulo.trasero !== 'ninguno' ? { ...f, version: 2, modulo: { ...copiar(f.modulo), trasero: 'ninguno' } } : f);
const v2 = new Map(BIBLIOTECA_102.map((q) => [q.p.clave, q]));
/** Versión 3 de la torre de nevera: la nevera va en el piso. El entrepaño de encima queda a la misma altura que antes. */
const neveraAlPiso = (f: Familia): Familia => {
  if (f.id !== 'base:torre_nevera') return f;
  const m = { ...f.modulo, familia: { id: f.id, version: 2, nombre: f.nombre } } as Modulo;
  return { ...f, version: 3, descripcion: 'La nevera va en el piso y arriba lleva puerta que sube. Las medidas y la ventilación salen de su ficha', modulo: { ...f.modulo, zonas: conModoNevera(m, 0, 0, 'piso') } };
};
/** Las que trae la aplicación: no se editan ni se borran; se duplican. La versión 2 se arma con la Biblioteca paramétrica. */
export const FAMILIAS_BASE: Familia[] = [
  ...FAMILIAS_V1.map((f) => { const q = v2.get(f.id.slice(5)); return q ? familia(q, 2) : sinFondo(f); }),
  ...BIBLIOTECA_102.filter((q) => !FAMILIAS_V1.some((f) => f.id === `base:${q.p.clave}`)).map((q) => familia(q, 2)),
  ...AMPLIACION.map((q) => familia(q, 1)),
].map(neveraAlPiso);
const ORDEN = ['Electrodomésticos', 'Estufa, horno y lavaplatos', 'Bajos', 'Altos', 'Torres', 'Esquinas', 'Remates', 'Clósets', 'Mesas de noche', 'Cómodas', 'Camas', 'Muebles de TV', 'Lavamanos', 'Almacenamiento', 'Bibliotecas', 'Escritorios'];
/** Las categorías en el orden en que se muestran. */
export const categoriasDe = (l: Familia[]) => [...new Set(l.map((f) => f.categoria))].sort((a, b) => ORDEN.indexOf(a) - ORDEN.indexOf(b));

const FICHAS_BASE = new Map([...BIBLIOTECA_102, ...AMPLIACION].map((q) => [`base:${q.p.clave}`, q]));
/** De dónde sale una familia de la aplicación. Ninguna está aprobada para fabricar: eso lo decide el taller. */
export function origenFamilia(f: Pick<Familia, 'id' | 'propia'>): string {
  const q = f.propia ? undefined : FICHAS_BASE.get(f.id);
  if (!q) return '';
  return 'registro' in q ? `Ampliación de ${(q as DeAmpliacion).registro.familia}` : `Biblioteca paramétrica, página ${q.ficha.pagina}: ${q.ficha.nombre}`;
}
/** Lo que hay que confirmar antes de fabricar una variante. */
export const porConfirmar = (f: Pick<Familia, 'id'>): string => { const q = FICHAS_BASE.get(f.id); return q && 'registro' in q ? (q as DeAmpliacion).registro.confirmar ?? '' : ''; };

const plano = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Busca sin importar tildes ni el orden de las palabras. */
export const coincide = (donde: string, busca: string) => plano(busca).split(/\s+/).every((q) => plano(donde).includes(q));

export const moduloDeFamilia = (f: Familia): Modulo =>
  ({ ...copiar(f.modulo), ...(f.modulo.aMedida ? { aMedida: renovarIds(f.modulo.aMedida) } : {}), id: nuevoId(), codigo: 'M1', nombre: f.nombre, familia: { id: f.id, version: f.version, nombre: f.nombre } });

const nueva = (f: Omit<Familia, 'id' | 'version' | 'propia' | 'modificada'>): Familia =>
  ({ ...copiar(f), id: nuevoId(), version: 1, propia: true, modificada: new Date().toISOString() });

/** Copia independiente. */
export const duplicarFamilia = (f: Familia, nombres: string[]): Familia => nueva({ ...f, nombre: nombreLibre(f.nombre, nombres), varianteDe: null });
/** Copia que queda agrupada con la familia de donde sale. */
export const crearVariante = (f: Familia, nombres: string[]): Familia =>
  nueva({ ...f, nombre: nombreLibre(`${f.nombre} (variante)`, nombres), varianteDe: f.varianteDe ?? f.id });

export function familiaDesdeModulo(m: Modulo, datos: Partial<Pick<Familia, 'nombre' | 'ambiente' | 'categoria' | 'descripcion'>>, nombres: string[]): Familia {
  // lo que depende de un cliente o de una pared no va a la biblioteca
  const { id: _, familia: _f, codigo: _c, suministro: _s, anclaje: _a, ...modulo } = m;
  return nueva({
    ambiente: 'Otro', categoria: 'Mis muebles', descripcion: '', ...datos, nombre: nombreLibre(datos.nombre?.trim() || m.nombre, nombres), imagen: null, varianteDe: null,
    modulo: { ...modulo, x: 0, z: 0, giro: 0 },
  });
}

/** Cada cambio guardado es una versión nueva. */
export const nuevaVersion = (f: Familia, cambios: Partial<Familia>): Familia =>
  ({ ...f, ...cambios, id: f.id, propia: true, version: f.version + 1, modificada: new Date().toISOString() });

/** La receta exacta con que se hizo un mueble, aunque ya no exista en la biblioteca. */
export const familiaUsada = (p: Pick<Proyecto, 'familias'>, m: Modulo): Familia | null =>
  (m.familia && p.familias.find((f) => f.id === m.familia!.id && f.version === m.familia!.version)) || null;

export function recordarFamilia(p: Pick<Proyecto, 'familias'>, f: Familia): Familia[] {
  return p.familias.some((q) => q.id === f.id && q.version === f.version) ? p.familias : [...p.familias, copiar(f)];
}

/** Trae la receta nueva sin mover el mueble ni cambiarle el tamaño. */
export function traerVersion(m: Modulo, f: Familia): Modulo {
  const { id, codigo, nombre, x, y, z, giro, ancho, alto, fondo, suministro, anclaje, humeda, especial } = m;
  return { ...moduloDeFamilia(f), id, codigo, nombre, x, y, z, giro, ancho, alto, fondo, ...(suministro ? { suministro } : {}), ...(anclaje ? { anclaje } : {}), ...(humeda ? { humeda } : {}), ...(especial ? { especial } : {}) };
}
