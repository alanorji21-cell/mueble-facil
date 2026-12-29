// La zona húmeda de cualquier mueble con poza o tubería: tablero RH, sellado y protector. Lo
// decide el taller; aquí se vuelve material, herraje, precio y paso de armado.
import { FICHAS } from './equipos';
import { conRH } from './materiales';
import type { Modulo, Pieza, ZonaHumeda } from './tipos';

export const PARTES_RH: readonly (readonly [ZonaHumeda['rh'], string])[] = [
  ['pendiente', 'Pendiente de definir'], ['no', 'No lleva RH'], ['base', 'Solo la base'], ['caja', 'Toda la caja'], ['todo', 'Caja, frentes y zócalo'],
];
export const SELLADOS: readonly (readonly [ZonaHumeda['base'], string])[] = [['pendiente', 'Pendiente'], ['si', 'Sí'], ['no', 'No']];
export const PROTECTORES: readonly (readonly [ZonaHumeda['protector'], string])[] = [['pendiente', 'Pendiente de definir'], ['ninguno', 'No lleva'], ['aluminio', 'Protector de aluminio'], ['otro', 'Otro']];
export const HUMEDA_VACIA: ZonaHumeda = { rh: 'pendiente', base: 'pendiente', recortes: 'pendiente', sellador: '', protector: 'pendiente', otro: '', alcance: '', observaciones: '' };

/** Lo dice lo que el mueble lleva, no su familia: un lavaplatos en el mesón o un sifón adentro. */
export const conLavaplatos = (m: Modulo) => !!m.enMeson && FICHAS[m.enMeson.ficha]?.tipo === 'lavaplatos';
export const pideHumeda = (m: Modulo) => conLavaplatos(m) || !!m.sifon;
/** Lo que falta por decidir, con palabras. */
export function faltaHumeda(m: Modulo): string[] {
  if (!pideHumeda(m)) return [];
  const h = m.humeda ?? HUMEDA_VACIA;
  return [
    h.rh === 'pendiente' && 'el tablero RH', h.base === 'pendiente' && 'el sellado de la base', h.recortes === 'pendiente' && 'el sellado de los recortes',
    (h.base === 'si' || h.recortes === 'si') && !h.sellador.trim() && 'con qué se sella', h.protector === 'pendiente' && 'el protector', h.protector === 'otro' && !h.otro.trim() && 'cuál es el protector',
  ].filter((s): s is string => !!s);
}

const FRENTES: Pieza['rol'][] = ['puerta', 'frenteCajon', 'frenteFijo', 'zocalo', 'panelEquipo'];
/** Cambia a RH las piezas que se escogieron. La piedra, la gola y el vidrio no son tablero. */
export function ponerRH(m: Modulo, piezas: Pieza[]) {
  const rh = pideHumeda(m) ? m.humeda?.rh : undefined;
  if (!rh || rh === 'pendiente' || rh === 'no') return;
  for (const p of piezas) if (!p.fueraDeCorte && (rh === 'todo' || (rh === 'base' ? p.rol === 'base' : !FRENTES.includes(p.rol) && p.rol !== 'cubierta'))) p.material = conRH(p.material);
}
/** Los renglones del paso de armado y de la carpeta. */
export function textoHumeda(m: Modulo): string[] {
  const h = m.humeda ?? HUMEDA_VACIA, falta = faltaHumeda(m), si = (s: ZonaHumeda['base']) => (s === 'si' ? `sí, con ${h.sellador.trim() || '(falta decir con qué)'}` : s === 'no' ? 'no lleva' : 'PENDIENTE');
  return [
    `Tablero RH: ${h.rh === 'pendiente' ? 'PENDIENTE' : PARTES_RH.find(([k]) => k === h.rh)![1].toLowerCase()}`, `Sellado de la base: ${si(h.base)}`, `Sellado de los recortes: ${si(h.recortes)}`,
    `Protector: ${h.protector === 'pendiente' ? 'PENDIENTE' : h.protector === 'otro' ? h.otro.trim() || '(falta decir cuál)' : PROTECTORES.find(([k]) => k === h.protector)![1].toLowerCase()}`,
    ...(h.alcance.trim() ? [`Alcance: ${h.alcance.trim()}`] : []), ...(h.observaciones.trim() ? [`Observaciones: ${h.observaciones.trim()}`] : []), ...(falta.length ? [`Falta definir: ${falta.join(', ')}`] : []),
  ];
}
