// Los nueve muebles de la biblioteca, resueltos A MANO con papel y calculadora
// siguiendo docs/REGLAS.md (la cuenta de cada uno está en docs/CASOS-A-MANO.md).
// Si una regla cambia a propósito, primero se rehace la cuenta y luego el código.
import { describe, expect, it } from 'vitest';
import { armar, moduloNuevo } from '../../src/motor';

type Fila = [cantidad: number, nombre: string, largo: number, ancho: number, espesor: number];
const CASOS: Record<string, { piezas: Fila[]; herrajes: Record<string, number> }> = {
  base: {
    piezas: [[2, 'Costado', 780, 560, 18], [1, 'Base', 764, 560, 18], [1, 'Zócalo', 800, 100, 18], [1, 'Trasero', 756, 776, 6], [2, 'Amarre superior', 764, 80, 18], [1, 'Entrepaño', 764, 516, 18], [2, 'Puerta', 776, 396, 18]],
    herrajes: { 'Bisagra recta': 4, Manija: 2, 'Pata niveladora': 4, 'Soporte de entrepaño': 4, 'Cubierta de piedra': 0.464 },
  },
  cajonera: {
    piezas: [[2, 'Costado', 780, 560, 18], [1, 'Base', 564, 560, 18], [1, 'Zócalo', 600, 100, 18], [1, 'Trasero', 756, 576, 6], [2, 'Amarre superior', 564, 80, 18],
      [2, 'Frente de cajón', 307.2, 596, 18], [1, 'Frente de cajón', 153.6, 596, 18], [4, 'Cajón: costado', 500, 257.2, 18], [2, 'Cajón: costado', 500, 103.6, 18],
      [2, 'Cajón: frente interior', 501, 257.2, 18], [1, 'Cajón: frente interior', 501, 103.6, 18], [2, 'Cajón: espaldar', 501, 257.2, 18], [1, 'Cajón: espaldar', 501, 103.6, 18], [3, 'Cajón: fondo', 513, 476, 6]],
    herrajes: { 'Riel para cajón de 500 mm': 3, Manija: 3, 'Pata niveladora': 4, 'Cubierta de piedra': 0.348 },
  },
  aereo: {
    piezas: [[2, 'Costado', 664, 320, 18], [1, 'Base', 800, 320, 18], [1, 'Tapa', 800, 320, 18], [1, 'Trasero', 676, 776, 6], [1, 'Refuerzo para colgar', 764, 80, 18], [1, 'Entrepaño', 764, 276, 18], [2, 'Puerta', 696, 396, 18]],
    herrajes: { 'Bisagra recta': 4, Manija: 2, 'Soporte de entrepaño': 4 },
  },
  torre: {
    piezas: [[2, 'Costado', 2200, 560, 18], [1, 'Base', 564, 560, 18], [1, 'Tapa', 564, 560, 18], [1, 'Zócalo', 564, 100, 18], [1, 'Trasero', 2076, 576, 6], [4, 'Entrepaño', 564, 516, 18], [2, 'Puerta', 2096, 296, 18]],
    herrajes: { 'Bisagra recta': 10, Manija: 2, 'Soporte de entrepaño': 16 },
  },
  closet: {
    piezas: [[2, 'Costado', 2400, 600, 18], [1, 'Base', 1564, 600, 18], [1, 'Tapa', 1564, 600, 18], [1, 'Zócalo', 1564, 80, 18], [1, 'Apoyo del zócalo', 532, 80, 18], [1, 'Trasero', 2296, 1576, 6], [1, 'División vertical', 2284, 576, 18],
      [1, 'Entrepaño fijo', 773, 576, 18], [2, 'Entrepaño', 773, 556, 18], [2, 'Puerta', 2316, 396, 18], [2, 'Puerta', 1689, 396, 18], [3, 'Frente de cajón', 205, 796, 18],
      [6, 'Cajón: costado', 500, 155, 18], [3, 'Cajón: frente interior', 710, 155, 18], [3, 'Cajón: espaldar', 710, 155, 18], [3, 'Cajón: fondo', 722, 476, 6]],
    herrajes: { 'Bisagra recta': 9, 'Bisagra semiacodada': 9, Manija: 7, 'Riel para cajón de 500 mm': 3, 'Soporte de entrepaño': 8, 'Tubo para colgar de 763 mm': 2, 'Soporte de tubo': 4 },
  },
  librero: {
    piezas: [[2, 'Costado', 2000, 300, 18], [1, 'Base', 864, 300, 18], [1, 'Tapa', 864, 300, 18], [1, 'Zócalo', 864, 80, 18], [1, 'Trasero', 1896, 876, 6], [5, 'Entrepaño', 864, 276, 18]],
    herrajes: { 'Soporte de entrepaño': 20 },
  },
  escritorio: {
    piezas: [[2, 'Costado', 732, 600, 18], [1, 'Tapa', 1400, 600, 18], [1, 'División vertical', 732, 600, 18], [1, 'Faldón trasero', 946, 300, 18], [1, 'Base', 400, 600, 18], [1, 'Zócalo', 400, 60, 18], [1, 'Trasero', 666, 412, 6],
      [3, 'Frente de cajón', 226, 432, 18], [6, 'Cajón: costado', 500, 176, 18], [3, 'Cajón: frente interior', 337, 176, 18], [3, 'Cajón: espaldar', 337, 176, 18], [3, 'Cajón: fondo', 349, 476, 6]],
    herrajes: { Manija: 3, 'Riel para cajón de 500 mm': 3 },
  },
  tv: {
    piezas: [[2, 'Costado', 404, 400, 18], [1, 'Base', 1800, 400, 18], [1, 'Tapa', 1800, 400, 18], [1, 'Zócalo', 1800, 60, 18], [1, 'Trasero', 416, 1776, 6], [2, 'División vertical', 404, 376, 18], [2, 'Entrepaño', 576, 356, 18],
      [2, 'Frente de cajón', 216, 599, 18], [4, 'Cajón: costado', 300, 166, 18], [2, 'Cajón: frente interior', 513, 166, 18], [2, 'Cajón: espaldar', 513, 166, 18], [2, 'Cajón: fondo', 525, 276, 6], [2, 'Puerta', 436, 297.5, 18]],
    herrajes: { 'Bisagra recta': 2, 'Bisagra semiacodada': 2, Manija: 4, 'Pata niveladora': 6, 'Riel para cajón de 300 mm': 2, 'Soporte de entrepaño': 8 },
  },
  bano: {
    piezas: [[2, 'Costado', 530, 460, 18], [1, 'Base', 764, 460, 18], [2, 'Amarre superior', 764, 80, 18], [2, 'Refuerzo trasero', 764, 80, 18], [2, 'Puerta', 526, 396, 18]],
    herrajes: { 'Bisagra recta': 4, Manija: 2, 'Cubierta de piedra': 0.384 },
  },
};

describe('muebles de la biblioteca contra la cuenta hecha a mano', () => {
  it.each(Object.keys(CASOS))('%s', (clave) => {
    const a = armar(moduloNuevo(clave));
    const mios = new Map<string, number>();
    for (const p of a.piezas) if (!p.fueraDeCorte) { const k = [p.nombre, p.largo, p.ancho, p.espesor].join('|'); mios.set(k, (mios.get(k) ?? 0) + 1); }
    expect([...mios].map(([k, n]) => `${n} × ${k}`).sort()).toEqual(CASOS[clave].piezas.map(([n, ...r]) => `${n} × ${r.join('|')}`).sort());
    expect(Object.fromEntries(a.accesorios.map((x) => [x.nombre, Math.round(x.cantidad * 1000) / 1000]))).toEqual(CASOS[clave].herrajes);
    expect(a.avisos).toEqual([]);
  });
});
