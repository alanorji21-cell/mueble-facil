import { armar, preguntasTaller, conSuministro, discontinuidades, equiposDe, HUMEDA_VACIA, moduloNuevo, paredDe, pideHumeda, pideAnclaje, zonaNueva, type Modulo, type Proyecto, type Zona, type ZonaSencilla } from '../../src/motor';

/** Caja lisa para probar una cosa a la vez: 800 × 700 × 400, tablero de 18. */
export const lisa = (cambios: Partial<Modulo> = {}, ...zonas: (Partial<ZonaSencilla> | Zona)[]): Modulo => ({
  ...moduloNuevo('base'), ancho: 800, alto: 700, fondo: 400, apoyo: 'costados', zocalo: 0, techo: 'tapa', cubierta: 'ninguna', trasero: 'ninguno',
  zonas: (zonas.length ? zonas : [{}]).map((z) => ('niveles' in z ? z : zonaNueva(z))), ...cambios,
});
export const de = (m: Modulo, nombre: string) => armar(m).piezas.filter((p) => p.nombre === nombre);
export const medidas = (m: Modulo, nombre: string) => de(m, nombre).map((p) => [p.largo, p.ancho, p.espesor]);
export const errores = (m: Modulo) => armar(m).avisos.filter((a) => a.nivel === 'error').map((a) => a.texto);
export const avisos = (m: Modulo) => armar(m).avisos.filter((a) => a.nivel === 'aviso').map((a) => a.texto);
export const cuantos = (m: Modulo, accesorio: string) => armar(m).accesorios.find((a) => a.nombre === accesorio)?.cantidad ?? 0;
/** El proyecto de ejemplo como si fuera de un cliente: con precios que puso el taller. */
export const deCliente = (p: Proyecto): Proyecto => { const { ejemplo: _, ...q } = p, { muestra: _m, ...precios } = q.precios; return { ...q, precios: { ...precios, cantoCajaMetro: 901 }, cliente: { ...q.cliente, nombre: 'Ana' } }; };
/** Lo que en la vida real contesta una persona: quién pone los equipos, que los huecos van así y cómo se anclan. */
export const contestar = (p: Proyecto): Proyecto => {
  p.modulos = p.modulos.map((m) => equiposDe(m).reduce((q, e) => conSuministro(q, e.parte, 'cliente'), m));
  for (const m of p.modulos) if (pideAnclaje(m)) m.anclaje = { definido: true, muro: 'Concreto', solucion: 'Lo que dijo el instalador', observaciones: '', responsable: 'Ana, instaladora', pared: paredDe(m, p.ambiente).id };
  for (const m of p.modulos) if (pideHumeda(m)) m.humeda = { ...HUMEDA_VACIA, rh: 'no', base: 'no', recortes: 'no', protector: 'ninguno' };
  Object.assign(p.precios, { transporte: 0, instalacion: 0, margenDecidido: true, impuesto: { como: 'no', pct: 0 } });
  if (!p.propuesta.condiciones) p.propuesta = { ...p.propuesta, condiciones: 'Lo que acordamos.' };
  p.revisiones = discontinuidades(p).map((d) => ({ clave: d.clave, cuando: '2026-12-25T00:00:00.000Z', nota: '' }));
  return p;
};
/** Lo que alguien contesta en la ventana de aprobar. */
export const respuestas = (p: Pick<Proyecto, 'modulos'>) => Object.fromEntries(preguntasTaller(p).map((q) => [q.texto, q.pide ? 'Lo que dijo el taller' : '']));
