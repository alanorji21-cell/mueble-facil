// Lo que se compra también cuenta: si cambia después de aprobar, hay que aprobar otra vez.
import { describe, expect, it } from 'vitest';
import { conConfiguracion, CONFIGURACION, despieceCSV, estadoTaller, FAMILIAS_BASE, huellaTaller, idDiseno, leerTextoProyecto, material, moduloDeFamilia, PARAMETROS, PRECIOS, proyectoNuevo, queCambio, registrarPropios, type Proyecto } from '../../src/motor';
import { contestar, deCliente, respuestas } from './ayuda';

const listo = (cambio: (p: Proyecto) => void = () => {}): Proyecto => {
  const p = proyectoNuevo({ nombre: 'Prueba', ambiente: { ancho: 4000, fondo: 3000, alto: 2500 } });
  p.modulos = [{ ...moduloDeFamilia(FAMILIAS_BASE.find((f) => f.id === 'base:cajonera')!), codigo: 'M1' }]; cambio(p);
  return contestar(deCliente(p));
};
const aprobar = (p: Proyecto, huella = huellaTaller(p)): Proyecto => ({ ...p, aprobado: { cuando: '2026-12-25T00:00:00.000Z', huella, definido: true, respuestas: respuestas(p) } });
const REF = { bisagra: 'Marca A, ref. 1', riel: 'Riel B' };

describe('la aprobación y lo que se compra', () => {
  it('cambiar, poner o quitar una referencia la tumba, y dice por qué', () => {
    const p = aprobar(listo((q) => { q.referencias = { ...REF }; }));
    expect(estadoTaller(p)).toBe('aprobado');
    for (const referencias of [{ ...REF, riel: 'Riel C' }, { ...REF, manija: 'Barra 128' }, { bisagra: REF.bisagra }, undefined]) {
      const q = { ...p, referencias };
      expect(idDiseno(q).length).toBeLessThan(20);
      expect([estadoTaller(q), queCambio(q)]).toEqual(['cambio', 'La marca o referencia de un herraje cambió']);
      expect(despieceCSV(q)).toMatch(/BORRADOR · NO CORTAR[\s\S]*referencia de un herraje cambió después de aprobarlo/);
      expect(idDiseno(q)).not.toBe(idDiseno(p));
    }
    const d = { ...p, modulos: [{ ...p.modulos[0], ancho: p.modulos[0].ancho - 10 }] };
    expect(queCambio(d)).toBe('El diseño cambió');
  });
  it('el orden, los espacios y volver a la de antes no son un cambio', () => {
    const p = aprobar(listo((q) => { q.referencias = { ...REF }; }));
    expect(estadoTaller({ ...p, referencias: { riel: ' Riel B ', bisagra: REF.bisagra, manija: '  ' } })).toBe('aprobado');
    expect(estadoTaller(leerTextoProyecto(JSON.stringify(p)))).toBe('aprobado');
  });
  it('traer la configuración del taller con otra referencia la tumba; con las mismas, no', () => {
    const p = aprobar(listo((q) => { q.referencias = { ...REF }; }));
    const t = (referencias: typeof REF) => ({ taller: null, precios: PRECIOS, parametros: PARAMETROS, config: { ...CONFIGURACION, referencias } });
    expect(estadoTaller(conConfiguracion(p, t(REF)))).toBe('aprobado');
    expect(estadoTaller(conConfiguracion(p, t({ ...REF, bisagra: 'Marca B, ref. 2' })))).toBe('cambio');
  });
  it('una aprobación de antes sigue valiendo si no hay referencias ni acabados propios', () => {
    const p = listo();
    expect(huellaTaller(p)).toMatch(/^[a-z0-9]+$/);
    const viejo = aprobar({ ...p, referencias: { ...REF } }, huellaTaller(p));
    expect(estadoTaller(aprobar(p))).toBe('aprobado');
    expect(estadoTaller(viejo)).toBe('cambio'); expect(queCambio(viejo)).toBe('Se anotaron referencias de herrajes');
  });
  it('un acabado propio con otra veta o nombre es otra lámina; el que no se usa no cuenta', () => {
    const poner = (clave: string, veta: boolean) => { registrarPropios([{ clave, nombre: 'Prueba', color: '#aabbcc', veta, imagen: null }]); return listo((q) => { q.modulos[0].materialFrente = clave; }); };
    const p = poner('propio-aaaaaa1', false), h = huellaTaller(p);
    material(p.modulos[0].materialFrente).veta = true;
    expect(huellaTaller(p)).not.toBe(h);
    expect(estadoTaller(aprobar(p, h))).toBe('cambio'); expect(queCambio(aprobar(p, h))).toBe('Un acabado propio cambió');
    const s = listo(); expect(huellaTaller({ ...s, acabados: [{ clave: 'propio-sinuso1', nombre: 'x', color: '#aabbcc', veta: true, imagen: null }] } as Proyecto)).toBe(huellaTaller(s));
  });
});
