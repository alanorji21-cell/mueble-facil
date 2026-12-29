// Un rectángulo al que se le quitan rectángulos. Geometría pura: no sabe de muebles.
export interface Hueco2 { x: number; y: number; w: number; h: number }
export type Punto2 = [number, number];

const cortar = (total: number, l: [number, number][]) => [...new Set([0, total, ...l.flat().map((v) => Math.min(total, Math.max(0, v)))])].sort((a, b) => a - b).filter((v, i, t) => i === 0 || v - t[i - 1] > 1e-6);
/** La cuadrícula que arman los bordes de los recortes: qué queda y qué no. */
function cuadricula(w: number, h: number, l: Hueco2[]) {
  const xs = cortar(w, l.map((r) => [r.x, r.x + r.w])), ys = cortar(h, l.map((r) => [r.y, r.y + r.h]));
  const queda = (i: number, j: number) => {
    if (i < 0 || j < 0 || i >= xs.length - 1 || j >= ys.length - 1) return false;
    const x = (xs[i] + xs[i + 1]) / 2, y = (ys[j] + ys[j + 1]) / 2;
    return !l.some((r) => x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h);
  };
  return { xs, ys, queda };
}

/** Lo que queda, en los menos rectángulos que salgan juntando filas. */
export function sobrante(w: number, h: number, l: Hueco2[]): Hueco2[] {
  const { xs, ys, queda } = cuadricula(w, h, l), out: Hueco2[] = [];
  let abiertos = new Map<string, Hueco2>();
  for (let j = 0; j < ys.length - 1; j++) {
    const fila = new Map<string, Hueco2>();
    for (let i = 0; i < xs.length - 1; i++) {
      if (!queda(i, j)) continue;
      let k = i;
      while (queda(k + 1, j)) k++;
      const clave = `${i}-${k}`, ya = abiertos.get(clave);
      if (ya) ya.h += ys[j + 1] - ys[j]; else out.push({ x: xs[i], y: ys[j], w: xs[k + 1] - xs[i], h: ys[j + 1] - ys[j] });
      fila.set(clave, ya ?? out[out.length - 1]);
      i = k;
    }
    abiertos = fila;
  }
  return out;
}

/** El borde de lo que queda. El de afuera va en un sentido y los huecos en el otro. */
export function contornos(w: number, h: number, l: Hueco2[]): Punto2[][] {
  const { xs, ys, queda } = cuadricula(w, h, l), sale = new Map<string, [string, Punto2][]>(), clave = (i: number, j: number) => `${i},${j}`;
  const lado = (i0: number, j0: number, i1: number, j1: number) => { const k = clave(i0, j0); sale.set(k, [...(sale.get(k) ?? []), [clave(i1, j1), [xs[i0], ys[j0]]]]); };
  for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < ys.length - 1; j++) {
    if (!queda(i, j)) continue;
    if (!queda(i, j - 1)) lado(i, j, i + 1, j);
    if (!queda(i + 1, j)) lado(i + 1, j, i + 1, j + 1);
    if (!queda(i, j + 1)) lado(i + 1, j + 1, i, j + 1);
    if (!queda(i - 1, j)) lado(i, j + 1, i, j);
  }
  const out: Punto2[][] = [];
  for (;;) {
    const de = [...sale].find(([, v]) => v.length);
    if (!de) break;
    const p: Punto2[] = [];
    let k = de[0];
    for (;;) { const v = sale.get(k); if (!v?.length) break; const [sigue, q] = v.pop()!; p.push(q); k = sigue; }
    // fuera los puntos que van en la misma línea
    out.push(p.filter((q, i) => { const a = p[(i - 1 + p.length) % p.length], b = p[(i + 1) % p.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-6; }));
  }
  return out;
}
export const areaCon = (p: Punto2[]) => p.reduce((s, [x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return s + x * v - u * y; }, 0) / 2;

/** En cuántos pedazos queda y lo más angosto de lo que queda. */
export function resistencia(w: number, h: number, l: Hueco2[]): { pedazos: number; tira: number } {
  const { xs, ys, queda } = cuadricula(w, h, l), nx = xs.length - 1, ny = ys.length - 1;
  const visto = new Set<number>();
  let pedazos = 0, tira = Infinity;
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    if (!queda(i, j)) continue;
    const corrida = (desde: number, ok: (v: number) => boolean, e: number[]) => { let a = desde, b = desde; while (ok(a - 1)) a--; while (ok(b + 1)) b++; return e[b + 1] - e[a]; };
    tira = Math.min(tira, corrida(i, (v) => queda(v, j), xs), corrida(j, (v) => queda(i, v), ys));
    if (visto.has(i * ny + j)) continue;
    pedazos++;
    const cola: [number, number][] = [[i, j]];
    while (cola.length) { const [a, b] = cola.pop()!, k = a * ny + b; if (visto.has(k) || !queda(a, b)) continue; visto.add(k); cola.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  }
  return { pedazos, tira };
}

/** Cada espacio libre por separado, con la caja que lo encierra. */
export function regiones(w: number, h: number, l: Hueco2[]): Hueco2[] {
  const r = sobrante(w, h, l), de = r.map((_, i) => i), raiz = (i: number): number => (de[i] === i ? i : (de[i] = raiz(de[i])));
  const comun = (a0: number, a1: number, b0: number, b1: number) => Math.min(a1, b1) - Math.max(a0, b0);
  r.forEach((a, i) => r.forEach((b, j) => {
    if (j <= i) return;
    const enX = comun(a.x, a.x + a.w, b.x, b.x + b.w), enY = comun(a.y, a.y + a.h, b.y, b.y + b.h);
    if ((enX > 1e-6 && enY > -1e-6) || (enY > 1e-6 && enX > -1e-6)) de[raiz(i)] = raiz(j);
  }));
  const juntas = new Map<number, Hueco2>();
  r.forEach((a, i) => {
    const k = raiz(i), q = juntas.get(k);
    if (!q) { juntas.set(k, { ...a }); return; }
    const x = Math.min(q.x, a.x), y = Math.min(q.y, a.y);
    juntas.set(k, { x, y, w: Math.max(q.x + q.w, a.x + a.w) - x, h: Math.max(q.y + q.h, a.y + a.h) - y });
  });
  return [...juntas.values()].sort((a, b) => a.x - b.x || a.y - b.y);
}
