// Qué se frena, con qué palabras, y qué tumba una aprobación.
import { describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { a, aprobar, caso, comp, con, de, diagonal, errores, ida, poner, proyecto, recorte, trabajar } from './ayudas';

const { p, m } = proyecto({ ancho: 900, alto: 1200, fondo: 400 }), izq = de(m, 'costadoIzq').id, piso = de(m, 'piso').id;
const frena = (n: M.Modulo, dice: RegExp) => { const q = aprobar(poner(p, n)); expect(errores(n).join(' | ')).toMatch(dice); expect(M.planBloqueado(q).length).toBeGreaterThan(0); expect(M.faltasTaller(q).length).toBeGreaterThan(0); expect(M.estadoTaller(q)).not.toBe('aprobado'); expect(M.despieceCSV(q)).toMatch(/NO CORTAR/); };
describe('diagonales que no se pueden hacer', () => {
  const D = (c: Partial<M.Diagonal>, ...mas: M.Operacion[]) => trabajar(m, izq, diagonal(c), ...mas);
  it.each<[string, M.Modulo, RegExp]>([
    ['sin escribir', D({ a: null }), /«Costado izquierdo».*sin escribir/],
    ['negativa', D({ a: -10, b: 100 }), /por fuera de la pieza.*no pueden ser negativas/],
    ['fuera de la pieza', D({ a: 500, b: 100 }), /se sale de la pieza.*400 × 1200/],
    ['fuera, de borde a borde', D({ forma: 'a', a: 100, b: 1300 }), /se sale de la pieza.*1200/],
    ['puntos en la misma esquina', D({ a: 0, b: 0 }), /misma esquina/],
    ['los dos puntos en un borde', D({ a: 0, b: 300 }), /no se corta nada/],
    ['derecha, no diagonal', D({ forma: 'b', a: 90, b: 90 }), /sale derecho/],
    ['no deja casi nada', D({ forma: 'a', desde: { a: 'inicio', b: 'inicio' }, a: 1190, b: 1195 }), /tira de|partida/],
    ['deja una astilla', D({ forma: 'b', desde: { a: 'inicio', b: 'fin' }, a: 385, b: 395 }), /más angosta que el grueso/],
    ['encima de un recorte', D({ a: 200, b: 300 }, recorte({ desde: { a: 'fin', b: 'fin' }, a: 90, b: 0, ancho: 200, alto: 50 })), /se monta sobre el recorte/],
    ['se come un recorte', D({ a: 200, b: 300 }, recorte({ desde: { a: 'fin', b: 'fin' }, a: 5, b: 5, ancho: 30, alto: 30 })), /se lleva completo el recorte/],
    ['encima de otra diagonal', D({ a: 200, b: 300 }, diagonal({ forma: 'a', a: 200, b: 100 })), /sobre otra diagonal/],
    ['se lleva la unión con la tapa', D({ forma: 'a', a: 60, b: 90 }), /toda la unión con M1-04 «Tapa»/],
  ])('%s', (_, n, dice) => frena(n, dice));
  it('un arco sigue bloqueado y no se vuelve recto', () => { const n = trabajar(m, izq, M.noSoportadaNueva('arco', 'Radio de 90')); frena(n, /todavía no sabe hacer: Arco o curva.*No se cambió/); expect(ida(poner(p, n)).modulos).toEqual([n]); });
  it('en una puerta no se admite', () => { const [n, id] = con(m, 'puertas'); frena(trabajar(n, id, diagonal()), /no admite recortes/); });
});
describe('lo que toca otras piezas', () => {
  it('la diagonal que quita parte de una unión pide revisarla y pregunta por el canto', () => { const n = trabajar(m, izq, diagonal({ a: 200, b: 300 })), t = M.armar(n).confirmar.map((q) => q.texto).join(' | '); expect(errores(n)).toEqual([]); expect(t).toMatch(/M1-01 .*quita el \d+ % de la unión con M1-04 «Tapa»/); expect(t).toMatch(/diga si el borde nuevo lleva canto. Ese canto no está en la cuenta ni en el precio/); });
  it('si toca bisagras o rieles, lo nombra', () => { const [x] = con(m, 'puertas'); expect(M.armar(trabajar(x, izq, diagonal({ a: 100, b: 200 }))).confirmar.map((q) => q.texto).join()).toMatch(/bisagras/); const [y] = con(m, 'cajones'); expect(M.armar(trabajar(y, izq, diagonal({ a: 100, b: 300 }))).confirmar.map((q) => q.texto).join()).toMatch(/riel/); });
  it('sin contestar el canto no hay aprobación', () => { const q = aprobar(poner(p, trabajar(m, izq, diagonal({ a: 200, b: 300 })))); expect(M.estadoTaller(q)).toBe('aprobado'); expect(M.estadoTaller({ ...q, aprobado: { ...q.aprobado!, respuestas: {} } })).toBe('borrador'); });
});
describe('otras cosas que se frenan en el editor', () => {
  it.each<[string, () => M.Modulo, RegExp]>([
    ['fuera del mueble', () => con(m, 'entrepano', a(2500))[0], /se sale/],
    ['dos en el mismo sitio', () => { const [n] = con(m, 'entrepano', a(500)); return con(n, 'entrepano', a(505))[0]; }, /mismo sitio/],
    ['sin espacio para el tablero', () => ({ ...m, ancho: 30 }), /./],
  ])('%s', (_, f, dice) => { const n = f(); expect(errores(n).join()).toMatch(dice); expect(M.planBloqueado(poner(p, n)).length).toBeGreaterThan(0); });
});
describe('cualquier dato que importe tumba la aprobación', () => {
  const c = caso(), D = diagonal({ a: 200, b: 300 }), R = recorte({ ancho: 60, alto: 50 }), base = trabajar(c.m, de(c.m, 'costadoIzq').id, D, R), q = aprobar(poner(c.p, base)), n = q.modulos[0], cos = de(n, 'costadoIzq').id;
  const op = (id: string, x: object) => M.conOperaciones(n, cos, (l) => l.map((o) => (o.id === id ? ({ ...o, ...x } as M.Operacion) : o)));
  it('parte de aprobado', () => { expect(M.faltasTaller(q)).toEqual([]); expect(M.estadoTaller(q)).toBe('aprobado'); });
  it.each<[string, () => M.Modulo]>([
    ...(['ancho', 'alto', 'fondo'] as const).map((k): [string, () => M.Modulo] => [k, () => ({ ...n, [k]: n[k] + 1 })]), ['espesor', () => ({ ...n, espesor: 15 })], ['zócalo', () => ({ ...n, zocalo: 90 })], ['material', () => ({ ...n, material: Object.keys(M.MATERIALES ?? {}).find((k) => k !== n.material) ?? 'roble' })], ['sitio', () => ({ ...n, x: n.x + 10 })],
    ['posición de la división', () => M.cambiarComponente(n, c.division, a(580))], ['agregar un entrepaño', () => con(n, 'entrepano')[0]], ['quitar un entrepaño', () => M.quitarComponente(n, c.der, true)],
    ['recorte: ancho', () => op(R.id, { ancho: 61 })], ['recorte: esquina', () => op(R.id, { desde: { a: 'fin', b: 'inicio' } })], ['recorte: quitarlo', () => M.conOperaciones(n, cos, (l) => l.filter((o) => o.id !== R.id))],
    ['diagonal: punto 1', () => op(D.id, { a: 201 })], ['diagonal: punto 2', () => op(D.id, { b: 301 })], ['diagonal: esquina', () => op(D.id, { desde: { a: 'inicio', b: 'fin' } })], ['diagonal: qué se retira', () => op(D.id, { retira: 'lejos' })], ['diagonal: forma', () => op(D.id, { forma: 'a' })], ['diagonal: quitarla', () => M.conOperaciones(n, cos, (l) => l.filter((o) => o.id !== D.id))], ['canto', () => ({ ...n, holguras: { ...n.holguras, puerta: 9 } })],
  ])('%s', (_, f) => { expect(M.estadoTaller(poner(q, f()))).toBe('cambio'); });
  it('la lámina, la sierra y el canto del taller también', () => { for (const k of ['laminaLargo', 'sierra', 'cantoCaja'] as const) expect(M.estadoTaller({ ...q, ajustes: { ...q.ajustes, [k]: q.ajustes[k] + 0.5 } })).toBe('cambio'); });
  it('volver al valor de antes no deja rastro', () => { expect(comp(n, cos).operaciones).toHaveLength(2); expect(M.estadoTaller(poner(q, { ...n }))).toBe('aprobado'); });
});
