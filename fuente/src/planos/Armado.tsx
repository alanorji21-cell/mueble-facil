// El plano de armado de un mueble, como en la aplicación anterior: vistas
// acotadas, piezas separadas y una figura por paso. Se dibuja en milímetros de
// papel, así la letra mide lo mismo en una repisa que en un clóset. Ninguna
// medida se calcula aquí: todas salen de armar().
import { Fragment, type ReactNode } from 'react';
import { armar, contornoPieza, diagonalesDe, cajonesDe, codigoPieza, deAtras, dibujoEquipo, faltaHumeda, fondoTotal, letrerosNevera, pideHumeda, material, mm, pasosArmado, separacion, type Caja3D, type Modulo, type Pieza, PASO_RECORTES, solidosPieza } from '../motor';
import { Lamina, SUAVE, TINTA } from './dibujo';
import { Forma } from './forma';
import { Circulo, colorDe, Isometrico, mezcla, RADIO, repartirAlturas, type Bulto, type Marco } from './isometrico';

const T = 2.35, AZUL = '#1b5f93', NARANJA = '#b5481b', CREMA = '#f6f0e2', CORTADO = '#d9c39a';
export const numeroPieza = (m: Modulo, p: Pieza) => codigoPieza(m, p).split('-')[1];
/** Lo que se ve pero no es de tablero: gola, piedra, vidrio. */
export const LETRA_HERRAJE = 'H';
const marcaDe = (m: Modulo, p: Pieza) => (p.fueraDeCorte ? LETRA_HERRAJE : numeroPieza(m, p));
const pared = (p: Pieza) => p.rol === 'puerta' || p.rol === 'frenteCajon' || p.rol === 'frenteFijo';
/** Con las puertas quitadas se ven los frentes de los cajones de adentro. */
const tapaElMueble = (p: Pieza, m: Modulo) => pared(p) && p.caja.z + p.caja.dz > m.fondo - 0.5;
const sinGrifo = (m: Modulo) => armar(m).equipos.flatMap((q) => dibujoEquipo(q)).filter((v) => v.y + v.dy < m.alto + 60 || m.tipo === 'equipo');

/** Una cota: a y b en milímetros del mueble; se dibuja a escala k y dice la medida real. Si el número no cabe va al lado. */
function Acotada({ a, b, en, eje, k, color = NARANJA, fila = 0 }: { a: number; b: number; en: number; eje: 'x' | 'y'; k: number; color?: string; fila?: number }) {
  const s = mm(b - a), q = T * 0.3, cabe = (b - a) * k > s.length * T * 0.58 + 0.8, medio = ((a + b) / 2) * k, fuera = 2.6 + fila * 2.6;
  const [x, y] = eje === 'x' ? [medio, cabe ? en - T * 0.62 : en + fuera] : [cabe ? en - T * 0.62 : en - fuera, medio];
  return (
    <g stroke={color} fill={color} data-cota={s}>
      <line {...(eje === 'x' ? { x1: a * k, y1: en, x2: b * k, y2: en } : { x1: en, y1: a * k, x2: en, y2: b * k })} strokeWidth={0.13} />
      {[a, b].map((v) => <line key={v} {...(eje === 'x' ? { x1: v * k - q, y1: en + q, x2: v * k + q, y2: en - q } : { x1: en - q, y1: v * k + q, x2: en + q, y2: v * k - q })} strokeWidth={0.22} />)}
      <text x={x} y={y} fontSize={T * 0.95} stroke="#ffffff" strokeWidth={0.7} paintOrder="stroke" textAnchor="middle" dominantBaseline="central" transform={eje === 'y' && cabe ? `rotate(-90 ${x} ${y})` : undefined}>{s}</text>
    </g>
  );
}
/** Cotas seguidas; dos angostas vecinas van a distinta distancia para no encimarse. */
function Cadena({ puntos, ...o }: { puntos: number[]; en: number; eje: 'x' | 'y'; k: number }) {
  const p = [...new Set(puntos.map((v) => Math.round(v * 10) / 10))].sort((a, b) => a - b), chica = (i: number) => (p[i + 1] - p[i]) * o.k <= mm(p[i + 1] - p[i]).length * T * 0.58 + 0.8;
  let corrida = 0;
  return <>{p.slice(1).map((b, i) => { corrida = chica(i) ? corrida + 1 : 0; return <Acotada key={i} a={p[i]} b={b} {...o} fila={(corrida + 1) % 2} />; })}</>;
}

interface Hueco { x: number; y: number; w: number; h: number }
/** Pone cada número donde no tape a otro; si no hay sitio, lo deja para la vista explotada. */
function numeros(m: Modulo, l: { p: Pieza; r: Hueco }[], ocupado: Hueco[] = [], seVe: (p: Pieza, x: number, y: number) => boolean = () => true): ReactNode[] {
  const libre = (x: number, y: number) => !ocupado.some((q) => x + RADIO > q.x && x - RADIO < q.x + q.w && y + RADIO > q.y && y - RADIO < q.y + q.h);
  return l.map(({ p, r }) => {
    // en un canto angosto el círculo se sale: se corre a un lado o al otro
    const xs = r.w < 2 * RADIO ? [r.x + r.w / 2, r.x + r.w - RADIO, r.x + RADIO] : [0.5, 0.35, 0.65, 0.22, 0.78, 0.1, 0.9].map((u) => r.x + r.w * u);
    for (const x of xs) for (const v of [0.5, 0.35, 0.65, 0.22, 0.78]) {
      const y = r.y + r.h * v;
      if (!libre(x, y) || !seVe(p, x, y)) continue;
      ocupado.push({ x: x - RADIO, y: y - RADIO, w: 2 * RADIO, h: 2 * RADIO });
      return <Circulo key={p.id} x={x} y={y} texto={marcaDe(m, p)} color="#4b3a25" />;
    }
    return null;
  });
}

/** La lámina que protege la base del lavaplatos: se dibuja en azul encima de la base. */
const conProtector = (m: Modulo) => pideHumeda(m) && (m.humeda?.protector === 'aluminio' || m.humeda?.protector === 'otro');
const leyendaHumeda = (m: Modulo) => (pideHumeda(m) ? [m.humeda && !['no', 'pendiente'].includes(m.humeda.rh) ? 'RH' : '', m.humeda?.base === 'si' ? 'base sellada' : '', m.humeda?.recortes === 'si' ? 'recortes sellados' : '', conProtector(m) ? 'en azul, el protector' : '', faltaHumeda(m).length ? 'POR DEFINIR' : ''].filter(Boolean).join(' · ') : '');

const rayas = `${T * 0.4} ${T * 0.3}`;
/** De frente. «dentro»: sin puertas ni frentes. El origen es la esquina de abajo a la izquierda. */
function DeFrente({ m, k, dentro }: { m: Modulo; k: number; dentro: boolean }) {
  const a = armar(m), rect = (p: Pieza): Hueco => ({ x: p.caja.x * k, y: -(p.caja.y + p.caja.dy) * k, w: p.caja.dx * k, h: p.caja.dy * k });
  const ver = a.piezas.filter((p) => !dentro || !tapaElMueble(p, m));
  const orden = [...ver.map((p) => ({ p, v: null, z: p.caja.z + p.caja.dz })), ...sinGrifo(m).map((v) => ({ p: null, v, z: v.z + v.dz }))].sort((x, y) => x.z - y.z);
  // si lo de adelante la tapa toda, su número saldría sobre otra pieza
  const tapada = (p: Pieza) => { const l = ver.filter((q) => q !== p && q.caja.z >= p.caja.z + p.caja.dz - 0.5).map((q) => q.caja), c = p.caja, P = [0.06, 0.28, 0.5, 0.72, 0.94]; return P.every((u) => P.every((v) => { const x = c.x + c.dx * u, y = c.y + c.dy * v; return l.some((q) => x >= q.x - 2 && x <= q.x + q.dx + 2 && y >= q.y - 2 && y <= q.y + q.dy + 2); })); };
  const con = ver.filter((p) => !p.fueraDeCorte && !tapada(p) && !(!dentro && !pared(p) && !['panel', 'liston', 'zocalo', 'cubierta'].includes(p.rol))).sort((x, y) => x.caja.dx * x.caja.dy - y.caja.dx * y.caja.dy);
  const textos: Hueco[] = [];
  const medidas = con.filter(pared).map((p) => {
    const r = rect(p), s = `${mm(p.largo)} × ${mm(p.ancho)}`, w = s.length * T * 0.53, parado = w > r.w - 1 && w < r.h - 6, cx = r.x + r.w / 2, cy = r.y + r.h / 2;
    if (!parado && (w > r.w - 1 || r.h < 8.5)) return null;
    const tx = parado ? cx : cx, ty = parado ? cy + RADIO + 1.2 + w / 2 : cy + RADIO + 2;
    if (parado && ty + w / 2 > r.y + r.h) return null;
    textos.push(parado ? { x: tx - T / 2, y: ty - w / 2, w: T, h: w } : { x: tx - w / 2, y: ty - T / 2, w, h: T });
    return <text key={p.id} x={tx} y={ty} fontSize={T * 0.95} fill={TINTA} textAnchor="middle" dominantBaseline="central" transform={parado ? `rotate(-90 ${tx} ${ty})` : undefined}>{s}</text>;
  });
  return (
    <g strokeLinejoin="round">
      {a.patas.map((q, i) => <rect key={i} x={(q.x - 20) * k} y={-q.alto * k} width={40 * k} height={q.alto * k} fill="#6b7073" />)}
      {orden.map(({ p, v }, i) => {
        if (!p) return <rect key={`v${i}`} x={v.x * k} y={-(v.y + v.dy) * k} width={v.dx * k} height={v.dy * k} fill={v.color} stroke={TINTA} strokeWidth={0.08} />;
        const r = rect(p);
        return (
          <g key={p.id}>
            <Forma p={p} u="x" v="y" k={k} fill={p.rol === 'trasero' ? '#fbf8f0' : p.rol === 'gola' ? '#b9bec1' : CREMA} stroke={TINTA} strokeWidth={0.14} />
            {!dentro && p.rol === 'puerta' && p.abre?.como === 'puerta' && <path d={p.abre.bisagra === 'izq' ? `M${r.x + r.w} ${r.y}L${r.x} ${r.y + r.h / 2}L${r.x + r.w} ${r.y + r.h}` : `M${r.x} ${r.y}L${r.x + r.w} ${r.y + r.h / 2}L${r.x} ${r.y + r.h}`} fill="none" stroke={SUAVE} strokeWidth={0.12} strokeDasharray={rayas} />}
            {!dentro && p.rol === 'puerta' && p.abre?.como === 'sube' && <path d={`M${r.x} ${r.y + r.h}L${r.x + r.w / 2} ${r.y}L${r.x + r.w} ${r.y + r.h}`} fill="none" stroke={SUAVE} strokeWidth={0.12} strokeDasharray={rayas} />}
            {!dentro && p.manija && (p.manija.sentido === 'vertical' ? <rect x={(p.manija.x - 6) * k} y={-(p.manija.y + p.manija.largo / 2) * k} width={12 * k} height={p.manija.largo * k} fill="#3a3a3c" /> : <rect x={(p.manija.x - p.manija.largo / 2) * k} y={-(p.manija.y + 6) * k} width={p.manija.largo * k} height={12 * k} fill="#3a3a3c" />)}
          </g>
        );
      })}
      {a.tubos.filter((q) => dentro || !q.tapado).map((q, i) => <rect key={i} x={q.x * k} y={-(q.y + 12) * k} width={q.largo * k} height={24 * k} fill="#aeb4b8" stroke={TINTA} strokeWidth={0.1} />)}
      {dentro && letrerosNevera(m).flatMap((q) => q.s.split(' · ').map((s, i) => <text key={`${q.y} ${s}`} data-nicho="" x={q.x * k} y={-q.y * k + i * 2.8} fontSize={2.3} fill={AZUL} textAnchor="middle" dominantBaseline="central">{s}</text>))}
      {dentro && conProtector(m) && a.piezas.filter((p) => p.rol === 'base').map((p) => <rect key="protector" data-protector="" x={m.espesor * k} y={-(p.caja.y + p.caja.dy) * k - 0.7} width={(m.ancho - 2 * m.espesor) * k} height={0.7} fill="#5b8fa8" />)}
      {/* cada barra, con su nombre y su altura: la que se escribe es la que se corta */}
      {dentro && a.tubos.map((q) => { const z = a.zonas[q.zona], en = z.x1 * k - 3.4 - (q.numero - 1) * 4.2; return <g key={q.clave} data-barra={q.clave} data-piso={mm(q.piso)}>
        {m.y < 1 && <Acotada a={-q.y} b={0} en={en} eje="y" k={k} color={AZUL} />}
        <text x={((z.x0 + z.x1) / 2) * k - (m.y < 1 ? 1.5 : 0)} y={-(q.y + 12) * k + 24 * k + 2.2} fontSize={2.4} fontWeight="bold" fill={AZUL} stroke="#ffffff" strokeWidth={0.6} paintOrder="stroke" textAnchor="middle" dominantBaseline="central">{q.clave}{(z.x1 - z.x0) * k > 34 ? ` a ${mm(q.piso)} del piso` : m.y < 1 ? '' : ` ${mm(q.piso)}`}</text>
      </g>; })}
      {medidas}
      {/* las cotas de adentro van en una franja a la izquierda de cada espacio: ahí no se ponen números */}
      {numeros(m, con.map((p) => ({ p, r: rect(p) })), [...textos, ...(dentro ? a.zonas.map((z) => ({ x: z.x0 * k + 0.2, y: -z.y1 * k, w: 4.4, h: (z.y1 - z.y0) * k })) : [])], (p, x, y) => !ver.some((q) => { const r = rect(q); return q !== p && q.caja.z >= p.caja.z + p.caja.dz - 0.5 && x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h; }))}
    </g>
  );
}

/** Corte de lado por la mitad del primer espacio: los tableros cortados van en oscuro. */
function DeLado({ m, k }: { m: Modulo; k: number }) {
  const a = armar(m), z0 = a.zonas[0], xc = z0 ? z0.x0 + (z0.x1 - z0.x0) * 0.37 : m.ancho / 2;
  const cortada = (p: Pieza) => m.tipo !== 'remate' && p.caja.x < xc && p.caja.x + p.caja.dx > xc;
  const atras = a.piezas.filter((p) => !cortada(p) && p.caja.x + p.caja.dx > xc).sort((p, q) => q.caja.x - p.caja.x), l = m.tipo === 'remate' ? [...a.piezas].sort((p, q) => q.caja.dz - p.caja.dz) : [...atras, ...a.piezas.filter(cortada)];
  return (
    <g>
      <line x1={0} y1={0.6} x2={0} y2={-m.alto * k - 1.5} stroke={TINTA} strokeWidth={0.35} />
      {a.patas.filter((q) => q.x < 100).map((q) => <rect key={q.z} x={(q.z - 20) * k} y={-q.alto * k} width={40 * k} height={q.alto * k} fill="#6b7073" />)}
      {l.map((p) => <Forma key={p.id} p={p} u="z" v="y" k={k} fill={p.rol === 'gola' ? '#8f979b' : cortada(p) ? CORTADO : CREMA} stroke={TINTA} strokeWidth={cortada(p) ? 0.18 : 0.1} />)}
      {sinGrifo(m).map((v, i) => <rect key={i} x={v.z * k} y={-(v.y + v.dy) * k} width={v.dz * k} height={v.dy * k} fill={v.color} stroke={TINTA} strokeWidth={0.06} fillOpacity={0.5} />)}
      {a.tubos.map((q, i) => <circle key={i} cx={q.z * k} cy={-q.y * k} r={Math.max(0.5, 12 * k)} fill="#aeb4b8" stroke={TINTA} strokeWidth={0.1} />)}
    </g>
  );
}
/** En azul, la cara de arriba de cada tablero acostado, desde abajo del mueble. */
const nivelesDe = (m: Modulo) => [...new Set(armar(m).piezas.filter((p) => ['base', 'cierre', 'entrepano', 'tapa'].includes(p.rol) && (armar(m).zonas.length < 2 || p.caja.x <= armar(m).zonas[0].x1 - 1)).map((p) => Math.round((p.caja.y + p.caja.dy) * 10) / 10))].sort((x, y) => x - y);

function PorDetras({ m, k }: { m: Modulo; k: number }) {
  const l = [...armar(m).piezas].filter((p) => !pared(p)).sort((p, q) => q.caja.z - p.caja.z), r = (p: Pieza): Hueco => ({ x: (m.ancho - p.caja.x - p.caja.dx) * k, y: -(p.caja.y + p.caja.dy) * k, w: p.caja.dx * k, h: p.caja.dy * k });
  const trasero = l.filter((p) => p.rol === 'trasero'), con = [...deAtras(m), ...trasero].filter((p) => !p.fueraDeCorte);
  return <g>{l.map((p) => <Forma key={p.id} p={p} u="x" v="y" k={k} espejo={m.ancho} fill={p.rol === 'trasero' ? '#fbf8f0' : CREMA} stroke={TINTA} strokeWidth={0.14} />)}{numeros(m, con.map((p) => ({ p, r: r(p) })))}</g>;
}
function DesdeArriba({ m, k }: { m: Modulo; k: number }) {
  const sin = armar(m).piezas.filter((p) => !['cubierta', 'tapa', 'amarre', 'gola'].includes(p.rol));
  // de lo de adentro solo se ve lo de más arriba
  return <g>{(sin.length ? sin : armar(m).piezas).sort((p, q) => p.caja.y + p.caja.dy - q.caja.y - q.caja.dy).map((p) => <Forma key={p.id} p={p} u="x" v="z" baja k={k} fill={CREMA} stroke={TINTA} strokeWidth={0.12} />)}</g>;
}

const Rotulo = ({ x, y, s, izq }: { x: number; y: number; s: string; izq?: boolean }) => <text x={x} y={y} fontSize={2.9} fontWeight="bold" fill={TINTA} textAnchor={izq ? 'start' : 'middle'} dominantBaseline="central">{s}</text>;

const seSepara = (m: Modulo) => armar(m).piezas.length > 1;
/** En los altos y angostos las vistas llenan la hoja: las piezas separadas van en otro dibujo. */
export const separadasAparte = (m: Modulo) => seSepara(m) && m.tipo !== 'remate' && m.alto > 1400 && m.alto > 1.7 * Math.max(m.ancho, m.fondo);
export const LaminaSeparadas = ({ m, w = 182, h = 118 }: { m: Modulo; w?: number; h?: number }) => <Lamina titulo={`Piezas separadas de ${m.codigo} · ${m.nombre}`} x={0} y={0} w={w} h={h}><g data-vista="separadas"><Separadas m={m} en={{ x: 0, y: 0, w, h }} /></g></Lamina>;
/** Vistas acotadas y piezas separadas en una sola lámina de w × h milímetros. */
export function LaminaMueble({ m, w = 182, h = 200 }: { m: Modulo; w?: number; h?: number }) {
  const a = armar(m);
  if (!a.piezas.length) return null;
  const F = Math.max(fondoTotal(m), ...a.piezas.map((p) => p.caja.z + p.caja.dz)), A = m.ancho, detras = deAtras(m).length > 0, abajo = 16, arriba = 7, remate = m.tipo === 'remate', V = remate ? 1 : 2, explota = seSepara(m) && !separadasAparte(m);
  const izqV = 15, sep = 9, sepLado = 16, fuera = izqV + 2 * sep + sepLado;
  // en fila: también desde arriba; en dos filas: lo de arriba y lo de atrás abajo a la izquierda
  const alto1 = explota && !remate ? h * 0.56 : h, extra = detras ? A : 0;
  const kFila = Math.min((w - fuera - sep - (detras ? sep : 0) - 4 - (remate && explota ? 70 : 0)) / ((V + 1) * A + F + extra), (alto1 - abajo - arriba) / m.alto, 0.125);
  const kDos = Math.min((w - fuera) / (V * A + F), (h - 2 * (abajo + arriba) - (detras ? abajo + arriba : 0)) / (m.alto + F + (detras ? m.alto : 0)), 0.125);
  const fila = remate || kFila >= kDos * 0.92, k = fila ? kFila : kDos;
  const suelo = arriba + m.alto * k, x1 = izqV, x2 = x1 + A * k + sep, x3 = remate ? x1 + Math.max(A * k, 8) + sep : x2 + A * k + sep, x4 = x3 + F * k + sepLado;
  const internos = a.zonas.flatMap((z) => [z.x0, z.x1]), fila1 = suelo + abajo;
  const niveles = [...nivelesDe(m).map((v) => ({ v, s: mm(v), barra: '' })), ...a.tubos.filter((q) => q.zona === 0).map((q) => ({ v: q.y, s: `${q.clave} a ${mm(q.piso)}`, barra: q.clave }))].sort((x, y) => x.v - y.v), ny = repartirAlturas(niveles.map(({ v }) => -v * k), T + 0.25, -m.alto * k - 1, 0);
  const vArriba = { x: fila ? x4 + 4 : izqV, y: fila ? arriba : fila1 + arriba }, vAtras = fila ? { x: x4 + 4 + A * k + sep, y: suelo } : { x: izqV, y: fila1 + arriba + F * k + abajo + arriba + m.alto * k };
  const finVistas = vArriba.x + Math.max(A * k, detras && fila ? 2 * A * k + sep : 0);
  // el hueco más grande que dejan las vistas es para las piezas separadas
  const lado: Marco = { x: finVistas + 10, y: 6, w: w - finVistas - 10, h: h - 6 }, debajo: Marco = fila ? { x: 0, y: fila1 + 6, w, h: h - fila1 - 6 } : { x: izqV + A * k + 12, y: fila1 + 6, w: w - izqV - A * k - 12, h: h - fila1 - 6 };
  const sitio = fila && Math.min(lado.w, lado.h * 0.7) > Math.min(debajo.w, debajo.h) ? lado : debajo;
  const cx = (x: number, w2: number) => x + (w2 * k) / 2;
  return (
    <Lamina titulo={`Plano de armado de ${m.codigo} · ${m.nombre}`} x={0} y={0} w={w} h={h}>
      <g data-vista="frente" transform={`translate(${x1} ${suelo})`}><DeFrente m={m} k={k} dentro={false} />
        <Cadena puntos={[0, A]} en={5.8} eje="x" k={k} /><Cadena puntos={[-m.alto, 0]} en={-8.5} eje="y" k={k} />
        {m.zocalo > 0 && a.piezas.some((p) => p.rol === 'zocalo') && <Cadena puntos={[-m.alto, -m.zocalo, 0]} en={-3.2} eje="y" k={k} />}
      </g><Rotulo x={cx(x1, A)} y={arriba - 4} s={a.piezas.some(pared) ? 'Frente' : 'De frente'} />
      {!remate && <><g data-vista="dentro" transform={`translate(${x2} ${suelo})`}><DeFrente m={m} k={k} dentro />
        <Cadena puntos={[0, ...internos, A]} en={5.8} eje="x" k={k} />
        {a.zonas.map((z, i) => <Fragment key={i}>{z.niveles.flatMap((n) => (n.huecos.length ? n.huecos : [n])).map((q, j) => (q.y1 - q.y0) * k > T * 1.2 && <Acotada key={j} a={-q.y1} b={-q.y0} en={z.x0 * k + 3.6} eje="y" k={k} color={AZUL} />)}</Fragment>)}
      {leyendaHumeda(m) && <text data-humeda="" x={(A * k) / 2} y={13.6} fontSize={2.3} fill="#2f6780" textAnchor="middle" dominantBaseline="central">Zona húmeda: {leyendaHumeda(m)}</text>}
      </g>{m.trasero === 'ninguno' && A * k >= 34 ? <Rotulo x={cx(x2, A)} y={arriba - 4} s="Por dentro, sin fondo" /> : m.trasero === 'ninguno' ? <><Rotulo x={cx(x2, A)} y={arriba - 5.4} s="Por dentro" /><text x={cx(x2, A)} y={arriba - 2.6} fontSize={2.4} fill={TINTA} textAnchor="middle" dominantBaseline="central">sin fondo</text></> : <Rotulo x={cx(x2, A)} y={arriba - 4} s="Por dentro" />}</>}
      <g data-vista="lado" transform={`translate(${x3} ${suelo})`}><DeLado m={m} k={k} />
        <Cadena puntos={[0, m.fondo]} en={5.8} eje="x" k={k} />{F > m.fondo + 0.5 && <Cadena puntos={[0, F]} en={10.2} eje="x" k={k} />}
        {niveles.map(({ v, s, barra }, i) => <g key={s} stroke={AZUL} fill={AZUL} {...(barra ? { 'data-barra-lado': barra } : { 'data-nivel': s })}><path d={`M${m.fondo * k} ${-v * k}L${F * k + 2} ${-v * k}L${F * k + 3.6} ${ny[i]}`} fill="none" strokeWidth={0.13} /><text x={F * k + 4.1} y={ny[i]} fontSize={T * (barra ? 0.8 : 0.95)} stroke="none" dominantBaseline="central">{s}</text></g>)}
      </g><Rotulo x={cx(x3, F)} y={arriba - 4} s={m.tipo === 'remate' ? 'De lado' : 'Corte de lado'} />
      <g data-vista="arriba" transform={`translate(${vArriba.x} ${vArriba.y})`}><DesdeArriba m={m} k={k} /><Cadena puntos={[0, F]} en={-3.2} eje="y" k={k} /><Cadena puntos={[0, A]} en={F * k + 4} eje="x" k={k} /></g>
      <Rotulo x={fila ? cx(vArriba.x, A) : vArriba.x} izq={!fila} y={vArriba.y - (fila ? 4 : 3)} s={a.piezas.some((p) => p.rol === 'tapa') ? 'Desde arriba, sin tapa' : 'Desde arriba'} />
      {detras && <><g data-vista="atras" transform={`translate(${vAtras.x} ${vAtras.y})`}><PorDetras m={m} k={k} /><Cadena puntos={[0, A]} en={4} eje="x" k={k} /></g><Rotulo x={fila ? cx(vAtras.x, A) : vAtras.x} izq={!fila} y={vAtras.y - m.alto * k - 3} s="Por detrás" /></>}
      {explota && <g data-vista="separadas"><Rotulo x={sitio.x + sitio.w / 2} y={sitio.y - 2.4} s="Piezas separadas" /><Separadas m={m} en={{ ...sitio, y: sitio.y + 1, h: sitio.h - 1 }} /></g>}
    </Lamina>
  );
}

const mover = (c: Caja3D, d: { x: number; y: number; z: number }): Caja3D => ({ ...c, x: c.x + d.x, y: c.y + d.y, z: c.z + d.z });
const partes = (p: Pieza, d = { x: 0, y: 0, z: 0 }): Partial<Bulto> => {
  const q = diagonalesDe(p).length ? contornoPieza(p) : null;
  return q ? { borde: { ...q, lineas: q.lineas.map((l) => l.map(([u, v]): [number, number] => [u + d[q.a], v + d[q.b]])) } } : partesRectas(p, d);
};
const partesRectas = (p: Pieza, d: { x: number; y: number; z: number }): Partial<Bulto> => (p.recortes ? { partes: solidosPieza(p).map((c) => mover(c, d)) } : {});
const colorMaterial = (p: Pieza) => mezcla(material(p.material).color, '#ffffff', p.material === 'vidrio' ? 0.6 : 0.25);
/** Todas las piezas sueltas. La caja de cada cajón va armada y se llama C1, C2…: sus piezas están en su propio dibujo. */
function Separadas({ m, en }: { m: Modulo; en: Marco }) {
  const a = armar(m), cajones = cajonesDe(m, a.piezas), tinta = '#4b3a25';
  const caja = new Map(cajones.flatMap((c) => c.piezas.filter((p) => p.rol !== 'frenteCajon').map((p) => [p, c] as const)));
  const primera = new Map(cajones.map((c) => [c.piezas.find((p) => p.rol === 'cajonFrente') ?? c.piezas[0], c.clave]));
  const bultos: Bulto[] = a.piezas.map((p) => ({
    id: p.id, caja: mover(p.caja, separacion(p, m)), color: colorMaterial(p), ...partes(p, separacion(p, m)),
    marca: caja.has(p) ? (primera.has(p) ? { texto: primera.get(p)!, color: '#1C7ED6' } : undefined) : { texto: marcaDe(m, p), color: p.fueraDeCorte ? '#6b7073' : tinta },
  }));
  return <Isometrico bultos={bultos} en={en} guias />;
}

/** Un cajón pieza por pieza. */
export function CajonSeparado({ m, w = 104, h = 58 }: { m: Modulo; w?: number; h?: number }) {
  const c = cajonesDe(m)[0];
  if (!c) return null;
  const s = Math.max(...c.piezas.map((p) => Math.max(p.caja.dx, p.caja.dz))) * 0.27, medio = m.ancho / 2;
  const cx = c.piezas.filter((p) => p.rol === 'cajonCostado').reduce((t, p) => t + p.caja.x, 0) / 2 || medio;
  const d = (p: Pieza) => ({ cajonCostado: { x: p.caja.x < cx ? -s : s, y: 0, z: 0 }, cajonFondo: { x: 0, y: -s * 0.55, z: 0 }, cajonAtras: { x: 0, y: 0, z: -s }, cajonFrente: { x: 0, y: 0, z: s * 0.9 }, frenteCajon: { x: 0, y: 0, z: s * 1.9 } })[p.rol as string] ?? { x: 0, y: 0, z: 0 };
  return <Lamina titulo={`${c.nombre} de ${m.codigo}, pieza por pieza`} x={0} y={0} w={w} h={h}><Isometrico en={{ x: 0, y: 0, w, h }} guias bultos={c.piezas.map((p) => ({ id: p.id, caja: mover(p.caja, d(p)), color: colorMaterial(p), marca: { texto: marcaDe(m, p), color: '#4b3a25' } }))} /></Lamina>;
}

/** El color de cada pieza de un paso; en los cajones, el mismo para la misma pieza de cada uno. */
export function coloresPaso(m: Modulo, piezas: Pieza[], suelto: boolean): Map<Pieza, string> {
  if (!suelto) return new Map(piezas.map((p, i) => [p, colorDe(i)]));
  return new Map(cajonesDe(m).flatMap((c) => { const ids = new Set(c.piezas.map((p) => p.id)); return piezas.filter((p) => ids.has(p.id)).map((p, i) => [p, colorDe(i)] as [Pieza, string]); }));
}

/** Lo armado hasta el paso i, con lo nuevo en color. */
export function FiguraPaso({ m, i, w = 66, h = 50 }: { m: Modulo; i: number; w?: number; h?: number }) {
  const a = armar(m), pasos = pasosArmado(m), paso = pasos[i], cajones = cajonesDe(m, a.piezas), suelto = paso.cajon === 'suelto';
  const color = coloresPaso(m, paso.piezas, suelto), nuevas = new Set(paso.piezas.map((p) => p.id)), hechas = new Set(pasos.slice(0, i).filter((q) => q.titulo !== PASO_RECORTES).flatMap((q) => q.piezas.map((p) => p.id)));
  const enCajon = new Map(cajones.flatMap((c) => c.piezas.map((p) => [p.id, c] as const))), montado = pasos.slice(0, i).some((q) => q.cajon === 'montar');
  const nueva = (p: Pieza): Bulto => { const c = [...color].find(([q]) => q.id === p.id)![1]; return { id: p.id, caja: p.caja, ...partes(p), color: mezcla(c, '#ffffff', 0.55), nuevo: true, marca: { texto: marcaDe(m, p), color: c } }; };
  const vieja = (p: Pieza): Bulto => ({ id: p.id, caja: p.caja, ...partes(p), color: pared(p) || p.rol === 'zocalo' ? mezcla(colorMaterial(p), '#ffffff', 0.45) : '#edebe5', claro: !suelto && p.rol === 'costado' && p.caja.x + p.caja.dx / 2 > m.ancho / 2 });
  // lo que va por la espalda se dibuja mirando el mueble por detrás
  const detras = deAtras(m, a.piezas), giro = !suelto && detras.length > 0 && (paso.titulo === 'Colgar' || (paso.piezas.length > 0 && paso.piezas.every((p) => detras.some((q) => q.id === p.id))));
  let bultos: Bulto[], encuadre: Caja3D[] | undefined;
  if (suelto) {
    const c = cajones[0];
    bultos = c.piezas.filter((p) => nuevas.has(p.id) || hechas.has(p.id)).map((p) => (nuevas.has(p.id) ? nueva(p) : vieja(p)));
    encuadre = c.piezas.map((p) => p.caja);
  } else {
    bultos = a.piezas.filter((p) => nuevas.has(p.id) || (hechas.has(p.id) && (!enCajon.has(p.id) || montado))).map((p) => (nuevas.has(p.id) ? nueva(p) : vieja(p)));
    if (paso.cajon === 'montar') cajones.forEach((c, j) => {
      const cara = c.piezas.find((p) => p.rol === 'frenteCajon') ?? c.piezas[0], tono = colorDe(j);
      for (const p of c.piezas) bultos.push({ id: p.id, caja: p.caja, color: mezcla(tono, '#ffffff', 0.55), nuevo: p === cara, marca: p === cara ? { texto: c.clave, color: tono } : undefined });
    });
    const conPatas = pasos.slice(0, i + 1).some((q) => q.titulo === 'Patas y zócalo'), conTubo = pasos.slice(0, i + 1).some((q) => q.titulo.startsWith('Entrepaños móviles'));
    if (conPatas) a.patas.forEach((q, j) => bultos.push({ id: `pata${j}`, caja: { x: q.x - 20, y: 0, z: q.z - 20, dx: 40, dy: q.alto, dz: 40 }, color: '#8d9397' }));
    if (conTubo) a.tubos.forEach((q, j) => bultos.push({ id: `tubo${j}`, caja: { x: q.x, y: q.y - 12, z: q.z - 12, dx: q.largo, dy: 24, dz: 24 }, color: '#b9bec1', ...(paso.titulo.startsWith('Entrepaños móviles') ? { nuevo: true, marca: { texto: q.clave, color: '#6b7073' } } : {}) }));
    encuadre = a.piezas.map((p) => p.caja);
    if (giro) { const F = Math.max(...encuadre.map((c) => c.z + c.dz)), g = (c: Caja3D): Caja3D => ({ ...c, x: m.ancho - c.x - c.dx, z: F - c.z - c.dz }); bultos = bultos.map((b) => ({ ...b, caja: g(b.caja), ...(b.partes ? { partes: b.partes.map(g) } : {}), claro: false })); encuadre = encuadre.map(g); }
  }
  return <Lamina titulo={`${m.codigo}, paso ${i + 1}: ${paso.titulo}`} x={0} y={0} w={w} h={h}><Isometrico bultos={bultos} encuadre={encuadre} en={{ x: 0, y: 0, w, h }} />{giro && <text x={2} y={3.2} fontSize={2.5} fill={TINTA} dominantBaseline="central">Visto por detrás</text>}</Lamina>;
}
