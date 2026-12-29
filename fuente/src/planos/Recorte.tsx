// Una pieza recortada, vista por su cara y con las cotas para marcarla. Sale de
// la pieza que calculó armar(): aquí no se calcula ninguna medida.
import { bordePieza, cuantosTrabajos, contornoPieza, EJES_CARA, material, mm, type ClaseComponente, type Pieza, type RecortePieza } from '../motor';
import { ACENTO, COTA, Cota, Lamina, TINTA } from './dibujo';

/** La clase que corresponde a cada pieza, para nombrar sus bordes. */
const CLASE: Partial<Record<Pieza['rol'], ClaseComponente>> = { costado: 'costadoIzq', division: 'division', base: 'piso', tapa: 'techo', cierre: 'entrepano', entrepano: 'entrepano', trasero: 'trasero', zocalo: 'zocalo' };

type Sitio = 'izq' | 'der' | 'arr' | 'aba';
/** Una fila de cotas de un trabajo, en el lado de la pieza desde donde se mide. */
interface Fila { r: RecortePieza; en: Sitio; tramos: [number, number][] }

export function PiezaRecortada({ p, codigo, proporcion = 2 }: { p: Pieza; codigo: string; proporcion?: number }) {
  const clase = CLASE[p.rol], q = contornoPieza(p), l = p.recortes;
  if (!clase || !q || !l) return null;
  const [a, b] = EJES_CARA[q.cara], W = p.caja[`d${a}`], H = p.caja[`d${b}`];
  // los acostados se miran desde arriba: atrás queda arriba en el papel
  const baja = q.cara === 'y', x = (v: number) => v - p.caja[a], y = (v: number) => (baja ? v - p.caja[b] : H - (v - p.caja[b]));
  /** Un punto de la cara de la pieza, en el papel. */
  const papel = ([u, v]: readonly [number, number]): [number, number] => [u, baja ? v : H - v], via = (s: readonly (readonly [number, number])[]) => `M${s.map((v) => papel(v).join(' ')).join('L')}Z`;
  const quita = (r: RecortePieza): [number, number][] => (r.tipo === 'diagonal' ? r.quitado : [[0, 0], [1, 0], [1, 1], [0, 1]].map(([u, v]) => [x(r.caja[a]) + u * r.caja[`d${a}`], r.caja[b] - p.caja[b] + v * r.caja[`d${b}`]]));
  const filas = l.flatMap((r): Fila[] => {
    // «desde» el borde de inicio o el de fin, hacia adentro; en el papel, arriba depende de cómo se mira
    const enX = (e: 'inicio' | 'fin', v0: number, v1: number): [number, number] => (e === 'inicio' ? [v0, v1] : [W - v1, W - v0]), enY = (e: 'inicio' | 'fin', v0: number, v1: number): [number, number] => ((e === 'inicio') === baja ? [v0, v1] : [H - v1, H - v0]);
    const lx = r.desde.a === 'inicio' ? 'izq' as const : 'der' as const, ly = (r.desde.b === 'inicio') === baja ? 'arr' as const : 'aba' as const;
    if (r.tipo === 'rectangulo') return [{ r, en: ly, tramos: [enX(r.desde.a, 0, r.a), enX(r.desde.a, r.a, r.a + r.ancho)] }, { r, en: lx, tramos: [enY(r.desde.b, 0, r.b), enY(r.desde.b, r.b, r.b + r.alto)] }];
    if (r.forma === 'esquina') return [{ r, en: ly, tramos: [enX(r.desde.a, 0, r.a)] }, { r, en: lx, tramos: [enY(r.desde.b, 0, r.b)] }];
    return r.forma === 'a' ? [{ r, en: 'izq', tramos: [enY(r.desde.b, 0, r.a)] }, { r, en: 'der', tramos: [enY(r.desde.b, 0, r.b)] }] : [{ r, en: baja ? 'arr' : 'aba', tramos: [enX(r.desde.a, 0, r.a)] }, { r, en: baja ? 'aba' : 'arr', tramos: [enX(r.desde.a, 0, r.b)] }];
  }).map((f, _, t) => ({ ...f, n: t.filter((o) => o.en === f.en).indexOf(f) }));
  // el tamaño de la letra sale del dibujo, y el margen de la letra
  const t = Math.max(W, H * proporcion, W * 0.6) / 30, hay = (s: Sitio) => filas.filter((f) => f.en === s).length;
  const paso = t * 2.3, mI = t * 5.4 + hay('izq') * paso, mD = t * 3 + hay('der') * paso, mA = t * 5.6 + hay('arr') * paso, mB = t * 6.4 + hay('aba') * paso;
  // la vista se completa hasta la proporción de la hoja
  const w0 = W + mI + mD, h0 = H + mA + mB, w = Math.max(w0, h0 * proporcion), h = Math.max(h0, w0 / proporcion);
  const nombre = (cual: 'a' | 'b', e: 'inicio' | 'fin') => `Borde ${bordePieza(clase, cual, e)}`, letra = { fontSize: t * 0.85, fill: COTA, textAnchor: 'middle' as const, dominantBaseline: 'central' as const };
  const arriba = baja ? 'inicio' : 'fin', abajo = baja ? 'fin' : 'inicio', diag = l.flatMap((r) => (r.tipo === 'diagonal' ? [r] : [])), n = l.length;
  const lugar = { izq: (k: number) => -t * 1.6 - k * paso, der: (k: number) => W + t * 2.4 + k * paso, arr: (k: number) => -t * 1.4 - k * paso, aba: (k: number) => H + t * 2.2 + k * paso };
  return (
    <Lamina titulo={`${codigo} con ${diag.length ? cuantosTrabajos(l) : n === 1 ? 'su recorte' : 'sus recortes'}`} x={-mI - (w - w0) / 2} y={-mA - (h - h0) / 2} w={w} h={h}>
      <text x={W / 2} y={-mA + t * 1} fontSize={t * 1.1} fontWeight="bold" fill={TINTA} textAnchor="middle" dominantBaseline="central">{codigo} · {p.nombre} · {baja ? 'vista desde arriba' : q.cara === 'x' ? 'vista desde la izquierda' : 'vista de frente'}</text>
      {l.map((r) => <path key={r.id} data-se-retira={r.clave} d={via(quita(r))} fill="#fbe9d8" stroke={ACENTO} strokeWidth={t * 0.06} strokeDasharray={`${t * 0.4} ${t * 0.3}`} />)}
      <path data-pieza-recortada={codigo} fillRule="evenodd" fill={material(p.material).color} fillOpacity={0.55} stroke={TINTA} strokeWidth={t * 0.12} d={q.lineas.map((s) => `M${s.map(([u, v]) => (q.a === a ? `${x(u)} ${y(v)}` : `${x(v)} ${y(u)}`)).join('L')}Z`).join('')} />
      {l.map((r) => {
        if (r.tipo === 'rectangulo') { const c = quita(r).map(papel), cx = (c[0][0] + c[2][0]) / 2, cy = (c[0][1] + c[2][1]) / 2; return <text key={r.id} x={cx} y={cy} fontSize={Math.min(t, r.caja[`d${a}`] / 2, r.caja[`d${b}`])} fontWeight="bold" fill={ACENTO} textAnchor="middle" dominantBaseline="central">{r.clave}</text>; }
        // el centro del pedazo que se retira
        const c = quita(r).map(papel), s = c.reduce((v, [u0, v0], i) => { const [u1, v1] = c[(i + 1) % c.length], k = u0 * v1 - u1 * v0; return { k: v.k + k, x: v.x + (u0 + u1) * k, y: v.y + (v0 + v1) * k }; }, { k: 0, x: 0, y: 0 }), cx = s.x / (3 * s.k), cy = s.y / (3 * s.k);
        const [p0, p1] = [papel(r.p), papel(r.q)].sort((u, v) => u[0] - v[0] || u[1] - v[1]), giro = (Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) * 180) / Math.PI, mx = (p0[0] + p1[0]) / 2, my = (p0[1] + p1[1]) / 2;
        // el largo del corte va del lado que se conserva
        const f = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nx = -(p1[1] - p0[1]) / f, ny = (p1[0] - p0[0]) / f, sg = (cx - mx) * nx + (cy - my) * ny > 0 ? -1 : 1, lx = mx + nx * sg * t * 0.85, ly = my + ny * sg * t * 0.85, chico = Math.min(t, Math.sqrt(Math.abs(s.k / 2)) / 2.6);
        return (
          <g key={r.id}>
            <line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={ACENTO} strokeWidth={t * 0.2} />
            <text data-largo-corte={mm(r.largo)} x={lx} y={ly} fontSize={t * 0.9} fill={ACENTO} textAnchor="middle" dominantBaseline="central" transform={`rotate(${giro} ${lx} ${ly})`}>{mm(r.largo)}</text>
            <text x={cx} y={cy} fontSize={chico} fontWeight="bold" fill={ACENTO} textAnchor="middle" dominantBaseline="central">{r.clave}</text>
            {[p0, p1].map((v, i) => <rect key={i} x={v[0] - t * 0.3} y={v[1] - t * 0.3} width={t * 0.6} height={t * 0.6} fill="#fff" stroke={ACENTO} strokeWidth={t * 0.12} />)}
          </g>
        );
      })}
      {/* cada trabajo lleva su fila de cotas del lado desde donde se mide */}
      {filas.map((f, i) => <g key={i} data-recorte={f.r.clave}>{f.tramos.map(([u, v], j) => <Cota key={j} a={u} b={v} en={lugar[f.en](f.n)} eje={f.en === 'arr' || f.en === 'aba' ? 'x' : 'y'} t={t * 0.9} color={ACENTO} />)}</g>)}
      {/* y un punto en la esquina, o una raya en el borde, de donde salen */}
      {l.map((r) => (r.tipo === 'diagonal' && r.forma !== 'esquina'
        ? (() => { const o = papel(r.forma === 'a' ? [0, r.desde.b === 'inicio' ? 0 : H] : [r.desde.a === 'inicio' ? 0 : W, 0]), s = papel(r.forma === 'a' ? [W, r.desde.b === 'inicio' ? 0 : H] : [r.desde.a === 'inicio' ? 0 : W, H]); return <line key={r.id} data-borde-referencia={r.clave} x1={o[0]} y1={o[1]} x2={s[0]} y2={s[1]} stroke={ACENTO} strokeWidth={t * 0.36} />; })()
        : (() => { const [cx, cy] = papel([r.desde.a === 'inicio' ? 0 : W, r.desde.b === 'inicio' ? 0 : H]); return <circle key={r.id} cx={cx} cy={cy} r={t * 0.42} fill={ACENTO} />; })()))}
      <Cota a={0} b={W} en={H + t * 2.2 + hay('aba') * paso} eje="x" t={t} /><Cota a={0} b={H} en={-t * 1.6 - hay('izq') * paso} eje="y" t={t} />
      <text {...letra} x={W / 2} y={-mA + t * 2.6}>{nombre('b', arriba)}</text><text {...letra} x={W / 2} y={H + mB - t * 2.6}>{nombre('b', abajo)}</text>
      <text {...letra} x={-mI + t * 0.9} y={H / 2} transform={`rotate(-90 ${-mI + t * 0.9} ${H / 2})`}>{nombre('a', 'inicio')}</text><text {...letra} x={W + mD - t * 0.9} y={H / 2} transform={`rotate(90 ${W + mD - t * 0.9} ${H / 2})`}>{nombre('a', 'fin')}</text>
      <text {...letra} x={W / 2} y={H + mB - t * 1.45}>{diag.some((r) => r.forma !== 'esquina') ? (l.some((r) => r.tipo === 'rectangulo' || r.forma === 'esquina') ? 'El punto o el borde grueso marca desde dónde se mide.' : 'El borde grueso marca desde dónde se mide.') : 'El punto marca la esquina desde donde se mide.'} Lo de color, a rayas, se retira.</text>
      <text {...letra} x={W / 2} y={H + mB - t * 0.45}>{mm(p.largo)} × {mm(p.ancho)} es la pieza terminada, antes {diag.length ? (diag.length < n ? 'de estos trabajos' : 'de la diagonal') : 'del recorte'}.</text>
    </Lamina>
  );
}
