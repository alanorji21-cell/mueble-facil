// Unitarias: polígonos cortados por una recta, y la diagonal puesta en una pieza.
import { describe, expect, it } from 'vitest';
import { anchoMinimo, comparten, cortarContornos, cortarConvexo, cuello, puntas, rectangulo } from '../../src/geometria/diagonales';
import { areaCon, contornos, type Punto2 } from '../../src/geometria/recortes';
import * as M from '../../src/motor';
import { de, diagonal, pieza, proyecto, recorte, trabajar } from './ayudas';

const suma = (l: Punto2[][]) => l.reduce((s, q) => s + areaCon(q), 0), P = (x: number, y: number): Punto2 => [x, y];
describe('polígonos', () => {
  it('una esquina cortada deja cinco puntos y el área exacta', () => {
    const l = cortarContornos([rectangulo(0, 0, 400, 1200)], P(400, 900), P(200, 1200));
    expect(l).toHaveLength(1); expect(l[0]).toHaveLength(5); expect(suma(l)).toBeCloseTo(400 * 1200 - (200 * 300) / 2, 3);
  });
  it('los dos lados de la recta suman la pieza entera, con entrantes y ventanas', () => {
    const c = contornos(500, 400, [{ x: 0, y: 0, w: 80, h: 60 }, { x: 200, y: 150, w: 90, h: 70 }]);
    for (const [p, q] of [[P(0, 200), P(500, 180)], [P(250, 0), P(230, 400)], [P(0, 60), P(500, 390)], [P(80, 0), P(300, 400)], [P(0, 0), P(500, 400)]] as const) expect(suma(cortarContornos(c, p, q)) + suma(cortarContornos(c, q, p))).toBeCloseTo(suma(c), 2);
  });
  it('si la recta pasa por una esquina o por un borde no se rompe', () => {
    const r = [rectangulo(0, 0, 100, 100)];
    expect(suma(cortarContornos(r, P(0, 0), P(100, 100)))).toBeCloseTo(5000); expect(suma(cortarContornos(r, P(0, 0), P(100, 0)))).toBeCloseTo(10000); expect(cortarContornos(r, P(100, 0), P(0, 0))).toEqual([]);
  });
  it('una recta que atraviesa una U la parte', () => { expect(cortarContornos(contornos(300, 200, [{ x: 100, y: 80, w: 100, h: 120 }]), P(300, 100), P(0, 110))).toHaveLength(2 - 1); expect(cortarContornos(contornos(300, 200, [{ x: 100, y: 80, w: 100, h: 120 }]), P(0, 110), P(300, 100))).toHaveLength(2); });
  it('cuánto comparten dos polígonos', () => { expect(comparten(rectangulo(0, 0, 10, 10), rectangulo(5, 5, 10, 10))).toBeCloseTo(25); expect(comparten(rectangulo(0, 0, 10, 10), rectangulo(10, 0, 5, 5))).toBe(0); expect(cortarConvexo(rectangulo(0, 0, 10, 10), P(5, 10), P(5, 0))).toHaveLength(4); });
  it('ancho mínimo, cuello y punta', () => {
    expect(anchoMinimo(rectangulo(0, 0, 300, 12))).toBeCloseTo(12);
    // una ventana a pocos milímetros de la diagonal deja un cuello; una punta sola, no
    const v = contornos(400, 400, [{ x: 150, y: 150, w: 100, h: 100 }]), p = P(400, 110), q = P(110, 400);
    expect(cuello(cortarContornos(v, p, q), [[p, q]], 18)).toBeCloseTo((510 - 500) / Math.SQRT2, 1);
    const t = cortarContornos([rectangulo(0, 0, 400, 400)], P(400, 100), P(0, 0)); expect(cuello(t, [[P(400, 100), P(0, 0)]], 18)).toBeNull(); expect(Math.min(...puntas([[P(0, 0), P(400, 0), P(400, 100)]], [[P(400, 100), P(0, 0)]]))).toBeCloseTo((Math.atan(0.25) * 180) / Math.PI, 3);
  });
});

describe('la diagonal en la pieza', () => {
  const { p: base, m } = proyecto({ ancho: 900, alto: 1200, fondo: 400 }), izq = de(m, 'costadoIzq').id, piso = de(m, 'piso').id;
  const una = (id: string, c: Partial<M.Diagonal>) => { const n = trabajar(m, id, diagonal(c)), p = pieza(n, id), d = M.diagonalesDe(p)[0]; return { n, p, d, area: M.areaTerminada(p) }; };
  it('en las cuatro esquinas quita justo ese triángulo', () => {
    for (const x of ['inicio', 'fin'] as const) for (const y of ['inicio', 'fin'] as const) {
      const { d, area } = una(izq, { desde: { a: x, b: y }, a: 200, b: 300 });
      expect(area).toBeCloseTo(400 * 1200 - 30000, 2); expect(d.largo).toBeCloseTo(Math.hypot(200, 300), 4);
      const cx = x === 'inicio' ? 0 : 400, cy = y === 'inicio' ? 0 : 1200; expect(d.quitado).toHaveLength(3); expect(d.quitado.some(([u, v]) => u === cx && v === cy)).toBe(true);
    }
  });
  it('de borde a borde, en los dos sentidos y desde los cuatro bordes', () => {
    for (const e of ['inicio', 'fin'] as const) {
      expect(una(izq, { forma: 'a', desde: { a: 'inicio', b: e }, a: 100, b: 250 }).area).toBeCloseTo(400 * (1200 - 175), 2);
      expect(una(izq, { forma: 'b', desde: { a: e, b: 'inicio' }, a: 60, b: 120 }).area).toBeCloseTo(1200 * (400 - 90), 2);
      expect(una(piso, { forma: 'a', desde: { a: 'inicio', b: e }, a: 40, b: 90 }).area).toBeCloseTo(864 * (400 - 65), 2);
    }
  });
  it('conservar el otro lado da el resto exacto', () => {
    for (const c of [{ a: 390, b: 1100 }, { forma: 'a' as const, a: 500, b: 700 }, { forma: 'b' as const, a: 200, b: 260 }]) expect(una(izq, { ...c, retira: 'cerca' }).area + una(izq, { ...c, retira: 'lejos' }).area).toBeCloseTo(400 * 1200, 2);
  });
  it('la frase dice puntos, qué se retira, qué se conserva y el largo', () => { expect(una(izq, { a: 200, b: 300 }).d.texto).toBe('Corte en diagonal de 200 en fondo × 300 en alto en la esquina «arriba, adelante»: va del borde de arriba, a 200 del borde de adelante, al borde de adelante, a 300 del borde de arriba. Se retira la esquina y se conserva el resto. El corte mide 360,6'); });
  it('con un recorte al lado, las dos áreas se restan', () => { const n = trabajar(m, izq, diagonal({ a: 200, b: 300 }), recorte({ ancho: 90, alto: 70 })); expect(M.areaTerminada(pieza(n, izq))).toBeCloseTo(480000 - 30000 - 6300, 2); });
  it('en la pieza acostada y en el rectángulo de sierra es el mismo pedazo', () => {
    const { n, p, d } = una(izq, { a: 200, b: 300 }), q = M.piezasDelProyecto({ ...base, modulos: [n] }).find((x) => x.pieza.id === p.id)!;
    expect(Math.abs(areaCon(M.quitadoEnPieza(p, d)))).toBeCloseTo(30000, 3);
    for (const g of [false, true]) { const [{ puntos }] = M.quitadoEnCorte(q, g), [W, H] = g ? [q.corteAncho, q.corteLargo] : [q.corteLargo, q.corteAncho]; for (const [x, y] of puntos) { expect(x).toBeGreaterThanOrEqual(-0.01); expect(x).toBeLessThanOrEqual(W + 0.01); expect(y).toBeGreaterThanOrEqual(-0.01); expect(y).toBeLessThanOrEqual(H + 0.01); } }
  });
});
