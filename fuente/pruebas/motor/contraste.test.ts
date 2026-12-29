// Contra despieces ya resueltos en docs/catalogo-pruebas (aplicación anterior).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calcularDespiece, proyectoNuevo, zonaNueva, type Modulo } from '../../src/motor';
import { lisa } from './ayuda';

type Ref = { largo: number; ancho: number; esp: number; cant: number };
function referencia(mueble: string): Map<string, Ref[]> {
  const t = new Map<string, Ref[]>();
  for (const l of readFileSync(new URL(`../catalogo/${mueble}/despiece.csv`, import.meta.url), 'utf8').split(/\r?\n/)) {
    const c = l.split(';');
    if (!/^\d+$/.test(c[0])) continue;
    const n = (i: number) => Number(c[i].replace(',', '.'));
    t.set(c[1], [...(t.get(c[1]) ?? []), { largo: n(2), ancho: n(3), esp: n(4), cant: Number(c[c.length - 4]) }]);
  }
  return t;
}
function nuestro(modulos: Modulo[]) {
  const p = proyectoNuevo({ nombre: 'x' });
  p.modulos = modulos;
  return calcularDespiece(p).total;
}
const iguales = (total: ReturnType<typeof nuestro>, nombre: string, ref: Ref[], voltear = false) => {
  const mios = total.filter((f) => f.nombre === nombre).map((f) => ({ largo: f.largo, ancho: f.ancho, esp: f.espesor, cant: f.cantidad }));
  const orden = (a: Ref, b: Ref) => a.largo - b.largo || a.ancho - b.ancho;
  expect(mios.sort(orden)).toEqual(ref.map((r) => (voltear ? { ...r, largo: r.ancho, ancho: r.largo } : r)).sort(orden));
};

describe('contraste con el catálogo de pruebas', () => {
  it('COM-F, cómoda de seis cajones', () => {
    const r = referencia('COM-F');
    const t = nuestro([lisa({ ancho: 1200, alto: 850, fondo: 480, caja: 'tapas', apoyo: 'patas', trasero: 'embutido', espesorTrasero: 18, fondoCajon: 'grueso' }, { cajones: 3 }, { cajones: 3 })]);
    iguales(t, 'Costado', r.get('Lateral')!);
    // base y tapa son la misma pieza en la anterior
    for (const n of ['Base', 'Tapa']) expect(t.find((f) => f.nombre === n)).toMatchObject({ largo: 1200, ancho: 480, cantidad: 1 });
    expect(r.get('Base')).toEqual([{ largo: 1200, ancho: 480, esp: 18, cant: 2 }]);
    iguales(t, 'División vertical', r.get('Divisor Vertical')!);
    // el fondo de la anterior trae el lado mayor primero
    iguales(t, 'Trasero', r.get('Fondo')!, true);
    const frente = t.find((f) => f.nombre === 'Frente de cajón')!;
    expect([frente.ancho, frente.cantidad]).toEqual([r.get('Frente de Cajón')![0].ancho, 6]);
    const costado = t.find((f) => f.nombre === 'Cajón: costado')!;
    expect([costado.largo, costado.cantidad]).toEqual([r.get('Lateral Cajón')![0].ancho, 12]);
    const testero = t.find((f) => f.nombre === 'Cajón: frente interior')!;
    expect([testero.largo, testero.cantidad]).toEqual([r.get('Testero')![0].largo, 6]);
    const fondo = t.find((f) => f.nombre === 'Cajón: fondo')!;
    expect([fondo.largo, fondo.ancho, fondo.cantidad]).toEqual([510, 364, 6]);
    expect(r.get('Fondo Cajón (macizo)')![0]).toMatchObject({ largo: 510, ancho: 364 });
  });
  it('CLN-F, altos y bajos de cocina', () => {
    const r = referencia('CLN-F');
    const alto = (ancho: number, puertas: 1 | 2) => lisa({ ancho, alto: 700, fondo: 320, caja: 'tapas', apoyo: 'colgado', trasero: 'ranurado', espesorTrasero: 6 }, { puertas, entrepanos: 1 });
    const t = nuestro([alto(800, 2), alto(450, 1)]);
    const tiene = (nombre: string, l: number, a: number) => expect(t.some((f) => f.nombre === nombre && f.largo === l && f.ancho === a)).toBe(true);
    const ref = (nombre: string, l: number, a: number) => expect(r.get(nombre)!.some((q) => q.largo === l && q.ancho === a)).toBe(true);
    ref('Lateral', 664, 320); tiene('Costado', 664, 320);
    ref('Base', 800, 320); tiene('Base', 800, 320);
    ref('Base', 450, 320); tiene('Tapa', 450, 320);
    ref('Respaldo', 776, 676); tiene('Trasero', 676, 776);
    ref('Respaldo', 676, 426); tiene('Trasero', 676, 426);
    const puertas = t.filter((f) => f.nombre === 'Puerta').map((f) => f.ancho).sort();
    expect(puertas).toEqual([396, 446]); // los mismos anchos de Puerta Izq del catálogo
    ref('Puerta Izq', 710, 396); ref('Puerta Izq', 710, 446);
  });
  it('MTV-F corregida, módulo de cajones del mueble de TV', () => {
    const r = referencia('MTV-F/corregida');
    const t = nuestro([lisa({ ancho: 600, alto: 450, fondo: 400, caja: 'tapas', apoyo: 'patas', trasero: 'embutido', espesorTrasero: 18, fondoCajon: 'grueso', zonas: [zonaNueva({ cajones: 2 })] })]);
    expect(r.get('Lateral')![0]).toMatchObject({ largo: 414, ancho: 400 });
    expect(t.find((f) => f.nombre === 'Costado')).toMatchObject({ largo: 414, ancho: 400 });
    expect(t.find((f) => f.nombre === 'Cajón: espaldar')!.largo).toBe(r.get('Contrafrente Cajón')![0].largo);
    expect(t.find((f) => f.nombre === 'Frente de cajón')!.ancho).toBe(r.get('Frente de Cajón')![0].ancho);
  });
});
