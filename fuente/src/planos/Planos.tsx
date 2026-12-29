import { useRef, type RefObject } from 'react';
import { alturasEntrepanos, armar, cajaMundo, cajaObstaculo, contorno, dibujoEquipo, enPared, fondoTotal, lejosDe, letrerosNevera, material, mm, moverCierre, moverDivision, moverEntrepano, paredDe, paredes, puntoEnPared, vistaDesde, type Ambiente, type Giro, type Modulo, type Pared, type Pieza, type Proyecto } from '../motor';
import { Forma } from './forma';
import { ACENTO, Cadena, Cota, Lamina, Numero, SUAVE, TINTA, useArrastre, type Arrastre } from './dibujo';

export interface Manejo {
  seleccion: string | null;
  tocar(id: string | null): void;
  empezar(id: string): void;
  /** En planta: esquina x, z. De frente: a lo largo de la pared y altura. */
  mover(id: string, a: number, b: number): void;
  soltar(): void;
}
/** taller: cada mueble lleva su código en vez del nombre, y los colgados la altura a la que van. */
interface Base { proyecto: Proyecto; medidas: boolean; materiales: boolean; manejo?: Manejo; taller?: boolean }

const NEUTRO = '#f0ede6';
const letra = (w: number, h: number) => Math.max(w, h) / 48;
const corto = (s: string, ancho: number, t: number) => { const n = Math.floor(ancho / (t * 0.56)); return s.length <= n ? s : n < 3 ? '' : `${s.slice(0, n - 1)}…`; };

function useManejo(manejo: Manejo | undefined, desde: (m: Modulo) => [number, number], signo: 1 | -1) {
  const svg = useRef<SVGSVGElement>(null);
  const arrastrar = useArrastre(svg);
  const props = (m: Modulo) => {
    if (!manejo) return {};
    const [a0, b0] = desde(m);
    const que: Arrastre = {
      alTocar: () => manejo.tocar(m.id), alEmpezar: () => manejo.empezar(m.id),
      alMover: (dx, dy) => manejo.mover(m.id, a0 + dx, b0 + dy * signo), alSoltar: manejo.soltar,
    };
    return { ...arrastrar(que), style: { cursor: 'move', touchAction: 'none' }, 'data-mueble': m.nombre };
  };
  return { svg, props };
}

/** Vista superior del cuarto. La pared del fondo queda arriba. */
export function Planta({ proyecto: p, medidas, materiales, manejo, taller }: Base) {
  const a = p.ambiente;
  const t = letra(a.ancho, a.fondo);
  const margen = medidas ? t * 6.5 : t * 2;
  const { svg, props } = useManejo(manejo, (m) => [m.x, m.z], 1);
  const orden = [...p.modulos].sort((x, y) => x.y - y.y);
  // los colgados no se mezclan con los de piso en la misma cadena
  const cadena = (giro: Giro, colgados: boolean) => p.modulos.filter((m) => m.giro === giro && (m.y > 1000) === colgados && pegado(m, a));
  const puntos = (giro: Giro, eje: 'x' | 'z', largo: number) => {
    const piso = cadena(giro, false);
    const ms = piso.length ? piso : cadena(giro, true);
    return ms.length ? [0, largo, ...ms.flatMap((m) => { const c = cajaMundo(m); return eje === 'x' ? [c.x, c.x + c.dx] : [c.z, c.z + c.dz]; })] : [];
  };
  const muro = t * 0.9;
  return (
    <Lamina svgRef={svg} titulo="Vista superior del ambiente" x={-margen} y={-margen} w={a.ancho + 2 * margen} h={a.fondo + 2 * margen} alFondo={() => manejo?.tocar(null)}>
      <Cuarto a={a} t={t} muro={muro} medidas={medidas} />
      {orden.map((m) => {
        const c = cajaMundo(m), sel = manejo?.seleccion === m.id, alto = m.y > 1000;
        const f = m.fondo / fondoTotal(m);
        const linea = m.giro === 0 ? [c.x, c.z + c.dz * f, c.x + c.dx, c.z + c.dz * f] : m.giro === 180 ? [c.x, c.z + c.dz * (1 - f), c.x + c.dx, c.z + c.dz * (1 - f)]
          : m.giro === 90 ? [c.x + c.dx * f, c.z, c.x + c.dx * f, c.z + c.dz] : [c.x + c.dx * (1 - f), c.z, c.x + c.dx * (1 - f), c.z + c.dz];
        const parado = taller ? c.dx < t * 2.2 : c.dz > c.dx * 1.3;
        const color = m.cubierta === 'piedra' ? '#e2e1dc' : material(m.cubierta === 'tablero' ? m.materialFrente : m.materialCaja).color;
        // el nombre va hacia el frente, donde no lo tapan los colgados
        const cx = c.x + c.dx / 2, cz = c.z + c.dz * (taller && parado ? 0.5 : m.giro === 0 ? 0.76 : m.giro === 180 ? 0.24 : 0.5);
        return (
          <g key={m.id} {...props(m)}>
            <rect x={c.x} y={c.z} width={c.dx} height={c.dz} fill={materiales ? color : NEUTRO} fillOpacity={alto ? 0.35 : 1} stroke={sel ? ACENTO : TINTA} strokeWidth={t * (sel ? 0.2 : 0.08)} strokeDasharray={alto ? `${t * 0.5} ${t * 0.3}` : undefined} />
            {fondoTotal(m) > m.fondo && <line x1={linea[0]} y1={linea[1]} x2={linea[2]} y2={linea[3]} stroke={TINTA} strokeWidth={t * 0.05} />}
            {!alto && <EquiposArriba m={m} t={t} />}
            <text x={cx} y={cz} fontSize={t * 0.85} fill={TINTA} stroke="#fff" strokeWidth={t * 0.2} paintOrder="stroke" textAnchor="middle" dominantBaseline="central" pointerEvents="none"
              transform={parado ? `rotate(-90 ${c.x + c.dx / 2} ${c.z + c.dz / 2})` : undefined}>{alto && !parado ? '' : corto(taller ? m.codigo : m.nombre, parado ? c.dz : c.dx, t * 0.85)}</text>
            {alto && !parado && <text x={cx} y={c.z + t * 0.8} fontSize={t * 0.7} fill={TINTA} stroke="#fff" strokeWidth={t * 0.2} paintOrder="stroke" textAnchor="middle" dominantBaseline="central" pointerEvents="none">{corto(taller ? m.codigo : `${m.nombre} (arriba)`, c.dx, t * 0.7)}</text>}
          </g>
        );
      })}
      {medidas && (
        <g pointerEvents="none">
          <Cota a={0} b={a.ancho} en={-t * 4.6} eje="x" t={t} />
          <Cota a={0} b={a.fondo} en={-t * 4.6} eje="y" t={t} />
          <Cadena escalonar={taller} puntos={puntos(0, 'x', a.ancho)} en={-t * 2.2} eje="x" t={t * 0.85} />
          <Cadena escalonar={taller} puntos={puntos(90, 'z', a.fondo)} en={-t * 2.2} eje="y" t={t * 0.85} />
          <Cadena escalonar={taller} puntos={puntos(270, 'z', a.fondo)} en={a.ancho + t * 3.2} eje="y" t={t * 0.85} />
          <Cadena escalonar={taller} puntos={puntos(180, 'x', a.ancho)} en={a.fondo + t * 3.2} eje="x" t={t * 0.85} />
        </g>
      )}
    </Lamina>
  );
}

/** Los equipos vistos desde arriba, girados con su mueble. */
function EquiposArriba({ m, t }: { m: Modulo; t: number }) {
  const l = armar(m).equipos.filter((q) => m.tipo === 'equipo' ? m.cubierta === 'ninguna' : q.tipo === 'cubierta' || q.tipo === 'lavaplatos');
  const f = fondoTotal(m);
  const giro = { 0: [1, 0, 0, 1, m.x, m.z], 90: [0, -1, 1, 0, m.x, m.z + m.ancho], 180: [-1, 0, 0, -1, m.x + m.ancho, m.z + f], 270: [0, 1, -1, 0, m.x + f, m.z] }[m.giro];
  return (
    <g transform={`matrix(${giro.join(' ')})`} pointerEvents="none">
      {l.flatMap((q, i) => dibujoEquipo(q).sort((a, b) => a.y + a.dy - b.y - b.dy).map((v, k) => (v.redondo
        ? <circle key={`${i}-${k}`} cx={v.x + v.dx / 2} cy={v.z + v.dz / 2} r={v.dx / 2} fill={v.color} stroke="#888" strokeWidth={t * 0.04} />
        : <rect key={`${i}-${k}`} x={v.x} y={v.z} width={v.dx} height={v.dz} fill={v.color} stroke={TINTA} strokeWidth={t * 0.03} />)))}
    </g>
  );
}

const pegado = (m: Modulo, a: Ambiente) => Math.abs(lejosDe(m, paredDe(m, a))) < 60;

const MURO = '#c9cec9';
const RAYA = '#8a948f';
/** Paredes, puertas, ventanas, obstáculos y puntos vistos desde arriba. */
function Cuarto({ a, t, muro, medidas }: { a: Ambiente; t: number; muro: number; medidas: boolean }) {
  const d = `M${contorno(a).map((q) => `${q.x} ${q.z}`).join('L')}Z`;
  const ps = paredes(a);
  return (
    <g pointerEvents="none">
      <path d={d} fill={MURO} stroke={MURO} strokeWidth={muro * 2} strokeLinejoin="miter" />
      <path d={d} fill="#fff" />
      {a.aberturas.map((o) => {
        const w = ps.find((q) => q.id === o.pared);
        if (!w) return null;
        const P = (u: number, f: number) => puntoEnPared(w, u, f).join(' ');
        const u0 = o.desde, u1 = o.desde + o.ancho;
        const hueco = <path d={`M${P(u0, 0)}L${P(u1, 0)}L${P(u1, -muro)}L${P(u0, -muro)}Z`} fill="#fff" stroke={TINTA} strokeWidth={t * 0.05} />;
        if (o.tipo === 'ventana') return <g key={o.id} data-abertura="ventana">{hueco}<path d={`M${P(u0, -muro / 2)}L${P(u1, -muro / 2)}`} stroke="#4a7f9c" strokeWidth={t * 0.12} /></g>;
        const s = o.apertura === 'afuera' ? -1 : 1, [eje, punta] = o.bisagra === 'izq' ? [u0, u1] : [u1, u0];
        const barrido = (o.bisagra === 'izq') === (s === 1) ? 1 : 0;
        return (
          <g key={o.id} data-abertura="puerta" fill="none" stroke={RAYA}>{hueco}
            {o.apertura === 'corrediza' ? <path d={`M${P(u0, -muro / 2)}L${P(u1, -muro / 2)}`} strokeWidth={t * 0.2} />
              : <><path d={`M${P(eje, 0)}L${P(eje, s * o.ancho)}`} strokeWidth={t * 0.16} /><path d={`M${P(eje, s * o.ancho)}A${o.ancho} ${o.ancho} 0 0 ${barrido} ${P(punta, 0)}`} strokeWidth={t * 0.06} strokeDasharray={`${t * 0.4} ${t * 0.25}`} /></>}
          </g>
        );
      })}
      {a.obstaculos.map((o) => (
        <g key={o.id} data-obstaculo={o.nombre}>
          <rect x={o.x} y={o.z} width={o.ancho} height={o.fondo} fill={o.tipo === 'viga' ? 'none' : '#a9b1ac'} stroke={TINTA} strokeWidth={t * 0.07} strokeDasharray={o.tipo === 'viga' ? `${t * 0.6} ${t * 0.35}` : undefined} />
          {o.tipo !== 'viga' && <path d={`M${o.x} ${o.z}l${o.ancho} ${o.fondo}m0 ${-o.fondo}l${-o.ancho} ${o.fondo}`} stroke={TINTA} strokeWidth={t * 0.04} />}
        </g>
      ))}
      {a.puntos.map((q) => {
        const w = ps.find((v) => v.id === q.pared);
        if (!w) return null;
        const [x, z] = puntoEnPared(w, q.desde, -muro / 2);
        return <Marcador key={q.id} x={x} y={z} t={t} de={q.tipo} />;
      })}
      {medidas && a.entrante && ps.filter((w) => w.id.endsWith('-2')).map((w) => {
        const [x0, z0] = puntoEnPared(w, 0, -t * 1.7), [x1, z1] = puntoEnPared(w, w.largo, -t * 1.7);
        return w.giro === 0 || w.giro === 180 ? <Cota key={w.id} a={Math.min(x0, x1)} b={Math.max(x0, x1)} en={z0} eje="x" t={t * 0.85} /> : <Cota key={w.id} a={Math.min(z0, z1)} b={Math.max(z0, z1)} en={x0} eje="y" t={t * 0.85} />;
      })}
    </g>
  );
}
const PUNTOS = { electricidad: ['E', '#c98a00'], agua: ['A', '#2f77a8'], desague: ['D', '#5f6b66'], gas: ['G', '#b3402e'] } as const;
const Marcador = ({ x, y, t, de }: { x: number; y: number; t: number; de: keyof typeof PUNTOS }) => (
  <g data-punto={de}><circle cx={x} cy={y} r={t * 0.55} fill={PUNTOS[de][1]} /><text x={x} y={y} fontSize={t * 0.75} fill="#fff" textAnchor="middle" dominantBaseline="central" fontWeight="bold">{PUNTOS[de][0]}</text></g>
);

/** Las piezas de un mueble vistas de frente; el origen es su esquina de abajo a la izquierda. */
function FrenteMueble({ m, materiales, porDentro, t, alturas }: { m: Modulo; materiales: boolean; porDentro: boolean; t: number; alturas?: boolean }) {
  const { zonas, piezas, tubos, patas, equipos } = armar(m);
  const visto = (p: Pieza) => !porDentro || (p.rol !== 'puerta' && p.rol !== 'frenteCajon');
  const orden = [
    ...piezas.filter(visto).map((p) => ({ p, v: null, z: p.caja.z + p.caja.dz })),
    ...equipos.flatMap((q, i) => dibujoEquipo(q).map((v, k) => ({ p: null, v: { ...v, id: `q${i}-${k}` }, z: v.z + v.dz }))),
  ].sort((a, b) => a.z - b.z);
  if (!orden.length) return <rect x={0} y={-m.alto} width={Math.max(1, m.ancho)} height={Math.max(1, m.alto)} fill="#f6d9d2" stroke="#b3402e" strokeWidth={t * 0.15} />;
  const y = (v: number) => -v;
  return (
    <g strokeLinejoin="round">
      {porDentro && patas.map((q, k) => <rect key={k} x={q.x - 20} y={-q.alto} width={40} height={q.alto} fill="#55595b" />)}
      {orden.map(({ p, v }) => {
        if (!p) return <rect key={v.id} x={v.x} y={y(v.y + v.dy)} width={v.dx} height={v.dy} fill={v.color} stroke={TINTA} strokeWidth={t * 0.03} />;
        const c = p.caja;
        const frente = p.rol === 'puerta' || p.rol === 'frenteCajon';
        return (
          <g key={p.id}>
            <Forma p={p} u="x" v="y" fill={materiales ? material(p.material).color : NEUTRO} fillOpacity={p.material === 'vidrio' ? 0.45 : 1} stroke={TINTA} strokeWidth={t * 0.05} />
            {frente && p.abre?.como === 'sube' && <path d={`M${c.x} ${y(c.y)}L${c.x + c.dx / 2} ${y(c.y + c.dy)}L${c.x + c.dx} ${y(c.y)}`} fill="none" stroke={SUAVE} strokeWidth={t * 0.05} strokeDasharray={`${t * 0.4} ${t * 0.3}`} />}
            {frente && p.abre?.como === 'puerta' && (
              <path d={p.abre.bisagra === 'izq' ? `M${c.x + c.dx} ${y(c.y + c.dy)}L${c.x} ${y(c.y + c.dy / 2)}L${c.x + c.dx} ${y(c.y)}` : `M${c.x} ${y(c.y + c.dy)}L${c.x + c.dx} ${y(c.y + c.dy / 2)}L${c.x} ${y(c.y)}`}
                fill="none" stroke={SUAVE} strokeWidth={t * 0.05} strokeDasharray={`${t * 0.4} ${t * 0.3}`} />
            )}
            {p.manija && (p.manija.sentido === 'vertical'
              ? <rect x={p.manija.x - 6} y={y(p.manija.y + p.manija.largo / 2)} width={12} height={p.manija.largo} fill="#3a3a3c" />
              : <rect x={p.manija.x - p.manija.largo / 2} y={y(p.manija.y + 6)} width={p.manija.largo} height={12} fill="#3a3a3c" />)}
          </g>
        );
      })}
      {tubos.filter((q) => porDentro || !q.tapado).map((q, k) => <rect key={k} x={q.x} y={y(q.y + 12)} width={q.largo} height={24} fill="#c9ccd0" stroke={TINTA} strokeWidth={t * 0.05} />)}
      {alturas && tubos.filter((q) => porDentro || !q.tapado).map((q) => {
        const z = zonas[q.zona], en = z.x1 - t * (1.1 + 1.6 * (q.numero - 1)), ancho = z.x1 - z.x0;
        return (
          <g key={q.clave} data-barra={q.clave} data-piso={mm(q.piso)}>
            {m.y < 1 && <Cota a={-q.y} b={0} en={en} eje="y" t={t * 0.8} color={ACENTO} />}
            <text x={(z.x0 + z.x1) / 2} y={y(q.y) + 12 + t * 0.75} fontSize={t * 0.75} fill={ACENTO} stroke="#ffffff" strokeWidth={t * 0.25} paintOrder="stroke" textAnchor="middle" dominantBaseline="central">{q.clave}{ancho > t * 12 ? ` a ${mm(q.piso)} del piso` : m.y < 1 ? '' : ` ${mm(q.piso)}`}</text>
          </g>
        );
      })}
    </g>
  );
}

/** Una pared mirada de frente. */
export function Frontal({ proyecto: p, medidas, materiales, manejo, pared, porDentro, taller }: Base & { pared: string; porDentro: boolean }) {
  const a = p.ambiente, ps = paredes(a);
  const w: Pared = ps.find((q) => q.id === pared) ?? ps[0], W = w.largo;
  const t = letra(W, a.alto);
  const mg = medidas ? t * 6.5 : t * 2;
  const ms = p.modulos.filter((m) => paredDe(m, a).id === w.id);
  const { svg, props } = useManejo(manejo, (m) => [enPared(m, a), m.y], -1);
  const u = (m: Modulo) => enPared(m, a);
  const bajos = ms.filter((m) => m.y < 1000), altos = ms.filter((m) => m.y >= 1000);
  const cadena = (l: Modulo[]) => (l.length ? [0, W, ...l.flatMap((m) => [u(m), u(m) + m.ancho])] : []);
  const orden = [...ms].sort((x, y) => lejosDe(x, w) - lejosDe(y, w));
  // de los obstáculos se ve lo que está al alcance de los muebles de esta pared
  const cerca = a.obstaculos.map((o) => ({ o, v: vistaDesde(w, cajaObstaculo(o)) })).filter(({ v }) => v.d > -1 && v.d < 700 && v.u1 > 0 && v.u0 < W);
  const cadenaAlto = (l: Modulo[]) => [0, a.alto, ...l.flatMap((m) => [m.y, m.y + m.alto])];
  // a la izquierda las alturas de los muebles de esa mitad; a la derecha, las de la otra
  const izq = ms.filter((m) => u(m) + m.ancho / 2 <= W / 2), der = ms.filter((m) => u(m) + m.ancho / 2 > W / 2);
  return (
    <Lamina svgRef={svg} titulo={`Vista frontal: ${w.nombre}`} x={-mg} y={-a.alto - mg} w={W + 2 * mg} h={a.alto + 2 * mg} alFondo={() => manejo?.tocar(null)}>
      <rect x={0} y={-a.alto} width={W} height={a.alto} fill="#fbfaf6" stroke={SUAVE} strokeWidth={t * 0.08} pointerEvents="none" />
      <line x1={-t} x2={W + t} y1={0} y2={0} stroke={TINTA} strokeWidth={t * 0.18} />
      <g pointerEvents="none">
        {a.aberturas.filter((o) => o.pared === w.id).map((o) => (
          <g key={o.id} data-abertura={o.tipo}>
            <rect x={o.desde} y={-o.alfeizar - o.alto} width={o.ancho} height={o.alto} fill={o.tipo === 'ventana' ? '#dcebf2' : '#ece7dc'} stroke={RAYA} strokeWidth={t * 0.12} />
            {o.tipo === 'ventana' ? <path d={`M${o.desde + o.ancho / 2} ${-o.alfeizar}v${-o.alto}`} stroke={RAYA} strokeWidth={t * 0.08} />
              : <circle cx={o.bisagra === 'izq' ? o.desde + o.ancho - 70 : o.desde + 70} cy={-Math.min(1000, o.alto / 2)} r={25} fill={RAYA} />}
            {medidas && <><Cota a={o.desde} b={o.desde + o.ancho} en={-o.alfeizar - o.alto * 0.9} eje="x" t={t * 0.75} /><Cota a={-o.alfeizar - o.alto} b={-o.alfeizar} en={o.desde + o.ancho * 0.12 + t} eje="y" t={t * 0.75} /></>}
          </g>
        ))}
        {a.puntos.filter((q) => q.pared === w.id).map((q) => <Marcador key={q.id} x={q.desde} y={-q.altura} t={t} de={q.tipo} />)}
        {cerca.map(({ o, v }) => <rect key={o.id} data-obstaculo={o.nombre} x={v.u0} y={-o.y - o.alto} width={v.u1 - v.u0} height={o.alto} fill="#b9c0bb" stroke={TINTA} strokeWidth={t * 0.06} />)}
      </g>
      {orden.map((m) => (
        <g key={m.id} {...props(m)} transform={`translate(${u(m)} ${-m.y})`}>
          <FrenteMueble m={m} materiales={materiales} porDentro={porDentro} t={t} alturas={medidas} />
          {manejo?.seleccion === m.id && <rect x={0} y={-m.alto} width={m.ancho} height={m.alto} fill="none" stroke={ACENTO} strokeWidth={t * 0.25} />}
        </g>
      ))}
      {taller && [...ms].sort((x, y) => u(x) - u(y)).map((m, i) => {
        // en los muy angostos el código va parado, a distinta altura que el vecino
        // la altura va debajo; si ahí hay otro mueble, adentro
        const cx = u(m) + m.ancho / 2, pegado = ms.some((q) => q !== m && u(q) < cx && u(q) + q.ancho > cx && q.y < m.y && q.y + q.alto > m.y - t * 1.4), angosto = m.ancho < t * (m.codigo.length * 0.62 + 0.4), cy = -m.y - m.alto * (angosto ? 0.36 + 0.14 * (i % 3) : m.alto > 1200 ? 0.62 : 0.5);
        return (
          <g key={m.id} data-codigo={m.codigo} pointerEvents="none">
            <text x={cx} y={cy} fontSize={t * (angosto ? 0.8 : 1)} fontWeight="bold" fill={TINTA} stroke="#ffffff" strokeWidth={t * 0.35} paintOrder="stroke" textAnchor="middle" dominantBaseline="central" transform={angosto ? `rotate(-90 ${cx} ${cy})` : undefined}>{m.codigo}</text>
            {m.y > 0 && !angosto && <text x={cx} y={-m.y + t * (pegado ? -0.8 : 0.85)} fontSize={t * 0.75} fill="#1b5f93" stroke="#ffffff" strokeWidth={t * 0.25} paintOrder="stroke" textAnchor="middle" dominantBaseline="central">a {mm(m.y)} del piso</text>}
          </g>
        );
      })}
      {!ms.length && <text x={W / 2} y={-a.alto / 2} fontSize={t * 1.3} textAnchor="middle" fill={COLOR_NOTA}>No hay muebles contra esta pared</text>}
      {medidas && (
        <g pointerEvents="none">
          <Cota a={0} b={W} en={t * 5} eje="x" t={t} />
          <Cadena escalonar={taller} puntos={cadena(bajos)} en={t * 2.4} eje="x" t={t * 0.85} />
          <Cadena escalonar={taller} puntos={cadena(altos)} en={-a.alto - t * 1.5} eje="x" t={t * 0.85} />
          <Cota a={-a.alto} b={0} en={-t * 4.8} eje="y" t={t} />
          {izq.length > 0 && <Cadena escalonar={taller} puntos={cadenaAlto(izq).map((v) => -v)} en={-t * 2} eje="y" t={t * 0.85} />}
          {der.length > 0 && <Cadena escalonar={taller} puntos={cadenaAlto(der).map((v) => -v)} en={W + t * 2.8} eje="y" t={t * 0.85} />}
        </g>
      )}
    </Lamina>
  );
}
const COLOR_NOTA = '#6b7773';

/** Mover divisiones y entrepaños sobre el dibujo. */
export interface ManejoInterior { empezar(): void; soltar(): void; cambiar(f: (m: Modulo) => Modulo): void }

function Agarres({ m, manejo, svg }: { m: Modulo; manejo: ManejoInterior; svg: RefObject<SVGSVGElement | null> }) {
  const arrastrar = useArrastre(svg);
  const e = m.espesor, a = armar(m);
  const redondo = (v: number) => Math.round(v / 5) * 5;
  const agarre = (k: string, nombre: string, r: { x: number; y: number; w: number; h: number }, vertical: boolean, desde: number, mover: (q: Modulo, v: number) => Modulo) => {
    // un poco más grueso que el tablero, para atinarle con el dedo
    const g = 14;
    return (
      <g key={k} data-agarre={nombre} style={{ cursor: vertical ? 'ew-resize' : 'ns-resize', touchAction: 'none' }}
        {...arrastrar({ alTocar() {}, alEmpezar: manejo.empezar, alSoltar: manejo.soltar, alMover: (dx, dy) => manejo.cambiar((q) => mover(q, redondo(vertical ? desde + dx : desde - dy))) })}>
        <rect className="agarre" x={r.x - (vertical ? g : 0)} y={-(r.y + r.h) - (vertical ? 0 : g)} width={r.w + (vertical ? 2 * g : 0)} height={r.h + (vertical ? 0 : 2 * g)} fill={ACENTO} fillOpacity={0.12} />
      </g>
    );
  };
  return (
    <>
      {a.zonas.flatMap((z, i) => [
        i < a.zonas.length - 1 && agarre(`d${i}`, `División ${i + 1}`, { x: z.x1, y: Math.max(z.y0, 0), w: e, h: z.y1 - z.y0 }, true, z.x1, (q, v) => moverDivision(q, i, v)),
        ...z.niveles.flatMap((n, k) => [
          k < z.niveles.length - 1 && agarre(`c${i}-${k}`, `Entrepaño fijo ${i + 1}.${k + 1}`, { x: z.x0, y: n.y1, w: z.x1 - z.x0, h: e }, false, n.y1 - z.y0, (q, v) => moverCierre(q, i, k, v)),
          ...alturasEntrepanos(m, i, k).map((y, j) => agarre(`e${i}-${k}-${j}`, `Entrepaño ${i + 1}.${k + 1}.${j + 1}`, { x: z.x0, y: n.y0 + y, w: z.x1 - z.x0, h: e }, false, y, (q, v) => moverEntrepano(q, i, k, j, v))),
        ]),
      ])}
    </>
  );
}

/** Un mueble solo: con frentes, por dentro y de lado. Para el taller se le agregan la vista desde arriba y los números de las piezas. */
export function PlanoMueble({ m, medidas, materiales, manejo, taller }: { m: Modulo; medidas: boolean; materiales: boolean; manejo?: ManejoInterior; taller?: boolean }) {
  const svg = useRef<SVGSVGElement>(null);
  const a = armar(m);
  const F = fondoTotal(m);
  const sep = Math.max(m.ancho, m.alto) * 0.28;
  const total = 2 * m.ancho + F + 2 * sep;
  const t = letra(total, m.alto) * 0.95;
  const mg = t * 6;
  const x2 = m.ancho + sep, x3 = x2 + m.ancho + sep;
  const titulo = (x: number, s: string, y = t * 6.6) => <text x={x} y={y} fontSize={t * 1.05} textAnchor="middle" fill={TINTA}>{s}</text>;
  const lado = [...a.piezas].sort((p, q) => q.caja.x - p.caja.x).filter((p) => m.tipo === 'remate' || p.caja.x + p.caja.dx / 2 > m.espesor); // corte: sin el costado izquierdo
  const internos = a.zonas.flatMap((z) => [z.x0, z.x1]);
  return (
    <Lamina svgRef={svg} titulo={`Plano de ${m.nombre}`} x={-mg} y={-m.alto - t * 5} w={total + 2 * mg} h={m.alto + t * 13 + (taller ? F + t * 8 : 0)}>
      <FrenteMueble m={m} materiales={materiales} porDentro={false} t={t} />
      <g transform={`translate(${x2} 0)`}><FrenteMueble m={m} materiales={materiales} porDentro t={t} alturas={medidas} /></g>
      <g transform={`translate(${x3} 0)`}>
        {a.patas.filter((q) => q.x < 100).map((q) => <rect key={q.z} x={q.z - 20} y={-q.alto} width={40} height={q.alto} fill="#55595b" />)}
        {lado.reverse().map((p) => <rect key={p.id} x={p.caja.z} y={-(p.caja.y + p.caja.dy)} width={p.caja.dz} height={p.caja.dy} fill={materiales ? material(p.material).color : NEUTRO} stroke={TINTA} strokeWidth={t * 0.05} fillOpacity={p.rol === 'costado' || p.rol === 'division' ? 0.5 : 1} />)}
        {a.equipos.flatMap((q, i) => dibujoEquipo(q).map((v, k) => <rect key={`${i}-${k}`} x={v.z} y={-(v.y + v.dy)} width={v.dz} height={v.dy} fill={v.color} fillOpacity={0.55} stroke={TINTA} strokeWidth={t * 0.03} />))}
      </g>
      {titulo(m.ancho / 2, 'Frente')}{titulo(x2 + m.ancho / 2, 'Por dentro')}{titulo(x3 + F / 2, 'De lado')}
      {medidas && (
        <>
          <Cota a={0} b={m.ancho} en={t * 3.6} eje="x" t={t} />
          <Cota a={-m.alto} b={0} en={-t * 2} eje="y" t={t} />
          <g transform={`translate(${x2} 0)`}>
            <Cadena puntos={[0, ...internos, m.ancho]} en={t * 3.6} eje="x" t={t * 0.85} />
            {letrerosNevera(m).flatMap((q) => q.s.split(' · ').map((s, i) => <text key={`${q.y} ${s}`} data-nicho="" x={q.x} y={-q.y + i * t * 0.95} fontSize={t * 0.75} fill={ACENTO} stroke="#ffffff" strokeWidth={t * 0.25} paintOrder="stroke" textAnchor="middle" dominantBaseline="central">{s}</text>))}
            {a.zonas.map((z, i) => z.huecos.map((h, k) => <Cota key={`${i}-${k}`} a={-h.y1} b={-h.y0} en={z.x0 + Math.min((z.x1 - z.x0) * 0.5, t * 3)} eje="y" t={t * 0.85} color={ACENTO} />))}
          </g>
          <g transform={`translate(${x3} 0)`}>
            <Cota a={0} b={m.fondo} en={t * 2.2} eje="x" t={t * 0.85} />
            {F > m.fondo && <Cota a={0} b={F} en={t * 4.4} eje="x" t={t * 0.85} />}
          </g>
        </>
      )}
      {taller && (
        <>
          <g transform={`translate(0 ${t * 9})`}>
            {[...a.piezas].filter((p) => p.rol !== 'cubierta' && p.rol !== 'tapa' && p.rol !== 'amarre' && p.rol !== 'gola').sort((p, q) => p.caja.y - q.caja.y).map((p) => <rect key={p.id} x={p.caja.x} y={p.caja.z} width={p.caja.dx} height={p.caja.dz} fill={materiales ? material(p.material).color : NEUTRO} stroke={TINTA} strokeWidth={t * 0.05} />)}
            {medidas && <><Cota a={0} b={F} en={-t * 2} eje="y" t={t * 0.85} /><Cadena puntos={[0, ...internos, m.ancho]} en={F + t * 2.2} eje="x" t={t * 0.85} /></>}
            {titulo(m.ancho / 2, 'Desde arriba, sin la tapa', F + t * 4.6)}
          </g>
          {a.piezas.filter((p) => ['puerta', 'frenteCajon', 'frenteFijo', 'panel', 'zocalo'].includes(p.rol) && !p.fueraDeCorte).map((p) => <Numero key={p.id} de={p} t={t} x={p.caja.x + p.caja.dx * (p.manija?.sentido === 'horizontal' ? 0.18 : 0.5)} y={-(p.caja.y + p.caja.dy / 2)} />)}
          {a.piezas.filter((p) => ['costado', 'base', 'tapa', 'division', 'cierre', 'entrepano', 'cajonFrente', 'trasero', 'refuerzo', 'faldon', 'separador', 'panelEquipo', 'liston', 'colaPato'].includes(p.rol) || (p.rol === 'amarre' && p.caja.z > m.fondo / 2) || (p.rol === 'cubierta' && !p.fueraDeCorte)).map((p) => {
            // los que quedan uno tras otro se reparten para que no se tapen
            const [u, v] = { trasero: [0.22, 0.8], refuerzo: [0.8, 0.5], base: [0.35, 0.5], amarre: [0.35, 0.5], tapa: [0.35, 0.5] }[p.rol as string] ?? [0.62, 0.5];
            return <Numero key={p.id} de={p} t={t} x={x2 + p.caja.x + p.caja.dx * (p.caja.dx < t ? 0.5 : u)} y={-(p.caja.y + p.caja.dy * v)} />;
          })}
        </>
      )}
      {manejo && <g transform={`translate(${x2} 0)`}><Agarres m={m} manejo={manejo} svg={svg} /></g>}
      <text x={-mg + t} y={-m.alto - t * 3.4} fontSize={t * 1.15} fill={TINTA} fontWeight="bold">{m.nombre} · {mm(m.ancho)} × {mm(m.alto)} × {mm(m.fondo)} mm</text>
    </Lamina>
  );
}
