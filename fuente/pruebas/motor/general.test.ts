// Los proyectos piloto comprueban el motor; no lo definen. Aquí corre toda la
// biblioteca: cada capacidad depende de lo que el mueble lleva, nunca de cómo se
// llama, de su familia ni de sus medidas.
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  agregarModulo, armar, codigoPieza, cotizar, despieceCSV, equiposDe, estadoTaller, FAMILIAS_BASE, FAMILIAS_V1, faltasDiseno, faltasPropuesta, faltasTaller, familiaDesdeModulo, HUMEDA_VACIA,
  huellaTaller, leerTextoProyecto, moduloDeFamilia, pasosArmado, pideHumeda, planCorte, proyectoNuevo, traerVersion, type Proyecto,
} from '../../src/motor';
import { describir } from '../../src/exportar/describir';
import { contestar } from './ayuda';

const src = new URL('../../src/', import.meta.url);
const archivos = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /\.tsx?$/.test(f)).map((f) => [f, readFileSync(new URL(f, src), 'utf8')] as const);
const DATOS = [...FAMILIAS_BASE.map((f) => [`${f.id} v${f.version}`, f] as const), ...FAMILIAS_V1.map((f) => [`${f.id} v1`, f] as const)];
const conUno = (f: (typeof FAMILIAS_BASE)[number]) => { const p = proyectoNuevo({ nombre: 'x', ambiente: { ancho: 5000, fondo: 4000, alto: 2700 } }); agregarModulo(p, f); return p; };
const volver = (p: Proyecto) => leerTextoProyecto(JSON.stringify(p));

describe('nada está hecho para un proyecto', () => {
  it('el código no nombra proyectos, clientes ni muebles de los pilotos', () => {
    const nombres = ['CLN-F', 'KLA-F'].flatMap((n) => { const p = leerTextoProyecto(readFileSync(new URL(`../datos/${n}.json`, import.meta.url), 'utf8')); return [n, p.cliente.nombre, ...p.modulos.map((m) => m.nombre)]; }).filter((n) => !/^R\d Relleno$/.test(n));
    for (const [f, s] of archivos) for (const n of nombres) expect([f, n, s.includes(n)]).toEqual([f, n, false]);
    for (const [f, s] of archivos) expect([f, /\b(CLN|KLA)-[FMD]\b/.test(s)]).toEqual([f, false]);
  });
  it('ninguna regla pregunta por una familia; la única excepción abre torres de nevera de antes de la 5.2', () => {
    const usa = archivos.filter(([f]) => !/^vistas/.test(f)).flatMap(([f, s]) => [...s.matchAll(/familia\??\.(?:id|nombre)\s*[!=]==\s*'[^']*'/g)].map((q) => `${f}: ${q[0]}`));
    expect(usa).toEqual(["motor/nevera.ts: familia?.id === 'base:torre_nevera'"]);
  });
  it.each(DATOS)('%s: con otro nombre y sin familia sale igual', (id, f) => {
    if (id === 'base:torre_nevera v1') return; // la excepción de arriba
    const m = moduloDeFamilia(f), a = armar(m), b = armar({ ...m, id: 'otro', nombre: 'Otro nombre', familia: null });
    const sin = (x: typeof a) => JSON.parse(JSON.stringify(x).replaceAll(m.id, 'ID').replaceAll('otro', 'ID'));
    expect(sin(b)).toEqual(sin(a));
  });
});

describe('de cada familia sale lo mismo en diseño, corte, herrajes, costo y papeles', () => {
  it.each(FAMILIAS_BASE.map((f) => [f.id, f] as const))('%s', (_, f) => {
    const p = contestar(conUno(f));
    const q = volver(p), [m] = q.modulos, a = armar(m);
    expect(huellaTaller(q)).toBe(huellaTaller(p));
    const cods = a.piezas.filter((x) => !x.fueraDeCorte).map((x) => codigoPieza(m, x)).sort();
    const csv = despieceCSV(q), enPlan = planCorte(q).flatMap((g) => [...g.hojas.flatMap((l) => l.puestas.map((x) => x.de.codigo)), ...g.fuera.map((x) => x.codigo)]).sort();
    expect(enPlan).toEqual(cods);
    expect([...new Set(csv.replace(/Identificación del diseño: [\w-]+/, '').match(/\bM\d+-\d\d\b/g) ?? [])].sort()).toEqual(cods);
    const enPasos = pasosArmado(m).flatMap((s) => s.piezas).filter((x) => !x.fueraDeCorte).map((x) => codigoPieza(m, x));
    expect([...new Set(enPasos)].sort()).toEqual(cods);
    const cobra = JSON.stringify(cotizar(q));
    for (const h of a.accesorios) { expect(csv).toContain(h.nombre); expect(cobra).toContain(JSON.stringify(h.nombre).slice(1, -1)); }
  });
});

describe('la zona húmeda es de cualquier mueble con agua, no solo del lavaplatos', () => {
  const conAgua = FAMILIAS_BASE.filter((f) => pideHumeda(moduloDeFamilia(f)));
  it('la biblioteca trae de cocina y de baño', () => {
    expect([...new Set(conAgua.map((f) => f.ambiente))].sort()).toEqual(['Baño', 'Cocina']);
    for (const f of FAMILIAS_BASE.filter((q) => q.categoria === 'Lavamanos')) expect([f.id, conAgua.includes(f)]).toEqual([f.id, true]);
  });
  it.each(conAgua.map((f) => [f.id, f] as const))('%s: pregunta, bloquea y, contestada, llega al corte, a los herrajes y al armado', (_, f) => {
    const p = contestar(conUno(f)), [m] = p.modulos; delete m.humeda;
    for (const l of [faltasPropuesta(p), faltasTaller(p)]) expect(l.join()).toContain('zona húmeda');
    m.humeda = { ...HUMEDA_VACIA, rh: 'base', base: 'si', recortes: 'si', sellador: 'El del taller', protector: 'aluminio' };
    const a = armar(volver(p).modulos[0]);
    expect(faltasTaller(p).join()).not.toContain('zona húmeda');
    for (const b of a.piezas) expect([b.nombre, /\+?rh/i.test(b.material)]).toEqual([b.nombre, b.rol === 'base']);
    expect(a.accesorios.map((h) => h.nombre).join()).toMatch(/Sellado de la base.*Sellado de recortes.*Protector de aluminio/);
    expect(a.accesorios.every((h) => h.cantidad > 0)).toBe(true);
    expect(pasosArmado(m).some((s) => s.titulo === 'Zona húmeda')).toBe(true);
    expect(equiposDe(m).some((q) => /Grifería/.test(q.nombre))).toBe(true);
    expect(describir(m)).toContain('protector de aluminio');
  });
});

describe('lo que la aplicación no sabe hacer se dice y no se fabrica', () => {
  // un mueble de cada tipo, también los remates y los equipos
  const uno = [...new Map(FAMILIAS_BASE.map((f) => [f.modulo.tipo, f])).values()];
  it.each(uno.map((f) => [f.modulo.tipo, f] as const))('%s', (_, f) => {
    const p = contestar(conUno(f)), [m] = p.modulos;
    const antes = faltasTaller(p); m.especial = 'Costado con recorte por la viga';
    const q = volver(p); expect(q.modulos[0].especial).toBe(m.especial);
    for (const l of [faltasDiseno(q), faltasPropuesta(q), faltasTaller(q)]) expect(l.join()).toContain('recorte por la viga');
    expect(armar(q.modulos[0]).avisos.map((a) => a.texto).join()).toContain('recorte por la viga');
    q.aprobado = { cuando: '2026-12-25T00:00:00.000Z', huella: huellaTaller(q) } as Proyecto['aprobado'];
    expect(faltasTaller(q).length).toBeGreaterThan(antes.length); expect(estadoTaller(q)).not.toBe('aprobado');
    expect(despieceCSV(q)).toContain('BORRADOR · NO CORTAR');
    // se queda al guardarlo en la biblioteca y al traer una versión nueva
    expect(familiaDesdeModulo(m, {}, []).modulo.especial).toBe(m.especial); expect(traerVersion(m, f).especial).toBe(m.especial);
  });
});
