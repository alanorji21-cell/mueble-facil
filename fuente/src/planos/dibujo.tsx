// Ayudas para los dibujos a línea. Las medidas van en milímetros del mueble;
// el tamaño de la letra (t) crece con el dibujo para que siempre se lea.
import { createContext, useContext, useRef, type PointerEvent, type ReactNode, type RefObject } from 'react';
import { mm, type Pieza } from '../motor';
import type { Unidad } from './formato';

export const UnidadDibujo = createContext<Unidad>('mm');
export const TINTA = '#22302d', COTA = '#4a5a56', ACENTO = '#b86b00', SUAVE = '#9aa5a1';

/** Cota entre dos puntos de una recta horizontal o vertical. */
export function Cota({ a, b, en, eje, t, color = COTA }: { a: number; b: number; en: number; eje: 'x' | 'y'; t: number; color?: string }) {
  const u = useContext(UnidadDibujo);
  if (Math.abs(b - a) < 0.5) return null;
  const texto = mm(u === 'cm' ? Math.abs(b - a) / 10 : Math.abs(b - a));
  const medio = (a + b) / 2, q = t * 0.35;
  const cabe = Math.abs(b - a) > texto.length * t * 0.6 + t * 0.3;
  const punto = (v: number, d = 0): [number, number] => (eje === 'x' ? [v, en + d] : [en + d, v]);
  const [x1, y1] = punto(a), [x2, y2] = punto(b), [mx, my] = punto(medio);
  const marca = (v: number) => { const [x, y] = punto(v); return <line x1={x - q} y1={y + q} x2={x + q} y2={y - q} strokeWidth={t * 0.09} />; };
  // si no cabe a lo largo, el número va atravesado
  const giro = eje === 'y' ? (cabe ? -90 : 0) : cabe ? 0 : -90;
  const sep = t * 0.72;
  const [tx, ty] = eje === 'x' ? (cabe ? [mx, my - sep] : [mx, my - texto.length * t * 0.3 - t * 0.3]) : cabe ? [mx - sep, my] : [mx - texto.length * t * 0.3 - t * 0.3, my];
  return (
    <g stroke={color} fill={color} data-cota={texto}>
      <line x1={x1} y1={y1} x2={x2} y2={y2} strokeWidth={t * 0.05} />
      {marca(a)}{marca(b)}
      <text x={tx} y={ty} fontSize={t} stroke="none" textAnchor="middle" dominantBaseline="central" transform={giro ? `rotate(${giro} ${tx} ${ty})` : undefined}>{texto}</text>
    </g>
  );
}

/** escalonar: los tramos angostos seguidos llevan el número a distinta distancia, para que no se encimen. */
export function Cadena({ puntos, escalonar, ...r }: { puntos: number[]; escalonar?: boolean; en: number; eje: 'x' | 'y'; t: number; color?: string }) {
  const p = [...new Set(puntos.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b);
  let seguidos = 0;
  return <>{p.slice(1).map((b, i) => {
    seguidos = b - p[i] < r.t * 1.1 || (i > 0 && p[i] - p[i - 1] < r.t * 1.1 && b - p[i] < r.t * 2) ? seguidos + 1 : 0;
    if (!escalonar || seguidos < 2) return <Cota key={i} a={p[i]} b={b} {...r} />;
    const c = r.color ?? COTA, m = (p[i] + b) / 2, d = r.en + r.t * (seguidos % 2 ? 2.6 : 1.1), q = r.t * 0.3, x = r.eje === 'x';
    return <g key={i} stroke={c} fill={c}><line x1={x ? p[i] : r.en} y1={x ? r.en : p[i]} x2={x ? b : r.en} y2={x ? r.en : b} strokeWidth={r.t * 0.05} /><line x1={x ? b - q : r.en - q} y1={x ? r.en + q : b + q} x2={x ? b + q : r.en + q} y2={x ? r.en - q : b - q} strokeWidth={r.t * 0.08} /><text x={x ? m : d} y={x ? d : m} fontSize={r.t} stroke="none" textAnchor="middle" dominantBaseline="central" transform={x ? `rotate(-90 ${m} ${d})` : undefined}>{mm(b - p[i])}</text></g>;
  })}</>;
}

/** El número de la pieza dentro de su mueble: 07 es la M1-07. */
export function Numero({ x, y, t, de }: { x: number; y: number; t: number; de: Pieza }) {
  const s = de.id.slice(de.id.lastIndexOf('-') + 1).padStart(2, '0');
  return <g data-numero={s}><rect x={x - t * 0.62} y={y - t * 0.48} width={t * 1.24} height={t * 0.96} rx={t * 0.3} fill="#fff" stroke={ACENTO} strokeWidth={t * 0.07} /><text x={x} y={y} fontSize={t * 0.72} fill={TINTA} fontWeight="bold" textAnchor="middle" dominantBaseline="central">{s}</text></g>;
}

export function Lamina({ x, y, w, h, children, alFondo, titulo, svgRef }: { x: number; y: number; w: number; h: number; children: ReactNode; alFondo?: () => void; titulo: string; svgRef?: RefObject<SVGSVGElement | null> }) {
  return (
    <svg ref={svgRef} xmlns="http://www.w3.org/2000/svg" role="img" aria-label={titulo} viewBox={`${x} ${y} ${w} ${h}`} preserveAspectRatio="xMidYMid meet" fontFamily="Helvetica, Arial, sans-serif" style={{ width: '100%', height: '100%', display: 'block' }}>
      <rect x={x} y={y} width={w} height={h} fill="#fff" onPointerDown={alFondo} />
      {children}
    </svg>
  );
}

export interface Arrastre { alEmpezar(): void; alMover(dx: number, dy: number): void; alSoltar(): void; alTocar(): void }

/** Arrastrar dentro de un SVG, en sus propias unidades. */
export function useArrastre(svg: RefObject<SVGSVGElement | null>) {
  const inicio = useRef<{ x: number; y: number; px: number; py: number; movio: boolean; que: Arrastre } | null>(null);
  const local = (e: PointerEvent) => {
    const m = svg.current?.getScreenCTM();
    if (!m) return { x: 0, y: 0 };
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    return { x: p.x, y: p.y };
  };
  return (que: Arrastre) => ({
    onPointerDown(e: PointerEvent<SVGGElement>) {
      if (e.button !== 0 || !e.isPrimary) return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      inicio.current = { ...local(e), px: e.clientX, py: e.clientY, movio: false, que };
      que.alTocar();
    },
    onPointerMove(e: PointerEvent<SVGGElement>) {
      const i = inicio.current;
      if (!i) return;
      if (!i.movio) {
        if (Math.hypot(e.clientX - i.px, e.clientY - i.py) < 4) return;
        i.movio = true;
        i.que.alEmpezar();
      }
      const p = local(e);
      i.que.alMover(p.x - i.x, p.y - i.y);
    },
    onPointerUp() { const i = inicio.current; inicio.current = null; if (i?.movio) i.que.alSoltar(); },
    onPointerCancel() { const i = inicio.current; inicio.current = null; if (i?.movio) i.que.alSoltar(); },
  });
}
