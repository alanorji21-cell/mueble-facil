import { armar, equiposDe, EXTRAIBLES, material, mm, pideHumeda, textoSuministro, type ZonaHumeda, type Modulo, type RolPieza } from '../motor';

/** Se cuenta sobre las piezas armadas: el PDF no puede decir algo distinto del corte. */
export function describir(m: Modulo): string {
  const { piezas, tubos, equipos } = armar(m), suyos = equiposDe(m);
  // cada equipo va con quién lo pone: verlo en la lista no quiere decir que esté incluido
  const dichos = suyos.map((q) => `${q.nombre} [${textoSuministro(q.quien).toLowerCase()}]`);
  if (m.tipo === 'equipo') return dichos.join(', ') || 'equipo';
  if (m.tipo === 'remate') return ['remate de la línea', ...dichos].join(', ');
  const s = (rol: RolPieza, uno: string, varios: string) => { const n = piezas.filter((p) => p.rol === rol).length; return n ? `${n} ${n === 1 ? uno : varios}` : ''; };
  // En personalizados el rol «cierre» solo corresponde a entrepaños fijos; en biblioteca se distingue por su pieza.
  const nEntrepanos = piezas.filter((p) => p.rol === 'entrepano' || (p.rol === 'cierre' && (m.tipo === 'personalizado' || p.nombre === 'Entrepaño fijo'))).length;
  const resumenEntrepanos = nEntrepanos ? `${nEntrepanos} ${nEntrepanos === 1 ? 'entrepaño' : 'entrepaños'}` : '';
  return [s('puerta', 'puerta', 'puertas'), s('frenteCajon', 'cajón', 'cajones'), resumenEntrepanos, ...equipos.filter((q) => q.tipo === 'platero' || q.tipo in EXTRAIBLES).map((q) => q.nombre.toLowerCase()), ...dichos,
    pideHumeda(m) && m.humeda ? enHumeda(m.humeda) : '', tubos.length ? `${tubos.length > 1 ? 'barras' : 'barra'} para colgar a ${tubos.map((t) => mm(t.piso)).join(' y ')} mm del piso` : '', piezas.some((p) => p.rol === 'faldon') ? 'espacio para las piernas' : ''].filter(Boolean).join(', ') || 'abierto';
}
export function colores(m: Modulo): string {
  if (m.tipo === 'equipo') return '';
  if (m.tipo === 'remate' && m.remate !== 'tapon') return material(m.materialFrente).nombre;
  const caja = material(m.materialCaja).nombre, frente = material(m.materialFrente).nombre;
  const conFrentes = armar(m).piezas.some((p) => p.rol === 'puerta' || p.rol === 'frenteFijo' || p.rol === 'frenteCajon' || (p.rol === 'cubierta' && !p.fueraDeCorte));
  return conFrentes && caja !== frente ? `${caja}, frentes en ${frente}` : caja;
}
/** Solo lo que sí lleva: es lo que el cliente está comprando. */
const enHumeda = (h: ZonaHumeda) => [h.rh !== 'pendiente' && h.rh !== 'no' ? `tablero RH en ${h.rh === 'base' ? 'la base' : h.rh === 'caja' ? 'la caja' : 'caja y frentes'}` : '', h.base === 'si' ? 'base sellada' : '', h.recortes === 'si' ? 'recortes sellados' : '', h.protector === 'aluminio' ? 'protector de aluminio' : h.protector === 'otro' ? h.otro : ''].filter(Boolean).join(', ');
