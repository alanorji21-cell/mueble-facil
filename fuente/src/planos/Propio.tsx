// El dibujo donde se arma un mueble personalizado: se toca una pieza para
// escogerla, se arrastra para moverla y se jalan sus puntas para que llegue a
// otro tablero. No necesita WebGL.
import { useRef } from 'react';
import { armar, compartimentos, componentesDe, dichaDesde, desdeInicio, fondoTotal, cambiarComponente, material, mm, nombreComponente, pad2, rangoPosicion, resolver, type Componente, type Interior, type Modulo, type Pieza } from '../motor';
import { ACENTO, Cota, Lamina, Numero, TINTA, useArrastre } from './dibujo';
import { Forma } from './forma';

export interface ManejoPropio { empezar(): void; soltar(): void; cambiar(f: (m: Modulo) => Modulo): void; componente: string | null; escoger(id: string | null): void; espacio: { x: number; y: number } | null; escogerEspacio(q: { x: number; y: number } | null): void }
/** El espacio donde está un punto. */
export const espacioEn = (l: Interior[], p: { x: number; y: number } | null) => (p ? l.find((q) => p.x >= q.x0 && p.x <= q.x1 && p.y >= q.y0 && p.y <= q.y1) : undefined);
export const componenteDe = (m: Modulo, p: Pieza) => componentesDe(m).find((c) => pad2(c.n) === p.id.slice(p.id.lastIndexOf('-') + 1).split('.')[0]);

/** La pone a tantos milímetros del inicio, sin cambiar desde dónde se mide. */
export const ponerA = (m: Modulo, id: string, v: number): Modulo => {
  const c = componentesDe(m).find((q) => q.id === id);
  if (!c?.pos) return m;
  const pos = dichaDesde(m, { ...c, pos: { desde: 'inicio', valor: v } }, c.pos.desde);
  return cambiarComponente(m, id, { pos });
};

const ROJO = '#c2402c', MADERA = '#efe4cd';
export function DibujoPropio({ m, medidas, materiales, manejo }: { m: Modulo; medidas: boolean; materiales: boolean; manejo: ManejoPropio }) {
  const svg = useRef<SVGSVGElement>(null), arrastrar = useArrastre(svg);
  const a = armar(m), r = resolver(m), F = Math.max(fondoTotal(m), m.fondo), libres = compartimentos(r), aqui = espacioEn(libres, manejo.espacio), sel = componentesDe(m).find((c) => c.id === manejo.componente);
  const total = m.ancho + F, sep = Math.max(m.ancho, m.alto) * 0.16, t = Math.max((total + sep) / 52, m.alto / 44), mg = t * 5, x2 = m.ancho + sep;
  const malos = new Set(a.avisos.filter((q) => q.nivel === 'error').map((q) => q.componente));
  const color = (p: Pieza) => { const c = componenteDe(m, p); return c && malos.has(c.id) ? '#f4c6bd' : materiales ? material(p.material).color : MADERA; };
  const raya = (c?: Componente) => (c && c.id === sel?.id ? { stroke: ACENTO, strokeWidth: t * 0.3 } : c && malos.has(c.id) ? { stroke: ROJO, strokeWidth: t * 0.2 } : { stroke: TINTA, strokeWidth: t * 0.06 });
  const frente = (p: Pieza) => p.rol === 'puerta' || p.rol === 'frenteCajon', deCajon = (p: Pieza) => p.rol.startsWith('cajon');
  const orden = a.piezas.filter((p) => !frente(p)).sort((p, q) => p.caja.z + p.caja.dz - q.caja.z - q.caja.dz);
  const redondo = (v: number) => Math.round(v / 5) * 5, movible = (c?: Componente) => !!c?.pos && c.pos.valor !== null;
  const mover = (c: Componente) => {
    const v0 = desdeInicio(m, c) ?? 0, vertical = c.clase === 'division';
    return arrastrar({ alTocar: () => manejo.escoger(c.id), alEmpezar: manejo.empezar, alSoltar: manejo.soltar, alMover: (dx, dy) => manejo.cambiar((q) => ponerA(q, c.id, Math.min(Math.max(redondo(v0 + (vertical ? dx : -dy)), 0), rangoPosicion(q, c)))) });
  };
  const s = sel && r.tableros.get(sel.id), g = t * 1.1;
  /** Jalar una punta: llega al tablero más cercano que esté a esa altura. */
  const punta = (cual: 'de' | 'a') => {
    if (!s || !sel) return null;
    const vertical = sel.clase === 'division', eje = vertical ? 'altos' as const : 'lados' as const, x = vertical ? (s.x0 + s.x1) / 2 : cual === 'de' ? s.x0 : s.x1, y = vertical ? (cual === 'de' ? s.y0 : s.y1) : (s.y0 + s.y1) / 2;
    const otros = [...r.tableros.values()].filter((o) => o.c.id !== sel.id && o.cara === (vertical ? 'y' : 'x') && (vertical ? o.x0 <= s.x0 + 0.1 && o.x1 >= s.x1 - 0.1 : o.y0 <= s.y0 + 0.1 && o.y1 >= s.y1 - 0.1)
      && (vertical ? (cual === 'de' ? o.y1 < s.y1 - 1 : o.y0 > s.y0 + 1) : cual === 'de' ? o.x1 < s.x1 - 1 : o.x0 > s.x0 + 1));
    const borde = (o: (typeof otros)[number]) => (vertical ? (cual === 'de' ? o.y1 : o.y0) : cual === 'de' ? o.x1 : o.x0);
    const h = arrastrar({ alTocar() {}, alEmpezar: manejo.empezar, alSoltar: manejo.soltar, alMover(dx, dy) {
      const v = vertical ? y - dy : x + dx, o = [...otros].sort((p, q) => Math.abs(borde(p) - v) - Math.abs(borde(q) - v))[0];
      if (o) manejo.cambiar((q) => { const c = componentesDe(q).find((k) => k.id === sel.id), que = c?.[eje]; return !que || que[cual] === o.c.id ? q : cambiarComponente(q, sel.id, { [eje]: { ...que, [cual]: o.c.id } }); });
    } });
    return <g key={cual} data-punta={cual} style={{ cursor: vertical ? 'ns-resize' : 'ew-resize', touchAction: 'none' }} {...h}><circle cx={x} cy={-y} r={g * 1.5} fill="transparent" /><circle cx={x} cy={-y} r={g * 0.62} fill="#fff" stroke={ACENTO} strokeWidth={t * 0.22} /></g>;
  };
  const rotulo = (x: number, y: number, texto: string) => <text x={x} y={y} fontSize={t * 1.05} textAnchor="middle" fill={TINTA}>{texto}</text>;
  const sueltos = orden.filter((p) => { const c = componenteDe(m, p); return c && (c.clase === 'division' || c.clase === 'entrepano'); }), caja = orden.filter((p) => !sueltos.includes(p));
  return (
    <Lamina svgRef={svg} titulo={`Dibujo de ${m.nombre}`} x={-mg} y={-m.alto - t * 3.4} w={total + sep + 2 * mg} h={m.alto + t * 10} alFondo={() => { manejo.escoger(null); manejo.escogerEspacio(null); }}>
      <g strokeLinejoin="round">
        {a.patas.map((q, k) => <rect key={k} x={q.x - 20} y={-q.alto} width={40} height={q.alto} fill="#55595b" pointerEvents="none" />)}
        {caja.map((p) => { const c = componenteDe(m, p); return <g key={p.id} data-componente={c?.id} data-parte={p.id} style={{ cursor: 'pointer' }} pointerEvents={p.rol === 'trasero' || deCajon(p) ? 'none' : undefined} onPointerDown={(e) => { e.stopPropagation(); if (c) manejo.escoger(c.id); }}><Forma p={p} u="x" v="y" fill={color(p)} fillOpacity={p.rol === 'trasero' ? 0.35 : deCajon(p) ? 0.5 : 1} {...raya(c)} /></g>; })}
        {libres.map((q, k) => {
          const si = q === aqui, w = q.x1 - q.x0, h = q.y1 - q.y0, texto = `${mm(w)} × ${mm(h)}`, n = Math.min(t * 0.95, w / (texto.length * 0.56), h / 1.3);
          return (
            <g key={k} data-espacio={texto} style={{ cursor: 'pointer' }} onPointerDown={(e) => { e.stopPropagation(); manejo.escoger(null); manejo.escogerEspacio(si ? null : { x: (q.x0 + q.x1) / 2, y: (q.y0 + q.y1) / 2 }); }}>
              <rect x={q.x0} y={-q.y1} width={w} height={h} fill={si ? ACENTO : '#fff'} fillOpacity={si ? 0.16 : 0} pointerEvents="all" stroke={si ? ACENTO : 'none'} strokeWidth={t * 0.16} />
              {medidas && <text x={(q.x0 + q.x1) / 2} y={-(q.y0 + q.y1) / 2} fontSize={n} fill={ACENTO} stroke="#fff" strokeWidth={n * 0.25} paintOrder="stroke" textAnchor="middle" dominantBaseline="central">{texto}</text>}
            </g>
          );
        })}
        {sueltos.map((p) => {
          const c = componenteDe(m, p)!, v = c.clase === 'division', b = p.caja, m0 = movible(c);
          return (
            <g key={p.id} data-componente={c.id} data-parte={p.id} aria-label={nombreComponente(c)} style={{ cursor: m0 ? (v ? 'ew-resize' : 'ns-resize') : 'pointer', touchAction: 'none' }} {...(m0 ? mover(c) : { onPointerDown: (e: { stopPropagation(): void }) => { e.stopPropagation(); manejo.escoger(c.id); } })}>
              <Forma p={p} u="x" v="y" fill={color(p)} {...raya(c)} />
              {/* un poco más grueso que el tablero, para atinarle con el dedo */}
              <rect x={b.x - (v ? 12 : 0)} y={-(b.y + b.dy) - (v ? 0 : 12)} width={b.dx + (v ? 24 : 0)} height={b.dy + (v ? 0 : 24)} fill="transparent" />
            </g>
          );
        })}
        {a.piezas.filter(frente).map((p) => { const c = componenteDe(m, p); return <g key={p.id} data-componente={c?.id} data-parte={p.id} pointerEvents="none"><Forma p={p} u="x" v="y" fill="none" {...raya(c)} strokeDasharray={`${t * 0.6} ${t * 0.4}`} /></g>; })}
        <g pointerEvents="none">
          {a.piezas.filter((p) => !deCajon(p) && p.rol !== 'apoyoZocalo').map((p) => <Numero key={p.id} de={p} t={t * (p.id.includes('.') ? 0.8 : 1)} x={p.caja.x + p.caja.dx * (p.caja.dx < t * 2 ? 0.5 : p.rol === 'trasero' ? 0.12 : frente(p) ? 0.5 : 0.8)} y={-(p.caja.y + p.caja.dy * (p.caja.dy < t * 2 ? 0.5 : p.rol === 'trasero' ? 0.94 : p.rol === 'costado' ? 0.55 : frente(p) ? 0.86 : 0.3))} />)}
        </g>
        {medidas && <g pointerEvents="none"><Cota a={0} b={m.ancho} en={t * 3} eje="x" t={t} /><Cota a={-m.alto} b={0} en={-t * 1.6} eje="y" t={t} />
          {s && sel?.pos && s.x1 <= r.dentro.x1 + 1 && s.y1 <= r.dentro.y1 + 1 && s.x0 >= r.dentro.x0 - 1 && s.y0 >= r.dentro.y0 - 1 && (sel.clase === 'division'
            ? <Cota a={sel.pos.desde === 'fin' ? s.x1 : r.dentro.x0} b={sel.pos.desde === 'fin' ? r.dentro.x1 : s.x0} en={-s.y0 - (s.y1 - s.y0) * 0.05} eje="x" t={t} color={ACENTO} />
            : <Cota a={-(sel.pos.desde === 'fin' ? r.dentro.y1 : s.y0)} b={-(sel.pos.desde === 'fin' ? s.y1 : r.dentro.y0)} en={s.x0 + (s.x1 - s.x0) * 0.12} eje="y" t={t} color={ACENTO} />)}</g>}
        {s && (sel!.clase === 'entrepano' || sel!.clase === 'division') && <>{punta('de')}{punta('a')}</>}
      </g>
      <g transform={`translate(${x2} 0)`} pointerEvents="none">
        {[...a.piezas].sort((p, q) => q.caja.x - p.caja.x).filter((p) => p.rol !== 'costado' || p.caja.x > 1 || p.recortes).map((p) => { const c = componenteDe(m, p); return <Forma key={p.id} p={p} u="z" v="y" fill={p.rol === 'costado' && p.caja.x < 1 ? 'none' : color(p)} fillOpacity={p.rol === 'costado' || p.rol === 'division' ? 0.5 : 1} {...raya(c)} />; })}
        {medidas && <Cota a={0} b={m.fondo} en={t * 3} eje="x" t={t} />}
      </g>
      {rotulo(m.ancho / 2, t * 5.6, 'De frente')}{rotulo(x2 + F / 2, t * 5.6, 'De lado')}
      <text x={-mg + t} y={-m.alto - t * 1.9} fontSize={t * 1.1} fill={TINTA} fontWeight="bold">{m.nombre} · {mm(m.ancho)} × {mm(m.alto)} × {mm(m.fondo)} mm</text>
    </Lamina>
  );
}
