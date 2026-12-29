import { describe, expect, it } from 'vitest';
import {
  agregarModulo, ambienteNuevo, ajustarEnPared, ajustarPosicion, ArchivoInvalido, armar, aMundo, buscarSitio, cajaMundo, duplicarModulo, enPared, fondoTotal, girar, leerProyecto, leerTextoProyecto,
  moverEnPared, nombreLibre, pegarAPared, proyectoEjemplo, proyectoNuevo, revisarAmbiente, type Giro,
} from '../../src/motor';
import { lisa } from './ayuda';

const cuarto = ambienteNuevo({ ancho: 3000, fondo: 2500, alto: 2400 });

describe('ambiente', () => {
  it('la biblioteca coloca los muebles seguidos y sin montarlos', () => {
    const p = proyectoNuevo({ nombre: 'x', ambiente: cuarto });
    for (const c of ['base', 'torre', 'aereo', 'cajonera', 'tv']) agregarModulo(p, c);
    expect(revisarAmbiente(p)).toEqual([]);
    expect(p.modulos.slice(0, 3).map((m) => m.x)).toEqual([0, 800, 0]);
  });
  it('avisa si se montan o se salen, y dice cuánto', () => {
    const a = { ...lisa(), id: 'a', nombre: 'A' }, b = { ...lisa(), id: 'b', nombre: 'B', x: 790 };
    expect(revisarAmbiente({ ambiente: cuarto, modulos: [a, b] })[0].texto).toMatch(/se montan/);
    expect(revisarAmbiente({ ambiente: cuarto, modulos: [a, { ...b, x: 800 }] })).toEqual([]);
    expect(revisarAmbiente({ ambiente: cuarto, modulos: [{ ...a, x: 2300 }] })[0].texto).toMatch(/100 mm por la pared derecha/);
    expect(revisarAmbiente({ ambiente: { ...cuarto, alto: 600 }, modulos: [a] })[0].texto).toMatch(/techo/);
  });
  it('un aéreo sobre un bajo no es un choque', () => {
    expect(revisarAmbiente({ ambiente: cuarto, modulos: [{ ...lisa(), id: 'a' }, { ...lisa(), id: 'b', y: 1500 }] })).toEqual([]);
  });
  it('el imán pega al vecino y a la pared, y nunca saca el mueble', () => {
    const a = { ...lisa(), id: 'a' }, b = { ...lisa(), id: 'b' };
    expect(ajustarPosicion(b, { x: 840, z: 35 }, [a, b], cuarto)).toEqual({ x: 800, z: 0 });
    expect(ajustarPosicion(b, { x: 1234, z: 800 }, [a, b], cuarto)).toEqual({ x: 1230, z: 800 });
    expect(ajustarPosicion(b, { x: 9000, z: -500 }, [a, b], cuarto)).toEqual({ x: 2200, z: 0 });
    expect(ajustarEnPared(b, { u: 780, y: 720 }, [a, b], cuarto)).toEqual({ u: 800, y: 700 });
  });
  it.each([0, 90, 180, 270] as Giro[])('con giro %s las piezas caen dentro de la huella y la pared va y vuelve', (giro) => {
    const m = { ...lisa({}, { puertas: 1 }), giro };
    Object.assign(m, pegarAPared({ ...m, x: 500, z: 500 }, cuarto));
    expect(revisarAmbiente({ ambiente: cuarto, modulos: [m] })).toEqual([]);
    const h = cajaMundo(m);
    for (const p of armar(m).piezas) {
      const c = aMundo(m, p.caja);
      expect(c.x).toBeGreaterThanOrEqual(h.x - 0.01); expect(c.x + c.dx).toBeLessThanOrEqual(h.x + h.dx + 0.01);
      expect(c.z).toBeGreaterThanOrEqual(h.z - 0.01); expect(c.z + c.dz).toBeLessThanOrEqual(h.z + h.dz + 0.01);
    }
    const u = enPared(m, cuarto);
    expect(moverEnPared(m, cuarto, u)).toEqual({ x: m.x, z: m.z });
  });
  it('girar cuatro veces deja el mismo giro y nunca lo saca del cuarto', () => {
    let m = { ...lisa(), x: 0, z: 0 };
    for (let k = 0; k < 4; k++) { m = { ...m, ...girar(m, cuarto) }; expect(revisarAmbiente({ ambiente: cuarto, modulos: [m] })).toEqual([]); }
    expect(m.giro).toBe(0);
  });
  it('cuando la pared del fondo se llena sigue con la izquierda', () => {
    const lleno = { ...lisa({ ancho: 3000 }), id: 'a' };
    expect(buscarSitio(lisa(), [lleno], cuarto)).toEqual({ x: 0, z: 400, giro: 90 });
  });
  it('las puertas y el vuelo cuentan en el fondo total', () => {
    expect(fondoTotal(lisa())).toBe(400);
    expect(fondoTotal(lisa({}, { puertas: 1 }))).toBe(418);
    expect(fondoTotal(lisa({ cubierta: 'piedra', vueloCubierta: 30 }, { puertas: 1 }))).toBe(430);
  });
});

describe('proyecto', () => {
  it('ir y volver por JSON no cambia nada', () => {
    const p = proyectoEjemplo();
    expect(leerTextoProyecto(JSON.stringify(p))).toEqual(p);
  });
  it('el ejemplo no tiene errores ni avisos', () => {
    const p = proyectoEjemplo();
    expect(revisarAmbiente(p)).toEqual([]);
    expect(p.modulos.flatMap((m) => armar(m).avisos)).toEqual([]);
    expect(new Set(p.modulos.map((m) => m.tipo)).size).toBeGreaterThanOrEqual(5);
  });
  it('duplicar da otro nombre, otro sitio y no comparte datos', () => {
    const p = proyectoNuevo({ nombre: 'x' });
    const a = agregarModulo(p, 'base'), b = duplicarModulo(p, a.id)!;
    b.zonas[0].niveles[0].entrepanos = 5;
    expect([b.nombre, b.x, a.zonas[0].niveles[0].entrepanos]).toEqual(['Módulo base 2', 800, 1]);
  });
  it('los nombres repetidos se numeran sin dañar números que ya traían', () => {
    expect(nombreLibre('Base', ['Base', 'Base 2'])).toBe('Base 3');
    expect(nombreLibre('Base 2', ['Base', 'Base 2'])).toBe('Base 3');
    expect(nombreLibre('Apto 302', ['Apto 302'])).toBe('Apto 302 2');
  });
  it.each([['texto suelto', 'hola'], ['otra cosa', '{"a":1}'], ['mueble dañado', '{"ambiente":{},"modulos":[5]}'], ['mueble sin medidas', '{"ambiente":{},"modulos":[{"nombre":"x"}]}'], ['versión futura', '{"version":9,"ambiente":{},"modulos":[]}']])('rechaza %s con un mensaje', (_, t) => {
    expect(() => leerTextoProyecto(t)).toThrow(ArchivoInvalido);
  });
  it('completa lo que falta y no deja identificadores repetidos', () => {
    const p = leerProyecto({ ambiente: { ancho: -5 }, modulos: [{ id: 'a', tipo: 'closet', ancho: 900, alto: 2000, fondo: 600 }, { id: 'a', ancho: 500, alto: 700, fondo: 500, materialCaja: 'no existe' }] });
    expect(p.ambiente).toMatchObject({ ancho: 500, fondo: 3000, alto: 2400 });
    expect(p.modulos[0].id).not.toBe(p.modulos[1].id);
    expect(p.modulos[1].materialCaja).toBe('blanco');
  });
});
