// Dibujar cajas en perspectiva de taller (isométrica), mirando desde el
// frente, la derecha y arriba. Las de atrás van primero.
import type { Caja3D } from './cajas';

type P2 = [number, number];
const n = Math.hypot(0.75, 0.62, 1.15);
const D = { x: 0.75 / n, y: 0.62 / n, z: 1.15 / n };
const r = Math.hypot(D.z, D.x);
const R = { x: D.z / r, z: -D.x / r };
const U = { x: D.y * R.z, y: D.z * R.x - D.x * R.z, z: -D.y * R.x };

/** Un punto del mueble en el papel (y hacia abajo). */
export const proyectar = (x: number, y: number, z: number): P2 => [x * R.x + z * R.z, -(x * U.x + y * U.y + z * U.z)];

/** Las tres caras que se ven: derecha, arriba y frente. */
export function caras(c: Caja3D): { derecha: P2[]; arriba: P2[]; frente: P2[] } {
  const [x0, x1, y0, y1, z0, z1] = [c.x, c.x + c.dx, c.y, c.y + c.dy, c.z, c.z + c.dz], q = proyectar;
  return { derecha: [q(x1, y0, z1), q(x1, y0, z0), q(x1, y1, z0), q(x1, y1, z1)], arriba: [q(x0, y1, z1), q(x1, y1, z1), q(x1, y1, z0), q(x0, y1, z0)], frente: [q(x0, y0, z1), q(x1, y0, z1), q(x1, y1, z1), q(x0, y1, z1)] };
}

/** Los bordes que se ven de una caja que es parte de una pieza recortada: sin las uniones entre partes. */
export function aristas(c: Caja3D, partes: Caja3D[]): [P2, P2][] {
  const lleno = (x: number, y: number, z: number) => partes.some((q) => x > q.x && x < q.x + q.dx && y > q.y && y < q.y + q.dy && z > q.z && z < q.z + q.dz);
  const m = { x: c.x + c.dx / 2, y: c.y + c.dy / 2, z: c.z + c.dz / 2 }, fin = { x: c.x + c.dx, y: c.y + c.dy, z: c.z + c.dz }, E = 0.05, out: [P2, P2][] = [];
  for (const [n, u, v] of [['x', 'y', 'z'], ['y', 'x', 'z'], ['z', 'x', 'y']] as const) for (const [r, s] of [[u, v], [v, u]] as const) for (const lado of [0, 1]) {
    // el borde corre por «s», en el extremo de «r» de la cara que mira hacia «n»
    // se mira por tramos: una unión puede cubrir solo una parte del borde
    const cortes = [...new Set([c[s], fin[s], ...partes.flatMap((q) => [q[s], q[s] + q[`d${s}`]])])].filter((k) => k >= c[s] && k <= fin[s]).sort((a, b) => a - b);
    for (let i = 0; i < cortes.length - 1; i++) {
      const p = { ...m, [s]: (cortes[i] + cortes[i + 1]) / 2, [r]: lado ? fin[r] + E : c[r] - E } as typeof m;
      if (lleno(...Object.values({ ...p, [n]: fin[n] - E }) as [number, number, number]) && !lleno(...Object.values({ ...p, [n]: fin[n] + E }) as [number, number, number])) continue;
      const q = (k: number) => { const w = { ...m, [n]: fin[n], [r]: lado ? fin[r] : c[r], [s]: k } as typeof m; return proyectar(w.x, w.y, w.z); };
      out.push([q(cortes[i]), q(cortes[i + 1])]);
    }
  }
  return out;
}

/** Una placa con el borde que sea: sus cantos que miran hacia acá, de atrás hacia adelante, y su cara. «lineas» va en los ejes a y b. */
export function placa(c: Caja3D, cara: 'x' | 'y' | 'z', a: 'x' | 'y' | 'z', b: 'x' | 'y' | 'z', lineas: P2[][]): { cantos: { l: P2[]; mira: 'derecha' | 'arriba' | 'frente' }[]; cara: P2[][] } {
  const z1 = c[cara] + c[`d${cara}`], q = (u: number, v: number, w: number) => { const p = { x: 0, y: 0, z: 0 }; p[a] = u; p[b] = v; p[cara] = w; return p; }, en = (u: number, v: number, w: number) => { const p = q(u, v, w); return proyectar(p.x, p.y, p.z); };
  const cantos = lineas.flatMap((l) => l.map((p, i) => {
    const s = l[(i + 1) % l.length], n = { [a]: s[1] - p[1], [b]: p[0] - s[0], [cara]: 0 } as { x: number; y: number; z: number }, m = q((p[0] + s[0]) / 2, (p[1] + s[1]) / 2, z1), h = Math.hypot(s[1] - p[1], p[0] - s[0]);
    const mira = Math.abs(n[a]) > Math.abs(n[b]) ? a : b;
    return { ve: (n.x * D.x + n.y * D.y + n.z * D.z) / h, cerca: m.x * D.x + m.y * D.y + m.z * D.z, mira: ({ x: 'derecha', y: 'arriba', z: 'frente' } as const)[mira], l: [en(...p, z1), en(...s, z1), en(...s, c[cara]), en(...p, c[cara])] };
  }));
  return { cantos: cantos.filter((s) => s.ve > 1e-6).sort((s, o) => s.cerca - o.cerca).map(({ l, mira }) => ({ l, mira })), cara: lineas.map((l) => l.map((p) => en(...p, z1))) };
}

/** Orden para pintar: si una caja puede tapar a otra, va después. */
export function ordenar(cajas: Caja3D[]): number[] {
  const E = 0.5;
  // «a» nunca queda tapada por «b» si en algún eje está toda más adelante
  const delante = (a: Caja3D, b: Caja3D) => a.x >= b.x + b.dx - E || a.y >= b.y + b.dy - E || a.z >= b.z + b.dz - E;
  const antes = cajas.map(() => new Set<number>());
  cajas.forEach((a, i) => cajas.forEach((b, j) => { if (i < j) { const ab = delante(a, b), ba = delante(b, a); if (ab && !ba) antes[i].add(j); else if (ba && !ab) antes[j].add(i); } }));
  const cerca = (c: Caja3D) => (c.x + c.dx / 2) * D.x + (c.y + c.dy / 2) * D.y + (c.z + c.dz / 2) * D.z;
  const quedan = new Set(cajas.map((_, i) => i).sort((i, j) => cerca(cajas[i]) - cerca(cajas[j])));
  const out: number[] = [];
  while (quedan.size) {
    // si hay un nudo (piezas en ranura), sale la que está más lejos
    const i = [...quedan].find((k) => ![...antes[k]].some((j) => quedan.has(j))) ?? [...quedan][0];
    quedan.delete(i);
    out.push(i);
  }
  return out;
}
