// El cuarto: x de izquierda a derecha, z desde la pared del fondo hacia quien
// entra. El giro dice contra qué pared va la espalda del mueble.

import { seCruzan } from '../geometria/cajas';
import { tieneFrentes } from './armado';
import { cajaEnPared, cajaEntrante, paredes, type Pared } from '../geometria/planta';
import type { Abertura, Ambiente, Aviso, Caja3D, Giro, Modulo, Obstaculo, Proyecto, Punto } from './tipos';
import { mm } from './util';

export { paredes, contorno, cajaEnPared, puntoEnPared, vistaDesde, type Pared, type Esquina } from '../geometria/planta';

export const ambienteNuevo = (a: Pick<Ambiente, 'ancho' | 'fondo' | 'alto'> & Partial<Ambiente>): Ambiente => ({ entrante: null, aberturas: [], obstaculos: [], puntos: [], ...a });

/** Fondo real, con puertas y vuelo de la cubierta. */
export function fondoTotal(m: Modulo): number {
  return m.fondo + Math.max(tieneFrentes(m) ? m.espesorFrente : 0, m.cubierta === 'ninguna' ? 0 : m.vueloCubierta);
}

export function huella(m: Modulo): { dx: number; dz: number } {
  const f = fondoTotal(m);
  return m.giro === 0 || m.giro === 180 ? { dx: m.ancho, dz: f } : { dx: f, dz: m.ancho };
}

export function cajaMundo(m: Modulo): Caja3D {
  return { x: m.x, y: m.y, z: m.z, ...huella(m), dy: m.alto };
}

/** Lleva una caja del mueble a su sitio en el cuarto. */
export function aMundo(m: Modulo, c: Caja3D): Caja3D {
  const f = fondoTotal(m);
  const y = m.y + c.y, dy = c.dy;
  switch (m.giro) {
    case 0: return { x: m.x + c.x, z: m.z + c.z, dx: c.dx, dz: c.dz, y, dy };
    case 180: return { x: m.x + m.ancho - c.x - c.dx, z: m.z + f - c.z - c.dz, dx: c.dx, dz: c.dz, y, dy };
    case 90: return { x: m.x + c.z, z: m.z + m.ancho - c.x - c.dx, dx: c.dz, dz: c.dx, y, dy };
    default: return { x: m.x + f - c.z - c.dz, z: m.z + c.x, dx: c.dz, dz: c.dx, y, dy };
  }
}

/** Distancia de la espalda del mueble a una pared de su mismo giro. */
export const lejosDe = (m: Modulo, w: Pared): number => {
  const h = huella(m);
  return m.giro === 0 ? m.z - w.z : m.giro === 90 ? m.x - w.x : m.giro === 270 ? w.x - m.x - h.dx : w.z - m.z - h.dz;
};
const aLoLargo = (m: Modulo, w: Pared): number => {
  const h = huella(m);
  return m.giro === 0 ? m.x - w.x : m.giro === 90 ? w.z - m.z - h.dz : m.giro === 270 ? m.z - w.z : w.x - m.x - h.dx;
};

/** Contra qué pared está: la de su giro que tiene más cerca a la espalda. */
export function paredDe(m: Modulo, a: Ambiente): Pared {
  const costo = (w: Pared) => {
    const u = aLoLargo(m, w), sobre = Math.min(u + m.ancho, w.largo) - Math.max(u, 0);
    return Math.abs(lejosDe(m, w)) + (sobre > 0 ? 0 : 1e5 - sobre);
  };
  return paredes(a).filter((w) => w.giro === m.giro).reduce((x, y) => (costo(y) < costo(x) ? y : x));
}

/** Posición a lo ancho de su pared, mirándola de frente. */
export const enPared = (m: Modulo, a: Ambiente): number => aLoLargo(m, paredDe(m, a));

function sobrePared(m: Modulo, w: Pared, u: number): { x: number; z: number } {
  const h = huella(m);
  switch (m.giro) {
    case 0: return { x: w.x + u, z: m.z };
    case 90: return { x: m.x, z: w.z - u - h.dz };
    case 270: return { x: m.x, z: w.z + u };
    default: return { x: w.x - u - h.dx, z: m.z };
  }
}
function contraPared(m: Modulo, w: Pared): { x: number; z: number } {
  const h = huella(m);
  switch (m.giro) {
    case 0: return { x: m.x, z: w.z };
    case 90: return { x: w.x, z: m.z };
    case 270: return { x: w.x - h.dx, z: m.z };
    default: return { x: m.x, z: w.z - h.dz };
  }
}
/** Lo contrario de enPared: mueve el mueble a lo largo de su pared. */
export const moverEnPared = (m: Modulo, a: Ambiente, u: number) => sobrePared(m, paredDe(m, a), u);
export const anchoPared = (m: Modulo, a: Ambiente) => paredDe(m, a).largo;
/** Pega la espalda del mueble a su pared. */
export const pegarAPared = (m: Modulo, a: Ambiente) => contraPared(m, paredDe(m, a));

/** Lo pasa a otra pared, a la misma distancia de la esquina si cabe. */
export function pasarAPared(m: Modulo, id: string, a: Ambiente): Pick<Modulo, 'x' | 'z' | 'giro'> {
  const w = paredes(a).find((q) => q.id === id)!;
  const u = Math.max(0, Math.min(enPared(m, a), w.largo - m.ancho));
  const n = { ...m, giro: w.giro };
  Object.assign(n, sobrePared(n, w, u));
  return { giro: w.giro, ...contraPared(n, w) };
}

// ---------- lo que hay en el cuarto además de muebles ----------

/** Lo que hay que dejar libre frente a una puerta. */
export const PASO_PUERTA = 600;
export const NOMBRE_OBSTACULO = { columna: 'Columna', viga: 'Viga', otro: 'Obstáculo' } as const;
export const NOMBRE_PUNTO = { electricidad: 'Toma eléctrica', agua: 'Punto de agua', desague: 'Desagüe', gas: 'Punto de gas' } as const;
const muro = (a: Ambiente, id: string) => paredes(a).find((w) => w.id === id) ?? null;
export const cajaObstaculo = (o: Obstaculo): Caja3D => ({ x: o.x, y: o.y, z: o.z, dx: o.ancho, dy: o.alto, dz: o.fondo });

/** Frente a la abertura: el barrido de la puerta, o lo que se necesita para pasar. */
export function libreDe(o: Abertura, a: Ambiente): Caja3D | null {
  const w = muro(a, o.pared);
  if (!w) return null;
  const prof = o.tipo === 'ventana' ? 150 : o.apertura === 'adentro' ? Math.max(o.ancho, PASO_PUERTA) : PASO_PUERTA;
  return cajaEnPared(w, o.desde, o.ancho, o.alfeizar, o.alto, prof);
}
export function cajaPunto(q: Punto, a: Ambiente): Caja3D | null {
  const w = muro(a, q.pared);
  return w && cajaEnPared(w, q.desde - 5, 10, q.altura - 5, 10, 10);
}

/** Macizos: nada puede ocupar su sitio. */
export function macizos(a: Ambiente): { nombre: string; caja: Caja3D }[] {
  const e = cajaEntrante(a, a.alto);
  return [...(e ? [{ nombre: 'el entrante del cuarto', caja: e }] : []), ...a.obstaculos.map((o) => ({ nombre: `«${o.nombre}»`, caja: cajaObstaculo(o) }))];
}

/** Lo que está mal en el cuarto mismo, antes de poner muebles. */
export function revisarCuarto(a: Ambiente): Aviso[] {
  const out: Aviso[] = [];
  const error = (texto: string) => out.push({ nivel: 'error', texto });
  const e = a.entrante;
  if (e && (e.ancho > a.ancho - 300 || e.fondo > a.fondo - 300)) error('El entrante se come el cuarto: deje al menos 300 mm libres en cada sentido.');
  const nombre = (o: Abertura) => (o.tipo === 'puerta' ? 'La puerta' : 'La ventana');
  a.aberturas.forEach((o, i) => {
    const w = muro(a, o.pared);
    if (!w) { error(`${nombre(o)} está en una pared que ya no existe. Elija otra pared.`); return; }
    if (o.desde < -0.5 || o.desde + o.ancho > w.largo + 0.5) error(`${nombre(o)} no cabe en «${w.nombre}»: la pared mide ${mm(w.largo)} mm y la abertura llega hasta ${mm(o.desde + o.ancho)}.`);
    if (o.alfeizar + o.alto > a.alto + 0.5) error(`${nombre(o)} de «${w.nombre}» queda más alta que el cuarto.`);
    for (const q of a.aberturas.slice(i + 1)) {
      if (q.pared === o.pared && Math.min(o.desde + o.ancho, q.desde + q.ancho) - Math.max(o.desde, q.desde) > 0.5 && Math.min(o.alfeizar + o.alto, q.alfeizar + q.alto) - Math.max(o.alfeizar, q.alfeizar) > 0.5) error(`Dos aberturas de «${w.nombre}» se montan.`);
    }
  });
  for (const o of a.obstaculos) {
    if (o.x < -0.5 || o.z < -0.5 || o.y < -0.5 || o.x + o.ancho > a.ancho + 0.5 || o.z + o.fondo > a.fondo + 0.5 || o.y + o.alto > a.alto + 0.5) error(`«${o.nombre}» se sale del cuarto.`);
  }
  for (const q of a.puntos) {
    const w = muro(a, q.pared);
    if (!w || q.desde > w.largo || q.altura > a.alto) error(`${NOMBRE_PUNTO[q.tipo]}: queda fuera de la pared. Corrija su sitio.`);
  }
  return out;
}

export interface AvisoAmbiente extends Aviso { modulos: string[] }

export function revisarAmbiente(p: Pick<Proyecto, 'ambiente' | 'modulos'>): AvisoAmbiente[] {
  const { ambiente: a, modulos } = p;
  const out: AvisoAmbiente[] = [];
  const cajas = modulos.map(cajaMundo), duros = macizos(a);
  modulos.forEach((m, i) => {
    const c = cajas[i];
    const fuera = [
      [-c.x, 'por la pared izquierda'], [c.x + c.dx - a.ancho, 'por la pared derecha'],
      [-c.z, 'por la pared del fondo'], [c.z + c.dz - a.fondo, 'por la pared de la entrada'],
      [c.y + c.dy - a.alto, 'por el techo'], [-c.y, 'por debajo del piso'],
    ] as [number, string][];
    const mal = fuera.filter(([d]) => d > 0.5);
    if (mal.length) out.push({ nivel: 'error', modulos: [m.id], texto: `«${m.nombre}» se sale del ambiente ${mal.map(([d, t]) => `${mm(d)} mm ${t}`).join(' y ')}.` });
    const uno = (nivel: Aviso['nivel'], texto: string) => out.push({ nivel, modulos: [m.id], texto });
    for (const o of duros) if (seCruzan(c, o.caja, 1)) uno('error', `«${m.nombre}» se cruza con ${o.nombre}.`);
    for (const o of a.aberturas) {
      const libre = libreDe(o, a), w = muro(a, o.pared);
      if (!libre || !w || !seCruzan(c, libre, 1)) continue;
      if (o.tipo === 'ventana') uno('aviso', `«${m.nombre}» tapa parte de la ventana de «${w.nombre}».`);
      else if (seCruzan(c, cajaEnPared(w, o.desde, o.ancho, o.alfeizar, o.alto, 100), 1)) uno('error', `«${m.nombre}» tapa la puerta de «${w.nombre}».`);
      else uno('aviso', o.apertura === 'adentro' ? `«${m.nombre}» no deja abrir del todo la puerta de «${w.nombre}».` : `«${m.nombre}» estorba el paso de la puerta de «${w.nombre}»: deje ${PASO_PUERTA} mm libres.`);
    }
    for (const q of a.puntos) {
      const k = cajaPunto(q, a);
      if (k && seCruzan(c, k, 1)) uno('aviso', `${NOMBRE_PUNTO[q.tipo]} detrás de «${m.nombre}», a ${mm(q.altura)} mm del piso. ${q.tipo === 'electricidad' ? 'Deje cómo llegar a ella.' : q.tipo === 'gas' ? 'Deje cómo llegar a la llave de paso y pida a un técnico certificado la conexión y la ventilación.' : m.trasero === 'ninguno' ? 'Verifique que no choque con cajones ni entrepaños.' : 'Hay que abrirle paso en el trasero.'}`);
    }
    for (let j = i + 1; j < modulos.length; j++) {
      if (seCruzan(c, cajas[j], 1)) out.push({ nivel: 'error', modulos: [m.id, modulos[j].id], texto: `«${m.nombre}» y «${modulos[j].nombre}» se montan uno sobre otro.` });
    }
  });
  return out;
}

const IMAN = 70;
const cerca = (a0: number, a1: number, b0: number, b1: number) => Math.max(a0, b0) - Math.min(a1, b1) < 700;

function atraer(v: number, puntos: number[], iman: number): number {
  let mejor = Math.round(v / 10) * 10, dist = iman;
  for (const q of puntos) if (Math.abs(q - v) < dist) { dist = Math.abs(q - v); mejor = q; }
  return mejor;
}
const encajar = (v: number, max: number) => Math.min(Math.max(0, v), Math.max(0, max));

/** Imán: acerca el mueble a paredes y a los bordes de sus vecinos. */
export function ajustarPosicion(m: Modulo, quiere: { x: number; z: number }, otros: Modulo[], a: Ambiente, iman = IMAN): { x: number; z: number } {
  const h = huella(m);
  const cajas = [...otros.filter((o) => o.id !== m.id).map(cajaMundo), ...macizos(a).map((q) => q.caja).filter((c) => m.y + m.alto > c.y && m.y < c.y + c.dy)];
  const px = [0, a.ancho - h.dx], pz = [0, a.fondo - h.dz];
  for (const c of cajas) {
    if (cerca(c.z, c.z + c.dz, quiere.z, quiere.z + h.dz)) px.push(c.x + c.dx, c.x - h.dx, c.x, c.x + c.dx - h.dx);
    if (cerca(c.x, c.x + c.dx, quiere.x, quiere.x + h.dx)) pz.push(c.z + c.dz, c.z - h.dz, c.z, c.z + c.dz - h.dz);
  }
  return { x: encajar(atraer(quiere.x, px, iman), a.ancho - h.dx), z: encajar(atraer(quiere.z, pz, iman), a.fondo - h.dz) };
}

/** Lo mismo, visto de frente: a lo largo de la pared y hacia arriba. */
export function ajustarEnPared(m: Modulo, quiere: { u: number; y: number }, otros: Modulo[], a: Ambiente, iman = IMAN): { u: number; y: number } {
  const w = paredDe(m, a), W = w.largo;
  const vecinos = otros.filter((o) => o.id !== m.id && o.giro === m.giro && paredDe(o, a).id === w.id);
  const pu = [0, W - m.ancho], py = [0, a.alto - m.alto];
  for (const o of vecinos) {
    const u = enPared(o, a);
    pu.push(u + o.ancho, u - m.ancho, u, u + o.ancho - m.ancho);
    py.push(o.y, o.y + o.alto, o.y + o.alto - m.alto);
  }
  return { u: encajar(atraer(quiere.u, pu, iman), W - m.ancho), y: encajar(atraer(quiere.y, py, iman), a.alto - m.alto) };
}

/** Busca el primer sitio libre, pared por pared: no tapa puertas, ventanas ni obstáculos. */
export function buscarSitio(m: Modulo, otros: Modulo[], a: Ambiente): Pick<Modulo, 'x' | 'z' | 'giro'> {
  const ocupado = [...otros.map(cajaMundo), ...macizos(a).map((q) => q.caja), ...a.aberturas.flatMap((o) => libreDe(o, a) ?? [])];
  for (const w of paredes(a)) {
    const q = { ...m, giro: w.giro };
    const h = huella(q), horizontal = w.giro === 0 || w.giro === 180;
    const partida = contraPared({ ...q, x: 0, z: 0 }, w);
    const largo = horizontal ? h.dx : h.dz;
    // extremos de la pared en el cuarto
    const ini = horizontal ? (w.giro === 0 ? w.x : w.x - w.largo) : w.giro === 270 ? w.z : w.z - w.largo;
    const inicios = [ini, ...ocupado.map((c) => (horizontal ? c.x + c.dx : c.z + c.dz))].sort((x, y) => x - y);
    for (const s of inicios) {
      const pos = { ...partida, [horizontal ? 'x' : 'z']: s };
      const caja: Caja3D = { x: pos.x, y: m.y, z: pos.z, dx: h.dx, dy: m.alto, dz: h.dz };
      const cabe = s > ini - 0.5 && s + largo <= ini + w.largo + 0.5 && caja.x > -0.5 && caja.z > -0.5 && caja.x + caja.dx <= a.ancho + 0.5 && caja.z + caja.dz <= a.fondo + 0.5;
      if (cabe && !ocupado.some((c) => seCruzan(caja, c, 1))) return { x: pos.x, z: pos.z, giro: w.giro };
    }
  }
  const h = huella(m);
  return { x: Math.max(0, (a.ancho - h.dx) / 2), z: Math.max(0, (a.fondo - h.dz) / 2), giro: m.giro };
}

/** Gira un cuarto de vuelta sobre su centro. */
export function girar(m: Modulo, a: Ambiente): Pick<Modulo, 'x' | 'z' | 'giro'> {
  const antes = huella(m);
  const giro = ((m.giro + 90) % 360) as Giro;
  const h = huella({ ...m, giro });
  return {
    giro,
    x: encajar(Math.round(m.x + (antes.dx - h.dx) / 2), a.ancho - h.dx),
    z: encajar(Math.round(m.z + (antes.dz - h.dz) / 2), a.fondo - h.dz),
  };
}
