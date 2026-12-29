// Acomodar rectángulos en láminas con cortes de lado a lado (los que hace la
// sierra escuadradora). Prueba varias formas de ordenar y de partir, siempre
// las mismas, y se queda con la mejor: el resultado no cambia de una vez a otra.

export interface ParaCortar { id: string; w: number; h: number; gira: boolean }
export interface Puesta { id: string; x: number; y: number; w: number; h: number; girada: boolean }
export interface Rect2 { x: number; y: number; w: number; h: number }
export interface Hoja { puestas: Puesta[]; sobrantes: Rect2[] }

const EPS = 0.01;
const ORDENES: ((a: ParaCortar, b: ParaCortar) => number)[] = [
  (a, b) => b.w * b.h - a.w * a.h,
  (a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h,
  (a, b) => b.h - a.h || b.w - a.w,
  (a, b) => b.w - a.w || b.h - a.h,
  (a, b) => b.w + b.h - a.w - a.h,
];
const area = (r: { w: number; h: number }) => r.w * r.h;
type Ajuste = (r: Rect2, w: number, h: number) => number;
const AJUSTES: Ajuste[] = [(r, w, h) => area(r) - w * h, (r, w, h) => Math.min(r.w - w, r.h - h), (r, w) => r.w - w, (r, _w, h) => r.h - h];
/** true = la franja de al lado queda corta y la de arriba completa. */
const PARTIDAS: ((sw: number, sh: number, w: number, h: number) => boolean)[] = [
  (sw, sh) => sw < sh, (sw, sh) => sw >= sh, (sw, sh, w, h) => sw * h < sh * w, () => true, () => false,
];

function intentar(l: ParaCortar[], U: number, V: number, sierra: number, puntaje: Ajuste, partir: (typeof PARTIDAS)[number]): Hoja[] {
  const hojas: Hoja[] = [];
  for (const p of l) {
    let mejor: { hoja: Hoja; k: number; w: number; h: number; girada: boolean; nota: number } | null = null;
    const probar = (hoja: Hoja) => hoja.sobrantes.forEach((r, k) => {
      for (const girada of p.gira ? [false, true] : [false]) {
        const [w, h] = girada ? [p.h, p.w] : [p.w, p.h];
        if (w > r.w + EPS || h > r.h + EPS) continue;
        const nota = puntaje(r, w, h);
        if (!mejor || nota < mejor.nota - EPS) mejor = { hoja, k, w, h, girada, nota };
      }
    });
    hojas.forEach(probar);
    if (!mejor) { const n: Hoja = { puestas: [], sobrantes: [{ x: 0, y: 0, w: U, h: V }] }; hojas.push(n); probar(n); }
    const { hoja, k, w, h, girada } = mejor!;
    const r = hoja.sobrantes[k];
    hoja.puestas.push({ id: p.id, x: r.x, y: r.y, w, h, girada });
    // la sierra se come lo suyo entre la pieza y lo que sigue
    const sw = r.w - w - sierra, sh = r.h - h - sierra;
    const corta = partir(sw, sh, w, h);
    const lado = { x: r.x + w + sierra, y: r.y, w: sw, h: corta ? h : r.h };
    const arriba = { x: r.x, y: r.y + h + sierra, w: corta ? r.w : w, h: sh };
    hoja.sobrantes.splice(k, 1, ...[lado, arriba].filter((q) => q.w > 1 && q.h > 1));
  }
  return hojas;
}

/** Piezas en láminas útiles de U × V. Las que no caben ni solas se devuelven aparte. */
export function acomodar(piezas: ParaCortar[], U: number, V: number, sierra: number): { hojas: Hoja[]; fuera: string[] } {
  const cabe = (p: ParaCortar) => (p.w <= U + EPS && p.h <= V + EPS) || (p.gira && p.h <= U + EPS && p.w <= V + EPS);
  const van = piezas.filter(cabe), fuera = piezas.filter((p) => !cabe(p)).map((p) => p.id);
  if (!van.length) return { hojas: [], fuera };
  const minimo = Math.ceil(van.reduce((s, p) => s + p.w * p.h, 0) / (U * V) - 1e-6);
  let mejor: Hoja[] | null = null, retal = -1;
  for (const orden of van.length > 1500 ? ORDENES.slice(0, 2) : ORDENES) {
    const l = [...van].sort((a, b) => orden(a, b) || (a.id < b.id ? -1 : 1));
    for (const puntaje of AJUSTES) for (const partir of PARTIDAS) {
      const h = intentar(l, U, V, sierra, puntaje, partir);
      if (mejor && h.length > mejor.length) continue;
      // a igual cantidad de láminas, gana la que deja el retal más grande
      const r = Math.max(0, ...h.flatMap((q) => q.sobrantes.map(area)));
      if (!mejor || h.length < mejor.length || r > retal + 1) { mejor = h; retal = r; }
    }
    if (mejor!.length === minimo && van.length > 400) break;
  }
  return { hojas: mejor!, fuera };
}
