// Qué cambia y qué se conserva al cambiar el mueble.
import { describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { a, caso, comp, con, de, diagonal, errores, pieza, proyecto, recorte, sinIds, trabajar } from './ayudas';

const rol = (m: M.Modulo, r: string) => M.armar(m).piezas.find((p) => p.rol === r)!;
describe('el caso de 1200 a 1350', () => {
  const { m, izq, der } = caso(), n = { ...m, ancho: 1350 };
  it('se crea sin errores y con sus piezas', () => { expect(errores(m)).toEqual([]); expect(M.componentesDe(m)).toHaveLength(9); expect([m.ancho, m.alto, m.fondo]).toEqual([1200, 1800, 450]); });
  it('base y tapa 1314, trasero 1326, entrepaños 573 y 723', () => { expect(['base', 'tapa'].map((r) => rol(n, r).largo)).toEqual([1314, 1314]); expect(Math.min(rol(n, 'trasero').largo, rol(n, 'trasero').ancho)).toBe(1326); expect([pieza(n, izq).largo, pieza(n, der).largo]).toEqual([573, 723]); expect(errores(n)).toEqual([]); });
  it('el recorte de 120 × 80 sigue igual y en el mismo borde', () => { const [r] = M.rectosDe(pieza(n, izq)); expect([r.ancho, r.alto, r.a, r.b]).toEqual([120, 80, 200, 0]); expect(r.texto).toBe(M.rectosDe(pieza(m, izq))[0].texto); });
  it('materiales y códigos: sube el área y nadie cambia de código', () => { const area = (x: M.Modulo) => M.armar(x).piezas.reduce((s, p) => s + p.largo * p.ancho, 0); expect(area(n)).toBeGreaterThan(area(m)); expect(M.armar(n).piezas.map((p) => p.id)).toEqual(M.armar(m).piezas.map((p) => p.id)); });
});
describe('la cajonera de CLN-F, de 560 a 610 de fondo', () => {
  it('da piezas de 609,6 y rieles de 500', async () => {
    const { readFileSync } = await import('node:fs'), p = M.leerTextoProyecto(readFileSync(new URL('../datos/CLN-F.json', import.meta.url), 'utf8')), m = p.modulos.find((q) => q.codigo === 'M7')!, n = { ...m, fondo: 610 }, q = { ...p, modulos: [n] };
    expect([m.ancho, m.alto, m.fondo]).toEqual([450, 900, 560]);
    expect(M.piezasDelProyecto(q).filter((x) => x.pieza.rol === 'costado').map((x) => Math.min(x.corteLargo, x.corteAncho))).toEqual([609.6, 609.6]);
    expect(M.armar(n).accesorios.some((x) => /riel/i.test(x.nombre) && /500/.test(x.nombre))).toBe(true);
  });
});
describe('la diagonal al cambiar el mueble', () => {
  const { m } = proyecto({ ancho: 900, alto: 1200, fondo: 400 }), izq = de(m, 'costadoIzq').id, piso = de(m, 'piso').id;
  it('en la esquina conserva sus dos distancias y su lado', () => {
    const c = trabajar(m, izq, diagonal({ a: 200, b: 300 })), g = { ...c, ancho: 1100, alto: 1500, fondo: 500 }, d = M.diagonalesDe(pieza(g, izq))[0];
    expect(d.quitado).toContainEqual([500, 1500]); expect(new Set([d.p, d.q].map(String))).toEqual(new Set(['300,1500', '500,1200'])); expect(d.texto).toBe(M.diagonalesDe(pieza(c, izq))[0].texto); expect(M.areaTerminada(pieza(g, izq))).toBeCloseTo(500 * 1500 - 30000, 2);
  });
  it('de borde a borde sigue en sus dos bordes con las mismas distancias', () => {
    const c = trabajar(m, piso, diagonal({ forma: 'a', desde: { a: 'inicio', b: 'fin' }, a: 40, b: 120 })), g = { ...c, ancho: 1300, fondo: 460 }, d = M.diagonalesDe(pieza(g, piso))[0];
    expect(new Set([d.p, d.q].map(String))).toEqual(new Set(['0,420', '1264,340'])); expect(d.texto.replace(/ El corte.*/, '')).toBe(M.diagonalesDe(pieza(c, piso))[0].texto.replace(/ El corte.*/, ''));
  });
  it('si ya no cabe lo dice, y al volver al tamaño vuelve igual', () => { const c = trabajar(m, izq, diagonal({ a: 380, b: 300 })), g = { ...c, fondo: 300 }; expect(errores(g).join()).toMatch(/Costado izquierdo.*se sale de la pieza/); expect(M.armar({ ...g, fondo: 400 }).piezas).toEqual(M.armar(c).piezas); });
  it('agregar o cambiar un recorte no toca la diagonal, y al revés', () => {
    const d = diagonal({ a: 200, b: 300 }), r = recorte({ ancho: 60, alto: 50 }), n = trabajar(m, izq, d, r), v = M.conOperaciones(n, izq, (l) => l.map((o) => (o.id === r.id ? { ...r, alto: 90 } : o))), w = M.conOperaciones(n, izq, (l) => l.map((o) => (o.id === d.id ? { ...d, a: 150 } : o)));
    expect(M.diagonalesDe(pieza(v, izq))).toEqual(M.diagonalesDe(pieza(n, izq))); expect(M.rectosDe(pieza(v, izq))[0].alto).toBe(90); expect(M.rectosDe(pieza(w, izq))).toEqual(M.rectosDe(pieza(n, izq))); expect(M.diagonalesDe(pieza(w, izq))[0].a).toBe(150);
  });
});
describe('el editor, por dentro', () => {
  it('agrega, mueve, copia y elimina divisiones y entrepaños sin repetir códigos', () => {
    let { m, izq } = caso(); const r = M.copiarComponente(m, izq); if ('no' in r) throw new Error(r.no); m = M.cambiarComponente(r.m, r.id, a(1200)); expect(errores(m)).toEqual([]); expect(sinIds(m).at(-1)!.operaciones).toEqual(sinIds(m).find((c) => c.n === comp(m, izq).n)!.operaciones);
    const n = M.quitarComponente(m, izq, true), [x] = con(n, 'entrepano', a(300)), l = M.componentesDe(x).map((c) => c.n); expect(new Set(l).size).toBe(l.length); expect(Math.max(...l)).toBeGreaterThan(Math.max(...M.componentesDe(m).map((c) => c.n)));
  });
  it('puertas en un espacio y cajones en otro, con sus herrajes, y los códigos bien', () => {
    let { m } = proyecto(); [m] = con(m, 'division', a(573)); [m] = con(m, 'puertas'); [m] = con(m, 'cajones', { cuantos: 4 });
    expect(errores(m)).toEqual([]); const q = M.armar(m), n = q.piezas.map((p) => p.id); expect(new Set(n).size).toBe(n.length); expect(q.piezas.filter((p) => p.rol === 'puerta').length).toBeGreaterThan(0); expect(q.piezas.filter((p) => p.rol === 'cajonCostado')).toHaveLength(8);
    for (const h of [/bisagra/i, /riel/i]) expect(q.accesorios.filter((x) => h.test(x.nombre)).reduce((s, x) => s + x.cantidad, 0)).toBeGreaterThan(0);
    // con más fondo, el riel crece; las puertas siguen al alto
    const g = M.armar({ ...m, fondo: 600, alto: 2000 }); expect(g.piezas.find((p) => p.rol === 'cajonCostado')!.largo).toBeGreaterThan(q.piezas.find((p) => p.rol === 'cajonCostado')!.largo); expect(g.piezas.find((p) => p.rol === 'puerta')!.caja.dy).toBe(q.piezas.find((p) => p.rol === 'puerta')!.caja.dy + 200);
  });
  it('dos frentes en el mismo espacio no se dejan', () => { let { m } = proyecto(); [m] = con(m, 'puertas'); expect(M.agregarComponente(m, 'cajones')).toHaveProperty('no'); });
  it('cambiar un apoyo deja solo la referencia nueva', () => { const { m, division, izq } = caso(), n = M.cambiarComponente(m, izq, { lados: { de: de(m, 'costadoIzq').id, a: de(m, 'costadoDer').id } }); expect(M.dependientes(n, division).some((c) => c.id === izq)).toBe(false); expect(pieza({ ...n, ancho: 1200 }, izq).largo).toBe(1164); });
  it('un apoyo que ya no existe se nombra', () => { const { m, izq } = caso(), n = M.cambiarComponente(m, izq, { lados: { de: 'no-existe', a: de(m, 'costadoDer').id } }); expect(errores(n).join()).toMatch(/Entrepaño 08/); });
  it('apoyos en círculo: los nombra y dice qué hacer', () => {
    let { m } = proyecto(), d, e; [m, d] = con(m, 'division', a(500)); [m, e] = con(m, 'entrepano', a(700)); m = M.cambiarComponente(M.cambiarComponente(m, d, { altos: { de: e, a: de(m, 'techo').id } }), e, { lados: { de: d, a: de(m, 'costadoDer').id } });
    expect(errores(m).filter((s) => /en círculo/.test(s))).toEqual([expect.stringMatching(/División 07.*Entrepaño 08.*haga que uno llegue a otro tablero/)]);
  });
  it('una copia del mueble no comparte identificadores y se cambia sola', () => {
    const { p, m, izq } = caso(), t = trabajar(m, izq, ...comp(m, izq).operaciones, diagonal({ desde: { a: 'inicio', b: 'fin' }, a: 60, b: 60 })), q = { ...p, modulos: [t] }, c = M.duplicarModulo(q, t.id)!, ids = (x: M.Modulo) => [x.id, ...M.componentesDe(x).flatMap((k) => [k.id, ...k.operaciones.map((o) => o.id)])];
    expect(ids(c).filter((k) => ids(t).includes(k))).toEqual([]); expect(sinIds(c)).toEqual(sinIds(t)); expect(errores(c)).toEqual(errores(t)); const antes = JSON.stringify(t); M.conOperaciones(c, M.componentesDe(c)[0].id, () => [recorte()]); expect(JSON.stringify(t)).toBe(antes);
    expect(M.armar(c).piezas.map((z) => [z.largo, z.ancho, z.recortes?.map((r) => r.texto)])).toEqual(M.armar(t).piezas.map((z) => [z.largo, z.ancho, z.recortes?.map((r) => r.texto)]));
  });
  it('de «Mi biblioteca» sale otro mueble, igual y aparte', () => { const { m } = caso(), f = M.leerFamilia(JSON.parse(JSON.stringify(M.familiaDesdeModulo(m, {}, [])))), x = M.moduloDeFamilia(f), y = M.moduloDeFamilia(f); expect(sinIds(x)).toEqual(sinIds(m)); expect(M.componentesDe(x).some((c) => M.componentesDe(y).some((k) => k.id === c.id))).toBe(false); });
});
