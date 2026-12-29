import { describe, expect, it } from 'vitest';
import {
  FAMILIAS_V1,
  agregarModulo, armar, calcularDespiece, copiar, cotizar, crearVariante, duplicarFamilia, familiaDesdeModulo, familiaUsada, leerFamilia, leerTextoFamilias, leerTextoProyecto,
  moduloDeFamilia, nuevaVersion, proyectoNuevo, traerVersion, zonaNueva, ArchivoInvalido, REGLAS_TALLER,
} from '../../src/motor';
import { avisos, cuantos, de, errores, lisa, medidas } from './ayuda';

const base = FAMILIAS_V1.find((f) => f.id === 'base:base')!;
const cuarto = { ancho: 5000, fondo: 3000, alto: 2500 };

describe('familias', () => {
  it('las que trae la aplicación dan los mismos muebles de siempre', () => {
    for (const f of FAMILIAS_V1) expect([f.nombre, armar(moduloDeFamilia(f)).avisos]).toEqual([f.nombre, []]);
  });
  it('duplicar y crear variante no comparten datos con la original', () => {
    const d = duplicarFamilia(base, [base.nombre]), v = crearVariante(base, [base.nombre]);
    d.modulo.ancho = 1; v.modulo.zonas[0].niveles[0].entrepanos = 9;
    expect([base.modulo.ancho, base.modulo.zonas[0].niveles[0].entrepanos]).toEqual([800, 1]);
    expect([d.nombre, d.varianteDe, d.propia, v.varianteDe]).toEqual(['Módulo base 2', null, true, base.id]);
    expect(crearVariante(v, []).varianteDe).toBe(base.id); // la variante de una variante sigue en el mismo grupo
  });

  // Prueba obligatoria de la fase 1
  it('variante propia → proyecto nuevo → cambiar medidas → cambian piezas, herrajes y costo', () => {
    let v = crearVariante(base, []);
    v = nuevaVersion(v, { nombre: 'Bajo 15 mm con cajón', modulo: { ...v.modulo, espesor: 15, materialFrente: 'nogal_europeo', reglas: { ...REGLAS_TALLER, amarre: 100 }, zonas: [zonaNueva({ puertas: 2, entrepanos: 1, cajones: 1, altoCajones: 150, cajonesArriba: true })] } });
    v = leerFamilia(JSON.parse(JSON.stringify(v))); // guardada y vuelta a leer
    const p = proyectoNuevo({ nombre: 'Nuevo', ambiente: cuarto });
    p.precios = { ...p.precios, laminas: { 'blanco|15': 200000, 'nogal_europeo|18': 300000 }, accesorios: { 'Bisagra recta': 5000 }, manoObraModulo: 100000 };
    const m = agregarModulo(p, v);
    expect(errores(m)).toEqual([]);
    // a mano, 800 de ancho: base 800 − 30 = 770; amarre 770 × 100; frente (800 − 4) = 796; puertas 396
    expect([medidas(m, 'Base')[0], medidas(m, 'Amarre superior')[0]]).toEqual([[770, 560, 15], [770, 100, 15]]);
    expect([de(m, 'Frente de cajón')[0].ancho, de(m, 'Puerta')[0].ancho, cuantos(m, 'Bisagra recta')]).toEqual([796, 396, 4]);
    const antes = cotizar(p), piezas = calcularDespiece(p).total;
    Object.assign(m, { ancho: 1000, alto: 1200 });
    // a mano, 1000 × 1200: base 970; puertas (996 − 4) ÷ 2 = 496. Alto: techo 1180, por dentro 115 a 1165;
    // cierre en 1165 − 150 − 15 = 1000; corte en 1007,5; puerta de 102 a 1005,5 = 903,5 → 3 bisagras
    expect(medidas(m, 'Base')[0]).toEqual([970, 560, 15]);
    expect(medidas(m, 'Puerta')).toEqual([[903.5, 496, 18], [903.5, 496, 18]]);
    expect(cuantos(m, 'Bisagra recta')).toBe(6);
    expect(medidas(m, 'Entrepaño')[0][0]).toBe(970);
    expect(armar(m).zonas[0]).toMatchObject({ x0: 15, x1: 985 });
    const luego = cotizar(p);
    expect(calcularDespiece(p).total).not.toEqual(piezas);
    expect(luego.costo).toBeGreaterThan(antes.costo);
    expect(luego.accesorios.find((r) => r.nombre === 'Bisagra recta')!.total).toBe(30000);
  });

  it('editar o borrar la familia no toca los muebles ya puestos, y el proyecto recuerda su versión', () => {
    const f = crearVariante(base, []);
    const p = proyectoNuevo({ nombre: 'Viejo', ambiente: cuarto });
    const m = agregarModulo(p, f);
    const foto = copiar(calcularDespiece(p));
    const f2 = nuevaVersion(f, { modulo: { ...f.modulo, espesor: 25, alto: 700 } });
    expect(f2.version).toBe(2);
    expect(calcularDespiece(p)).toEqual(foto);
    const abierto = leerTextoProyecto(JSON.stringify(p)); // sin biblioteca: la familia pudo haberse borrado
    expect(calcularDespiece(abierto)).toEqual(foto);
    expect(familiaUsada(abierto, abierto.modulos[0])).toMatchObject({ id: f.id, version: 1, modulo: { espesor: 18 } });
    // dos versiones de la misma familia conviven
    const m2 = agregarModulo(p, f2);
    expect(p.familias.map((q) => q.version)).toEqual([1, 2]);
    expect([m.espesor, m2.espesor]).toEqual([18, 25]);
    agregarModulo(p, f2);
    expect(p.familias).toHaveLength(2);
  });
  it('traer la versión nueva es a pedido y respeta sitio, nombre y tamaño', () => {
    const f = crearVariante(base, []), m = { ...moduloDeFamilia(f), nombre: 'El mío', x: 300, ancho: 650 };
    const n = traerVersion(m, nuevaVersion(f, { modulo: { ...f.modulo, espesor: 25 } }));
    expect(n).toMatchObject({ id: m.id, nombre: 'El mío', x: 300, ancho: 650, espesor: 25, familia: { version: 2 } });
  });
  it('un mueble ya ajustado se puede guardar como familia', () => {
    const f = familiaDesdeModulo({ ...lisa({ ancho: 777 }), x: 900, giro: 90 }, { nombre: 'Caja 777', ambiente: 'Sala' }, []);
    expect(moduloDeFamilia(f)).toMatchObject({ nombre: 'Caja 777', ancho: 777, x: 0, giro: 0 });
  });
  it('la biblioteca se exporta y se importa; lo ajeno se rechaza', () => {
    const f = { ...crearVariante(base, []), imagen: 'data:image/jpeg;base64,/9j/4AA=' };
    expect(leerTextoFamilias(JSON.stringify({ familias: [f] }))).toEqual([f]);
    expect(leerFamilia({ ...f, imagen: 'https://ejemplo.com/a.jpg' }).imagen).toBeNull();
    for (const t of ['hola', '{"a":1}', JSON.stringify(proyectoNuevo({ nombre: 'x' })), '{"familias":[{"nombre":"x"}]}']) expect(() => leerTextoFamilias(t)).toThrow(ArchivoInvalido);
  });
});

describe('reglas de cada familia', () => {
  it('cambian las piezas', () => {
    const con = (r: Partial<typeof REGLAS_TALLER>, ...z: Parameters<typeof lisa>[1][]) => lisa({ reglas: { ...REGLAS_TALLER, ...r }, trasero: 'ranurado', espesorTrasero: 6, fondo: 560 }, ...(z as object[]));
    expect(medidas(con({ ranura: 8 }), 'Trasero')).toEqual([[680, 780, 6]]);
    expect(medidas(con({ cajaBajoFrente: 40, cajaSobreFrente: 30 }, { cajones: 3 }), 'Cajón: costado')[2][1]).toBe(229.3 - 70);
    expect(avisos(con({ luzEntrepano: 700 }, { entrepanos: 1 }))[0]).toMatch(/se pueden colgar/);
    expect(errores(con({ ranura: 20 })).join()).toMatch(/atraviesa/);
    expect(errores(con({ apoyoCada: 0 })).join()).toMatch(/regla de taller/);
  });
  it('avisa cuando se sale de las medidas de la familia', () => {
    const m = lisa({ rango: { ancho: [300, 700], alto: [300, 900], fondo: [200, 600] } });
    expect(avisos(m)).toEqual(['Este mueble se hace de 300 a 700 mm de ancho y tiene 800.']);
  });
});
