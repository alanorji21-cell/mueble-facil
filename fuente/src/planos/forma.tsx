// La silueta de una pieza en una vista. Si la vista mira su cara y tiene recortes, se dibuja el borde de verdad.
import type { SVGProps } from 'react';
import { contornoPieza, type Pieza } from '../motor';

type Eje = 'x' | 'y' | 'z';
/** u va de izquierda a derecha y v de abajo a arriba («baja»: de arriba a abajo). «espejo»: visto por detrás, en un mueble de ese ancho. */
export function Forma({ p, u, v, k = 1, baja, espejo, ...o }: { p: Pieza; u: Eje; v: Eje; k?: number; baja?: boolean; espejo?: number } & Omit<SVGProps<SVGRectElement> & SVGProps<SVGPathElement>, 'ref' | 'u' | 'v' | 'k' | 'p'>) {
  const c = p.caja, du = c[`d${u}`], dv = c[`d${v}`], q = contornoPieza(p);
  if (q && new Set([q.a, q.b, u, v]).size === 2) {
    const d = q.lineas.map((l) => `M${l.map(([a, b]) => { const [x, y] = q.a === u ? [a, b] : [b, a]; return `${(espejo === undefined ? x : espejo - x) * k} ${(baja ? y : -y) * k}`; }).join('L')}Z`).join('');
    return <path data-con-recorte={p.id} fillRule="evenodd" d={d} {...o} />;
  }
  // de canto se ve hasta donde llega lo que queda, no el rectángulo inicial
  if (q && p.recortes!.some((r) => r.tipo === 'diagonal')) {
    const eje = q.a === u || q.b === u ? u : v, l = q.lineas.flat().map((w) => w[q.a === eje ? 0 : 1]), min = Math.min(...l), largo = Math.max(...l) - min;
    const r = eje === u ? { u: min, du: largo, v: c[v], dv } : { u: c[u], du, v: min, dv: largo };
    return <rect x={(espejo === undefined ? r.u : espejo - r.u - r.du) * k} y={(baja ? r.v : -(r.v + r.dv)) * k} width={r.du * k} height={r.dv * k} {...o} />;
  }
  return <rect x={(espejo === undefined ? c[u] : espejo - c[u] - du) * k} y={(baja ? c[v] : -(c[v] + dv)) * k} width={du * k} height={dv * k} {...o} />;
}
