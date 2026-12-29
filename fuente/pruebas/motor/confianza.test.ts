// Aperturas, servicios, qué está completo y qué se pierde al leer un archivo.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { agregarModulo, ajustesAlLeer, estadoTaller, faltasPropuesta, faltasTaller, huellaTaller, leerTextoProyecto, proyectoEjemplo, proyectoNuevo, revisarAmbiente, revisarAperturas, type Proyecto } from '../../src/motor';
import { contestar, deCliente, respuestas } from './ayuda';

const cuarto = (c: object = {}) => proyectoNuevo({ nombre: 'x', ambiente: { ancho: 3000, fondo: 3000, alto: 2400, ...c } });
const textos = (p: Proyecto) => revisarAperturas({ ...p, modulos: [...p.modulos] }).map((a) => a.texto);
const listo = () => { const p = contestar(deCliente(proyectoEjemplo())); p.taller = { nombre: 'Taller', nit: '', telefono: '300', correo: '', direccion: '', web: '', logo: null }; return p; };

describe('aperturas', () => {
  it('en un cuarto amplio no molesta', () => { const p = cuarto(); agregarModulo(p, 'cajonera'); agregarModulo(p, 'base'); expect(textos(p)).toEqual([]); });
  it('una columna delante de los cajones se avisa con cuánto hay y cuánto necesita', () => {
    const p = cuarto(), m = agregarModulo(p, 'cajonera');
    p.ambiente.obstaculos = [{ id: 'c', tipo: 'columna', nombre: 'Columna', x: m.x + 100, z: 750, y: 0, ancho: 200, fondo: 200, alto: 2400 }];
    expect(textos(p)).toHaveLength(1);
    expect(textos(p)[0]).toMatch(/el cajón choca con «Columna» al abrir: hay \d+ mm y necesita \d+/);
  });
  it('una columna al lado no estorba', () => {
    const p = cuarto(), m = agregarModulo(p, 'cajonera');
    p.ambiente.obstaculos = [{ id: 'c', tipo: 'columna', nombre: 'Columna', x: m.x + m.ancho + 1, z: 750, y: 0, ancho: 200, fondo: 200, alto: 2400 }];
    expect(textos(p)).toEqual([]);
  });
  it('un pasillo angosto se avisa en los cuatro giros', () => {
    for (const giro of [0, 90, 180, 270] as const) {
      const p = cuarto({ ancho: 800, fondo: 800 }), m = agregarModulo(p, 'base', { ancho: 600 });
      Object.assign(m, { giro, x: giro === 270 ? 800 - 578 : 0, z: giro === 180 ? 800 - 578 : 0 });
      expect(textos(p).join(), String(giro)).toMatch(/la pared de enfrente/);
    }
  });
  it('dos muebles enfrentados se avisan a los dos', () => {
    const p = cuarto({ fondo: 1400 }), a = agregarModulo(p, 'cajonera'), b = agregarModulo(p, 'cajonera');
    Object.assign(a, { x: 0, z: 0, giro: 0 }); Object.assign(b, { x: 0, z: 1400 - 578, giro: 180 });
    expect(textos(p)).toHaveLength(2);
  });
});

it('el punto de gas se guarda, se dibuja como gas y avisa si queda detrás', () => {
  const p = cuarto(), m = agregarModulo(p, 'base');
  p.ambiente.puntos = [{ id: 'g', tipo: 'gas', pared: 'fondo', desde: m.x + 200, altura: 400 }];
  expect(leerTextoProyecto(JSON.stringify(p)).ambiente.puntos[0].tipo).toBe('gas');
  expect(revisarAmbiente(p).map((a) => a.texto).join()).toMatch(/Punto de gas detrás.*técnico certificado/);
});

describe('completo o borrador', () => {
  it('el ejemplo con taller está completo', () => { expect(faltasPropuesta(listo())).toEqual([]); expect(faltasTaller(listo())).toEqual([]); });
  it('dice cada cosa que falta', () => {
    const p = proyectoEjemplo(); p.cliente.nombre = ''; p.precios.laminas = {}; p.propuesta.condiciones = 'en __ días';
    const t = faltasPropuesta(p).join('|');
    for (const x of ['nombre de su taller', 'teléfono o correo', 'nombre del cliente', 'precios', '«__»']) expect(t).toContain(x);
    p.propuesta.precio = false; expect(faltasPropuesta(p).join()).not.toContain('Cotización');
  });
  it('una pieza más grande que la lámina impide aprobar', () => { const p = listo(); agregarModulo(p, 'panel_torre', { alto: 2480, x: 0 }); p.ajustes.laminaLargo = 2000; expect(faltasTaller(p).join()).toMatch(/no salen? de la lámina/); });
  it('la aprobación se cae si cambia el diseño y aguanta si cambia el precio', () => {
    const p = listo(); p.aprobado = { cuando: '2026-12-24T00:00:00Z', huella: huellaTaller(p) };
    expect(estadoTaller(p)).toBe('borrador'); // sin confirmar lo que los planos no traen
    p.aprobado.definido = true; p.aprobado.respuestas = respuestas(p);
    expect(estadoTaller(leerTextoProyecto(JSON.stringify(p)))).toBe('aprobado');
    expect(estadoTaller({ ...p, precios: { ...p.precios, margen: 50 } })).toBe('aprobado');
    p.modulos[3].ancho += 1; expect(estadoTaller(p)).toBe('cambio');
  });
});

describe('lo que se pierde al leer', () => {
  it('nada en un proyecto sano, con todos los tipos de mueble', () => { const t = JSON.stringify(proyectoEjemplo()); expect(ajustesAlLeer(t, leerTextoProyecto(t))).toEqual([]); });
  it('dice qué se ajustó y en cuál', () => {
    const p = proyectoEjemplo() as unknown as { modulos: Record<string, unknown>[]; precios: Record<string, unknown> };
    p.modulos[2].materialFrente = 'no_hay'; p.precios.margen = 9999;
    const t = JSON.stringify(p), l = ajustesAlLeer(t, leerTextoProyecto(t));
    expect(l).toHaveLength(2); expect(l.join()).toMatch(/los precios.*acabado de los frentes/);
  });
  const dir = new URL('../../../evaluaciones/2026-12-24-seis-proyectos/', import.meta.url).pathname;
  it.runIf(existsSync(dir))('los seis proyectos de la 3.0 entran sin perder nada', () => {
    const l = readdirSync(dir).filter((d) => existsSync(`${dir}${d}/proyecto.json`)); expect(l).toHaveLength(6);
    for (const d of l) { const t = readFileSync(`${dir}${d}/proyecto.json`, 'utf8'); expect(ajustesAlLeer(t, leerTextoProyecto(t)), d).toEqual([]); }
  });
});
