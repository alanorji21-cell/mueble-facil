import { describe, expect, it } from 'vitest';
import {
  agregarModulo, AMPLIACION, armar, BIBLIOTECA_102, calcularDespiece, CATALOGO, FAMILIAS_V1, conParametros, cotizar, elevablePara, FAMILIAS_BASE, FICHAS, leerModulo, leerParametros, MARCAS, moduloDeFamilia, PARAMETROS, PLANTILLAS, primerCruce, proyectoNuevo, bisagrasPara, rielPara, type Modulo, type Parametros,
} from '../../src/motor';
import { avisos, de, errores, medidas } from './ayuda';

const traer = (clave: string, c: Partial<Modulo> = {}): Modulo => ({ ...moduloDeFamilia(FAMILIAS_V1.find((f) => f.id === `base:${clave}`)!), ...c });
// lo que la propia biblioteca pide y conviene avisar
const CON_AVISO = ['MS06', 'HB07', 'BI06', 'HB09'];
const con = (c: Partial<Parametros>): Parametros => ({ ...PARAMETROS, ...c });

describe('la biblioteca', () => {
  it('trae cada mueble una sola vez, sin avisos y sin piezas cruzadas', () => {
    expect(FAMILIAS_V1).toHaveLength(PLANTILLAS.length + CATALOGO.length);
    const nuevas = BIBLIOTECA_102.filter((q) => !FAMILIAS_V1.some((f) => f.id === `base:${q.p.clave}`));
    expect(FAMILIAS_BASE).toHaveLength(FAMILIAS_V1.length + nuevas.length + AMPLIACION.length);
    expect(new Set(FAMILIAS_BASE.map((f) => f.id)).size).toBe(FAMILIAS_BASE.length);
    expect(new Set(FAMILIAS_BASE.map((f) => f.nombre)).size).toBe(FAMILIAS_BASE.length);
    const mal = FAMILIAS_BASE.flatMap((f) => { const a = armar(moduloDeFamilia(f)); return (CON_AVISO.includes(f.ref ?? '') ? a.avisos.filter((q) => q.nivel === 'error') : a.avisos).map((q) => `${f.nombre}: ${q.texto}`).concat(primerCruce(a.piezas) ? [`${f.nombre}: cruce`] : []); });
    expect(mal).toEqual([]);
  });
  it('se guarda y se abre igual', () => {
    for (const f of FAMILIAS_BASE) { const m = moduloDeFamilia(f); expect(leerModulo(JSON.parse(JSON.stringify(m)))).toEqual(m); }
  });
  it('ningún equipo pisa una pieza del mueble', () => {
    const mal: string[] = [];
    for (const f of FAMILIAS_BASE) {
      const a = armar(moduloDeFamilia(f));
      for (const q of a.equipos) for (const p of a.piezas) {
        // el equipo apoya su marco en el canto; la estufa y el horno pasan por su calado
        if (['cubierta', 'panelEquipo', 'frenteFijo'].includes(p.rol) || ((q.tipo === 'horno' || q.tipo === 'microondas') && p.caja.z + p.caja.dz > f.modulo.fondo - 60)) continue;
        const c = (x: number, dx: number, y: number, dy: number) => Math.min(x + dx, y + dy) - Math.max(x, y) > 0.5;
        if (c(q.caja.x, q.caja.dx, p.caja.x, p.caja.dx) && c(q.caja.y, q.caja.dy, p.caja.y, p.caja.dy) && c(q.caja.z, q.caja.dz, p.caja.z, p.caja.dz)) mal.push(`${f.nombre}: ${q.nombre} con ${p.nombre}`);
      }
    }
    expect(mal).toEqual([]);
  });
});

describe('equipos', () => {
  it('un equipo suelto ocupa sitio pero no va al corte ni a la mano de obra', () => {
    const p = proyectoNuevo({ nombre: 'x' }), m = agregarModulo(p, 'nevera');
    p.precios = { ...p.precios, manoObraModulo: 100000, margen: 0 };
    expect([m.ancho, m.alto, m.fondo]).toEqual([750, 1780, 700]);
    expect(calcularDespiece(p).total).toEqual([]);
    expect(cotizar(p).costo).toBe(0);
    agregarModulo(p, 'bajo_1p');
    expect(cotizar(p).costo).toBe(100000);
  });
  it('horno: directo hasta 600, con refuerzos hasta 630 y con panel si es más ancho', () => {
    const t = (ancho: number) => traer('torre_horno', { ancho });
    expect([de(t(600), 'Refuerzo para horno').length, de(t(600), 'Panel para horno').length]).toEqual([0, 0]);
    expect(medidas(t(620), 'Refuerzo para horno')[0]).toEqual([595, 80, 18]);
    expect([de(t(620), 'Refuerzo para horno').length, de(t(700), 'Refuerzo para horno').length]).toEqual([2, 0]);
    // 700 − 2×18 = 664 de ancho; el nivel mide 600 de alto
    expect(medidas(t(700), 'Panel para horno')[0]).toEqual([600, 664, 18]);
    expect(armar(t(700)).notas.join(' ')).toContain('calado de 560 de ancho × 590 de alto, a 52 de cada lado');
    expect(errores(t(590)).join(' ')).toContain('no cabe');
  });
  it('estufa y lavaplatos: amarres parados, recorte y aviso si no caben', () => {
    const a = traer('fregadero');
    expect(medidas(a, 'Amarre superior parado')[0]).toEqual([764, 80, 18]);
    expect(de(a, 'Trasero')).toHaveLength(0);
    // fondo de la ficha 450, recorte 420: 50 + 15 desde la pared, centrado en 800
    expect(armar(a).notas.join(' ')).toContain('recorte de 610 de ancho × 420 de fondo, a 65 de la pared y con el centro a 400');
    expect(errores(traer('fregadero', { ancho: 600 })).join(' ')).toContain('Ensanche');
    expect(errores(traer('fregadero', { fondo: 400 })).join(' ')).toContain('de fondo');
    expect(errores(traer('fregadero', { techo: 'tapa' })).join(' ')).toContain('tapa completa');
  });
  it('los cajones debajo de la estufa quedan por debajo de ella', () => {
    const a = traer('bajo_estufa_cajones');
    // mesón por debajo en 880; estufa de 50 y 50 de aire
    for (const q of de(a, 'Cajón: costado')) expect(q.caja.y + q.caja.dy).toBeLessThanOrEqual(780.01);
  });
});

describe('frentes', () => {
  it('esquina ciega: frente fijo y puerta suman el ancho', () => {
    const a = traer('esquina_ciega');
    // 1050 − 2 − 2 = 1046 = 600 + 4 + 442
    expect([medidas(a, 'Frente fijo')[0][1], medidas(a, 'Puerta')[0][1]]).toEqual([600, 442]);
    expect(de(a, 'Puerta')[0].abre).toEqual({ como: 'puerta', bisagra: 'der' });
  });
  it('puertas que suben: cada una con su herraje, y aviso si ninguno sirve', () => {
    const n = (c: string) => armar(traer(c)).accesorios.map((q) => q.nombre);
    // 600 de ancho − 4 = 596: Lift SF (alto 696)
    expect(n('elevable')).toContain('Elevable Lift SF');
    expect(n('elevable_plegable')).toContain('Elevable Fold ST');
    expect(n('elevable_paralelo')).toContain('Elevable Air SE');
    expect(n('elevable')).not.toContain('Bisagra recta');
    expect(avisos(traer('elevable', { alto: 900 })).join(' ')).toContain('Ningún elevable');
    expect(elevablePara('una', 700, 900, 300)).toEqual({ nombre: 'Elevable Maxi', cantidad: 2 });
  });
  it('cajones detrás de la puerta: metidos lo de las bisagras y separados de los costados', () => {
    const a = traer('cajones_internos'), fr = de(a, 'Frente de cajón');
    expect(fr).toHaveLength(3);
    // 560 − 80 de retiro
    for (const q of fr) expect(q.caja.z + q.caja.dz).toBeCloseTo(480);
    // 600 − 4×18 − 2×18 = 492, menos 2,5 por lado
    expect(fr[0].ancho === 487 || fr[0].largo === 487).toBe(true);
    expect(de(a, 'Puerta')).toHaveLength(1);
    expect(medidas(a, 'Puerta')[0][0]).toBe(776);
  });
  it('el vidrio no va a la lista de corte', () => {
    const p = proyectoNuevo({ nombre: 'x' }); agregarModulo(p, 'alto_vidrio');
    expect(calcularDespiece(p).total.some((f) => f.nombre === 'Puerta')).toBe(false);
    expect(armar(p.modulos[0]).accesorios.find((q) => q.nombre === 'Puerta de vidrio con marco')!.unidad).toBe('m²');
  });
});

describe('herrajes por marca', () => {
  it('Hettich usa su tabla y sus medidas de riel', () => {
    expect([bisagrasPara(950, 400), bisagrasPara(950, 400, 600, 'hettich')]).toEqual([3, 2]);
    expect([rielPara(280), rielPara(280, 'hettich')]).toEqual([250, null]);
    const a = armar(traer('cajonera', { marca: 'hettich', holguras: { ...PARAMETROS.holguras, rielLado: 12.7, rielFondo: 4 } }));
    expect(a.accesorios.map((q) => q.nombre)).toContain('Riel para cajón de 500 mm (Hettich KA 4532 Silent System)');
  });
  it('toda marca tiene bisagra y riel con nombre', () => {
    for (const [k, q] of Object.entries(MARCAS)) if (k !== 'ninguna') expect([k, !!q.ref.recta, !!q.ref.riel]).toEqual([k, true, true]);
  });
});

describe('parámetros del taller', () => {
  it('con los de fábrica nada cambia', () => {
    for (const f of FAMILIAS_BASE) { const m = moduloDeFamilia(f); expect([f.nombre, armar(conParametros(m, PARAMETROS))]).toEqual([f.nombre, armar(m)]); }
  });
  it('cambian la construcción y las medidas de cocina, y toda la biblioteca sigue armando', () => {
    const p = con({ espesor: 15, espesorFrente: 15, marca: 'hettich', holguras: { ...PARAMETROS.holguras, rielLado: 12.7, rielFondo: 4 }, medidas: { ...PARAMETROS.medidas, altoBajo: 920, alturaAltos: 1550, altoAlto: 800, altoTorre: 2350 } });
    const b = conParametros(traer('base'), p), a = conParametros(traer('elevable_paralelo'), p), t = conParametros(traer('torre'), p);
    expect([b.alto, b.espesor, b.marca]).toEqual([920, 15, 'hettich']);
    expect([a.alto, a.y + a.alto, t.alto]).toEqual([450, 2350, 2350]);
    expect(conParametros(traer('panel_bajo'), p).ancho).toBe(15);
    expect(conParametros(traer('campana'), p).y).toBe(1570);
    expect(FAMILIAS_BASE.flatMap((f) => errores(conParametros(moduloDeFamilia(f), p)).map((x) => `${f.nombre}: ${x}`))).toEqual([]);
  });
  it('lo guardado se lee sano', () => {
    expect(leerParametros(null)).toEqual(PARAMETROS);
    expect(leerParametros(JSON.parse(JSON.stringify(PARAMETROS)))).toEqual(PARAMETROS);
    const p = leerParametros({ espesor: 999, marca: 'x', medidas: { altoBajo: -4 } });
    expect([p.espesor, p.marca, p.medidas.altoBajo]).toEqual([18, 'ninguna', 700]);
  });
  it('toda ficha nombrada existe', () => {
    for (const f of FAMILIAS_BASE) for (const id of [f.modulo.equipo, f.modulo.enMeson?.ficha, ...f.modulo.zonas.flatMap((z) => z.niveles.map((n) => n.equipo))]) if (id) expect(FICHAS[id]).toBeTruthy();
  });
});
