// Qué se le puede mostrar al cliente: desde dónde mirar y qué planos llevar.
import { paredDe, paredes } from './ambiente';
import type { Propuesta, Proyecto, Taller, VistaGuardada } from './tipos';

export const TALLER_VACIO: Taller = { nombre: '', nit: '', telefono: '', correo: '', direccion: '', web: '', logo: null };
export const PROPUESTA: Propuesta = { presentacion: '', condiciones: '', validez: 15, imagenes: ['general'], planos: null, precio: true, tecnico: true };
/** Para no empezar de cero. El taller las revisa y las cambia: no se ponen solas. */
export const CONDICIONES_EJEMPLO = [
  'Forma de pago: 50 % para empezar y 50 % contra entrega.',
  'Tiempo de entrega: __ días hábiles desde el anticipo y la aprobación de esta propuesta.',
  'Incluye fabricación, transporte e instalación. No incluye obra civil, plomería, electricidad ni electrodomésticos.',
  'Las medidas se confirman en sitio antes de cortar. Los cambios después de cortar se cotizan aparte.',
].join('\n');

export interface Toma { id: string; nombre: string; camara: string | VistaGuardada; frentes: VistaGuardada['frentes'] }
const conMuebles = (p: Pick<Proyecto, 'ambiente' | 'modulos'>) => paredes(p.ambiente).filter((q) => p.modulos.some((m) => paredDe(m, p.ambiente).id === q.id));

/** Las cámaras listas y las que guardó el usuario. */
export const tomas = (p: Pick<Proyecto, 'ambiente' | 'modulos' | 'vistas'>): Toma[] => [
  { id: 'general', nombre: 'Todo el espacio', camara: 'esquina', frentes: 'cerrados' },
  { id: 'abierto', nombre: 'Todo, con las puertas abiertas', camara: 'esquina', frentes: 'abiertos' },
  ...conMuebles(p).map((q): Toma => ({ id: `pared:${q.id}`, nombre: q.nombre, camara: `pared:${q.id}`, frentes: 'cerrados' })),
  { id: 'arriba', nombre: 'Desde arriba', camara: 'arriba', frentes: 'cerrados' },
  ...p.vistas.map((v): Toma => ({ id: `vista:${v.id}`, nombre: v.nombre, camara: v, frentes: v.frentes })),
];

export interface PlanoCliente { id: string; nombre: string; de: { planta: true } | { pared: string } | { mueble: string } }
export const planosCliente = (p: Pick<Proyecto, 'ambiente' | 'modulos'>): PlanoCliente[] => [
  { id: 'planta', nombre: 'Vista superior', de: { planta: true } },
  ...conMuebles(p).map((q): PlanoCliente => ({ id: `pared:${q.id}`, nombre: `Vista frontal: ${q.nombre.toLowerCase()}`, de: { pared: q.id } })),
  ...p.modulos.map((m): PlanoCliente => ({ id: `mueble:${m.id}`, nombre: m.nombre, de: { mueble: m.id } })),
];
/** Si no se ha escogido: el de arriba y los de cada pared con muebles. */
export const planosElegidos = (p: Pick<Proyecto, 'ambiente' | 'modulos' | 'propuesta'>): string[] =>
  planosCliente(p).map((q) => q.id).filter((id) => p.propuesta.planos?.includes(id) ?? !id.startsWith('mueble:'));
export const tomasElegidas = (p: Pick<Proyecto, 'ambiente' | 'modulos' | 'vistas' | 'propuesta'>): Toma[] => tomas(p).filter((t) => p.propuesta.imagenes.includes(t.id));

export function venceEl(desde: Date, dias: number): Date { const d = new Date(desde); d.setDate(d.getDate() + dias); return d; }
