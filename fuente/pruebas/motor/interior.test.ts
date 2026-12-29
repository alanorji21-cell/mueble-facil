import { describe, expect, it } from 'vitest';
import {
  agregarEntrepanoEn, agregarNivel, agregarZona, alturasEntrepanos, armar, conNivel, motivoImposible, moverCierre, moverDivision, moverEntrepano, nivelNuevo, primerCruce, quitarEntrepano, quitarNivel, quitarZona,
  rangoCierre, rangoDivision, type Modulo,
} from '../../src/motor';
import { de, errores, lisa, medidas } from './ayuda';

const luces = (m: Modulo) => armar(m).zonas.map((z) => Math.round((z.x1 - z.x0) * 10) / 10);
const altos = (m: Modulo, i = 0) => armar(m).zonas[i].niveles.map((n) => Math.round((n.y1 - n.y0) * 10) / 10);

describe('espacios', () => {
  it('una división va a la medida exacta y solo cambia sus dos vecinos', () => {
    const m = moverDivision(lisa({ ancho: 1200 }, {}, {}, {}), 0, 318);
    // a mano: luz 1164 − 36 = 1128, tres de 376. La división 1 en 318: 300 y 376 + 76 = 452
    expect(luces(m)).toEqual([300, 452, 376]);
    expect(de(m, 'División vertical')[0].caja.x).toBe(318);
  });
  it('no deja un espacio de menos de 100', () => {
    const m = lisa({}, {}, {});
    expect(rangoDivision(m, 0)).toEqual([118, 664]);
    expect(luces(moverDivision(m, 0, 5000))).toEqual([646, 100]);
    expect(errores(moverDivision(m, 0, -9))).toEqual([]);
  });
  it('agregar parte en dos y quitar devuelve el sitio al vecino', () => {
    let m = moverDivision(lisa({}, { puertas: 1 }, { cajones: 2 }), 0, 418); // 400 y 346
    m = agregarZona(m, 0);
    expect(luces(m)).toEqual([191, 191, 346]);
    expect(luces(quitarZona(m, 1))).toEqual([400, 346]);
    expect(quitarZona(m, 0).zonas.map((z) => z.niveles[0].contenido)).toEqual(['abierto', 'cajones']);
    const angosto = lisa({ ancho: 240 });
    expect(agregarZona(angosto, 0)).toBe(angosto);
  });
});

describe('niveles', () => {
  const tres = lisa({ alto: 1800, fondo: 500 }, { ancho: null, hueco: false, niveles: [nivelNuevo({ alto: 400, contenido: 'cajones', cajones: 2 }), nivelNuevo({ entrepanos: 1 }), nivelNuevo({ alto: 500, contenido: 'puertas' })] });
  it('cajones, abierto y puertas en la misma columna', () => {
    // a mano: por dentro 1764; menos dos entrepaños fijos 1728; 400 + 500 → quedan 828
    expect(errores(tres)).toEqual([]);
    expect(altos(tres)).toEqual([400, 828, 500]);
    expect(de(tres, 'Entrepaño fijo').map((p) => p.caja.y)).toEqual([418, 1264]);
    // puertas: de 1264 + 9 + 2 = 1275 a 1798 → 523. Cajones: de 2 a 418 + 9 − 2 = 425 → (423 − 4) ÷ 2 = 209,5
    expect(medidas(tres, 'Puerta')[0]).toEqual([523, 396, 18]);
    expect(medidas(tres, 'Frente de cajón')[0]).toEqual([209.5, 796, 18]);
    expect(primerCruce(armar(tres).piezas)).toBeNull();
  });
  it('el entrepaño fijo va a la altura exacta', () => {
    const m = moverCierre(tres, 0, 0, 600);
    expect(altos(m)).toEqual([600, 628, 500]);
    expect(rangoCierre(tres, 0, 0)).toEqual([60, 1246 - 78]);
    expect(altos(moverCierre(tres, 0, 0, 99999))[1]).toBe(60);
  });
  it('agregar y quitar', () => {
    const m = agregarNivel(tres, 0, 1);
    expect(altos(m)).toEqual([400, 405, 405, 500]);
    expect(altos(quitarNivel(m, 0, 2))).toEqual([400, 828, 500]);
    expect(altos(quitarNivel(tres, 0, 0))[0]).toBe(1246);
  });
});

describe('entrepaños', () => {
  it('a la altura exacta, sin mover los demás', () => {
    let m = lisa({}, { entrepanos: 2 });
    const [a] = alturasEntrepanos(m, 0, 0);
    m = moverEntrepano(m, 0, 0, 1, 500);
    expect(alturasEntrepanos(m, 0, 0)).toEqual([a, 500]);
    expect(de(m, 'Entrepaño')[1].caja.y).toBe(518);
    m = agregarEntrepanoEn(m, 0, 0, 350);
    expect(alturasEntrepanos(m, 0, 0)).toEqual([a, 350, 500]);
    expect(alturasEntrepanos(quitarEntrepano(m, 0, 0, 0), 0, 0)).toEqual([350, 500]);
    // no pasa por encima del vecino
    expect(alturasEntrepanos(moverEntrepano(m, 0, 0, 1, 900), 0, 0)[1]).toBe(482);
  });
});

it('en un mueble con errores se puede quitar, pero no partir', () => {
  const m = lisa({ alto: 260 }, { cajones: 3 }, { cajones: 3 }), roto = { ...m, ancho: 60 };
  expect(agregarZona(roto, 0)).toBe(roto);
  expect(agregarNivel(roto, 0, 0)).toBe(roto);
  expect(quitarZona(roto, 1).zonas).toHaveLength(1);
});

it('un cambio imposible se explica antes de hacerlo', () => {
  const m = lisa({}, { cajones: 3 });
  expect(motivoImposible(m, conNivel(m, 0, 0, { cajones: 12 }))).toMatch(/12 cajones no caben/);
  expect(motivoImposible(m, conNivel(m, 0, 0, { cajones: 4 }))).toBeNull();
  // si ya estaba mal, se deja cambiar para poder arreglarlo
  expect(motivoImposible(conNivel(m, 0, 0, { cajones: 12 }), conNivel(m, 0, 0, { cajones: 11 }))).toBeNull();
});

it('mil diseños libres al azar: todo lo que se puede hacer se puede construir', () => {
  let s = 5; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; const n = (k: number) => Math.floor(azar() * k);
  for (let t = 0; t < 1000; t++) {
    let m = lisa({ ancho: 600 + n(2000), alto: 600 + n(1800), fondo: 560, trasero: 'ranurado', espesorTrasero: 6 });
    for (let k = 0; k < 8; k++) {
      const i = n(m.zonas.length), q = n(m.zonas[i].niveles.length);
      const antes = m;
      m = [
        () => agregarZona(m, i), () => agregarNivel(m, i, q), () => (i < m.zonas.length - 1 ? moverDivision(m, i, n(2600)) : m), () => (q < m.zonas[i].niveles.length - 1 ? moverCierre(m, i, q, n(2400)) : m),
        () => quitarZona(m, i), () => quitarNivel(m, i, q), () => conNivel(m, i, q, { contenido: 'puertas' }), () => conNivel(m, i, q, { contenido: 'cajones', cajones: 1 + n(3) }), () => agregarEntrepanoEn(m, i, q, n(800)),
      ][n(9)]();
      if (motivoImposible(antes, m)) { m = antes; continue; }
    }
    expect(errores(m)).toEqual([]);
    expect(primerCruce(armar(m).piezas)).toBeNull();
  }
});
