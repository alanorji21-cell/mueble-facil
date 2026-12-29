// Lo que daba la 5.3.0 con muebles personalizados sin diagonales. Nada de eso puede cambiar.
// Se grabó con el motor de la 5.3.0 (commit 0f1924d; BASE=grabar). No se vuelve a grabar para que pase.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import * as M from '../../src/motor';
import { muebleAlAzar } from './ayudas';

const F = new URL('../referencia/linea-base-5.3.0.json', import.meta.url), sha = (v: unknown) => createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, 20);
const ejemplo = readFileSync(new URL('../../../evaluaciones/2026-12-25-mueble-personalizado/evidencias/proyecto.json', import.meta.url), 'utf8');
/** Los identificadores son al azar; «tipo» en el recorte de la pieza es un dato interno nuevo. */
const fijo = (v: unknown, m: M.Modulo) => { const ids = [m.id, ...M.componentesDe(m).flatMap((c) => [c.id, ...c.operaciones.map((o) => o.id)])]; let s = JSON.stringify(v).replaceAll('"tipo":"rectangulo",', ''); ids.forEach((id, i) => { s = s.replaceAll(id, `#${i}`); }); return s; };
const resumen = (p: M.Proyecto) => { const m = p.modulos[0], a = M.armar(m), d = M.calcularDespiece(p); return { piezas: sha(fijo(a.piezas, m)), avisos: [...a.avisos, ...a.confirmar].map((q) => q.texto), csv: sha(M.despieceCSV(p).replaceAll(M.idDiseno(p), 'ID')), pasos: sha(fijo([M.pasosArmado(m), M.mecanizados(m)], m)), costo: sha([M.cotizar(p).total, d.materiales.map((q) => [q.area, q.laminas]), d.accesorios.length]) }; };
const calcular = () => { const p = M.leerTextoProyecto(ejemplo); return { huella: M.huellaTaller(p), entregado: resumen(p), azar: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [i + 1, resumen(muebleAlAzar(i + 1).p)])) }; };

describe('contra la 5.3.0', () => {
  const hoy = calcular();
  if (process.env.BASE === 'grabar' && !existsSync(F)) writeFileSync(F, JSON.stringify(hoy, null, 1));
  const base = JSON.parse(readFileSync(F, 'utf8')) as typeof hoy;
  it('el proyecto que entregó la 5.3.0 da la misma huella: su aprobación sigue valiendo', () => { expect(hoy.huella).toBe(base.huella); expect(hoy.entregado).toEqual(base.entregado); });
  it.each(Object.keys(base.azar).map(Number))('mueble de la semilla %i: mismas piezas, avisos, CSV, pasos y costo', (s) => {
    const { avisos: x, ...hoyResto } = hoy.azar[s], { avisos: y, ...resto } = base.azar[s]; expect(hoyResto).toEqual(resto);
    // no se quita ningún aviso; los únicos nuevos son los de recortes que tocan bisagras o rieles
    expect(y.filter((t) => !x.includes(t))).toEqual([]); expect(x.filter((t) => !y.includes(t) && !/bisagras|sitio del riel/.test(t))).toEqual([]);
  });
});
