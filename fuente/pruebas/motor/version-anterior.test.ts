// Proyectos guardados con la versión anterior (24-dic-2026), con las piezas,
// herrajes, avisos y valor que daba entonces. Tienen que seguir abriendo y
// dando exactamente lo mismo. Estos archivos no se regeneran.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armar, calcularDespiece, cotizar, leerTextoProyecto, revisarAmbiente } from '../../src/motor';

describe.each(['ejemplo', 'variado'])('proyecto anterior: %s', (cual) => {
  const foto = JSON.parse(readFileSync(new URL(`../version-anterior/${cual}.json`, import.meta.url), 'utf8'));
  const p = leerTextoProyecto(JSON.stringify(foto.proyecto));
  it('abre con sus datos', () => {
    expect([p.id, p.nombre, p.cliente, p.notas]).toEqual([foto.proyecto.id, foto.proyecto.nombre, foto.proyecto.cliente, foto.proyecto.notas]);
    expect(p.ambiente).toMatchObject(foto.proyecto.ambiente);
    expect(p.modulos.map((m) => [m.id, m.nombre, m.x, m.y, m.z, m.giro, m.ancho, m.alto, m.fondo])).toEqual(foto.proyecto.modulos.map((m: never) => ['id', 'nombre', 'x', 'y', 'z', 'giro', 'ancho', 'alto', 'fondo'].map((k) => m[k as never])));
  });
  it('da las mismas piezas, en el mismo sitio, con los mismos herrajes', () => {
    foto.muebles.forEach((f: { nombre: string; errores: string[]; accesorios: unknown; tubos: unknown; piezas: unknown }, i: number) => {
      const a = armar(p.modulos[i]);
      const piezas = a.piezas.map((z) => [z.nombre, z.largo, z.ancho, z.espesor, z.material, z.eje, +z.cantos.l1, +z.cantos.l2, +z.cantos.a1, +z.cantos.a2, ...(['x', 'y', 'z', 'dx', 'dy', 'dz'] as const).map((k) => Math.round(z.caja[k] * 100) / 100)]);
      const orden = (l: unknown) => (l as unknown[]).map((x) => JSON.stringify(x)).sort();
      expect([f.nombre, a.avisos.some((x) => x.nivel === 'error')]).toEqual([f.nombre, f.errores.length > 0]);
      if (f.errores.length) return;
      expect([f.nombre, orden(piezas)]).toEqual([f.nombre, orden(f.piezas)]);
      expect([f.nombre, orden(a.accesorios)]).toEqual([f.nombre, orden(f.accesorios)]);
    });
  });
  it('da el mismo material y el mismo valor', () => {
    const m = (l: { clave: string; area: number; laminas: number }[]) => l.map((x) => [x.clave, x.area.toFixed(4), x.laminas.toFixed(4)]).sort();
    expect(m(calcularDespiece(p).materiales)).toEqual(m(foto.laminas));
    expect(cotizar(p).costo).toBeCloseTo(foto.costo, 2);
    expect(cotizar(p).total).toBeCloseTo(foto.total, 2);
    expect(revisarAmbiente(p).filter((a) => a.nivel === 'error').length).toBe(foto.ambiente.length);
  });
});
