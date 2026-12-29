import { expect, it } from 'vitest';
import {
  acabadoNuevo, acabadosUsados, agregarModulo, conAcabados, despieceCSV, existeMaterial, familiaDesdeModulo, leerTextoFamilias, leerTextoProyecto, material, planosElegidos, proyectoEjemplo, proyectoNuevo, puedeGirar, PROPUESTA, armar, AJUSTES, tomas, tomasElegidas, venceEl,
} from '../../src/motor';

const FOTO = 'data:image/png;base64,iVBORw0KGgo=';

it('un acabado propio funciona como los demás: nombre, veta y corte', () => {
  const v = acabadoNuevo({ nombre: ' Oliva ', color: '#556b2f', veta: true, imagen: null });
  expect(material(v.clave)).toMatchObject({ nombre: 'Oliva', veta: true, foto: false });
  const p = proyectoNuevo({ nombre: 'x' }), m = agregarModulo(p, 'base', { materialCaja: v.clave });
  expect(despieceCSV(p)).toContain('Oliva');
  expect(puedeGirar(armar(m).piezas[0], m.id, AJUSTES)).toBe(false);
});

it('el proyecto lleva solo los acabados propios que usa, y se lee en un equipo que no los conoce', () => {
  const a = acabadoNuevo({ nombre: 'Usado', color: '#112233', veta: false, imagen: FOTO });
  acabadoNuevo({ nombre: 'Sin usar', color: '#445566', veta: false, imagen: null });
  const p = proyectoNuevo({ nombre: 'x' });
  agregarModulo(p, 'base', { materialFrente: a.clave });
  const q = conAcabados(p);
  expect(q.acabados).toEqual([a]);
  expect(conAcabados(q)).toBe(q);
  // en otro equipo la clave no existe hasta leer el archivo
  const lejano = JSON.parse(JSON.stringify(q).replaceAll(a.clave, 'propio-otroequipo1'));
  expect(existeMaterial('propio-otroequipo1')).toBe(false);
  const r = leerTextoProyecto(JSON.stringify(lejano));
  expect([r.modulos[0].materialFrente, material(r.modulos[0].materialFrente).nombre]).toEqual(['propio-otroequipo1', 'Usado']);
});

it('una biblioteca exportada trae los acabados de sus familias', () => {
  const a = acabadoNuevo({ nombre: 'De familia', color: '#aabbcc', veta: false, imagen: null });
  const p = proyectoNuevo({ nombre: 'x' }), f = familiaDesdeModulo(agregarModulo(p, 'base', { materialCaja: a.clave }), {}, []);
  const t = JSON.stringify({ familias: [f], acabados: acabadosUsados([f.modulo]) }).replaceAll(a.clave, 'propio-otroequipo2');
  expect(leerTextoFamilias(t)[0].modulo.materialCaja).toBe('propio-otroequipo2');
});

it('los datos dañados de acabados, vistas, taller y propuesta no rompen el proyecto', () => {
  const v = { ...JSON.parse(JSON.stringify(proyectoEjemplo())), acabados: [{ clave: 'blanco' }, 3, { clave: 'propio-dudoso1', color: 'red', imagen: 'https://x.co/a.jpg' }], vistas: [{ ojo: [1, 2] }, { ojo: [1, 2, 3], mira: [0, 0, 0], razon: 99 }], taller: { nombre: 5, logo: 'http://x' }, propuesta: { validez: -4, imagenes: 'no', planos: [1, 'planta'] } };
  const p = leerTextoProyecto(JSON.stringify(v));
  expect(p.acabados).toEqual([{ clave: 'propio-dudoso1', nombre: 'Acabado sin nombre', color: '#cccccc', veta: false, imagen: null }]);
  expect(p.vistas).toHaveLength(1);
  expect(p.vistas[0]).toMatchObject({ razon: 5, frentes: 'cerrados', nombre: 'Vista' });
  expect(p.taller).toMatchObject({ nombre: '', logo: null });
  expect(p.propuesta).toMatchObject({ validez: 1, imagenes: ['general'], planos: ['planta'], precio: true });
});

it('un proyecto de antes sale con la propuesta por defecto', () => {
  const v = JSON.parse(JSON.stringify(proyectoEjemplo()));
  for (const k of ['acabados', 'vistas', 'taller', 'propuesta']) delete v[k];
  expect(leerTextoProyecto(JSON.stringify(v))).toMatchObject({ acabados: [], vistas: [], taller: null, propuesta: PROPUESTA });
});

it('las cámaras y los planos salen de las paredes que tienen muebles', () => {
  const p = proyectoEjemplo();
  expect(tomas(p).map((t) => t.id)).toEqual(['general', 'abierto', 'pared:fondo', 'pared:izquierda', 'pared:derecha', 'arriba']);
  expect(planosElegidos(p)).toEqual(['planta', 'pared:fondo', 'pared:izquierda', 'pared:derecha']);
  p.propuesta = { ...p.propuesta, planos: ['planta', 'mueble:ya-no-existe'], imagenes: ['arriba', 'vista:borrada'] };
  expect(planosElegidos(p)).toEqual(['planta']);
  expect(tomasElegidas(p).map((t) => t.id)).toEqual(['arriba']);
});

it('la validez pasa bien de mes y de año', () => {
  expect(venceEl(new Date(2026, 11, 24), 15).toDateString()).toBe(new Date(2027, 0, 8).toDateString());
});
