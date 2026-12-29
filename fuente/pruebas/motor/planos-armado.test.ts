// Los planos de armado contra el despiece: mismas piezas, mismos códigos,
// mismas medidas, en dibujos, pasos, etiquetas (piezasDelProyecto) y CSV.
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  armar, cajonesDe, codigoPieza, deAtras, despieceCSV, estadoTaller, FAMILIAS_BASE, faltasTaller, huellaTaller, leerTextoProyecto, mecanizados, mm, moduloDeFamilia, pasosArmado, pendientesTaller,
  piezasDeModulo, piezasDelProyecto, porDefinir, proyectoNuevo, revisarPlano, sitioPieza, type Modulo,
} from '../../src/motor';
import { CajonSeparado, FiguraPaso, LaminaMueble, LaminaSeparadas, numeroPieza, separadasAparte } from '../../src/planos/Armado';
import { repartirAlturas } from '../../src/planos/isometrico';
import { contestar, errores, respuestas } from './ayuda';

const abrir = (n: string) => leerTextoProyecto(readFileSync(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
const encargos = ['CLN-F', 'KLA-F'].map((n) => [n, abrir(n)] as const);
const dibujar = (m: Modulo) => ({
  lamina: renderToStaticMarkup(createElement(LaminaMueble, { m })) + (separadasAparte(m) ? renderToStaticMarkup(createElement(LaminaSeparadas, { m })) : ''),
  cajon: renderToStaticMarkup(createElement(CajonSeparado, { m })),
  pasos: pasosArmado(m).map((_, i) => renderToStaticMarkup(createElement(FiguraPaso, { m, i }))),
});
const sacar = (s: string, a: string) => [...s.matchAll(new RegExp(`${a}="([^"]*)"`, 'g'))].map((q) => q[1]);
const cotas = (s: string) => sacar(s, 'data-cota');

/** Todo lo que debe cumplirse en cualquier mueble. */
function cuadra(m: Modulo) {
  const a = armar(m), dePieza = a.piezas.filter((p) => !p.fueraDeCorte), pasos = pasosArmado(m), d = dibujar(m), ids = a.piezas.map((p) => p.id).sort();
  expect(revisarPlano(m)).toEqual([]);
  expect(pasos.flatMap((q) => q.piezas.map((p) => p.id)).sort()).toEqual(ids);
  expect(pasos.flatMap((q) => q.codigos).sort()).toEqual(piezasDeModulo(m, proyectoNuevo({ nombre: 'x' }).ajustes).map((q) => q.codigo).sort());
  if (a.piezas.length < 2) return;
  // la explotada trae exactamente las piezas del mueble
  const separadas = d.lamina.slice(d.lamina.indexOf('data-vista="separadas"'));
  expect(sacar(separadas, 'data-caja').sort()).toEqual(ids);
  const cajones = cajonesDe(m), enCaja = new Set(cajones.flatMap((c) => c.piezas.filter((p) => p.rol !== 'frenteCajon').map((p) => p.id)));
  const numeros = sacar(separadas, 'data-numero');
  expect(numeros.filter((n) => /^\d/.test(n)).sort()).toEqual(dePieza.filter((p) => !enCaja.has(p.id)).map((p) => numeroPieza(m, p)).sort());
  expect(numeros.filter((n) => /^C/.test(n)).sort()).toEqual(cajones.map((c) => c.clave).sort());
  // cada paso muestra y numera lo suyo, y nada que no se haya puesto
  const puestas = new Set<string>();
  pasos.forEach((q, i) => {
    q.piezas.forEach((p) => puestas.add(p.id));
    const vistas = sacar(d.pasos[i], 'data-caja').filter((s) => !/^(pata|tubo)\d/.test(s)), nums = sacar(d.pasos[i], 'data-numero');
    expect(vistas.filter((s) => !puestas.has(s))).toEqual([]);
    const mias = q.cajon === 'suelto' ? q.piezas.filter((p) => cajones[0].piezas.some((c) => c.id === p.id)) : q.piezas;
    expect(nums.filter((n) => /^\d/.test(n)).sort()).toEqual(mias.filter((p) => !p.fueraDeCorte).map((p) => numeroPieza(m, p)).sort());
  });
  // las cotas dicen milímetros del mueble
  for (const v of [m.ancho, m.alto, m.fondo]) expect(cotas(d.lamina)).toContain(mm(v));
  for (const s of [d.lamina, d.cajon, ...d.pasos]) expect(s).not.toMatch(/NaN|Infinity|undefined/);
}

describe('en toda la biblioteca', () => {
  it.each(FAMILIAS_BASE.map((f) => [f.nombre, f] as const))('%s', (_, f) => {
    const m = moduloDeFamilia(f);
    expect(errores(m)).toEqual([]);
    if (m.tipo !== 'equipo') cuadra(m);
  });
});

describe.each(encargos)('%s', (_, p) => {
  it('cada mueble cuadra con su despiece', () => { for (const m of p.modulos.filter((q) => q.tipo !== 'equipo')) cuadra(m); });
  it('los códigos y medidas del armado son los de etiquetas y CSV', () => {
    const csv = despieceCSV(p).split('\r\n'), i = csv.findIndex((s) => s.startsWith('POR MÓDULO')), j = csv.findIndex((s) => s.startsWith('TODO EL PROYECTO'));
    const delCSV = csv.slice(i + 2, j).map((s) => s.split(';')).filter((c) => c[16]).flatMap((c) => c[16].split(' ').map((k) => `${k} ${c[3]} × ${c[4]}`)).sort();
    const armado = p.modulos.flatMap((m) => pasosArmado(m).flatMap((q) => q.piezas.filter((x) => !x.fueraDeCorte).map((x) => `${codigoPieza(m, x)} ${mm(x.largo)} × ${mm(x.ancho)}`))).sort();
    const etiquetas = piezasDelProyecto(p).map((q) => `${q.codigo} ${mm(q.pieza.largo)} × ${mm(q.pieza.ancho)}`).sort();
    expect(armado).toEqual(etiquetas); expect(armado).toEqual(delCSV);
  });
});

describe('al cambiar una medida', () => {
  const [, p] = encargos[0], m = p.modulos.find((q) => q.codigo === 'M7')!, otro = { ...m, ancho: m.ancho - 20 };
  it('cambian cotas, piezas y pasos', () => {
    const [a, b] = [dibujar(m), dibujar(otro)];
    expect(cotas(a.lamina)).toEqual(expect.arrayContaining(['450', '414'])); expect(cotas(b.lamina)).toEqual(expect.arrayContaining(['430', '394']));
    expect(cotas(b.lamina)).not.toContain('450'); expect(cotas(b.lamina)).not.toContain('414');
    cuadra(otro);
  });
  it('la aprobación se cae', () => {
    const p = contestar(abrir('CLN-F')), q = { ...p, aprobado: { cuando: '2026-12-24T10:00:00Z', huella: huellaTaller(p), definido: true, respuestas: respuestas(p) } };
    expect(estadoTaller(q)).toBe('aprobado');
    expect(estadoTaller({ ...q, modulos: q.modulos.map((x) => (x.id === m.id ? { ...x, ancho: otro.ancho } : x)) })).toBe('cambio');
    expect(estadoTaller({ ...q, aprobado: { ...q.aprobado, definido: undefined } })).toBe('borrador');
  });
});

describe('sin inventar', () => {
  const [, c] = encargos[0], [, k] = encargos[1], de = (p: typeof c, n: string) => p.modulos.find((m) => m.codigo === n)!;
  it('los mecanizados salen de una regla o una ficha, y sus piezas existen', () => {
    for (const p of [c, k]) for (const m of p.modulos) { const cods = new Set(piezasDeModulo(m, p.ajustes).map((q) => q.codigo)); for (const q of mecanizados(m)) expect(q.codigos.every((s) => cods.has(s))).toBe(true); }
    expect(mecanizados(de(c, 'M5'))[0]).toEqual({ texto: 'Ranura para el trasero: 6 de ancho × 6 de hondo, a 18 del borde de atrás.', codigos: ['M5-01', 'M5-02', 'M5-03', 'M5-05'] });
    expect(mecanizados(de(k, 'M1'))).toEqual([]);
  });
  it('dice lo que falta', () => {
    expect(porDefinir(de(k, 'M2')).join()).toMatch(/bisagras.*rieles.*manijas.*Anclaje.*Tornillos/);
    expect(porDefinir(de(c, 'M7')).join()).not.toMatch(/bisagras|Anclaje/);
    expect(pendientesTaller(k)[0].codigos).toEqual(['M1', 'M2', 'M3']);
    expect(faltasTaller(k).join()).toContain('anclaje contra vuelco');
    expect(faltasTaller(contestar(abrir('KLA-F')))).toEqual([]);
  });
  it('dónde va cada pieza sale de su caja', () => {
    const m = de(k, 'M3'), l = armar(m).piezas, e = l.find((p) => p.rol === 'entrepano')!, b = l.find((p) => p.rol === 'base')!;
    expect(sitioPieza(e, m)).toBe(`cara de abajo a ${mm(e.caja.y - b.caja.y - b.caja.dy)} mm sobre la base`);
  });
  it('lo de la espalda se dibuja por detrás', () => {
    const m = de(c, 'M11'), i = pasosArmado(m).findIndex((q) => q.titulo === 'Refuerzos');
    expect(deAtras(m)).toHaveLength(3); expect(dibujar(m).pasos[i]).toContain('Visto por detrás'); expect(dibujar(m).pasos[i]).not.toContain('data-oculta');
  });
});

it('los números de las columnas no se encimen', () => {
  const y = repartirAlturas([10, 10, 10.5, 40, 41], 5, 2, 60), o = [...y].sort((a, b) => a - b);
  for (let i = 1; i < o.length; i++) expect(o[i] - o[i - 1]).toBeGreaterThanOrEqual(5 - 1e-9);
});
