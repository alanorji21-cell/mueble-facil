import { describe, expect, it } from 'vitest';
import {
  agregarEntrepanoEn, agregarModulo, agregarZona, alturasEntrepanos, ambienteNuevo, armar, buscarSitio, calcularDespiece, contorno, conNivel, cotizar, crearVariante, enPared, FAMILIAS_V1, leerTextoProyecto, moverDivision, moverEnPared,
  nuevaVersion, paredDe, paredes, pasarAPared, pegarAPared, proyectoNuevo, revisarAmbiente, revisarCuarto, type Abertura, type Ambiente, type Esquina, type Modulo, type Obstaculo,
} from '../../src/motor';
import { lisa } from './ayuda';

const puerta = (c: Partial<Abertura> = {}): Abertura => ({ id: 'p', tipo: 'puerta', pared: 'entrada', desde: 500, ancho: 800, alto: 2000, alfeizar: 0, apertura: 'adentro', bisagra: 'izq', ...c });
const columna = (c: Partial<Obstaculo> = {}): Obstaculo => ({ id: 'c', tipo: 'columna', nombre: 'Columna', x: 1500, z: 0, y: 0, ancho: 300, fondo: 300, alto: 2400, ...c });
const cuarto = (c: Partial<Ambiente> = {}) => ambienteNuevo({ ancho: 4000, fondo: 3000, alto: 2400, ...c });
const textos = (a: Ambiente, ...m: Modulo[]) => revisarAmbiente({ ambiente: a, modulos: m }).map((x) => `${x.nivel}: ${x.texto}`);

describe('cuarto en L', () => {
  const ele = cuarto({ entrante: { esquina: 'fondo-derecha', ancho: 1500, fondo: 1200 } });
  it('tiene seis paredes con sus medidas', () => {
    expect(contorno(ele)).toHaveLength(6);
    // a mano: 4000 − 1500 = 2500 y 3000 − 1200 = 1800
    expect(paredes(ele).map((w) => [w.id, w.largo])).toEqual([['fondo', 2500], ['izquierda', 3000], ['derecha', 1800], ['entrada', 4000], ['fondo-2', 1500], ['derecha-2', 1200]]);
  });
  it.each(['fondo-izquierda', 'fondo-derecha', 'entrada-derecha', 'entrada-izquierda'] as Esquina[])('entrante en %s: en cada pared el mueble queda adentro, y va y vuelve', (esquina) => {
    const a = cuarto({ entrante: { esquina, ancho: 1500, fondo: 1200 } });
    expect(paredes(a).reduce((s, w) => s + w.largo, 0)).toBe(14000); // una L tiene el mismo perímetro que su rectángulo
    for (const w of paredes(a)) {
      const m = lisa({ ancho: 600 });
      Object.assign(m, pasarAPared(m, w.id, a));
      expect([w.id, paredDe(m, a).id, textos(a, m)]).toEqual([w.id, w.id, []]);
      for (const u of [0, 250, w.largo - 600]) {
        const n = { ...m, ...moverEnPared(m, a, u) };
        expect([w.id, u, enPared(n, a), textos(a, n), pegarAPared(n, a)]).toEqual([w.id, u, u, [], { x: n.x, z: n.z }]);
      }
    }
  });
  it('avisa si un mueble se mete en el entrante', () => {
    expect(textos(ele, { ...lisa(), x: 2000 })).toEqual([expect.stringMatching(/error: .*se cruza con el entrante/)]);
  });
  it('un entrante que no deja cuarto se rechaza', () => {
    expect(revisarCuarto(cuarto({ entrante: { esquina: 'fondo-derecha', ancho: 3900, fondo: 1000 } }))[0].texto).toMatch(/se come el cuarto/);
  });
});

describe('aberturas, obstáculos y puntos', () => {
  it('tapar una puerta es error; estorbarla es aviso', () => {
    const a = cuarto({ aberturas: [puerta({ pared: 'fondo', desde: 1000 })] });
    expect(textos(a, { ...lisa(), x: 500 })).toEqual([expect.stringMatching(/^error: .*tapa la puerta/)]);
    expect(textos(a, { ...lisa(), x: 1000, z: 700 })).toEqual([expect.stringMatching(/^aviso: .*no deja abrir/)]);
    expect(textos(a, { ...lisa(), x: 1000, z: 800 })).toEqual([]);
    expect(textos(a, { ...lisa(), x: 200 })).toEqual([]);
    const b = cuarto({ aberturas: [puerta({ pared: 'fondo', desde: 1000, apertura: 'afuera' })] });
    expect(textos(b, { ...lisa(), x: 1000, z: 500 })).toEqual([expect.stringMatching(/deje 600 mm libres/)]);
    expect(textos(b, { ...lisa(), x: 1000, z: 600 })).toEqual([]);
  });
  it('una ventana solo estorba a la altura del mueble', () => {
    const a = cuarto({ aberturas: [puerta({ tipo: 'ventana', pared: 'fondo', desde: 0, ancho: 1200, alfeizar: 1000, alto: 1000 })] });
    expect(textos(a, lisa())).toEqual([]);
    expect(textos(a, lisa({ alto: 1300 }))).toEqual([expect.stringMatching(/^aviso: .*ventana/)]);
  });
  it('columnas y vigas', () => {
    const a = cuarto({ obstaculos: [columna(), columna({ id: 'v', tipo: 'viga', nombre: 'Viga', x: 0, z: 0, ancho: 4000, fondo: 300, y: 2100, alto: 300 })] });
    expect(textos(a, { ...lisa(), x: 1000 })).toEqual([expect.stringMatching(/^error: .*«Columna»/)]);
    expect(textos(a, lisa({ alto: 2200 }))).toEqual([expect.stringMatching(/^error: .*«Viga»/)]);
    expect(textos(a, { ...lisa(), x: 1800 })).toEqual([]);
  });
  it('avisa del punto que queda detrás', () => {
    const a = cuarto({ puntos: [{ id: 'q', tipo: 'desague', pared: 'fondo', desde: 400, altura: 450 }] });
    expect(textos(a, lisa())[0]).toMatch(/Desagüe detrás de .* 450 mm.*cajones/);
    expect(textos(a, lisa({ trasero: 'ranurado' }))[0]).toMatch(/abrirle paso en el trasero/);
    expect(textos(a, { ...lisa(), x: 500 })).toEqual([]);
  });
  it('lo mal puesto en el cuarto se dice', () => {
    const a = cuarto({ aberturas: [puerta({ desde: 3500 }), puerta({ id: 'x', pared: 'fondo-2' }), puerta({ id: 'a', pared: 'fondo', desde: 0 }), puerta({ id: 'b', pared: 'fondo', desde: 700 })], obstaculos: [columna({ x: 3900 })], puntos: [{ id: 'q', tipo: 'agua', pared: 'fondo', desde: 9000, altura: 1 }] });
    expect(revisarCuarto(a).map((x) => x.texto).join('\n')).toMatch(/no cabe en[\s\S]*ya no existe[\s\S]*se montan[\s\S]*se sale del cuarto[\s\S]*fuera de la pared/);
  });
  it('al insertar esquiva puertas, columnas y el entrante', () => {
    const a = cuarto({ entrante: { esquina: 'fondo-derecha', ancho: 1500, fondo: 1200 }, aberturas: [puerta({ pared: 'fondo', desde: 0 })], obstaculos: [columna()] });
    const p = proyectoNuevo({ nombre: 'x', ambiente: a });
    for (const c of ['cajonera', 'base', 'base', 'librero', 'tv']) agregarModulo(p, c);
    expect(revisarAmbiente(p)).toEqual([]);
    // a mano: fondo de 2500; puerta hasta 800; columna de 1500 a 1800: la cajonera de 600 cabe en 800
    expect(buscarSitio(lisa({ ancho: 600 }), [], a)).toEqual({ x: 800, z: 0, giro: 0 });
  });
});

// Prueba obligatoria de la fase 2
it('cuarto en L con puerta y columna, mueble propio, dos zonas distintas y entrepaño exacto: todo se actualiza', () => {
  const a = cuarto({ entrante: { esquina: 'fondo-derecha', ancho: 1500, fondo: 1200 }, aberturas: [puerta()], obstaculos: [columna({ x: 2200, z: 0 })] });
  const p = proyectoNuevo({ nombre: 'L', ambiente: a });
  p.precios = { ...p.precios, laminas: { 'blanco|18': 200000, 'rovere|18': 300000, 'blanco|6': 90000 }, accesorios: { 'Riel para cajón de 500 mm': 40000 } };
  const f = nuevaVersion(crearVariante(FAMILIAS_V1.find((q) => q.id === 'base:base')!, []), { nombre: 'Mi bajo' });
  const m = agregarModulo(p, f, { ancho: 1200 });
  expect(revisarAmbiente(p)).toEqual([]);
  const antes = { corte: calcularDespiece(p), valor: cotizar(p).costo };
  let n: Modulo = agregarZona(m, 0);
  n = moverDivision(n, 0, 718); // a mano: 718 − 18 = 700 a la izquierda; 1200 − 18 − 736 = 446 a la derecha
  n = conNivel(n, 0, 0, { contenido: 'abierto', entrepanos: 0, posiciones: null });
  n = agregarEntrepanoEn(n, 0, 0, 325);
  n = conNivel(n, 1, 0, { contenido: 'cajones', cajones: 3 });
  p.modulos[0] = n;
  const r = armar(n);
  expect(r.avisos).toEqual([]);
  expect(r.zonas.map((z) => z.x1 - z.x0)).toEqual([700, 446]);
  expect(alturasEntrepanos(n, 0, 0)).toEqual([325]);
  const e = r.piezas.find((q) => q.nombre === 'Entrepaño')!;
  expect([e.largo, e.ancho, e.caja.y]).toEqual([700, 516, 118 + 325]); // el piso del espacio está a 100 + 18
  const d = calcularDespiece(p), hay = (nombre: string) => d.total.filter((x) => x.nombre === nombre).map((x) => [x.cantidad, x.largo, x.ancho]);
  expect([hay('Entrepaño'), hay('División vertical'), hay('Puerta')]).toEqual([[[1, 700, 516]], [[1, 744, 536]], []]);
  expect(d.accesorios.find((x) => x.nombre === 'Riel para cajón de 500 mm')?.cantidad).toBe(3);
  expect(cotizar(p).costo).not.toBe(antes.valor);
  expect(leerTextoProyecto(JSON.stringify(p))).toEqual(p); // y se guarda completo
});
