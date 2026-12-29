import { describe, expect, it } from 'vitest';
import { acomodar, type ParaCortar, type Rect2 } from '../../src/geometria/cortes';
import {
  agregarModulo, agregarZona, AJUSTES, armar, FAMILIAS_BASE, FAMILIAS_V1, calcularDespiece, claveGiro, codigoPieza, cotizar, despieceCSV, duplicarModulo, leerTextoProyecto, nombreCantos, pasosArmado, piezasDelProyecto, planCorte, proyectoEjemplo, proyectoNuevo, suma,
  verificarPlan, type Modulo, type Proyecto,
} from '../../src/motor';
import { de, lisa } from './ayuda';

const n = (cuantas: number, w: number, h: number, gira = false): ParaCortar[] => Array.from({ length: cuantas }, (_, i) => ({ id: `${w}x${h}-${i}`, w, h, gira }));
const con = (...ms: Modulo[]): Proyecto => { const p = proyectoNuevo({ nombre: 'x' }); p.modulos = ms.map((m, i) => ({ ...m, codigo: `M${i + 1}` })); return p; };

// Prueba obligatoria de la fase 3: casos pequeños con resultado conocido
describe('optimizador, casos hechos a mano', () => {
  it('cuatro piezas de 498 × 248 llenan justo una lámina de 1000 × 500 con sierra de 4', () => {
    // 498 + 4 + 498 = 1000 y 248 + 4 + 248 = 500
    const r = acomodar(n(4, 498, 248), 1000, 500, 4);
    expect(r.hojas).toHaveLength(1);
    expect(r.hojas[0].puestas.map((q) => [q.x, q.y]).sort()).toEqual([[0, 0], [0, 252], [502, 0], [502, 252]]);
  });
  it('un milímetro más de sierra y ya no caben: cuatro láminas con veta, dos sin veta', () => {
    // con 5: 498 + 5 + 498 = 1001 y 248 + 5 + 248 = 501: una por lámina.
    expect(acomodar(n(4, 498, 248), 1000, 500, 5).hojas).toHaveLength(4);
    // giradas miden 248 de largo: 3 × 248 + 2 × 5 = 754 caben, 4 × 248 + 15 = 1007 no: tres y una.
    const libre = acomodar(n(4, 498, 248, true), 1000, 500, 5).hojas;
    expect(libre.map((h) => h.puestas.length).sort()).toEqual([1, 3]);
  });
  it('la pieza que mide justo lo útil cabe; una décima más, no', () => {
    expect(acomodar(n(1, 1000, 500), 1000, 500, 4)).toMatchObject({ fuera: [], hojas: [{ sobrantes: [] }] });
    expect(acomodar(n(1, 1000.1, 500), 1000, 500, 4).fuera).toHaveLength(1);
    expect(acomodar(n(1, 500, 1000, false), 1000, 500, 4).fuera).toHaveLength(1);
    expect(acomodar(n(1, 500, 1000, true), 1000, 500, 4).hojas[0].puestas[0].girada).toBe(true);
  });
  it('el refilado se descuenta por los cuatro lados de la lámina', () => {
    // caja de 2420 × 600: lámina 2440, refilado 20 (10 por lado) → el costado de 2420 sale justo y empieza en 10
    const p = con(lisa({ alto: 2420, ancho: 600, trasero: 'ninguno', materialCaja: 'rovere' }));
    p.ajustes = { ...AJUSTES, cantoCaja: 0 };
    const [g] = planCorte(p);
    expect(verificarPlan(p, planCorte(p))).toEqual([]);
    expect(g.fuera).toEqual([]);
    expect(g.hojas.flatMap((h) => h.puestas).filter((q) => q.de.pieza.rol === 'costado').map((q) => [q.x, q.w])).toEqual([[10, 2420], [10, 2420]]);
    p.ajustes = { ...p.ajustes, refilado: 21 };
    expect(planCorte(p)[0].fuera.map((q) => q.codigo)).toEqual(['M1-01', 'M1-02']);
  });
  it('un mueble contado a mano: todas sus piezas, con su medida, en una lámina', () => {
    // caja de 800 × 700 × 400 con un entrepaño, sin trasero ni frentes
    const p = con(lisa({}, { entrepanos: 1 }));
    const [g, ...mas] = planCorte(p);
    expect(mas).toEqual([]);
    expect(g.hojas).toHaveLength(1);
    // descontando el canto de 0,45: costado 700 × 400 con frente y punta de arriba; los demás solo al frente.
    // amarres de 80; entrepaño de 764 × 380, metido 20
    expect(g.hojas[0].puestas.map((q) => `${q.id} ${[q.w, q.h].sort((x, y) => y - x).join('×')}`).sort()).toEqual([
      'M1-01 699.6×399.6', 'M1-02 699.6×399.6', 'M1-03 764×399.6', 'M1-04 764×399.6', 'M1-05 764×79.6', 'M1-06 764×79.6', 'M1-07 764×379.6',
    ]);
    expect(g.piezas + g.retales + g.perdido).toBeCloseTo(2.44 * 1.83, 6);
  });
});

describe('veta y permiso de giro', () => {
  const p = con(lisa({ ancho: 1000, alto: 2000, materialCaja: 'rovere' }, { entrepanos: 4 }), lisa({ ancho: 1000, alto: 2000 }, { entrepanos: 4 }));
  it('con veta ninguna pieza se gira; sin veta se puede', () => {
    const plan = planCorte(p);
    expect(plan.find((g) => g.clave.startsWith('rovere'))!.hojas.flatMap((h) => h.puestas).some((q) => q.girada)).toBe(false);
    expect(verificarPlan(p, plan)).toEqual([]);
  });
  it('se puede prohibir o permitir pieza por pieza', () => {
    const [a, b] = p.modulos, q = { ...p, ajustes: { ...p.ajustes, girar: { [claveGiro(a.id, { nombre: 'Entrepaño' })]: true, [claveGiro(b.id, { nombre: 'Costado' })]: false } } };
    const g = new Map(piezasDelProyecto(q).map((x) => [`${x.modulo.codigo} ${x.pieza.nombre}`, x.gira]));
    expect([g.get('M1 Entrepaño'), g.get('M1 Costado'), g.get('M2 Costado'), g.get('M2 Entrepaño')]).toEqual([true, false, false, true]);
    expect(verificarPlan(q, planCorte(q))).toEqual([]);
  });
});

describe('el verificador encuentra cada falla', () => {
  const p = con(lisa({ materialCaja: 'rovere' }, { entrepanos: 2 }));
  const roto = (f: (g: ReturnType<typeof planCorte>[number]) => void) => { const c = planCorte(p).map((g) => ({ ...g, fuera: [...g.fuera], hojas: g.hojas.map((h) => ({ ...h, puestas: h.puestas.map((q) => ({ ...q })) })) })); f(c[0]); return verificarPlan(p, c).join(' '); };
  it.each([
    ['falta una', (g: ReturnType<typeof planCorte>[number]) => { g.hojas[0].puestas.pop(); }, /Falta M1-/],
    ['una repetida', (g) => { g.hojas[0].puestas.push({ ...g.hojas[0].puestas[0], x: 1500, y: 1200 }); }, /repetida/],
    ['otra medida', (g) => { g.hojas[0].puestas[0].w -= 1; }, /cambió de medida/],
    ['veta atravesada', (g) => { const q = g.hojas[0].puestas[0]; [q.w, q.h, q.girada] = [q.h, q.w, true]; }, /veta atravesada/],
    ['fuera de la lámina', (g) => { g.hojas[0].puestas[0].x = 5; }, /se sale/],
    ['sin sitio para la sierra', (g) => { const [a, b] = g.hojas[0].puestas; b.x = a.x + a.w + 3; b.y = a.y; }, /no cabe la sierra/],
  ] as [string, (g: ReturnType<typeof planCorte>[number]) => void, RegExp][])('%s', (_, f, dice) => { expect(roto(f)).toMatch(dice); });
});

/** ¿Hay siempre un corte recto que separa el grupo en dos sin tocar ninguna pieza? */
function seCortaDeLadoALado(l: Rect2[], sierra: number): boolean {
  if (l.length < 2) return true;
  for (const [o, d] of [['x', 'w'], ['y', 'h']] as const) for (const q of l) {
    const c = q[o] + q[d], antes = l.filter((r) => r[o] + r[d] <= c + 0.02), luego = l.filter((r) => r[o] >= c + sierra - 0.02);
    if (luego.length && antes.length && antes.length + luego.length === l.length) return seCortaDeLadoALado(antes, sierra) && seCortaDeLadoALado(luego, sierra);
  }
  return false;
}

it('el plan coincide siempre con el despiece, en 150 proyectos al azar', () => {
  let s = 11; const azar = () => (s = (s * 16807) % 2147483647) / 2147483647; const k = (m: number) => Math.floor(azar() * m);
  for (let t = 0; t < 150; t++) {
    const p = proyectoNuevo({ nombre: 'x', ambiente: { ancho: 20000, fondo: 20000, alto: 3000 } });
    for (let i = 0; i < 1 + k(5); i++) { const m = agregarModulo(p, FAMILIAS_BASE[k(FAMILIAS_BASE.length)], { ancho: 500 + k(900), materialFrente: ['rovere', 'blanco'][k(2)] }); if (k(2)) p.modulos[p.modulos.length - 1] = agregarZona(m, 0); }
    p.ajustes = { ...p.ajustes, sierra: k(8), refilado: k(60), laminaLargo: [2440, 2600, 2150][k(3)] };
    const plan = planCorte(p), d = calcularDespiece(p);
    expect(verificarPlan(p, plan)).toEqual([]);
    expect(suma(plan.map((g) => suma(g.hojas.map((h) => h.puestas.length)) + g.fuera.length))).toBe(suma(d.total.map((f) => f.cantidad)));
    for (const g of plan) for (const h of g.hojas) expect(seCortaDeLadoALado(h.puestas, p.ajustes.sierra)).toBe(true);
    for (const g of plan) expect(g.hojas.length * p.ajustes.laminaLargo * p.ajustes.laminaAncho).toBeGreaterThanOrEqual(g.piezas * 1e6);
  }
});

describe('códigos', () => {
  it('cada pieza tiene el suyo y no se repite', () => {
    const p = proyectoEjemplo(), l = piezasDelProyecto(p).map((q) => q.codigo);
    expect(new Set(l).size).toBe(l.length);
    // M1 es la nevera: no se fabrica
    expect(l[0]).toBe('M2-01');
    expect(calcularDespiece(p).total.flatMap((f) => f.codigos).sort()).toEqual([...l].sort());
    for (const f of calcularDespiece(p).total) expect(f.codigos).toHaveLength(f.cantidad);
  });
  it('borrar un mueble no renombra los otros, y uno nuevo no repite código', () => {
    const p = proyectoNuevo({ nombre: 'x' });
    for (const c of ['base', 'aereo', 'torre']) agregarModulo(p, c);
    p.modulos.splice(1, 1);
    duplicarModulo(p, p.modulos[0].id);
    expect(p.modulos.map((m) => m.codigo)).toEqual(['M1', 'M3', 'M4']);
    expect(leerTextoProyecto(JSON.stringify(p)).modulos.map((m) => m.codigo)).toEqual(['M1', 'M3', 'M4']);
    const viejo = JSON.parse(JSON.stringify(p)); viejo.modulos.forEach((m: { codigo?: string }) => { delete m.codigo; });
    expect(leerTextoProyecto(JSON.stringify(viejo)).modulos.map((m) => m.codigo)).toEqual(['M1', 'M2', 'M3']);
  });
  it('el CSV trae códigos y lados con canto', () => {
    expect(despieceCSV(con(lisa()))).toMatch(/Costado;2;700;400.*;M1-01 M1-02;frente, arriba/);
  });
});

it('los lados con canto se dicen como se ven en el mueble', () => {
  const m = lisa({ zocalo: 100 }, { entrepanos: 1, puertas: 1 });
  const lado = (nombre: string, k = 0) => nombreCantos(de(m, nombre)[k], m);
  expect([lado('Base'), lado('Entrepaño'), lado('Zócalo'), lado('Refuerzo trasero', 0), lado('Refuerzo trasero', 1), lado('Puerta')]).toEqual(['frente', 'frente', 'arriba', 'abajo', 'arriba', 'Los 4 lados']);
  const c = lisa({}, { cajones: 1 });
  expect([nombreCantos(de(c, 'Cajón: costado')[0], c), nombreCantos(de(c, 'Cajón: fondo')[0], c)]).toEqual(['arriba', 'Sin canto']);
});

it('el armado nombra cada pieza de tablero una sola vez y todos los herrajes', () => {
  for (const f of [...FAMILIAS_V1, ...FAMILIAS_BASE]) {
    const clave = f.id;
    const p = proyectoNuevo({ nombre: 'x', ambiente: { ancho: 5000, fondo: 5000, alto: 3000 } }), m = agregarModulo(p, f), pasos = pasosArmado(m), a = armar(m);
    expect([clave, pasos.flatMap((q) => q.codigos).sort()]).toEqual([clave, a.piezas.filter((q) => !q.fueraDeCorte).map((q) => codigoPieza(m, q)).sort()]);
    expect([clave, pasos.flatMap((q) => q.herrajes).length]).toEqual([clave, a.accesorios.length]);
  }
});

it('cobrar por láminas completas usa el plan; por área, como siempre', () => {
  const p = con(lisa());
  p.precios = { ...p.precios, laminas: { 'blanco|18': 200000 }, margen: 0 };
  // área: 2 costados + base + tapa + 2 refuerzos = 0,56 + 0,6112 + 0,12224 = 1,29344 m² × 1,15 ÷ 4,4652
  expect(cotizar(p).costo).toBeCloseTo((1.29344 * 1.15 / 4.4652) * 200000, 0);
  p.ajustes = { ...p.ajustes, cobrar: 'laminas' };
  expect(cotizar(p).costo).toBe(200000);
});

it('los códigos de un mueble van seguidos, aunque lleve cubierta de piedra', () => {
  for (const m of proyectoEjemplo().modulos) {
    const l = armar(m).piezas.filter((q) => !q.fueraDeCorte).map((q) => Number(codigoPieza(m, q).split('-')[1]));
    expect(l).toEqual(l.map((_, i) => i + 1));
  }
});
