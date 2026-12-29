import { expect, it } from 'vitest';
import { describir } from '../fuente/src/exportar/describir';
import { con, enProyecto, M, mueble } from './taller';

const pos = (valor: number) => ({ pos: { desde: 'inicio' as const, valor } });

it('resumen comercial: cuenta entrepaños fijos y móviles en singular, plural y tras guardar, sin confundir otros cierres', () => {
  const { p, m: inicial } = mueble({ ancho: 1200, alto: 1800, fondo: 450 });
  let m = inicial, fijo: string, movil: string;
  [m, fijo] = con(m, 'entrepano', { ...pos(500), fijo: true, nombre: 'Tablero horizontal propio' });
  [m, movil] = con(m, 'entrepano', { ...pos(900) });

  const armadoAntes = M.armar(m);
  expect(describir(m)).toContain('2 entrepaños');
  expect(M.armar(m)).toEqual(armadoAntes);
  expect(describir(M.quitarComponente(m, movil, false))).toMatch(/1 entrepaño(?!s)/);
  expect(describir(M.quitarComponente(m, fijo, false))).toMatch(/1 entrepaño(?!s)/);

  const q = enProyecto(p, m), recuperado = M.leerTextoProyecto(JSON.stringify(q));
  expect(describir(recuperado.modulos[0])).toContain('2 entrepaños');
  expect(M.armar(recuperado.modulos[0]).piezas).toEqual(armadoAntes.piezas);
  expect(M.despieceCSV(recuperado)).toBe(M.despieceCSV(q));

  const otrosCierres = new Set<string>();
  for (const f of [...M.FAMILIAS_BASE, ...M.FAMILIAS_V1]) {
    const modulo = M.moduloDeFamilia(f);
    if (modulo.tipo === 'equipo' || modulo.tipo === 'remate') continue;
    const piezas = M.armar(modulo).piezas;
    for (const pieza of piezas) if (pieza.rol === 'cierre' && pieza.nombre !== 'Entrepaño fijo') otrosCierres.add(pieza.nombre);
    const n = piezas.filter((pieza) => pieza.rol === 'entrepano' || (pieza.rol === 'cierre' && pieza.nombre === 'Entrepaño fijo')).length;
    const resumen = describir(modulo);
    if (n) expect(resumen, f.id).toContain(`${n} ${n === 1 ? 'entrepaño' : 'entrepaños'}`);
    else expect(resumen, f.id).not.toMatch(/\d+ entrepañ/);
  }
  expect(otrosCierres).toContain('División del maletero');
  expect(otrosCierres).toContain('Repisa del horno');
});
