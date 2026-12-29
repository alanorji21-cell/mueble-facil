import { describe, expect, it } from 'vitest';
import { agregarModulo, armar, cabeEnLamina, calcularDespiece, cotizar, despieceCSV, proyectoEjemplo, proyectoNuevo, suma, textoCantos, AJUSTES } from '../../src/motor';
import { lisa } from './ayuda';

const con = (...modulos: ReturnType<typeof lisa>[]) => {
  const p = proyectoNuevo({ nombre: 'Prueba' });
  p.modulos = modulos.map((m, i) => ({ ...m, id: `m${i}`, nombre: `Mueble ${i + 1}` }));
  return p;
};

describe('lista de corte', () => {
  it('junta piezas iguales y dice en qué módulo van', () => {
    const d = calcularDespiece(con(lisa(), lisa()));
    const c = d.total.find((f) => f.nombre === 'Costado')!;
    expect(c.cantidad).toBe(4);
    expect(c.donde).toEqual([{ modulo: 'Mueble 1', cantidad: 2 }, { modulo: 'Mueble 2', cantidad: 2 }]);
    expect(d.porModulo[0].filas.find((f) => f.nombre === 'Costado')!.cantidad).toBe(2);
  });
  it('no se pierde ni se inventa ninguna pieza', () => {
    const p = proyectoEjemplo(), d = calcularDespiece(p);
    const piezas = suma(p.modulos.map((m) => armar(m).piezas.filter((z) => !z.fueraDeCorte).length));
    expect(suma(d.total.map((f) => f.cantidad))).toBe(piezas);
    expect(suma(d.porModulo.flatMap((x) => x.filas).map((f) => f.cantidad))).toBe(piezas);
  });
  it('la medida de corte descuenta el canto', () => {
    const d = calcularDespiece(con(lisa({}, { puertas: 2 })));
    expect(d.total.find((f) => f.nombre === 'Puerta')).toMatchObject({ largo: 696, ancho: 396, corteLargo: 694, corteAncho: 394, veta: 'A lo largo' });
    const base = d.total.find((f) => f.nombre === 'Base')!;
    expect([base.corteLargo, base.ancho, base.veta, textoCantos(base.cantos)]).toEqual([764, 400, 'Sin veta', '1 largo']);
  });
  it('la veta impide girar la pieza en la lámina', () => {
    expect(cabeEnLamina(1000, 2000, true, AJUSTES)).toBe(true);
    expect(cabeEnLamina(1000, 2000, false, AJUSTES)).toBe(false);
    const d = calcularDespiece(con(lisa({ alto: 2600, fondo: 600 })));
    expect(d.porModulo[0].avisos.map((a) => a.texto).join()).toMatch(/«Costado» mide 2600/);
    expect(d.total.find((f) => f.nombre === 'Costado')!.aviso).toMatch(/No sale/);
  });
  it('si cabe o no en la lámina se mira con la pieza cortada, sin los cantos', () => {
    // puerta terminada de 2421: con canto de 1 arriba y abajo se corta de 2419 y sí sale de 2420
    const d = calcularDespiece(con(lisa({ alto: 2425 }, { puertas: 2 })));
    expect(d.total.find((f) => f.nombre === 'Puerta')).toMatchObject({ largo: 2421, corteLargo: 2419, aviso: '' });
    expect(d.porModulo[0].avisos.map((a) => a.texto).join()).not.toMatch(/«Puerta»/);
  });
  it('el CSV trae las mismas cantidades, coma decimal y nada que Excel tome por fórmula', () => {
    const p = con(lisa({}, { cajones: 3 }));
    p.modulos[0].nombre = '=SUMA(1;2)';
    const csv = despieceCSV(p);
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(csv).toContain(`"'=SUMA(1;2)";Costado;2;700;400;18`);
    expect(csv).toContain('229,3');
    const filas = csv.split('POR MÓDULO')[1].split('TODO EL PROYECTO')[0].split('\r\n').filter((l) => /;\d+;/.test(l));
    expect(suma(filas.map((l) => Number(l.match(/;(\d+);/)![1])))).toBe(armar(p.modulos[0]).piezas.length);
  });
  it('un mueble imposible sale marcado, no callado', () => {
    expect(despieceCSV(con(lisa({}, { cajones: 9 })))).toContain('NO CORTAR');
    expect(despieceCSV(con(lisa({ ancho: -1 })))).toContain('SIN PIEZAS');
  });
});

describe('cotización', () => {
  it('suma material, canto, accesorios, mano de obra y ganancia', () => {
    const p = con(lisa({ trasero: 'embutido', espesorTrasero: 18 }));
    p.ajustes = { ...p.ajustes, laminaLargo: 2000, laminaAncho: 1000, desperdicio: 0 };
    p.precios = { ...p.precios, laminas: { 'blanco|18': 100000 }, cantoCajaMetro: 1000, manoObraModulo: 50000, manoObraFija: 10000, margen: 20, extras: [{ id: 'a', nombre: 'Flete', cantidad: 2, valor: 5000 }] };
    const c = cotizar(p);
    const area = 2 * 0.7 * 0.4 + 2 * 0.764 * 0.4 + 0.664 * 0.764;
    const canto = 2 * (0.7 + 0.4) + 2 * 0.764; // cada costado: frente y arriba; base y tapa: frente
    expect(c.materiales[0].total).toBeCloseTo((area / 2) * 100000);
    expect(c.cantos[0].total).toBeCloseTo(canto * 1000);
    expect(c.costo).toBeCloseTo((area / 2) * 100000 + canto * 1000 + 60000 + 10000);
    expect(c.total).toBeCloseTo(c.costo * 1.2);
    expect(c.sinPrecio).toEqual([]);
  });
  it('dice qué falta por poner precio', () => {
    expect(cotizar(con(lisa({}, { puertas: 1 }))).sinPrecio).toEqual(expect.arrayContaining(['Blanco Nevado de 18 mm', 'Rovere de 18 mm', 'Manija', 'Mano de obra']));
  });
  it('dice qué mueble no se puede construir en vez de cotizarlo callado', () => { expect(cotizar(con(lisa(), lisa({}, { cajones: 9 }))).conError).toEqual(['Mueble 2']); });
  it('el ejemplo tiene todos los precios', () => { expect(cotizar(proyectoEjemplo()).sinPrecio).toEqual([]); });
});

it('cambiar un mueble cambia su despiece y no el de los demás', () => {
  const p = proyectoNuevo({ nombre: 'x', ambiente: { ancho: 5000, fondo: 3000, alto: 2500 } });
  const a = agregarModulo(p, 'base'); agregarModulo(p, 'torre');
  const antes = calcularDespiece(p);
  a.ancho = 700; a.zonas[0].niveles[0].entrepanos = 2;
  const luego = calcularDespiece(p);
  expect(luego.porModulo[0].filas.find((f) => f.nombre === 'Entrepaño')).toMatchObject({ largo: 664, cantidad: 2 });
  expect(luego.porModulo[1].filas).toEqual(antes.porModulo[1].filas);
});
