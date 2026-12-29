// Catálogo de herrajes Madecentro 2026: lo que se nombra debe existir y servir.
import { describe, expect, it } from 'vitest';
import { armar, FAMILIAS_BASE, moduloDeFamilia, nombreRiel, porDefinir, type Modulo } from '../../src/motor';

const de = (id: string, c: Partial<Modulo>) => ({ ...moduloDeFamilia(FAMILIAS_BASE.find((f) => f.id === `base:${id}`)!), marca: 'bonuit' as const, ...c });
const nombres = (m: Modulo) => armar(m).accesorios.map((a) => a.nombre).join('|');

describe('herrajes Bonuit según el catálogo', () => {
  it('cada medida de riel sale con una referencia que la vende', () => {
    expect(nombreRiel('bonuit', 250, false)).toContain('(Bonuit HRE126)');
    expect(nombreRiel('bonuit', 450, false)).toContain('HRE126 o HRE320');
    expect(nombreRiel('bonuit', 600, false)).toContain('(Bonuit HRE320)');
    expect(nombreRiel('hettich', 450, true)).toContain('KA 4532 Push to open');
  });
  it('el push HRE677 solo se nombra con el frente embutido; si no, avisa', () => {
    const fuera = de('cajonera', { apertura: 'push' }), dentro = de('cajones_internos', { apertura: 'push' });
    expect(nombres(fuera)).toMatch(/Riel para cajón/); expect(nombres(fuera)).not.toContain('HRE677');
    expect(armar(fuera).avisos.map((a) => a.texto).join()).toContain('solo para cajones embutidos');
    expect(nombres(dentro)).toContain('HRE677'); expect(armar(dentro).avisos.map((a) => a.texto).join()).not.toContain('HRE677');
  });
  it('los planos traen la copa de la HBM554, y siguen diciendo lo que falta', () => {
    const t = porDefinir(de('bano', { apertura: 'manija' })).join('|');
    expect(t).toContain('48 mm entre sí'); expect(t).toContain('Falta la altura de cada bisagra');
    for (const c of [{ apertura: 'push' as const }, { marca: 'ninguna' as const }]) expect(porDefinir(de('bano', c)).join('|')).not.toContain('48 mm');
  });
});
