// Guardar, recargar, exportar, importar y traer archivos de versiones anteriores.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { aprobar, caso, comp, de, diagonal, errores, ida, pieza, poner, recorte, trabajar } from './ayudas';

const lleno = () => { const { p, m, izq } = caso(), n = trabajar(trabajar(m, de(m, 'costadoIzq').id, diagonal({ a: 200, b: 300 })), izq, ...comp(m, izq).operaciones, diagonal({ desde: { a: 'inicio', b: 'fin' }, a: 70, b: 50 })); return { p: poner(p, n), m: n, izq }; };
describe('ida y vuelta', () => {
  it('el archivo vuelve idéntico, con sus piezas y sus documentos', () => { const { p } = lleno(), q = ida(p); expect(q.modulos).toEqual(p.modulos); expect(M.despieceCSV(q)).toBe(M.despieceCSV(p)); expect(M.armar(q.modulos[0])).toEqual(M.armar(p.modulos[0])); expect(M.idDiseno(q)).toBe(M.idDiseno(p)); expect(q.version).toBe(5); });
  it('una diagonal a medio escribir también se guarda', () => { const { p, m, izq } = lleno(), q = poner(p, trabajar(m, izq, diagonal({ a: null, b: -5 }))); expect(comp(ida(q).modulos[0], izq).operaciones).toEqual(comp(q.modulos[0], izq).operaciones); });
  it('la aprobación aguanta el guardado', () => { const q = aprobar(lleno().p); expect(M.faltasTaller(q)).toEqual([]); expect(M.estadoTaller(q)).toBe('aprobado'); expect(M.estadoTaller(ida(q))).toBe('aprobado'); });
});
describe('entre la 5.3.0 y esta', () => {
  it('como la 5.3.0 guarda una diagonal que no conoce, esta la recupera igual', () => {
    const { p, m, izq } = lleno(), v = JSON.parse(JSON.stringify(p)); for (const c of v.modulos[0].aMedida.componentes) c.operaciones = c.operaciones.map((o: Record<string, unknown>) => { if (o.tipo !== 'diagonal') return o; const { id, tipo, ...resto } = o; return { id, tipo, datos: resto }; });
    expect(M.leerProyecto(v).modulos).toEqual(p.modulos); expect(pieza(m, izq).recortes).toHaveLength(2);
  });
  it('la nota vieja, sin medidas, sigue bloqueada y no se inventa nada', () => {
    const { p, m, izq } = lleno(), nota = { id: 'n1', tipo: 'diagonal', datos: { texto: 'Esquina a 45°' } } as M.Operacion, q = ida(poner(p, trabajar(m, izq, nota)));
    expect(comp(q.modulos[0], izq).operaciones).toEqual([nota]); expect(errores(q.modulos[0]).join()).toMatch(/anotada sin medidas.*Esquina a 45°.*Agregar corte en diagonal/); expect(M.planBloqueado(q)).not.toEqual([]);
  });
  it('una diagonal con una forma desconocida se conserva y bloquea', () => { const { p, m, izq } = lleno(), v = JSON.parse(JSON.stringify(poner(p, trabajar(m, izq, diagonal())))); v.modulos[0].aMedida.componentes.find((c: { id: string }) => c.id === izq).operaciones[0].forma = 'quebrada'; const q = M.leerProyecto(v); expect(JSON.stringify(q)).toContain('quebrada'); expect(M.planBloqueado(q)).not.toEqual([]); expect(ida(q).modulos).toEqual(q.modulos); });
});
describe('proyecto de la versión 4, con sus 14 muebles', () => {
  const t = readFileSync(new URL('../../../evaluaciones/2026-12-25-mueble-personalizado/linea-base/CLN-F-exportado-por-5.2.6.json', import.meta.url), 'utf8'), viejo = JSON.parse(t), p = M.leerTextoProyecto(t);
  it('entra a la versión 5 sin cambiar ningún mueble', () => { expect([viejo.version, p.version]).toEqual([4, 5]); expect(p.modulos).toEqual(viejo.modulos); expect(p.modulos).toHaveLength(16); });
  it('su CSV es el mismo antes y después de guardarlo aquí', () => { const csv = M.despieceCSV(p); expect(M.despieceCSV(ida(p))).toBe(csv); expect(csv).not.toMatch(/diagonal|Área terminada/); });
});
