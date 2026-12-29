import { readFileSync } from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DATOS } from '../rutas.mjs';
import { sinSello } from '../navegador/sello';
import { con, D, de, enProyecto, errores, M, mueble, pieza, R, trabajar } from './taller';

const pos = (valor: number) => ({ pos: { desde: 'inicio' as const, valor } });
function caso() {
  const { p, m: m0 } = mueble({ ancho: 1200, alto: 1800, fondo: 450 }); let m = m0, d, i, e; [m, d] = con(m, 'division', pos(573)); [m, i] = con(m, 'entrepano', { ...pos(500), lados: { de: de(m, 'costadoIzq').id, a: d } }); [m, e] = con(m, 'entrepano', { ...pos(900), lados: { de: d, a: de(m, 'costadoDer').id } });
  return { p, m: trabajar(m, i, R({ desde: { a: 'fin', b: 'inicio' }, a: 200 })), izq: i, der: e };
}
describe('el mueble de 1200 × 1800 × 450', () => {
  const { p, m, izq, der } = caso(), g = { ...m, ancho: 1350 }, largo = (x: M.Modulo, id: string) => pieza(x, id).largo;
  it('a 1350: base y tapa de 1314, trasero de 1326, entrepaños de 573 y 723', () => {
    expect(errores(g)).toEqual([]); expect([largo(m, de(m, 'piso').id), largo(m, izq), largo(m, der)]).toEqual([1164, 573, 573]); expect([largo(g, de(g, 'piso').id), largo(g, de(g, 'techo').id)]).toEqual([1314, 1314]); const t = pieza(g, de(g, 'trasero').id); expect([t.largo, t.ancho]).toEqual([1696, 1326]); expect([largo(g, izq), largo(g, der)]).toEqual([573, 723]);
    expect(M.armar(g).piezas.map((q) => q.id), 'los códigos no cambian').toEqual(M.armar(m).piezas.map((q) => q.id));
  });
  it('el recorte sigue de 120 × 80 y en su sitio', () => { for (const x of [m, g]) expect(M.rectosDe(pieza(x, izq))[0]).toMatchObject({ ancho: 120, alto: 80, a: 200, b: 0 }); });
  it('materiales y costos se recalculan, y al volver son los de antes', () => {
    const precio = (x: M.Modulo) => { const q = enProyecto(p, x), c = M.cotizar({ ...q, precios: { ...q.precios, laminas: Object.fromEntries(M.calcularDespiece(q).materiales.map((r) => [r.clave, 200_000])) } }); return c.total; }, metros = (x: M.Modulo) => M.calcularDespiece(enProyecto(p, x)).materiales.map((r) => r.area);
    const suma = (x: M.Modulo, e: number) => M.piezasDelProyecto(enProyecto(p, x)).filter((q) => q.pieza.espesor === e).reduce((s, q) => s + (q.pieza.largo * q.pieza.ancho) / 1e6, 0); for (const x of [m, g]) expect(metros(x).map((v) => v.toFixed(4)).sort()).toEqual([suma(x, 6).toFixed(4), suma(x, 18).toFixed(4)].sort());
    metros(g).forEach((v, k) => expect(v).toBeGreaterThan(metros(m)[k])); expect(precio(g)).toBeGreaterThan(precio(m)); expect(precio({ ...g, ancho: 1200 })).toBe(precio(m));
  });
  it('guardar y leer el archivo no cambia nada', () => { const q = enProyecto(p, trabajar(g, de(g, 'costadoIzq').id, D(), R())), v = M.leerTextoProyecto(JSON.stringify(q)); expect(v.modulos).toEqual(q.modulos); expect(M.despieceCSV(v)).toBe(M.despieceCSV(q)); });
});
describe('proyectos de versiones anteriores', () => {
  const leer = (f: string) => readFileSync(path.join(DATOS, f), 'utf8');
  for (const n of ['personalizado-5.3.0', 'personalizado-con-frentes-5.3.0', 'biblioteca-5.2.6']) it(`${n}: el CSV es el que daba su versión`, () => { const limpio = (t: string) => sinSello(t).replace(/^\uFEFF/, '').split(/\r?\n/); expect(limpio(M.despieceCSV(M.leerTextoProyecto(leer(`proyectos/${n}.json`))))).toEqual(limpio(leer(`esperados/${n}.csv`))); });
  it('la cajonera de 560 a 610: piezas de 609,6 y rieles de 500', () => {
    const m = M.leerTextoProyecto(leer('proyectos/biblioteca-5.2.6.json')), k = m.modulos.find((x) => x.codigo === 'M7')!; expect(k.fondo).toBe(560); const n = { ...k, fondo: 610 }, cortes = M.piezasDeModulo(n, m.ajustes).filter((q) => /^Costado/.test(q.pieza.nombre)); expect(cortes).toHaveLength(2); for (const q of cortes) expect([q.corteAncho, q.corteLargo]).toContain(609.6);
    const rieles = M.armar(n).accesorios.filter((h) => /^Riel/.test(h.nombre)); expect(rieles.length).toBeGreaterThan(0); for (const r of rieles) expect(r.nombre).toMatch(/500 mm/);
  });
});
describe('la aprobación', () => {
  const { p, m } = caso(), q = enProyecto(p, trabajar(m, de(m, 'costadoIzq').id, D(), R())), con1 = (f: (x: M.Modulo) => M.Modulo) => ({ ...q, modulos: [f(q.modulos[0])] }), izq = de(m, 'costadoIzq').id, ent = de(m, 'entrepano').id;
  it('es de un solo diseño: cualquier cambio de fabricación le cambia la huella', () => {
    const h = M.huellaTaller(q); expect(M.huellaTaller(M.leerTextoProyecto(JSON.stringify(q))), 'el mismo diseño, la misma huella').toBe(h); const vistas = [h];
    for (const f of [(x: M.Modulo) => ({ ...x, ancho: 1201 }), (x: M.Modulo) => trabajar(x, izq, D({ b: 301 }), R()), (x: M.Modulo) => trabajar(x, izq, D({ retira: 'lejos' }), R()), (x: M.Modulo) => trabajar(x, izq, D(), R({ ancho: 121 })), (x: M.Modulo) => trabajar(x, izq, D()), (x: M.Modulo) => trabajar(x, izq, D(), R(), M.noSoportadaNueva('arco', 'x')), (x: M.Modulo) => M.cambiarComponente(x, ent, { fijo: true }), (x: M.Modulo) => M.cambiarComponente(x, ent, { lados: { de: de(x, 'costadoIzq').id, a: de(x, 'costadoDer').id } }), (x: M.Modulo) => ({ ...x, apertura: 'push' as const }), (x: M.Modulo) => ({ ...x, materialCaja: x.materialCaja === 'blanco' ? 'rovere' : 'blanco' })]) { const v = M.huellaTaller(con1(f)); expect(vistas).not.toContain(v); vistas.push(v); }
  });
});
