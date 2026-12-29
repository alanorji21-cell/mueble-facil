// La misma pieza, dicha igual en todas partes. El PDF se lee en las pruebas de navegador.
import { describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { caso, comp, con, de, diagonal, pieza, poner, proyecto, recorte, trabajar } from './ayudas';

const { p: p0, m: m0, izq } = caso(), costado = de(m0, 'costadoIzq').id;
const m = trabajar(trabajar(m0, costado, diagonal({ a: 200, b: 300 }), recorte({ ancho: 90, alto: 60 })), izq, ...comp(m0, izq).operaciones, diagonal({ desde: { a: 'inicio', b: 'fin' }, a: 70, b: 50 })), p = poner(p0, m);
const codigos = (t: string) => new Set(t.match(/\bM\d+-\d+[A-Z0-9.-]*/g));
describe('correspondencia', () => {
  const piezas = M.piezasDelProyecto(p), todos = piezas.map((q) => M.codigoPieza(q.modulo, q.pieza)), csv = M.despieceCSV(p), plan = M.planCorte(p);
  it('ninguna pieza falta ni se repite en despiece, CSV y plan', () => {
    expect(new Set(todos).size).toBe(todos.length); expect(M.calcularDespiece(p).total.flatMap((f) => f.codigos).sort()).toEqual([...todos].sort());
    expect(todos.filter((c) => !codigos(csv).has(c))).toEqual([]); expect(plan.flatMap((g) => g.hojas.flatMap((h) => h.puestas.map((q) => q.id))).sort()).toEqual([...todos].sort()); expect(M.verificarPlan(p, plan)).toEqual([]);
  });
  it('la misma frase en despiece, CSV, trabajos del taller, pasos y plan', () => {
    const frases = piezas.flatMap((q) => (q.pieza.recortes ?? []).map((r) => r.texto)); expect(frases).toHaveLength(4);
    const lugares = { despiece: M.calcularDespiece(p).total.flatMap((f) => f.recortes ?? []).join(), csv, mecanizados: M.mecanizados(m).map((q) => q.texto).join(), pasos: M.pasosArmado(m).flatMap((q) => q.detalles ?? []).join(), plan: M.trabajosDespues(plan).map((q) => q.texto).join() };
    for (const [k, t] of Object.entries(lugares)) for (const f of frases) expect(t.includes(f), `${k}: ${f}`).toBe(true);
  });
  it('dos piezas iguales salvo la diagonal no se juntan en un renglón', () => { const f = M.calcularDespiece(p).total.filter((q) => q.codigos.some((c) => /-0[12]$/.test(c))); expect(f).toHaveLength(2); expect(f.map((q) => q.cantidad)).toEqual([1, 1]); });
  it('se cobra el rectángulo, y el área terminada va aparte', () => {
    const sin = poner(p, trabajar(trabajar(m, costado), izq)), x = M.calcularDespiece(p), y = M.calcularDespiece(sin); expect(x.materiales.map((r) => [r.area, r.laminas])).toEqual(y.materiales.map((r) => [r.area, r.laminas])); expect(M.cotizar(p).total).toBe(M.cotizar(sin).total);
    const quita = (30000 + 5400 + 9600 + 1750) / 1e6, r = x.materiales.find((q) => q.terminada !== undefined)!; expect(r.area - r.terminada!).toBeCloseTo(quita, 9); expect(plan.reduce((s, g) => s + (g.quitado ?? 0), 0)).toBeCloseTo(quita, 9); expect(csv).toContain('Área terminada');
  });
  it('lo que se quita no aparece como retal', () => { const sin = M.planCorte(poner(p, trabajar(trabajar(m, costado), izq))); expect(plan.map((g) => [g.piezas, g.retales, g.perdido])).toEqual(sin.map((g) => [g.piezas, g.retales, g.perdido])); });
  it('los pasos se hacen antes de armar y dicen que se marca todo primero', () => { const [paso] = M.pasosArmado(m); expect(paso.titulo).toBe(M.PASO_RECORTES); expect(paso.texto).toMatch(/rectángulo completo antes de quitar nada/); expect(M.revisarPlano(m)).toEqual([]); });
  it('puertas y cajones también salen completos', () => { let { p: q, m: n } = proyecto(); [n] = con(n, 'division', { pos: { desde: 'inicio', valor: 500 } }); [n] = con(n, 'puertas'); [n] = con(n, 'cajones'); q = poner(q, n); const c = M.piezasDelProyecto(q).map((x) => M.codigoPieza(x.modulo, x.pieza)); expect(new Set(c).size).toBe(c.length); expect(c.filter((k) => !M.despieceCSV(q).includes(k))).toEqual([]); expect(M.revisarPlano(n)).toEqual([]); });
  it('la pieza sola tiene polígono de seis lados con sus dos trabajos de esquina', () => { const c = M.contornoPieza(pieza(m, costado))!; expect(c.lineas).toHaveLength(1); expect(c.lineas[0]).toHaveLength(7); });
});
