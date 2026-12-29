// El recorte en 3D: el volumen de la malla es el de la pieza menos lo que se quita, y las caras miran hacia afuera.
import { expect, it } from 'vitest';
import { agregarPersonalizado, armar, componentesDe, conOperaciones, DATOS_PERSONALIZADO, proyectoNuevo, recorteNuevo } from '../../src/motor';
import { geometriaRecortada } from '../../src/tres/escena';

it.each(['costadoIzq', 'piso', 'trasero'] as const)('%s con una esquina y una ventana', (clase) => {
  const m = agregarPersonalizado(proyectoNuevo({ nombre: 'x' }), { ...DATOS_PERSONALIZADO, ancho: 1000 }), c = componentesDe(m).find((q) => q.clase === clase)!;
  const p = armar(conOperaciones(m, c.id, () => [{ ...recorteNuevo(), ancho: 120, alto: 80 }, { ...recorteNuevo(), a: 200, b: 150, ancho: 60, alto: 40 }])).piezas.find((q) => q.recortes)!;
  const g = geometriaRecortada(p), v = g.attributes.position; let volumen = 0;
  for (let i = 0; i < v.count; i += 3) { const [a, b, d] = [0, 1, 2].map((k) => [v.getX(i + k), v.getY(i + k), v.getZ(i + k)]); volumen += (a[0] * (b[1] * d[2] - b[2] * d[1]) - a[1] * (b[0] * d[2] - b[2] * d[0]) + a[2] * (b[0] * d[1] - b[1] * d[0])) / 6; }
  expect(volumen).toBeCloseTo((p.largo * p.ancho - 120 * 80 - 60 * 40) * p.espesor, 0);
  g.computeBoundingBox(); const s = g.boundingBox!; expect([s.max.x - s.min.x, s.max.y - s.min.y, s.max.z - s.min.z].map((x) => Math.round(x))).toEqual([p.caja.dx, p.caja.dy, p.caja.dz].map((x) => Math.round(x)));
});
