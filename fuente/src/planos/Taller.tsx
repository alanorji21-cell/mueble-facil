// Cada lámina con sus cortes.
import { cuantosTrabajos, mm, quitadoEnCorte, type Ajustes, type HojaCorte } from '../motor';
import { ACENTO, Lamina, SUAVE, TINTA } from './dibujo';

/** Una lámina con sus piezas. El largo va acostado: es el sentido de la veta. */
export function PlanoLamina({ hoja, a, titulo }: { hoja: HojaCorte; a: Ajustes; titulo: string }) {
  const L = a.laminaLargo, H = a.laminaAncho, t = L / 60, r = a.refilado / 2;
  const texto = (q: { x: number; y: number; w: number; h: number }, lineas: string[], color: string) => {
    const parada = q.h > q.w * 1.15, largo = parada ? q.h : q.w, corto = parada ? q.w : q.h;
    const n = Math.min(t, largo / (Math.max(...lineas.map((s) => s.length)) * 0.6), corto / (lineas.length * 1.25));
    if (n < t * 0.3) return null;
    const cx = q.x + q.w / 2, cy = q.y + q.h / 2;
    return <g transform={parada ? `rotate(-90 ${cx} ${cy})` : undefined}>{lineas.map((s, i) => <text key={i} x={cx} y={cy + (i - (lineas.length - 1) / 2) * n * 1.2} fontSize={n} fontWeight={i ? 'normal' : 'bold'} fill={color} textAnchor="middle" dominantBaseline="central">{s}</text>)}</g>;
  };
  return (
    <Lamina titulo={titulo} x={-t} y={-t * 2.4} w={L + 2 * t} h={H + t * 3.4}>
      <text x={0} y={-t * 1.1} fontSize={t * 1.05} fill={TINTA}>{mm(L)} × {mm(H)} mm · la veta corre de izquierda a derecha</text>
      <rect x={0} y={0} width={L} height={H} fill="#eceeec" stroke={TINTA} strokeWidth={t * 0.12} />
      {r > 0 && <rect x={r} y={r} width={L - 2 * r} height={H - 2 * r} fill="none" stroke={SUAVE} strokeWidth={t * 0.06} strokeDasharray={`${t * 0.5} ${t * 0.4}`} />}
      {hoja.retales.map((q, i) => <g key={i} data-retal><rect x={q.x} y={q.y} width={q.w} height={q.h} fill="#dcebdf" stroke="#5c8a6b" strokeWidth={t * 0.06} strokeDasharray={`${t * 0.4} ${t * 0.3}`} />{texto(q, ['Retal', `${mm(q.w)} × ${mm(q.h)}`], '#2f5a3f')}</g>)}
      {hoja.puestas.map((q) => (
        <g key={q.id} data-pieza={q.id}>
          <rect x={q.x} y={q.y} width={q.w} height={q.h} fill={q.girada ? '#fff3dc' : '#fff'} stroke={q.girada ? ACENTO : TINTA} strokeWidth={t * 0.09} />
          {/* el recorte se hace después: aquí solo se avisa dónde queda */}
          {quitadoEnCorte(q.de, !!q.girada).map(({ r: c, puntos }) => <path key={c.id} data-recorte-despues={c.clave} d={`M${puntos.map(([x, y]) => `${q.x + x} ${q.y + y}`).join('L')}Z`} fill="#f3d9c2" stroke={ACENTO} strokeWidth={t * 0.06} strokeDasharray={`${t * 0.3} ${t * 0.2}`} />)}
          {texto(q, [q.id, `${mm(q.w)} × ${mm(q.h)}`, ...(q.de.pieza.recortes ? [`${cuantosTrabajos(q.de.pieza.recortes).replace(/^(un|una) /, '')} después`] : [])], TINTA)}
        </g>
      ))}
    </Lamina>
  );
}
