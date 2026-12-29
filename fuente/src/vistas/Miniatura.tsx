import { memo } from 'react';
import { armar, dibujoEquipo, material, type Familia } from '../motor';

/** El dibujo sale del mismo motor: la miniatura es el mueble de verdad. */
export const Miniatura = memo(function Miniatura({ de: f }: { de: Familia }) {
  const m = { ...f.modulo, id: '', codigo: 'M1', familia: null };
  const { piezas, tubos, equipos } = armar(m);
  const lado = Math.max(m.ancho, m.alto) * (m.enMeson ? 1.6 : 1.08); // la llave del lavaplatos sobresale
  const g = lado / 70;
  return (
    <svg viewBox={`${m.ancho / 2 - lado / 2} ${-m.alto / 2 - lado / 2} ${lado} ${lado}`} aria-hidden="true">
      {[...piezas.map((p) => ({ p, v: null, z: p.caja.z + p.caja.dz })), ...equipos.flatMap((q) => dibujoEquipo(q).map((v) => ({ p: null, v, z: v.z + v.dz })))].sort((a, b) => a.z - b.z).map(({ p, v }, k) => (!p ? <rect key={k} x={v.x} y={-v.y - v.dy} width={v.dx} height={v.dy} fill={v.color} stroke="#3c4a46" strokeWidth={g * 0.3} /> : (
        <g key={k}>
          <rect x={p.caja.x} y={-p.caja.y - p.caja.dy} width={p.caja.dx} height={p.caja.dy} fill={material(p.material).color} fillOpacity={p.material === 'vidrio' ? 0.5 : 1} stroke="#3c4a46" strokeWidth={g * 0.7} />
          {p.manija && (p.manija.sentido === 'vertical' ? <rect x={p.manija.x - g} y={-p.manija.y - p.manija.largo / 2} width={g * 2} height={p.manija.largo} fill="#333" /> : <rect x={p.manija.x - p.manija.largo / 2} y={-p.manija.y - g} width={p.manija.largo} height={g * 2} fill="#333" />)}
        </g>
      )))}
      {tubos.filter((t) => !t.tapado).map((t, k) => <rect key={k} x={t.x} y={-t.y} width={t.largo} height={g * 2} fill="#777" />)}
    </svg>
  );
});
