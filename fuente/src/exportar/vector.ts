// Pasa un dibujo SVG de los nuestros al PDF como líneas y texto: se lee a
// cualquier tamaño, se puede buscar y pesa poco. Entiende lo que usan los
// planos: g, rect, line, circle, path y text.
import type { ReactElement } from 'react';
import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { GState, type jsPDF } from 'jspdf';

type M6 = [number, number, number, number, number, number];
const por = (m: M6, n: M6): M6 => [m[0] * n[0] + m[2] * n[1], m[1] * n[0] + m[3] * n[1], m[0] * n[2] + m[2] * n[3], m[1] * n[2] + m[3] * n[3], m[0] * n[4] + m[2] * n[5] + m[4], m[1] * n[4] + m[3] * n[5] + m[5]];
function matriz(s: string | null): M6 {
  let m: M6 = [1, 0, 0, 1, 0, 0];
  for (const [, que, dentro] of (s ?? '').matchAll(/(\w+)\(([^)]*)\)/g)) {
    const v = dentro.split(/[\s,]+/).filter(Boolean).map(Number);
    if (que === 'translate') m = por(m, [1, 0, 0, 1, v[0], v[1] ?? 0]);
    else if (que === 'scale') m = por(m, [v[0], 0, 0, v[1] ?? v[0], 0, 0]);
    else if (que === 'matrix') m = por(m, v as M6);
    else if (que === 'rotate') { const r = (v[0] * Math.PI) / 180, c = Math.cos(r), z = Math.sin(r), [x, y] = [v[1] ?? 0, v[2] ?? 0]; m = por(por(por(m, [1, 0, 0, 1, x, y]), [c, z, -z, c, 0, 0]), [1, 0, 0, 1, -x, -y]); }
    else throw new Error(`Transformación sin pasar al PDF: ${que}`);
  }
  return m;
}

/** Los puntos de un trazo recto; las curvas las mide el navegador. */
function trazos(e: SVGPathElement): { p: [number, number][]; cierra: boolean }[] {
  const d = e.getAttribute('d')!;
  if (/[aAcCqQsStT]/.test(d)) {
    // cada curva sola, para no unir trozos separados
    const n = 32, l = e.getTotalLength();
    return [{ p: Array.from({ length: n + 1 }, (_, i) => { const q = e.getPointAtLength((l * i) / n); return [q.x, q.y] as [number, number]; }), cierra: /z\s*$/i.test(d) }];
  }
  const out: { p: [number, number][]; cierra: boolean }[] = [];
  let x = 0, y = 0;
  for (const [, c, resto] of d.matchAll(/([MLHVZmlhvz])([^MLHVZmlhvz]*)/g)) {
    const v = (resto.match(/-?\d*\.?\d+(?:e-?\d+)?/g) ?? []).map(Number), rel = c === c.toLowerCase(), C = c.toUpperCase();
    if (C === 'Z') { const u = out[out.length - 1]; u.cierra = true; [x, y] = u.p[0]; continue; }
    for (let i = 0; i < v.length; i += C === 'H' || C === 'V' ? 1 : 2) {
      if (C === 'H') x = rel ? x + v[i] : v[i]; else if (C === 'V') y = rel ? y + v[i] : v[i]; else { x = rel ? x + v[i] : v[i]; y = rel ? y + v[i + 1] : v[i + 1]; }
      if (C === 'M' && i === 0) out.push({ p: [[x, y]], cierra: false }); else out[out.length - 1].p.push([x, y]);
    }
  }
  return out;
}

interface Estilo { fill: string; stroke: string; grueso: number; rayas: string; opaco: number; letra: number; negrita: boolean; ancla: string; base: string }
const heredar = (e: Element, a: Estilo): Estilo => {
  const v = (n: string) => e.getAttribute(n);
  return { fill: v('fill') ?? a.fill, stroke: v('stroke') ?? a.stroke, grueso: Number(v('stroke-width') ?? a.grueso), rayas: v('stroke-dasharray') ?? a.rayas, opaco: Number(v('fill-opacity') ?? a.opaco), letra: Number(v('font-size') ?? a.letra), negrita: v('font-weight') ? v('font-weight') === 'bold' : a.negrita, ancla: v('text-anchor') ?? a.ancla, base: v('dominant-baseline') ?? a.base };
};
/** Todo color a seis cifras: jsPDF no entiende los nombres. */
const color = (s: string) => (/^#[0-9a-f]{3}$/i.test(s) ? `#${[...s.slice(1)].map((c) => c + c).join('')}` : s);

function pintar(d: jsPDF, e: Element, m0: M6, a: Estilo) {
  const m = por(m0, matriz(e.getAttribute('transform'))), s = heredar(e, a), k = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]));
  const P = (x: number, y: number): [number, number] => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], n = (q: string) => Number(e.getAttribute(q) ?? 0);
  const con = (dibujar: () => void, soloLinea = false) => {
    const lleno = !soloLinea && s.fill !== 'none' && s.opaco > 0, linea = s.stroke !== 'none' && s.grueso > 0;
    if (!lleno && !linea) return;
    if (lleno) d.setFillColor(color(s.fill));
    if (linea) { d.setDrawColor(color(s.stroke)); d.setLineWidth(Math.max(0.04, s.grueso * k)); d.setLineDashPattern(s.rayas ? s.rayas.split(/[\s,]+/).map((v) => Number(v) * k) : [], 0); }
    const claro = lleno && s.opaco < 1;
    if (claro) { d.saveGraphicsState(); d.setGState(new GState({ opacity: s.opaco })); }
    dibujar();
    if (lleno && linea) d.fillStroke(); else if (lleno) d.fill(); else d.stroke();
    if (claro) d.restoreGraphicsState();
  };
  const poli = (l: { p: [number, number][]; cierra: boolean }[]) => { for (const t of l) { t.p.forEach((q, i) => (i ? d.lineTo(...P(...q)) : d.moveTo(...P(...q)))); if (t.cierra) d.close(); } };
  switch (e.tagName) {
    case 'svg': case 'g': for (const h of e.children) pintar(d, h, m, s); return;
    case 'rect': { const [x, y, w, h] = ['x', 'y', 'width', 'height'].map(n); if (w > 0 && h > 0) con(() => poli([{ p: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cierra: true }])); return; }
    case 'line': con(() => poli([{ p: [[n('x1'), n('y1')], [n('x2'), n('y2')]], cierra: false }]), true); return;
    case 'circle': { const [x, y, r] = ['cx', 'cy', 'r'].map(n); con(() => poli([{ p: Array.from({ length: 28 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 14), y + r * Math.sin((i * Math.PI) / 14)] as [number, number]), cierra: true }])); return; }
    case 'path': con(() => poli(trazos(e as SVGPathElement))); return;
    case 'text': {
      const t = e.textContent ?? '';
      if (!t) return;
      const alto = s.letra * k, giro = Math.atan2(m[1], m[0]), [x, y] = P(n('x'), n('y'));
      d.setFont('helvetica', s.negrita ? 'bold' : 'normal'); d.setFontSize((alto * 72) / 25.4);
      const w = d.getTextWidth(t), u = s.ancla === 'middle' ? -w / 2 : s.ancla === 'end' ? -w : 0, v = s.base === 'central' ? alto * 0.35 : 0;
      const px = x + u * Math.cos(giro) - v * Math.sin(giro), py = y + u * Math.sin(giro) + v * Math.cos(giro), op = { angle: (-giro * 180) / Math.PI };
      if (s.stroke !== 'none' && s.grueso > 0) { d.setDrawColor(color(s.stroke)); d.setLineWidth(s.grueso * k); d.setLineDashPattern([], 0); d.text(t, px, py, { ...op, renderingMode: 'stroke' }); }
      d.setTextColor(color(s.fill)); d.text(t, px, py, { ...op, renderingMode: 'fill' });
      return;
    }
    default: throw new Error(`Dibujo sin pasar al PDF: ${e.tagName}`);
  }
}

/** ancho ÷ alto no cambia: se da el ancho o el alto máximo y devuelve lo que ocupó. */
export function dibujoAlPDF(d: jsPDF, que: ReactElement, donde: (razon: number) => { x: number; y: number; w: number }): { w: number; h: number } {
  const caja = document.createElement('div'), raiz = createRoot(caja);
  flushSync(() => raiz.render(que));
  try {
    const svg = caja.querySelector('svg')!, [x0, y0, w0, h0] = svg.getAttribute('viewBox')!.split(' ').map(Number), { x, y, w } = donde(h0 / w0), k = w / w0;
    d.saveGraphicsState();
    d.setLineJoin('round'); // si no, el borde blanco de las letras saca puntas
    pintar(d, svg, [k, 0, 0, k, x - x0 * k, y - y0 * k], { fill: '#000000', stroke: 'none', grueso: 1, rayas: '', opaco: 1, letra: 3, negrita: false, ancla: 'start', base: '' });
    d.restoreGraphicsState();
    d.setLineDashPattern([], 0);
    return { w, h: w * (h0 / w0) };
  } finally { raiz.unmount(); }
}
