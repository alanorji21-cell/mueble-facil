// Muebles y trabajos al azar. Cada caso sale de su semilla:
//   SEMILLA=17 npx vitest run pruebas/regresion/azar.test.ts   repite uno
//   SEMILLAS=3000 npx vitest run pruebas/regresion/azar.test.ts   corre más
// El que falle queda en pruebas/regresion/fallidos/ y se abre en la aplicación.
import { writeFileSync } from 'node:fs';
import { isDeepStrictEqual } from 'node:util';
import { afterAll, describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { diagonal, errores, guardarFallido, ida, muebleAlAzar, poner, recorte, semillas } from './ayudas';

const L = semillas(600), TANDA = 100, cuenta = { semillas: `${L[0]} a ${L[L.length - 1]}`, sin_errores: 0, frenados: 0, diagonales: 0, fallidos: 0 };
afterAll(() => { if (process.env.SALIDA_AZAR) writeFileSync(process.env.SALIDA_AZAR, JSON.stringify(cuenta)); });
let ultimo: M.Proyecto;
function probar(s: number): string[] {
  const { p, m: m0, r } = muebleAlAzar(s), n = (x: number, y: number) => Math.round((x + r() * (y - x)) * 2) / 2, una = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)], E = ['inicio', 'fin'] as const, malo: string[] = [];
  let m = m0;
  for (const c of M.componentesDe(m0)) if (M.admiteOperaciones(c) && r() < 0.2) {
    const z = M.armar(m0).piezas.find((q) => q.id.endsWith(`-${M.pad2(c.n)}`)); if (!z) continue;
    const [ea, eb] = M.EJES_CARA[M.caraDe(c.clase)], A = z.caja[`d${ea}`], B = z.caja[`d${eb}`], forma = una(['esquina', 'esquina', 'a', 'b'] as const), T = forma === 'a' ? B : A, f = una([0.2, 0.2, 0.2, 0.35, 1.1]);
    m = M.conOperaciones(m, c.id, (l) => [...l, diagonal({ forma, desde: { a: una(E), b: una(E) }, a: forma === 'esquina' ? n(1, A * f) : n(0, T * f), b: forma === 'esquina' ? n(1, B * f) : n(0, T * f), retira: r() < 0.92 ? 'cerca' : 'lejos' }), ...(r() < 0.3 ? [recorte({ desde: { a: una(E), b: una(E) }, a: 0, b: 0, ancho: n(20, A * 0.3), alto: n(20, B * 0.3) })] : [])]);
  }
  const q = poner(p, m), e = errores(m), x = M.armar(m), v = ida(q);
  ultimo = q;
  if (!isDeepStrictEqual(v.modulos, q.modulos) || M.despieceCSV(v) !== M.despieceCSV(q)) malo.push('no vuelve igual del archivo');
  const c = x.piezas.map((z) => z.id); if (new Set(c).size !== c.length) malo.push('códigos repetidos');
  if (e.length) { cuenta.frenados++; if (e.some((t) => !/«|Los apoyos/.test(t))) malo.push(`error que no nombra el componente: ${e.join()}`); if (!M.planBloqueado(q).length || !M.faltasTaller(q).length) malo.push('con errores y no bloquea'); return malo; }
  cuenta.sin_errores++;
  const csv = M.despieceCSV(q), plan = M.planCorte(q), malPlan = M.verificarPlan(q, plan), plano = M.revisarPlano(m); if (malPlan.length || plano.length) malo.push([...malPlan, ...plano].join());
  for (const z of x.piezas) {
    const ds = M.diagonalesDe(z), rs = M.rectosDe(z), dueno = M.componentesDe(m).find((k) => z.id.endsWith(`-${M.pad2(k.n)}`)); if (!ds.length) continue; cuenta.diagonales += ds.length;
    // el área, por una cuenta aparte: triángulos y trapecios a mano
    const [ea, eb] = M.EJES_CARA[ds[0].cara], A = z.caja[`d${ea}`], B = z.caja[`d${eb}`], quita = ds.reduce((t, d) => { const w = d.forma === 'esquina' ? (d.a * d.b) / 2 : d.forma === 'a' ? (A * (d.a + d.b)) / 2 : (B * (d.a + d.b)) / 2; return t + (d.retira === 'cerca' ? w : A * B - w); }, 0) + rs.reduce((t, k) => t + k.ancho * k.alto, 0);
    if (Math.abs(M.areaTerminada(z) - (A * B - quita)) > 0.5) malo.push(`${z.id}: área ${M.areaTerminada(z)} y debía ser ${A * B - quita}`);
    for (const d of ds) if (!csv.includes(d.texto)) malo.push(`${z.id}: el CSV no dice la diagonal`);
    if (z.recortes!.length !== dueno!.operaciones.length) malo.push(`${z.id}: se perdió un trabajo`);
    // al crecer el mueble, cada punto guarda su distancia
    const g = { ...m, ancho: m.ancho + 40, alto: m.alto + 40, fondo: m.fondo + 40 }, y = M.armar(g).piezas.find((k) => k.id === z.id);
    if (!errores(g).length && y) M.diagonalesDe(y).forEach((d, i) => { if (d.texto.replace(/ El corte.*/, '') !== ds[i].texto.replace(/ El corte.*/, '')) malo.push(`${z.id}: al crecer cambió la diagonal`); });
  }
  return malo;
}
describe('muebles al azar con recortes y diagonales', () => {
  for (let i = 0; i < L.length; i += TANDA) it(`semillas ${L[i]} a ${L[Math.min(i + TANDA, L.length) - 1]}`, () => {
    const mal: string[] = [];
    for (const s of L.slice(i, i + TANDA)) { let l: string[]; try { l = probar(s); } catch (e) { l = [`se cayó: ${(e as Error).message}`]; } if (l.length) { cuenta.fallidos++; mal.push(`semilla ${s}: ${l.join(' · ')}`); guardarFallido('azar', s, ultimo, l); } }
    expect(mal).toEqual([]);
  });
  it('la muestra sirve: hay muebles buenos, frenados y diagonales', () => { if (L.length < 100) return; expect(cuenta.sin_errores).toBeGreaterThan(L.length / 10); expect(cuenta.frenados).toBeGreaterThan(L.length / 10); expect(cuenta.diagonales).toBeGreaterThan(L.length / 10); });
});
