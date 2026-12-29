import { describe, expect, it } from 'vitest';
import { armar, bisagrasPara, PLANTILLAS, moduloNuevo, posicionesEntrepanos, primerCruce, zonaNueva, type Modulo } from '../../src/motor';
import { avisos, cuantos, de, errores, lisa, medidas } from './ayuda';

describe('caja', () => {
  it('base y tapa van entre los costados', () => {
    const m = lisa();
    expect(medidas(m, 'Costado')).toEqual([[700, 400, 18], [700, 400, 18]]);
    expect(medidas(m, 'Base')).toEqual([[764, 400, 18]]);
    expect(medidas(m, 'Tapa')).toEqual([[764, 400, 18]]);
  });
  it('con base y tapa completas, los costados se acortan', () => {
    const m = lisa({ caja: 'tapas', apoyo: 'colgado' });
    expect(medidas(m, 'Costado')[0]).toEqual([664, 400, 18]);
    expect(medidas(m, 'Base')).toEqual([[800, 400, 18]]);
    expect(medidas(m, 'Tapa')).toEqual([[800, 400, 18]]);
  });
  it('el espesor cambia todas las medidas de adentro', () => {
    expect(medidas(lisa({ espesor: 15 }), 'Base')).toEqual([[770, 400, 15]]);
    expect(medidas(lisa({ espesor: 25 }), 'Base')).toEqual([[750, 400, 25]]);
  });
  it('sobre patas, la caja se descuenta del zócalo y el zócalo es de todo el ancho', () => {
    const m = lisa({ apoyo: 'patas', zocalo: 100 });
    expect(medidas(m, 'Costado')[0]).toEqual([600, 400, 18]);
    expect(medidas(m, 'Zócalo')).toEqual([[800, 100, 18]]);
    expect(cuantos(m, 'Pata niveladora')).toBe(4);
    expect(cuantos({ ...m, ancho: 1200 }, 'Pata niveladora')).toBe(6);
    expect(armar(m).patas).toEqual([{ x: 50, z: 60, alto: 100 }, { x: 50, z: 290, alto: 100 }, { x: 750, z: 60, alto: 100 }, { x: 750, z: 290, alto: 100 }]);
  });
  it('sobre los costados, el zócalo va entre ellos y lleva apoyo si es largo', () => {
    const m = lisa({ zocalo: 80 });
    expect(medidas(m, 'Costado')[0]).toEqual([700, 400, 18]);
    expect(medidas(m, 'Zócalo')).toEqual([[764, 80, 18]]);
    expect(de(m, 'Apoyo del zócalo')).toHaveLength(0);
    expect(medidas({ ...m, ancho: 1200 }, 'Apoyo del zócalo')).toEqual([[332, 80, 18]]);
  });
  it('la cubierta se descuenta del alto y la de piedra no va a corte', () => {
    const m = lisa({ cubierta: 'piedra', espesorCubierta: 20, vueloCubierta: 20 });
    expect(medidas(m, 'Costado')[0][0]).toBe(680);
    expect(de(m, 'Cubierta de piedra')[0].fueraDeCorte).toBe(true);
    expect(cuantos(m, 'Cubierta de piedra')).toBeCloseTo(0.8 * 0.42);
    expect(medidas(lisa({ cubierta: 'tablero', espesorCubierta: 36 }), 'Cubierta')).toEqual([[800, 420, 36]]);
  });
  it('los amarres reemplazan la tapa', () => {
    const m = lisa({ techo: 'amarres' });
    expect(de(m, 'Tapa')).toHaveLength(0);
    expect(medidas(m, 'Amarre superior')).toEqual([[764, 80, 18], [764, 80, 18]]);
  });
});

describe('trasero', () => {
  it('sobrepuesto: casi todo el mueble, y los tableros pierden su espesor', () => {
    const m = lisa({ trasero: 'sobrepuesto', espesorTrasero: 6 });
    expect(medidas(m, 'Trasero')).toEqual([[698, 798, 6]]);
    expect(medidas(m, 'Costado')[0][1]).toBe(394);
  });
  it('en ranura: la luz más 6 por cada lado', () => {
    const m = lisa({ trasero: 'ranurado', espesorTrasero: 6 });
    expect(medidas(m, 'Trasero')).toEqual([[676, 776, 6]]);
    expect(medidas(m, 'Costado')[0][1]).toBe(400);
  });
  it('grueso entre los costados: la luz exacta', () => {
    expect(medidas(lisa({ trasero: 'embutido', espesorTrasero: 18 }), 'Trasero')).toEqual([[664, 764, 18]]);
  });
  it('sin trasero lleva refuerzos arriba y abajo', () => {
    expect(medidas(lisa(), 'Refuerzo trasero')).toEqual([[764, 80, 18], [764, 80, 18]]);
  });
  it('colgado con trasero delgado lleva refuerzo para colgar', () => {
    for (const trasero of ['sobrepuesto', 'ranurado'] as const) expect(de(lisa({ apoyo: 'colgado', trasero, espesorTrasero: 6 }), 'Refuerzo para colgar')).toHaveLength(1);
    expect(de(lisa({ apoyo: 'colgado', trasero: 'embutido', espesorTrasero: 18 }), 'Refuerzo para colgar')).toHaveLength(0);
  });
});

describe('divisiones y entrepaños', () => {
  it('las divisiones reparten la luz', () => {
    const m = lisa({}, { entrepanos: 1 }, { entrepanos: 1 });
    expect(medidas(m, 'División vertical')).toEqual([[664, 400, 18]]);
    expect(medidas(m, 'Entrepaño')).toEqual([[373, 380, 18], [373, 380, 18]]);
  });
  it('un espacio fijo deja el resto al otro', () => {
    expect(armar(lisa({}, { ancho: 300 }, {})).zonas.map((z) => z.x1 - z.x0)).toEqual([300, 446]);
  });
  it('si todos son fijos y no suman, el último se ajusta y avisa', () => {
    const m = lisa({}, { ancho: 300 }, { ancho: 300 });
    expect(armar(m).zonas.map((z) => z.x1 - z.x0)).toEqual([300, 446]);
    expect(avisos(m)[0]).toMatch(/suman 600/);
  });
  it('los entrepaños quedan repartidos parejo', () => {
    const z = armar(lisa({}, { entrepanos: 3 })).zonas[0];
    expect(z.huecos).toHaveLength(4);
    z.huecos.forEach((h) => expect(h.y1 - h.y0).toBeCloseTo((664 - 54) / 4));
  });
  it('las alturas dadas se respetan', () => {
    expect(de(lisa({}, { entrepanos: 2, posiciones: [400, 200] }), 'Entrepaño').map((p) => p.caja.y)).toEqual([218, 418]);
  });
  it('el trasero, el retiro y la holgura acortan el entrepaño', () => {
    const m = lisa({ trasero: 'ranurado', espesorTrasero: 6 }, { entrepanos: 1 });
    expect(medidas(m, 'Entrepaño')).toEqual([[764, 400 - 24 - 20, 18]]);
    m.holguras = { ...m.holguras, entrepanoLado: 1, entrepanoRetiro: 0 };
    expect(medidas(m, 'Entrepaño')).toEqual([[762, 376, 18]]);
  });
  it('con tubo, los entrepaños quedan arriba y el tubo en el espacio grande', () => {
    const z = zonaNueva({ entrepanos: 1, tubo: true });
    expect(posicionesEntrepanos(z.niveles[0], 2000, 18)).toEqual([1632]);
    const a = armar(lisa({ alto: 2036, fondo: 600 }, z));
    expect(a.tubos).toEqual([expect.objectContaining({ largo: 754, y: 18 + 1632 - 60 })]);
    expect(a.accesorios.find((x) => x.nombre === 'Tubo para colgar de 754 mm')?.cantidad).toBe(1);
  });
});

describe('puertas', () => {
  it('una puerta cubre el mueble menos 2 por lado', () => {
    expect(medidas(lisa({}, { puertas: 1 }), 'Puerta')).toEqual([[696, 796, 18]]);
  });
  it('dos puertas dejan 4 en el centro', () => {
    expect(medidas(lisa({}, { puertas: 2 }), 'Puerta')).toEqual([[696, 396, 18], [696, 396, 18]]);
  });
  it('en espacios vecinos comparten la división', () => {
    const [a, b] = de(lisa({}, { puertas: 1 }, { puertas: 1 }), 'Puerta');
    expect(a.ancho).toBe(396);
    expect(b.caja.x - (a.caja.x + a.caja.dx)).toBeCloseTo(4);
  });
  it('las bisagras siguen el alto y el ancho', () => {
    expect([700, 900, 901, 1600, 1601, 2000, 2001, 2501].map((h) => bisagrasPara(h, 400))).toEqual([2, 2, 3, 3, 4, 4, 5, 6]);
    expect(bisagrasPara(700, 650)).toBe(3);
    const m = lisa({}, { puertas: 1, bisagra: 'der' }, { puertas: 1, bisagra: 'der' });
    expect([cuantos(m, 'Bisagra semiacodada'), cuantos(m, 'Bisagra recta')]).toEqual([2, 2]);
  });
  it('la veta horizontal voltea largo y ancho', () => {
    expect(medidas(lisa({ vetaFrente: 'horizontal' }, { puertas: 1 }), 'Puerta')).toEqual([[796, 696, 18]]);
  });
  it('push cambia manijas por expulsores', () => {
    const m = lisa({ apertura: 'push' }, { puertas: 2 });
    expect([cuantos(m, 'Manija'), cuantos(m, 'Expulsor push')]).toEqual([0, 2]);
  });
});

describe('cajones', () => {
  const m = lisa({ fondo: 500, trasero: 'embutido', espesorTrasero: 18, fondoCajon: 'grueso' }, { cajones: 3 });
  it('tres frentes iguales con 4 entre ellos', () => {
    const f = de(m, 'Frente de cajón');
    expect(f.map((p) => [p.largo, p.ancho])).toEqual(Array(3).fill([229.3, 796]));
    expect(f[1].caja.y - (f[0].caja.y + f[0].caja.dy)).toBeCloseTo(4);
  });
  it('la caja descuenta el riel, el espesor y 50 del frente', () => {
    // luz 764 − 27 = 737; menos dos costados de 18 = 701. Fondo 500 − 18 − 27 = 455 → riel de 450
    expect(medidas(m, 'Cajón: costado')).toHaveLength(6);
    expect(medidas(m, 'Cajón: costado')[0]).toEqual([450, 179.3, 18]);
    expect(medidas(m, 'Cajón: frente interior')[0]).toEqual([701, 179.3, 18]);
    expect(medidas(m, 'Cajón: espaldar')[0]).toEqual([701, 179.3, 18]);
    expect(medidas(m, 'Cajón: fondo')[0]).toEqual([701, 414, 18]);
    expect(cuantos(m, 'Riel para cajón de 450 mm')).toBe(3);
  });
  it('el fondo delgado entra 6 en cada ranura', () => {
    expect(medidas({ ...m, fondoCajon: 'delgado' }, 'Cajón: fondo')[0]).toEqual([713, 426, 6]);
  });
  it('con alto fijo llevan entrepaño de cierre y dejan sitio a la puerta', () => {
    const q = lisa({ alto: 1000 }, { cajones: 2, altoCajones: 400, puertas: 1 });
    const cierre = de(q, 'Entrepaño fijo')[0], puerta = de(q, 'Puerta')[0], ultimo = de(q, 'Frente de cajón')[1];
    expect(cierre.caja.y).toBe(418);
    expect(puerta.caja.y - (ultimo.caja.y + ultimo.caja.dy)).toBeCloseTo(4);
    expect(puerta.caja.y + puerta.caja.dy).toBeCloseTo(998);
  });
  it('arriba también', () => {
    const q = lisa({ alto: 1000 }, { cajones: 1, altoCajones: 200, cajonesArriba: true, puertas: 1 });
    expect(de(q, 'Entrepaño fijo')[0].caja.y).toBe(1000 - 18 - 200 - 18);
    expect(de(q, 'Frente de cajón')[0].caja.y).toBeGreaterThan(de(q, 'Puerta')[0].caja.y);
  });
  it('el primero bajo mide la mitad', () => {
    const f = de(lisa({}, { cajones: 3, reparto: 'primeroBajo' }), 'Frente de cajón');
    expect(f[2].caja.dy * 2).toBeCloseTo(f[0].caja.dy);
  });
});

describe('escritorio', () => {
  const m = moduloNuevo('escritorio');
  it('deja libre el hueco de las piernas', () => {
    const a = armar(m), z = a.zonas[0];
    expect(a.avisos).toEqual([]);
    expect(z.y0).toBe(0);
    const enHueco = a.piezas.filter((p) => p.caja.y < 400 && p.caja.x + p.caja.dx > z.x0 + 1 && p.caja.x < z.x1 - 1);
    expect(enHueco).toEqual([]);
    expect(de(m, 'Base')[0].largo).toBe(400);
  });
});

describe('avisos y medidas imposibles', () => {
  it.each([['ancho', -800], ['alto', 0], ['fondo', NaN], ['ancho', 9000], ['zocalo', -5]] as const)('%s = %s no arma nada y lo dice', (k, v) => {
    const m = lisa({ [k]: v });
    expect(armar(m).piezas).toEqual([]);
    expect(errores(m)).toHaveLength(1);
  });
  it.each<[string, Modulo, RegExp]>([
    ['zócalo más alto que el mueble', lisa({ alto: 300, zocalo: 280 }), /alto/],
    ['demasiadas divisiones', lisa({ ancho: 400 }, {}, {}, {}, {}), /no caben/],
    ['demasiados cajones', lisa({}, { cajones: 9 }), /no caben/],
    ['cajones más altos que el espacio', lisa({}, { cajones: 2, altoCajones: 900 }), /Baje el alto/],
    ['sin fondo para el riel', lisa({ fondo: 250 }, { cajones: 1 }), /riel/],
    ['demasiados entrepaños', lisa({ alto: 200 }, { entrepanos: 12 }), /no caben/],
    ['entrepaños encimados', lisa({}, { entrepanos: 2, posiciones: [200, 205] }), /se montan/],
    ['entrepaño por fuera', lisa({}, { entrepanos: 1, posiciones: [900] }), /se salen/],
    ['holgura negativa', lisa({ holguras: { ...lisa().holguras, junta: -1 } }), /holguras/],
    ['espacio de ancho cero', lisa({}, { ancho: 0 }), /mayores que cero/],
    ['tubo sin alto', lisa({ alto: 300 }, { tubo: true }), /tubo/],
  ])('%s', (_, m, texto) => { expect(errores(m).join(' ')).toMatch(texto); });
  it.each<[string, Modulo, RegExp]>([
    ['puerta muy ancha', lisa({}, { puertas: 1 }), /Mejor ponga dos/],
    ['entrepaño largo', lisa({ ancho: 1200 }, { entrepanos: 1 }), /se pueden colgar/],
    ['cajón muy ancho', lisa({ ancho: 1000 }, { cajones: 2 }), /torcer/],
    ['ropa sin fondo', lisa({ alto: 2000 }, { tubo: true }), /percha/],
  ])('advierte: %s', (_, m, texto) => {
    expect(avisos(m).join(' ')).toMatch(texto);
    expect(errores(m)).toEqual([]);
  });
});

describe('todas las combinaciones', () => {
  it('los muebles de la biblioteca salen sin avisos', () => {
    for (const p of PLANTILLAS) expect([p.clave, armar(moduloNuevo(p.clave)).avisos]).toEqual([p.clave, []]);
  });
  it('ninguna pieza se cruza, se sale ni mide cero', () => {
    let sanos = 0;
    let semilla = 7;
    const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
    const uno = <T,>(v: readonly T[]) => v[Math.floor(azar() * v.length)];
    for (let k = 0; k < 6000; k++) {
      const m: Modulo = {
        ...moduloNuevo(uno(PLANTILLAS).clave), ancho: uno([250, 400, 800, 1333, 2400]), alto: uno([300, 550, 900, 2200]), fondo: uno([200, 320, 560, 600]),
        espesor: uno([15, 18, 25]), espesorFrente: uno([15, 18]), apoyo: uno(['costados', 'patas', 'colgado']), zocalo: uno([0, 60, 100]), caja: uno(['costados', 'tapas']),
        techo: uno(['tapa', 'amarres']), cubierta: uno(['ninguna', 'tablero', 'piedra']), trasero: uno(['ninguno', 'sobrepuesto', 'ranurado', 'embutido']),
        espesorTrasero: uno([3, 6, 18]), fondoCajon: uno(['delgado', 'grueso']),
        zonas: Array.from({ length: uno([1, 2, 3]) }, () => zonaNueva({
          hueco: azar() < 0.1, entrepanos: uno([0, 1, 3]), puertas: uno([0, 1, 2]), tubo: azar() < 0.2, cajones: uno([0, 0, 1, 3]),
          altoCajones: uno([null, 200, 450]), cajonesArriba: azar() < 0.4, reparto: uno(['iguales', 'primeroBajo']),
        })),
      };
      const a = armar(m);
      if (a.avisos.some((v) => v.nivel === 'error')) continue;
      sanos++;
      const cruce = primerCruce(a.piezas);
      if (cruce) throw new Error(`${cruce[0].nombre} con ${cruce[1].nombre}: ${JSON.stringify(m)}`);
      for (const p of a.piezas) {
        expect(Math.min(p.largo, p.ancho, p.espesor)).toBeGreaterThan(1);
        const c = p.caja;
        const dentro = c.x >= -0.01 && c.x + c.dx <= m.ancho + 0.01 && c.y >= -0.01 && c.y + c.dy <= m.alto + 0.01 && c.z >= -0.01;
        if (!dentro) throw new Error(`${p.nombre} se sale: ${JSON.stringify(m)}`);
      }
    }
    expect(sanos).toBeGreaterThan(1500);
  });
  it('los errores por cruce son raros: el armado ya los evita', () => {
    // un entrepaño puesto justo donde va el refuerzo sí debe avisar
    expect(errores(lisa({}, { entrepanos: 1, posiciones: [30] })).join(' ')).toMatch(/mismo sitio/);
  });
});
