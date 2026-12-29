// Piezas en perspectiva de taller, en milímetros de papel: lo nuevo en color,
// lo ya armado en gris y cada número sobre una parte de la pieza que sí se ve.
import type { ReactNode } from 'react';
import type { Caja3D } from '../geometria/cajas';
import { aristas, caras, ordenar, placa } from '../geometria/isometrica';
import { TINTA } from './dibujo';

type P2 = [number, number];
type Eje = 'x' | 'y' | 'z';
export interface Marco { x: number; y: number; w: number; h: number }
export interface Bulto {
  id: string; caja: Caja3D; color: string;
  /** Si tiene recortes: las cajas que quedan de la pieza. */
  partes?: Caja3D[];
  /** Si tiene una diagonal: el borde de su cara, en los ejes a y b. */
  borde?: { cara: Eje; a: Eje; b: Eje; lineas: P2[][] };
  /** Se ve lo de atrás. */
  claro?: boolean;
  /** Lo que se pone en el paso: si queda tapado se dibuja a rayas encima. */
  nuevo?: boolean;
  marca?: { texto: string; color: string };
}

/** Los mismos colores del armado de la aplicación anterior. */
export const COLORES = ['#E8590C', '#1C7ED6', '#2F9E44', '#AE3EC9', '#B07400', '#C2255C', '#0B7F61', '#5C7CFA', '#862E9C', '#8A3A10'];
export const colorDe = (i: number) => COLORES[i % COLORES.length];
export function mezcla(a: string, b: string, k: number): string {
  const n = (s: string) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16)), p = n(a), q = n(b);
  return `#${p.map((v, i) => Math.round(v * (1 - k) + q[i] * k).toString(16).padStart(2, '0')).join('')}`;
}
export const RADIO = 2.05;
export const Circulo = ({ x, y, texto, color }: { x: number; y: number; texto: string; color: string }) => (
  <g data-numero={texto}><circle cx={x} cy={y} r={RADIO} fill={color} stroke="#ffffff" strokeWidth={0.3} /><text x={x} y={y} fontSize={2.25} fontWeight="bold" fill="#ffffff" textAnchor="middle" dominantBaseline="central">{texto}</text></g>
);

const dentro = ([x, y]: P2, q: P2[]) => { let si = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) { const [a, b] = q[i], [c, d] = q[j]; if (b > y !== d > y && x < ((c - a) * (y - b)) / (d - b) + a) si = !si; } return si; };
const area = (q: P2[]) => Math.abs(q.reduce((s, v, k) => s + v[0] * q[(k + 1) % 4][1] - v[1] * q[(k + 1) % 4][0], 0)) / 2;
const via = (q: P2[]) => `M${q.map((v) => v.map((n) => n.toFixed(2)).join(' ')).join('L')}Z`;

/** Reparte alturas para que ninguna quede a menos de «luz» de la otra. */
export function repartirAlturas(ys: number[], luz: number, desde: number, hasta: number): number[] {
  const orden = ys.map((y, i) => ({ y, i })).sort((a, b) => a.y - b.y), paso = Math.min(luz, ys.length > 1 ? (hasta - desde) / (ys.length - 1) : luz);
  let antes = desde - paso;
  for (const q of orden) { q.y = Math.max(q.y, antes + paso); antes = q.y; }
  let tope = hasta + paso;
  for (const q of [...orden].reverse()) { q.y = Math.min(q.y, tope - paso); tope = q.y; }
  const out: number[] = [];
  for (const q of orden) out[q.i] = q.y;
  return out;
}

/** «marco»: qué encuadrar; así todas las figuras de un mueble salen a la misma escala. */
export function Isometrico({ bultos: enteros, en, encuadre, guias }: { bultos: Bulto[]; en: Marco; encuadre?: Caja3D[]; guias?: boolean }): ReactNode {
  const volumen = (c: Caja3D) => c.dx * c.dy * c.dz;
  // una pieza recortada se pinta por partes; el número va en la más grande
  const bultos = enteros.flatMap((b) => (b.partes && b.partes.length ? [...b.partes].sort((p, q) => volumen(q) - volumen(p)).map((caja, k): Bulto => (k ? { ...b, id: `${b.id}/${k}`, caja, marca: undefined, nuevo: false } : { ...b, caja })) : [b]));
  if (!bultos.length) return null;
  const todo = (encuadre ?? bultos.map((b) => b.caja)).flatMap((c) => Object.values(caras(c)).flat());
  const xs = todo.map((q) => q[0]), ys = todo.map((q) => q[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, h = Math.max(...ys) - y0;
  const lado = guias ? 13 : 3, k = Math.min((en.w - 2 * lado) / w, (en.h - 5) / h), ox = en.x + (en.w - w * k) / 2, oy = en.y + (guias ? 2.5 : (en.h - h * k) / 2);
  const papel = (q: P2[]): P2[] => q.map(([x, y]) => [ox + (x - x0) * k, oy + (y - y0) * k]);
  const orden = ordenar(bultos.map((b) => b.caja));
  const dib = bultos.map((b) => { const c = caras(b.caja); return { derecha: papel(c.derecha), arriba: papel(c.arriba), frente: papel(c.frente) }; });
  const placas = bultos.map((b) => { if (!b.borde) return null; const q = placa(b.caja, b.borde.cara, b.borde.a, b.borde.b, b.borde.lineas); return { cantos: q.cantos.map((s) => ({ ...s, l: papel(s.l) })), cara: q.cara.map(papel), nombre: ({ x: 'derecha', y: 'arriba', z: 'frente' } as const)[b.borde.cara] }; });
  /** Lo que de verdad se pinta de cada bulto: sirve para saber qué tapa y dónde cabe un número. */
  const pintado = dib.map((d, i) => { const q = placas[i]; return q ? [...q.cantos.map((s) => s.l), q.cara[0]] : Object.values(d); });
  const puesto = new Map(orden.map((i, n) => [i, n]));
  const puestas: P2[] = [];
  /** Un punto de la pieza que no tape otra, lejos de los números ya puestos. */
  const punto = (i: number): { p: P2; visto: boolean } => {
    const tapan = orden.slice(puesto.get(i)! + 1).filter((j) => !bultos[j].claro).map((j) => pintado[j]);
    const l = Object.values(dib[i]).flatMap((c) => { const a = area(c); return a < 0.05 ? [] : [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92].flatMap((u) => [0.5, 0.35, 0.65, 0.2, 0.8, 0.1, 0.9].map((v) => {
      const p: P2 = [0, 1].map((e) => c[0][e] * (1 - u) * (1 - v) + c[1][e] * u * (1 - v) + c[2][e] * u * v + c[3][e] * (1 - u) * v) as P2;
      return { p, visto: !tapan.some((t) => t.some((q) => dentro(p, q))), nota: Math.min(7, ...puestas.map((q) => Math.hypot(q[0] - p[0], q[1] - p[1]))) * 3 - Math.hypot(u - 0.5, v - 0.5) * 6 + Math.min(4, Math.sqrt(a)) };
    })); }).filter((q) => !placas[i] || pintado[i].some((s) => dentro(q.p, s)));
    const libres = l.filter((q) => q.visto), buenos = libres.length > 2 ? libres : l;
    const m = buenos.reduce((a, b) => (b.nota > a.nota ? b : a), buenos[0] ?? { p: dib[i].frente[0], visto: false, nota: 0 });
    puestas.push(m.p);
    return { p: m.p, visto: libres.length > 2 };
  };
  const marcas = bultos.map((b, i) => ({ b, i })).filter(({ b }) => b.marca).map(({ b, i }) => ({ b, i, ...punto(i) }));
  const ocultas = bultos.map((b, i) => ({ b, i })).filter(({ b, i }) => b.nuevo && (marcas.find((q) => q.i === i) ?? punto(i)).visto === false);
  const medio = en.x + en.w / 2, izq = marcas.filter((q) => q.p[0] < medio), der = marcas.filter((q) => q.p[0] >= medio);
  // las columnas de números, cerca del dibujo
  const px = dib.flatMap((d) => Object.values(d).flat()).map((q) => q[0]), bordeIzq = Math.max(en.x + RADIO + 0.4, Math.min(...px) - 9), bordeDer = Math.min(en.x + en.w - RADIO - 0.4, Math.max(...px) + 9);
  const columna = (l: typeof marcas, x: number) => { const alt = repartirAlturas(l.map((q) => q.p[1]), RADIO * 2 + 0.5, en.y + RADIO + 0.4, en.y + en.h - RADIO - 0.4); return l.map((q, n) => ({ ...q, x, y: alt[n] })); };
  return (
    <g strokeLinejoin="round">
      {orden.map((i) => {
        const b = bultos[i], d = dib[i], pl = placas[i], tono = { derecha: 0.2, arriba: 0, frente: 0.08 };
        if (pl) return (
          <g key={b.id} data-caja={b.id} data-recortada={b.id} data-placa="" fillOpacity={b.claro ? 0.22 : 1} stroke={TINTA} strokeWidth={b.claro ? 0.09 : 0.14}>
            {pl.cantos.map((s, n) => <path key={n} d={via(s.l)} fill={mezcla(b.color, '#000000', tono[s.mira])} />)}
            <path d={pl.cara.map(via).join('')} fillRule="evenodd" fill={mezcla(b.color, '#000000', tono[pl.nombre])} />
          </g>
        );
        return <g key={b.id} data-caja={b.id} fillOpacity={b.claro ? 0.22 : 1}>{([['derecha', 0.2], ['arriba', 0], ['frente', 0.08]] as const).map(([c, s]) => <path key={c} d={via(d[c])} fill={mezcla(b.color, '#000000', s)} stroke={b.partes ? mezcla(b.color, '#000000', s) : TINTA} strokeWidth={b.partes ? 0.04 : b.claro ? 0.09 : 0.14} />)}{b.partes && <path data-recortada={b.id} d={aristas(b.caja, b.partes).map((l) => { const [p, q] = papel(l); return `M${p.map((n) => n.toFixed(2)).join(' ')}L${q.map((n) => n.toFixed(2)).join(' ')}`; }).join('')} fill="none" stroke={TINTA} strokeWidth={b.claro ? 0.09 : 0.14} />}</g>;
      })}
      {ocultas.map(({ b, i }) => <g key={b.id} data-oculta={b.id}>{pintado[i].map((c, n) => <path key={n} d={via(c)} fill="none" stroke={b.marca?.color ?? COLORES[0]} strokeWidth={0.28} strokeDasharray="1.1 0.7" />)}</g>)}
      {guias ? [...columna(izq, bordeIzq), ...columna(der, bordeDer)].map((q) => (
        <g key={q.b.id}><line x1={q.x} y1={q.y} x2={q.p[0]} y2={q.p[1]} stroke={q.b.marca!.color} strokeWidth={0.2} /><circle cx={q.p[0]} cy={q.p[1]} r={0.5} fill={q.b.marca!.color} /><Circulo x={q.x} y={q.y} {...q.b.marca!} /></g>
      )) : marcas.map((q) => <Circulo key={q.b.id} x={q.p[0]} y={q.p[1]} {...q.b.marca!} />)}
    </g>
  );
}
