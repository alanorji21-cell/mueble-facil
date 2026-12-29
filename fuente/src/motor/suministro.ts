// Quién pone cada equipo que se ve en el dibujo. Mientras nadie lo diga queda
// pendiente: salir dibujado no quiere decir que esté incluido.
import { FICHAS } from './equipos';
import { conLavaplatos } from './humeda';
import { nichoNevera } from './nevera';
import type { Modulo, Proyecto, Suministro } from './tipos';

export const SUMINISTROS: readonly (readonly [Suministro, string])[] = [
  ['pendiente', 'Pendiente de definir'], ['fabrica', 'Lo fabrica el taller'], ['taller', 'Lo suministra el taller'], ['cliente', 'Lo suministra el cliente'], ['no', 'No está incluido'],
];
export const textoSuministro = (s: Suministro) => SUMINISTROS.find(([k]) => k === s)![1];
/** Lo que el taller cobra: necesita precio. */
export const loCobra = (s: Suministro) => s === 'fabrica' || s === 'taller';

export interface EquipoDe {
  /** Dentro del mueble. Lleva la ficha: si se cambia de equipo, se vuelve a preguntar. */
  parte: string;
  modulo: Modulo; nombre: string; quien: Suministro;
}
/** Los equipos de un mueble. Lo que va con herraje propio (canecas, platero) ya está en los herrajes. */
export function equiposDe(m: Modulo): EquipoDe[] {
  const out: EquipoDe[] = [];
  const pon = (parte: string, nombre: string) => out.push({ parte, modulo: m, nombre, quien: m.suministro?.[parte] ?? 'pendiente' });
  if (m.tipo === 'equipo') { pon(`equipo:${m.equipo}`, FICHAS[m.equipo ?? '']?.nombre ?? 'Equipo'); return out; }
  if (m.tipo === 'remate') { if (m.remate === 'frenteEquipo') pon('equipo:lavavajillas', 'Lavavajillas para panelar'); return out; }
  if (m.enMeson) {
    const f = FICHAS[m.enMeson.ficha];
    pon(`meson:${m.enMeson.ficha}`, f.nombre);
    if (f.tipo === 'lavaplatos') pon('griferia', 'Grifería del lavaplatos');
  }
  if (m.sifon && !conLavaplatos(m)) { pon('lavamanos', 'Lavamanos y desagüe'); pon('griferia', 'Grifería del lavamanos'); }
  m.zonas.forEach((z, i) => { if (!z.hueco) z.niveles.forEach((n, j) => { if (nichoNevera(m, i, j)) pon(`nicho${i}.${j}`, 'Nevera del nicho'); if (n.contenido === 'equipo' && n.equipo && FICHAS[n.equipo]) pon(`nivel${i}.${j}:${n.equipo}`, FICHAS[n.equipo].nombre); }); });
  return out;
}
export const equiposProyecto = (p: Pick<Proyecto, 'modulos'>) => p.modulos.flatMap(equiposDe);
export const equiposSinDefinir = (p: Pick<Proyecto, 'modulos'>) => equiposProyecto(p).filter((q) => q.quien === 'pendiente');
export const conSuministro = (m: Modulo, parte: string, quien: Suministro): Modulo => ({ ...m, suministro: { ...m.suministro, [parte]: quien } });
/** Con este nombre se guarda su precio, junto a los herrajes. */
export const clavePrecioEquipo = (nombre: string) => `Equipo: ${nombre}`;
