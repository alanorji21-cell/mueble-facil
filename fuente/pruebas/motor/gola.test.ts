// La gola y lo que pasa detrás de ella: la caja del cajón, el entrepaño fijo y la caja del extraíble.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armar, estadoTaller, FAMILIAS_BASE, faltasTaller, huellaTaller, leerTextoProyecto, moduloDeFamilia, proyectoNuevo, type Modulo, type Proyecto } from '../../src/motor';
import { crucesGola } from '../../src/motor/armado';
import { seCruzan } from '../../src/geometria/cajas';
import { contestar, deCliente, respuestas } from './ayuda';

const base = (id: string): Modulo => moduloDeFamilia(FAMILIAS_BASE.find((f) => f.id === `base:${id}`)!);
const proyecto = (m: Modulo): Proyecto => { const p = proyectoNuevo({ nombre: 'Prueba', ambiente: { ancho: 4000, fondo: 3000, alto: 2600 } }); p.modulos = [m]; m.codigo = 'M1'; return contestar(deCliente(p)); };
const cajas = (m: Modulo) => armar(m).piezas.filter((p) => p.nombre === 'Cajón: costado' && p.caja.x < m.ancho / 2).map((p) => [p.caja.y, p.caja.y + p.caja.dy, p.ancho].map((v) => Math.round(v * 10) / 10));

describe('lo que pasa detrás de la gola', () => {
  it('la caja del cajón queda a 4 mm del perfil, por arriba y por abajo', () => {
    // a mano: golas de 302,7 a 376,7, de 555,3 a 629,3 y de 808 a 880
    expect(cajas(base('cajonera'))).toEqual([[126, 298.7, 172.7], [380.7, 551.3, 170.7], [633.3, 797, 163.7]]);
  });
  it('las cuatro tablas y el fondo del cajón se mueven juntos, y los frentes no cambian', () => {
    const a = armar(base('cajonera'));
    expect(a.ajustes.some((q) => !/^(cajonCostado|cajonFrente|cajonAtras|cierre)-/.test(q.id))).toBe(false);
    const de = (rol: string) => a.piezas.filter((p) => p.rol === rol);
    const costados = de('cajonCostado').filter((_, i) => i % 2 === 0);
    for (const rol of ['cajonFrente', 'cajonAtras', 'cajonFondo']) expect(de(rol).map((p) => p.caja.y.toFixed(1))).toEqual(costados.map((p) => p.caja.y.toFixed(1)));
    for (const rol of ['cajonFrente', 'cajonAtras']) expect(de(rol).map((p) => p.ancho)).toEqual(costados.map((p) => p.ancho));
  });
  it('el entrepaño fijo se mete los 26 del perfil, y la caja de las canecas baja', () => {
    const fijo = armar(base('torre')).piezas.find((p) => p.nombre === 'Entrepaño fijo')!;
    expect([fijo.caja.z + fijo.caja.dz, fijo.ancho]).toEqual([580 - 26, armar(base('torre')).ajustes[0].ancho - 26]);
    const a = armar(base('canecas')), gola = a.piezas.find((p) => p.rol === 'gola')!, caja = a.piezas.find((p) => p.rol === 'cajonCostado')!, q = a.equipos.find((x) => x.tipo === 'canecas')!;
    expect(gola.caja.y - caja.caja.y - caja.caja.dy).toBeCloseTo(4);
    expect(q.caja.y + q.caja.dy).toBeLessThan(caja.caja.y + caja.caja.dy);
  });
  it('en toda la biblioteca nada pega con la gola, y cada ajuste queda escrito', () => {
    for (const f of FAMILIAS_BASE) {
      const a = armar(moduloDeFamilia(f)), golas = a.piezas.filter((z) => z.rol === 'gola');
      const mal = a.piezas.filter((z) => !['gola', 'costado', 'division'].includes(z.rol) && golas.some((g) => seCruzan(z.caja, g.caja, 0.2))).map((z) => z.nombre);
      expect([f.id, mal, a.cruces]).toEqual([f.id, [], []]);
      if (a.ajustes.length) expect(a.notas.join(' ')).toMatch(/para que pase la gola|de la gola\. Pruebe un cajón/);
    }
  });
  it('sin gola no se achica nada', () => {
    for (const f of FAMILIAS_BASE) for (const apertura of ['manija', 'push'] as const) expect(armar({ ...moduloDeFamilia(f), apertura }).ajustes).toEqual([]);
  });
  it('si la caja queda muy bajita, no se puede construir', () => {
    const m = base('cajonera'); m.zonas[0].niveles[0].cajones = 6;
    expect(armar(m).avisos.map((a) => [a.nivel, a.texto])).toEqual([['error', expect.stringMatching(/Con gola, una caja de cajón queda de 46,3 mm/)]]);
  });
  it('la carpeta dice para qué perfil son las medidas', () => {
    expect(armar(base('cajonera')).notas.join(' ')).toMatch(/PERALM64N y PERALM63N.*como la mini, no corte/);
  });
  it('el gavetero de CLN-F ya se puede aprobar', () => {
    const p = leerTextoProyecto(readFileSync(new URL('../datos/CLN-F.json', import.meta.url), 'utf8')), q = proyecto(p.modulos.find((m) => m.nombre === 'A3 Gavetero 45')!);
    expect(faltasTaller(q)).toEqual([]);
    expect(estadoTaller({ ...q, aprobado: { cuando: '2026-12-25T00:00:00.000Z', huella: huellaTaller(q), definido: true, respuestas: respuestas(q) } })).toBe('aprobado');
  });
  it('si otra pieza queda metida en la gola, se dice con cuánto se montan', () => {
    const a = armar(base('cajonera')), g = a.piezas.find((p) => p.nombre === 'Perfil gola C')!, base1 = a.piezas.find((p) => p.rol === 'base')!;
    expect(crucesGola(a.piezas, new Set())).toEqual([]);
    expect(crucesGola([...a.piezas, { ...base1, caja: { ...base1.caja, y: g.caja.y + 10 } }], new Set())).toEqual([expect.stringMatching(/«Base» y el Perfil gola C quedan en el mismo sitio: se montan 18 mm\. No se puede aprobar/)]);
  });
});
