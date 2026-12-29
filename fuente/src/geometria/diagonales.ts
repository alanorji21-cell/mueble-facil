// Polígonos cortados por una recta. Geometría pura: no sabe de muebles.
// Una recta va de p a q y siempre queda lo que está a su izquierda.
import { areaCon, type Punto2 } from './recortes';

const E = 1e-6;
/** A cuánto está un punto de la recta: positivo a la izquierda. */
export const lado = (p: Punto2, q: Punto2, [x, y]: Punto2) => ((q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0])) / Math.hypot(q[0] - p[0], q[1] - p[1]);
export const rectangulo = (x: number, y: number, w: number, h: number): Punto2[] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
const cruce = (a: Punto2, b: Punto2, da: number, db: number): Punto2 => [a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)];

/** Un polígono convexo, sin lo que queda a la derecha de la recta. */
export function cortarConvexo(l: Punto2[], p: Punto2, q: Punto2): Punto2[] {
  const out: Punto2[] = [];
  l.forEach((a, i) => {
    const b = l[(i + 1) % l.length], da = lado(p, q, a), db = lado(p, q, b);
    if (da >= -E) out.push(a);
    if ((da > E && db < -E) || (da < -E && db > E)) out.push(cruce(a, b, da, db));
  });
  return out.length > 2 && Math.abs(areaCon(out)) > E ? out : [];
}
/** Lo que un polígono convexo comparte con un rectángulo. */
export const dentroDe = (l: Punto2[], x: number, y: number, w: number, h: number): Punto2[] => { let r = l; const e = rectangulo(x, y, w, h); for (let i = 0; i < 4 && r.length; i++) r = cortarConvexo(r, e[i], e[(i + 1) % 4]); return r; };
/** ¿Dos polígonos convexos, los dos en el sentido contrario al reloj, comparten área? */
export const comparten = (a: Punto2[], b: Punto2[]): number => { let r = a; for (let i = 0; i < b.length && r.length; i++) r = cortarConvexo(r, b[i], b[(i + 1) % b.length]); return r.length ? Math.abs(areaCon(r)) : 0; };

const limpio = (l: Punto2[]): Punto2[] => {
  const s = l.filter((a, i) => { const b = l[(i + 1) % l.length]; return Math.hypot(a[0] - b[0], a[1] - b[1]) > 1e-4; });
  return s.filter((q, i) => { const a = s[(i - 1 + s.length) % s.length], b = s[(i + 1) % s.length]; return Math.abs((q[0] - a[0]) * (b[1] - q[1]) - (q[1] - a[1]) * (b[0] - q[0])) > 1e-4; });
};
/** Un contorno cualquiera, con huecos y entrantes, sin lo que queda a la derecha de la recta. */
export function cortarContornos(lineas: Punto2[][], p: Punto2, q: Punto2): Punto2[][] {
  const tramos: { a: Punto2; b: Punto2 }[] = [], salen: Punto2[] = [], entran: Punto2[] = [], L = Math.hypot(q[0] - p[0], q[1] - p[1]);
  const t = ([x, y]: Punto2) => ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / L;
  for (const l of lineas) l.forEach((a, i) => {
    const b = l[(i + 1) % l.length], da = lado(p, q, a), db = lado(p, q, b), na = da >= -E, nb = db >= -E;
    if (na && nb) { tramos.push({ a, b }); return; }
    if (!na && !nb) return;
    const c = na ? (da <= E ? a : cruce(a, b, da, db)) : db <= E ? b : cruce(a, b, da, db);
    if (na) { salen.push(c); if (c !== a) tramos.push({ a, b: c }); } else { entran.push(c); if (c !== b) tramos.push({ a: c, b }); }
  });
  // por la recta se va de cada salida a la entrada que le sigue
  const orden = (l: Punto2[]) => l.sort((a, b) => t(a) - t(b));
  orden(salen); orden(entran);
  salen.forEach((a, i) => { if (Math.hypot(a[0] - entran[i][0], a[1] - entran[i][1]) > E) tramos.push({ a, b: entran[i] }); });
  const out: Punto2[][] = [], cerca = (a: Punto2, b: Punto2) => Math.abs(a[0] - b[0]) < 1e-5 && Math.abs(a[1] - b[1]) < 1e-5;
  while (tramos.length) {
    const de = tramos.pop()!, l = [de.a]; let k = de.b;
    while (!cerca(k, de.a)) { const i = tramos.findIndex((s) => cerca(s.a, k)); if (i < 0) break; l.push(k); k = tramos.splice(i, 1)[0].b; }
    const s = limpio(l);
    if (s.length > 2 && Math.abs(areaCon(s)) > 1e-3) out.push(s);
  }
  return out;
}

const alSegmento = (p: Punto2, a: Punto2, b: Punto2): Punto2 => { const dx = b[0] - a[0], dy = b[1] - a[1], n = dx * dx + dy * dy, u = n ? Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / n)) : 0; return [a[0] + u * dx, a[1] + u * dy]; };
export const adentro = ([x, y]: Punto2, lineas: Punto2[][]) => { let si = false; for (const l of lineas) for (let i = 0, j = l.length - 1; i < l.length; j = i++) { const [a, b] = l[i], [c, d] = l[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) si = !si; } return si; };

/** Lo angosto que queda un polígono en su dirección más delgada. */
export function anchoMinimo(l: Punto2[]): number {
  // el borde que lo envuelve
  const s = [...l].sort((a, b) => a[0] - b[0] || a[1] - b[1]), medio = (q: Punto2[]) => { const h: Punto2[] = []; for (const c of q) { while (h.length > 1) { const [a, b] = h.slice(-2); if ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]) <= 0) h.pop(); else break; } h.push(c); } return h.slice(0, -1); };
  const h = [...medio(s), ...medio([...s].reverse())];
  return Math.min(...h.map((a, i) => Math.max(...h.map((c) => Math.abs(lado(a, h[(i + 1) % h.length], c))))));
}

/**
 * Lo más angosto entre un corte diagonal y otro borde, si separa dos partes que importan.
 * Una punta no es un cuello: por eso se mira cuánto queda a cada lado. null = nada por debajo de «e».
 */
export function cuello(lineas: Punto2[][], cortes: [Punto2, Punto2][], e: number): number | null {
  let peor: number | null = null;
  const bordes = lineas.flatMap((l, n) => l.map((a, i) => ({ a, b: l[(i + 1) % l.length], n, i })));
  const suyo = bordes.filter((s) => cortes.some(([p, q]) => Math.abs(lado(p, q, s.a)) < 1e-3 && Math.abs(lado(p, q, s.b)) < 1e-3));
  for (const d of suyo) for (const o of bordes) {
    if (o === d) continue;
    const puntos: [Punto2, Punto2][] = [];
    for (let k = 0; k <= 48; k++) { const u: Punto2 = [d.a[0] + ((d.b[0] - d.a[0]) * k) / 48, d.a[1] + ((d.b[1] - d.a[1]) * k) / 48]; puntos.push([u, alSegmento(u, o.a, o.b)]); }
    for (const v of [o.a, o.b]) puntos.push([alSegmento(v, d.a, d.b), v]);
    for (const [u, v] of puntos) {
      const w = Math.hypot(u[0] - v[0], u[1] - v[1]);
      if (w < 1e-3 || w >= e || (peor !== null && w >= peor) || !adentro([(u[0] + v[0]) / 2, (u[1] + v[1]) / 2], lineas)) continue;
      if (d.n === o.n) {
        const l = lineas[d.n], entre: Punto2[] = [u]; for (let i = (d.i + 1) % l.length; ; i = (i + 1) % l.length) { entre.push(l[i]); if (i === o.i) break; } entre.push(v);
        const uno = Math.abs(areaCon(entre)), otro = Math.abs(areaCon(l)) - uno;
        if (Math.min(uno, otro) < 4 * e * e) continue;
      }
      peor = w;
    }
  }
  return peor;
}
/** El ángulo por dentro, en grados, en cada punta de un corte. */
export function puntas(lineas: Punto2[][], cortes: [Punto2, Punto2][]): number[] {
  return lineas.flatMap((l) => l.flatMap((q, i) => {
    const a = l[(i - 1 + l.length) % l.length], b = l[(i + 1) % l.length];
    if (!cortes.some((c) => Math.abs(lado(...c, q)) < 1e-3)) return [];
    const g = Math.atan2(a[1] - q[1], a[0] - q[0]) - Math.atan2(b[1] - q[1], b[0] - q[0]);
    return [(((g * 180) / Math.PI) % 360 + 360) % 360];
  }));
}
