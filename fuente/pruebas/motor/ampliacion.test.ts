// Las variantes nuevas: mínima, intermedia y máxima, de la geometría a la propuesta.
import { describe, expect, it } from 'vitest';
import {
  agregarModulo, AMPLIACION, armar, BIBLIOTECA_102, calcularDespiece, codigoPieza, conParametros, cotizar, despieceCSV, FAMILIAS_BASE, FAMILIAS_V1, leerParametros, leerProyecto, leerTextoProyecto, moduloDeFamilia,
  pasosArmado, piezasDelProyecto, planCorte, primerCruce, proyectoNuevo, traerVersion, PARAMETROS, verificarPlan, VERSION_AMPLIACION, type Modulo, type Proyecto,
} from '../../src/motor';
import { errores } from './ayuda';

const familia = (clave: string) => FAMILIAS_BASE.find((f) => f.id === `base:${clave}`)!;
const cuarto = { ancho: 9000, fondo: 5000, alto: 3000 };
const enMedida = (m: Modulo, q: 0 | 0.5 | 1): Modulo => {
  const v = ([a, b]: [number, number]) => Math.round(a + (b - a) * q), r = m.rango!;
  return { ...m, ancho: v(r.ancho), alto: v(r.alto) + (m.cubierta === 'ninguna' ? 0 : m.espesorCubierta), fondo: v(r.fondo) };
};
const conUno = (m: Modulo): Proyecto => { const p = proyectoNuevo({ nombre: 'x', ambiente: cuarto }); p.modulos = [m]; p.precios = { ...p.precios, laminas: { 'blanco|18': 200000, 'rovere|18': 300000, 'blanco|6': 90000 }, manoObraModulo: 100000 }; return p; };
const TAMANOS = [['mínima', 0], ['intermedia', 0.5], ['máxima', 1]] as const;

describe('ampliación de la biblioteca', () => {
  it('cada una trae su registro completo y un código que no existía', () => {
    const viejos = new Set(BIBLIOTECA_102.map((q) => q.ref));
    for (const q of AMPLIACION) {
      expect([q.ref, viejos.has(q.ref)]).toEqual([q.ref, false]);
      expect(viejos.has(q.registro.familia) || q.registro.familia === 'MI06').toBe(true);
      expect(q.registro.referencia.pagina).toBeGreaterThan(0);
      expect([q.registro.version, !!q.registro.geometria, !!q.registro.herrajes, !!q.p.modulo.rango]).toEqual([VERSION_AMPLIACION, true, true, true]);
      expect(FAMILIAS_V1.some((f) => f.id === `base:${q.p.clave}`)).toBe(false);
    }
    expect(new Set(AMPLIACION.map((q) => q.ref)).size).toBe(AMPLIACION.length);
  });
  describe.each(AMPLIACION.map((q) => [`${q.ref} ${q.p.nombre}`, q.p.clave] as const))('%s', (_, clave) => {
    it.each(TAMANOS)('%s: se arma, se corta, se cobra y se guarda completa', (_t, q) => {
      const g = enMedida(moduloDeFamilia(familia(clave)), q);
      // en su alto mínimo, a estas dos la gola les deja una caja de menos de 60: se dice, y con manija sí se hacen
      const bajita = q === 0 && ['am_cajonera_escalonada', 'am_cajonera_cuatro'].includes(clave);
      if (bajita) expect(errores(g).join()).toMatch(/Con gola, una caja de cajón queda de/);
      const m: Modulo = bajita ? { ...g, apertura: 'manija' } : g, a = armar(m), p = conUno(m);
      expect(errores(m)).toEqual([]);
      expect(primerCruce(a.piezas)).toBeNull();
      expect(new Set(a.piezas.map((x) => x.id)).size).toBe(a.piezas.length);
      expect(a.piezas.every((x) => x.largo > 0 && x.ancho > 0 && x.espesor > 0)).toBe(true);
      // ninguna pieza se sale del ancho ni del alto del mueble
      expect(a.piezas.filter((x) => x.caja.x < -0.05 || x.caja.x + x.caja.dx > m.ancho + 0.05 || x.caja.y + x.caja.dy > m.alto + 0.05).map((x) => x.nombre)).toEqual([]);
      // modelo = despiece = plan de corte, código por código
      const corte = a.piezas.filter((x) => !x.fueraDeCorte), codigos = corte.map((x) => codigoPieza(m, x)).sort(), plan = planCorte(p);
      const d = calcularDespiece(p);
      expect(d.total.reduce((s, x) => s + x.cantidad, 0)).toBe(corte.length);
      expect(piezasDelProyecto(p).map((x) => x.codigo).sort()).toEqual(codigos);
      expect(plan.flatMap((x) => x.hojas.flatMap((h) => h.puestas.map((y) => y.de.codigo))).sort()).toEqual(codigos);
      expect(verificarPlan(p, plan)).toEqual([]);
      // el armado nombra cada pieza y cada herraje
      const pasos = pasosArmado(m);
      expect(pasos.flatMap((x) => x.codigos).sort()).toEqual(codigos);
      expect(pasos.flatMap((x) => x.herrajes)).toHaveLength(a.accesorios.length);
      // herrajes: los mismos en despiece y cotización
      expect(d.accesorios).toEqual([...a.accesorios].sort((x, y) => d.accesorios.findIndex((z) => z.nombre === x.nombre) - d.accesorios.findIndex((z) => z.nombre === y.nombre)));
      const c = cotizar(p);
      expect(c.costo).toBeGreaterThan(0);
      expect(c.accesorios.map((r) => r.nombre).sort()).toEqual(d.accesorios.map((r) => r.nombre).sort());
      for (const x of d.accesorios) expect(despieceCSV(p)).toContain(x.nombre);
      // guardar, cerrar, abrir
      const otra = leerTextoProyecto(JSON.stringify(p));
      expect(otra.modulos).toEqual(p.modulos);
      expect(calcularDespiece(otra)).toEqual(d);
    });
    it('cambiar de medida cambia sus piezas; salirse del rango se rechaza', () => {
      const m = moduloDeFamilia(familia(clave)), l = (x: Modulo) => armar(x).piezas.map((q) => [q.nombre, q.largo, q.ancho]);
      expect(l(enMedida(m, 1))).not.toEqual(l(enMedida(m, 0)));
      const r = m.rango!;
      expect(errores({ ...m, ancho: r.ancho[1] + 5 }).join(' ')).toMatch(/se hace de .* de ancho|El ancho debe/);
      expect(errores({ ...m, fondo: r.fondo[1] + 5 }).join(' ')).toMatch(/se hace de .* de fondo|El fondo debe/);
    });
  });
  it('los frentes escalonados guardan su proporción y llenan justo el alto', () => {
    for (const alto of [720, 900, 1020]) {
      const m = { ...moduloDeFamilia(familia('am_cajonera_escalonada')), alto }, f = armar(m).piezas.filter((q) => q.nombre === 'Frente de cajón').map((q) => q.largo);
      // a mano: de 102 a H − 50, menos dos golas de 30
      expect(f.reduce((s, x) => s + x, 0)).toBeCloseTo(alto - 20 - 152 - 60, 0);
      expect(f[0] / f[2]).toBeCloseTo(285 / 141, 1);
    }
  });
});

describe('versiones', () => {
  it('un proyecto de la 3.0 se abre igual, pieza por pieza, y conserva su receta', () => {
    for (const f of FAMILIAS_V1) {
      const p = proyectoNuevo({ nombre: 'viejo', ambiente: cuarto }); agregarModulo(p, f);
      const antes = calcularDespiece(p), q = leerProyecto(JSON.parse(JSON.stringify({ ...p, version: 2 })));
      expect([f.nombre, q.version, q.modulos[0].familia?.version, q.modulos[0].linea]).toEqual([f.nombre, 5, 1, undefined]);
      expect(calcularDespiece(q)).toEqual(antes);
    }
  });
  it('traer la receta de la biblioteca es decisión del usuario y conserva sitio y tamaño', () => {
    const p = proyectoNuevo({ nombre: 'x', ambiente: cuarto }), m = agregarModulo(p, FAMILIAS_V1.find((f) => f.id === 'base:base')!, { ancho: 700 });
    const n = traerVersion(m, familia('base'));
    expect([n.familia?.version, n.ancho, n.x, n.id, n.linea]).toEqual([2, 700, m.x, m.id, 'bajo']);
    expect(errores(n)).toEqual([]);
  });
  it('un proyecto hecho con una versión posterior se rechaza con mensaje', () => {
    expect(() => leerProyecto({ ...proyectoNuevo({ nombre: 'x' }), version: 6 })).toThrow('versión más nueva');
  });
  it('los parámetros guardados en la 3.0 no le quitan la gola a la biblioteca', () => {
    const { rev: _, ...viejos } = { ...PARAMETROS, apertura: 'manija', fondoCajon: 'delgado', marca: 'blum' }, p = leerParametros(viejos);
    expect([p.apertura, p.fondoCajon, p.marca]).toEqual([null, null, 'blum']);
    expect(conParametros(moduloDeFamilia(familia('base')), p).apertura).toBe('gola');
    expect(leerParametros({ ...PARAMETROS, apertura: 'manija' }).apertura).toBe('manija');
  });
});

describe('combinaciones que no van', () => {
  const m = (c: string, q: Partial<Modulo>) => errores({ ...moduloDeFamilia(familia(c)), ...q }).join(' ');
  it('se rechazan y dicen qué hacer', () => {
    expect(m('aereo', { apertura: 'gola' })).toContain('La gola solo va');
    expect(m('base', { apertura: 'larga' })).toContain('solo va en los altos');
    expect(m('am_torre_media', { ancho: 600, fondo: 460 })).toBe('');
    expect(m('am_estufa_2hondos', { fondo: 500 })).toContain('de 520 a 700');
    expect(m('colgador_largo', { maletero: { alto: 2200, puertas: 2 } })).toMatch(/maletero|No hay alto/);
    expect(m('cajonera', { zonas: [{ ...moduloDeFamilia(familia('am_cajonera_escalonada')).zonas[0], niveles: [{ ...moduloDeFamilia(familia('am_cajonera_escalonada')).zonas[0].niveles[0], cajones: 2 }] }] })).toContain('no corresponden');
  });
  it('sin gola, los bajos siguen armando y llevan terminación', () => {
    for (const c of ['base', 'cajonera', 'cajon_puertas', 'am_cajonera_cuatro', 'fregadero', 'bajo_estufa', 'canecas']) for (const apertura of ['manija', 'push'] as const) {
      const q = { ...moduloDeFamilia(familia(c)), apertura }, a = armar(q);
      expect([c, errores(q), primerCruce(a.piezas), a.piezas.some((x) => x.nombre === 'Terminación'), a.piezas.some((x) => x.rol === 'gola')]).toEqual([c, [], null, true, false]);
    }
  });
});
