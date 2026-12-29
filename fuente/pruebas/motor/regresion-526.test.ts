// Lo que daba la 5.2.6, mueble por mueble: piezas, herrajes, avisos, lista de corte y huella. Nada de eso puede cambiar por agregar cosas nuevas.
// La línea base se grabó con el motor de la 5.2.6 (BASE=grabar npx vitest run pruebas/motor/regresion-526.test.ts). No se vuelve a grabar para que pase.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armar, calcularDespiece, cotizar, despieceCSV, FAMILIAS_BASE, huellaTaller, leerTextoProyecto, mecanizados, moduloDeFamilia, pasosArmado, planCorte, porDefinir, proyectoEjemplo, type Modulo, type Proyecto } from '../../src/motor';

const F = new URL('../referencia/linea-base-5.2.6.json', import.meta.url), sha = (v: unknown) => createHash('sha256').update(typeof v === 'string' ? v : JSON.stringify(v)).digest('hex').slice(0, 20);
const mueble = (m: Modulo) => { const a = armar(m); return { piezas: sha(a.piezas), resto: sha({ ...a, piezas: 0 }), pasos: sha(pasosArmado(m)), taller: sha([mecanizados(m), porDefinir(m)]) }; };
const abrir = (f: string) => leerTextoProyecto(readFileSync(new URL(`../datos/${f}.json`, import.meta.url), 'utf8'));
const proyecto = (p: Proyecto) => { const d = calcularDespiece(p); return { huella: huellaTaller(p), csv: sha(despieceCSV(p)), costo: sha(cotizar(p)), plan: sha(planCorte(p).map((g) => [g.clave, g.hojas.map((h) => h.puestas.map((q) => [q.id, q.x, q.y, q.w, q.h, q.girada]))])), despiece: sha([d.total, d.materiales, d.accesorios, d.cantoCaja, d.cantoFrente]), muebles: p.modulos.map(mueble) }; };
/** Los identificadores del ejemplo (muebles y extras) son al azar: se cambian por su orden. */
const ejemplo = () => { const p = proyectoEjemplo(); p.modulos.forEach((m, i) => { m.id = `m${i}`; }); p.precios.extras.forEach((x, i) => { x.id = `x${i}`; }); return p; };
const calcular = () => ({
  familias: Object.fromEntries(FAMILIAS_BASE.map((f) => [f.id, mueble({ ...moduloDeFamilia(f), id: 'm', codigo: 'M1' })])),
  proyectos: { ejemplo: proyecto(ejemplo()), ...Object.fromEntries(['CLN-F', 'KLA-F', 'confirmar'].map((f) => [f, proyecto(abrir(f))])) },
});
describe('contra la 5.2.6', () => {
  const hoy = calcular();
  if (process.env.BASE === 'grabar' && !existsSync(F)) writeFileSync(F, JSON.stringify(hoy, null, 1));
  const base = JSON.parse(readFileSync(F, 'utf8')) as typeof hoy;
  it(`las ${Object.keys(base.familias).length} familias dan las mismas piezas, herrajes, avisos y pasos`, () => { for (const k of Object.keys(base.familias)) expect({ [k]: hoy.familias[k] }).toEqual({ [k]: base.familias[k] }); });
  it.each(Object.keys(base.proyectos) as (keyof typeof base.proyectos)[])('%s: misma huella, CSV, costo, plan y despiece', (k) => { expect(hoy.proyectos[k]).toEqual(base.proyectos[k]); });
});
