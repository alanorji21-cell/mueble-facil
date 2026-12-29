// Del mueble configurado a sus piezas. Una sola función decide todo: el 3D,
// los dibujos, la lista de corte y la cotización salen de lo que devuelve.
//
// Ejes del mueble: x de izquierda a derecha, y desde su piso hacia arriba,
// z desde la pared hacia el frente.

import { seCruzan } from '../geometria/cajas';
import { material } from './materiales';
import { EN_MESON, EXTRAIBLES, FICHAS, NICHO } from './equipos';
import { bisagrasPara, elevablePara, faltaRielPush, MARCAS, nombreBisagra, nombreExpulsor, nombreRiel, pesoPuerta, rielPara } from './herrajes';
import { conLavaplatos, pideHumeda, ponerRH } from './humeda';
import { enElPiso, faltaNevera, nichoNevera } from './nevera';
import { ESPACIO_MINIMO, NIVEL_MINIMO } from './medidas';
import { armarPersonalizado, componentesDe, pad2 } from './personalizado';
import { BIBLIOTECA, limitesDe, luzMaximaEntrepano, REGLAS } from './reglas';
import type { Accesorio, Armado, Aviso, Caja3D, Cantos, EquipoArmado, Modulo, NichoNevera, Nivel, Pata, Pieza, RolPieza, Tubo, Zona, ZonaCalculada } from './tipos';
import { mm, red1, suma } from './util';

const SIN: Cantos = { l1: false, l2: false, a1: false, a2: false };
const CUATRO: Cantos = { l1: true, l2: true, a1: true, a2: true };
const FRENTE: Cantos = { ...SIN, l1: true };

type Eje = 'dx' | 'dy' | 'dz';
interface Rect { x0: number; x1: number; y0: number; y1: number }

export function armar(m: Modulo): Armado {
  const piezas: Pieza[] = [];
  const tubos: Tubo[] = [];
  const patas: Pata[] = [];
  const avisos: Aviso[] = [];
  const zonas: ZonaCalculada[] = [];
  const equipos: EquipoArmado[] = [];
  const cruces: string[] = [], ajustes: Armado['ajustes'] = [];
  const notas: string[] = [], confirmar: Armado['confirmar'] = [];
  /** Una nota que alguien tiene que contestar antes de cortar. «pide»: el dato que falta. */
  const pedir = (texto: string, pide?: string) => { if (!notas.includes(texto)) notas.push(texto); if (!confirmar.some((q) => q.texto === texto)) confirmar.push(pide ? { texto, pide } : { texto }); };
  const marca = m.marca ?? 'ninguna';
  const conteo = new Map<string, Accesorio>();
  /** En un mueble personalizado, el componente del que se está hablando y cómo se numeran sus piezas. */
  let dueno: string | undefined, numerar: (() => string) | null = null;
  const avisar = (nivel: Aviso['nivel'], texto: string) => avisos.push({ nivel, texto, ...(dueno ? { componente: dueno } : {}) });
  const error = (texto: string) => avisar('error', texto);
  const aviso = (texto: string) => avisar('aviso', texto);
  const accesorio = (nombre: string, cantidad: number, unidad: Accesorio['unidad'] = 'und') => {
    const a = conteo.get(nombre);
    if (a) a.cantidad += cantidad;
    else conteo.set(nombre, { nombre, cantidad, unidad });
  };
  const listo = (): Armado => { ponerRH(m, piezas); if (m.especial?.trim()) aviso(`Lleva un trabajo que la aplicación no hace: ${m.especial.trim()}. No se puede fabricar con estos papeles.`); return { piezas, tubos, patas, avisos, zonas, equipos, cruces, ajustes, notas, confirmar, accesorios: [...conteo.values()] }; };

  revisarMedidas(m, error);
  if (avisos.length) return listo();

  let serie = 0, sueltas = 0;
  /** largo y ancho dicen qué lado de la caja es cada uno. */
  const pieza = (rol: RolPieza, nombre: string, caja: Caja3D, largo: Eje, ancho: Eje, cantos: Cantos, extra: Partial<Pieza> = {}) => {
    const grueso = (['dx', 'dy', 'dz'] as Eje[]).find((e) => e !== largo && e !== ancho)!;
    if (caja.dx < 1 || caja.dy < 1 || caja.dz < 1) {
      error(`No queda espacio para la pieza «${nombre}». Aumente las medidas del mueble o quite componentes.`);
      return;
    }
    piezas.push({
      // la piedra no se corta aquí: no gasta número, para que no parezca que falta una pieza
      id: extra.fueraDeCorte ? `${rol}${rol === 'cubierta' ? '' : ++sueltas}-0` : `${rol}-${numerar ? numerar() : ++serie}`, rol, nombre, caja, cantos, eje: largo[1] as Pieza['eje'], zona: null, vista: false, material: m.materialCaja,
      largo: red1(caja[largo]), ancho: red1(caja[ancho]), espesor: red1(caja[grueso]), ...extra,
    });
  };

  const R = m.reglas;
  const e = m.espesor;
  // «linea»: el mueble se construye con las reglas de la Biblioteca paramétrica
  const linea = m.linea, bajo = linea === 'bajo', comoMueble = linea === 'mueble' || linea === 'bano';
  const gola = m.apertura === 'gola', GOLA = BIBLIOTECA.gola;
  if (gola && !bajo && linea !== 'torre') error('La gola solo va en los bajos y las torres de la biblioteca. Escoja manija o empujar.');
  if (m.apertura === 'larga' && linea !== 'alto') error('La puerta larga solo va en los altos de la biblioteca. Escoja manija o empujar.');
  if (linea && m.rango) for (const k of ['ancho', 'alto', 'fondo'] as const) {
    const [min, max] = m.rango[k], v = k === 'alto' && m.cubierta !== 'ninguna' ? m.alto - m.espesorCubierta : m[k];
    if (v < min - 0.05 || v > max + 0.05) error(`Este mueble se hace de ${mm(min)} a ${mm(max)} mm de ${k}${v === m[k] ? '' : ' sin contar el mesón'} y tiene ${mm(v)}. Cambie la medida o escoja otro módulo.`);
  }
  if (avisos.length) return listo();
  /** Lo que se pone para abrir un frente. Con gola o puerta larga no lleva nada. */
  const tirador = (expulsores = 1) => { if (m.apertura === 'manija') accesorio('Manija', 1); else if (m.apertura === 'push') accesorio(nombreExpulsor(marca), expulsores); };
  const perfil = (cual: 'L' | 'C', x: number, dx: number, y: number) => {
    const g = GOLA[cual];
    pieza('gola', g.nombre, { x, y, z: F - g.fondo, dx, dy: g.alto, dz: g.fondo }, 'dx', 'dy', SIN, { fueraDeCorte: true, enRanura: true, material: 'aluminio' });
    accesorio(g.nombre, dx / 1000, 'm');
    if (cual === 'L') { accesorio('Escuadra de gola', 2); accesorio('Fijación de gola', 2); }
    const nota = `Gola: caje el borde de adelante de costados y divisiones, ${GOLA.L.fondo} de fondo × ${GOLA.C.alto} de alto, donde pasa cada perfil. Es para la gola normal, de 71,5 y 73,6 × 25,8 (Bonuit PERALM64N y PERALM63N). Si compra otra, como la mini, no corte con estas medidas.`;
    if (!notas.includes(nota)) pedir(nota);
  };
  const A = m.ancho;
  const F = m.fondo;
  const yTecho = m.cubierta === 'ninguna' ? m.alto : m.alto - m.espesorCubierta;
  const cubierta = () => {
    if (m.cubierta === 'ninguna') return;
    const deTablero = m.cubierta === 'tablero';
    pieza('cubierta', deTablero ? 'Cubierta' : 'Cubierta de piedra',
      { x: 0, y: yTecho, z: 0, dx: A, dy: m.espesorCubierta, dz: F + m.vueloCubierta }, 'dx', 'dz', { ...FRENTE, a1: true, a2: true },
      { vista: true, material: deTablero ? m.materialFrente : 'piedra', fueraDeCorte: !deTablero });
    if (!deTablero) accesorio('Cubierta de piedra', (A * (F + m.vueloCubierta)) / 1e6, 'm²');
  };
  const confirmarFicha = (id: string) => { if (FICHAS[id]?.confirmar) pedir(`${FICHAS[id].nombre}: medidas de referencia. Confírmelas con la ficha del fabricante antes de cortar.`); };

  if (m.tipo === 'equipo') {
    const f = FICHAS[m.equipo ?? ''];
    if (!f) { error('No se sabe qué equipo es. Escoja uno de la lista.'); return listo(); }
    // debajo del mesón queda suelto: el mesón pasa por encima
    equipos.push({ tipo: f.tipo, nombre: f.nombre, caja: { x: 0, y: 0, z: 0, dx: A, dy: m.cubierta === 'ninguna' ? m.alto : Math.min(f.alto, yTecho), dz: F } });
    cubierta();
    confirmarFicha(m.equipo!);
    return listo();
  }
  if (m.tipo === 'remate') { remate(); return listo(); }

  // ---------- la caja ----------
  const n = m.zonas.length;
  const conHueco = m.zonas.some((z) => z.hueco);
  /** La nevera se apoya en el piso: debajo no hay base, zócalo ni patas. */
  const alPiso = enElPiso(m);
  const apoyo = conHueco || alPiso ? 'costados' : m.apoyo;
  const zoc = apoyo === 'colgado' || alPiso ? 0 : m.zocalo;
  const t = m.trasero === 'ninguno' ? 0 : m.espesorTrasero;
  const baseCompleta = !alPiso && m.caja === 'tapas' && (apoyo !== 'costados' || (!!linea && zoc === 0 && !conHueco));
  const techo = bajo ? 'amarres' : m.techo; // un bajo de la biblioteca nunca lleva tapa: recibe el mesón
  const tapaCompleta = m.caja === 'tapas' && techo === 'tapa';
  const yi0 = alPiso ? 0 : zoc + e;
  const yi1 = bajo ? yTecho : yTecho - e;
  /** Hasta dónde llegan los espacios: encima puede ir un maletero corrido. */
  const yz1 = m.maletero ? yi1 - m.maletero.alto - e : yi1;
  const zAtras = m.trasero === 'sobrepuesto' ? t : 0;                 // donde arrancan los tableros
  const zFondo = linea === 'bano' && m.trasero === 'embutido' ? e : 0; // detrás del fondo va la cola de pato
  const refuerzoBajo = bajo && m.trasero !== 'embutido';
  const zi = m.trasero === 'ranurado' ? e + t : zAtras + (m.trasero === 'embutido' ? zFondo + t : refuerzoBajo ? e : 0); // atrás, por dentro
  const fTableros = F - zAtras;
  const Wi = A - 2 * e;

  // con estufa o lavaplatos los amarres van parados, para que pase el recorte
  const enMeson = m.enMeson ? FICHAS[m.enMeson.ficha] : null;
  const parados = !!enMeson && !linea && techo === 'amarres';
  const bajoEstufa = enMeson?.tipo === 'cubierta' ? enMeson.alto + EN_MESON.bajoEstufa : 0;
  /** Hasta dónde puede subir un cajón o un horno. */
  const tope = parados ? yTecho - Math.max(R.amarre + 4, bajoEstufa) : bajo && bajoEstufa ? yTecho - bajoEstufa : Infinity;

  if (m.tipo === 'personalizado') {
    // su caja no sale de «zonas» sino de sus tableros; las puertas, los cajones y los herrajes son los de siempre
    armarPersonalizado(m, { piezas, patas, zonas, pieza, accesorio, error, aviso, pedir, puertas, cajones, de(c, varias, f) {
      const antes = [dueno, numerar] as const;
      let k = 0;
      dueno = c.id; numerar = () => (varias ? `${pad2(c.n)}.${++k}` : pad2(c.n));
      f();
      [dueno, numerar] = antes;
    } });
    return listo();
  }

  if (yi1 - yi0 < 80) error(`Por dentro solo quedan ${mm(yi1 - yi0)} mm de alto. Suba el alto del mueble o baje el zócalo.`);
  if (m.maletero && yz1 - yi0 < 100) error('El maletero no deja sitio para lo de abajo: bájele el alto.');
  if (F - zi < 80) error('El fondo no alcanza para el espesor de los tableros.');

  const anchos = repartirAnchos(m.zonas, Wi - (n - 1) * e, error, aviso);
  if (avisos.some((a) => a.nivel === 'error')) return listo();

  const xs: { x0: number; x1: number }[] = [];
  anchos.reduce((x, w) => { xs.push({ x0: x, x1: x + w }); return x + w + e; }, e);

  // costados
  const yCostado = baseCompleta ? yi0 : apoyo === 'costados' ? 0 : zoc;
  const topeCostado = tapaCompleta ? yi1 : yTecho;
  const cantoCostado: Cantos = {
    l1: true, l2: false,
    a1: !tapaCompleta && m.cubierta === 'ninguna' && m.y + m.alto < 1800,
    a2: apoyo === 'colgado' && !baseCompleta,
  };
  for (const x of [0, A - e]) {
    pieza('costado', 'Costado', { x, y: yCostado, z: zAtras, dx: e, dy: topeCostado - yCostado, dz: fTableros }, 'dy', 'dz', cantoCostado);
  }

  // tramos seguidos de espacios con base (el hueco para las piernas los corta)
  const tramos: { a: number; b: number }[] = [];
  m.zonas.forEach((z, i) => {
    if (z.hueco) return;
    const ult = tramos[tramos.length - 1];
    if (ult && ult.b === i - 1) ult.b = i; else tramos.push({ a: i, b: i });
  });

  for (const { a, b } of tramos) {
    const x0 = xs[a].x0, x1 = xs[b].x1;
    const baseX = baseCompleta ? { x: 0, dx: A } : { x: x0, dx: x1 - x0 };
    if (!alPiso) pieza('base', 'Base', { ...baseX, y: zoc, z: zAtras, dy: e, dz: fTableros }, 'dx', 'dz', { ...FRENTE, a1: baseCompleta, a2: baseCompleta });

    // zócalo
    if (zoc > 0) {
      const zx = apoyo === 'patas' ? { x: 0, dx: A } : { x: x0, dx: x1 - x0 };
      const zFrente = F - m.retiroZocalo;
      pieza('zocalo', 'Zócalo', { ...zx, y: 0, z: zFrente - e, dy: zoc, dz: e }, 'dx', 'dy', FRENTE, { vista: true, material: m.materialFrente });
      if (apoyo === 'costados') {
        const cuantos = Math.ceil(zx.dx / R.apoyoCada) - 1;
        for (let k = 1; k <= cuantos; k++) {
          pieza('apoyoZocalo', 'Apoyo del zócalo', { x: zx.x + (zx.dx * k) / (cuantos + 1) - e / 2, y: 0, z: zAtras, dx: e, dy: zoc, dz: zFrente - e - zAtras }, 'dz', 'dy', SIN);
        }
      } else {
        // la biblioteca pone la tercera pareja desde los 800 de ancho
        const tramosPata = Math.max(linea && A >= 800 ? 2 : 1, Math.ceil(A / R.apoyoCada));
        for (let k = 0; k <= tramosPata; k++) for (const z of [60, zFrente - 60]) patas.push({ x: 50 + ((A - 100) * k) / tramosPata, z, alto: zoc });
        accesorio('Pata niveladora', patas.length);
      }
    } else if (alPiso) {
      notas.push('No lleva base ni zócalo debajo de la nevera. El trasero empieza encima del nicho: detrás de la nevera quedan solo los refuerzos, con paso para el aire y el tomacorriente.');
    } else if (linea === 'mueble' && apoyo === 'patas') {
      accesorio('Pata niveladora', 2 * (Math.max(1, Math.ceil((A - 100) / R.apoyoCada)) + 1));
      pedir('Las patas van aparte del alto del mueble: la biblioteca no dice cuánto miden. Confírmelo con el taller.', 'Alto de las patas');
    }

    // trasero
    // con la nevera en el piso, el trasero solo tapa lo de encima del nicho
    const yNicho = alPiso ? repartir(m.zonas[0].niveles.map((q) => q.alto), yz1 - yi0 - (m.zonas[0].niveles.length - 1) * e).valores[0] : 0;
    if (m.trasero !== 'ninguno' && !(alPiso && m.zonas[0].niveles.length < 2)) {
      const r = R.ranura;
      const caja: Caja3D =
        alPiso ? { x: m.trasero === 'sobrepuesto' ? x0 - e + 1 : m.trasero === 'ranurado' ? x0 - r : x0, y: yNicho, z: m.trasero === 'ranurado' ? e : m.trasero === 'embutido' ? zFondo : 0, dx: x1 - x0 + (m.trasero === 'sobrepuesto' ? 2 * e - 2 : m.trasero === 'ranurado' ? 2 * r : 0), dy: (m.trasero === 'sobrepuesto' ? yTecho - 1 : yi1 + (m.trasero === 'ranurado' ? r : 0)) - yNicho, dz: t }
          : m.trasero === 'sobrepuesto' ? { x: x0 - e + 1, y: zoc + 1, z: 0, dx: x1 - x0 + 2 * e - 2, dy: yTecho - zoc - 2, dz: t }
          : m.trasero === 'ranurado' ? { x: x0 - r, y: yi0 - r, z: e, dx: x1 - x0 + 2 * r, dy: yi1 - yi0 + (bajo ? r : 2 * r), dz: t }
            : { x: x0, y: yi0, z: zFondo, dx: x1 - x0, dy: yi1 - yi0, dz: t };
      pieza('trasero', 'Trasero', caja, 'dy', 'dx', SIN, { enRanura: m.trasero === 'ranurado' });
    }
  }

  // tapa o amarres
  if (bajo) {
    if (refuerzoBajo) pieza('refuerzo', 'Refuerzo trasero', { x: e, y: yTecho - R.amarre, z: zAtras, dx: Wi, dy: R.amarre, dz: e }, 'dx', 'dy', FRENTE);
    // adelante va la gola o la terminación; el horno lleva lo suyo
    const sinHorno = (i: number) => !m.zonas[i].niveles.some((q) => q.contenido === 'equipo') && !m.zonas[i].hueco;
    for (let i = 0; i < n; i++) {
      if (!sinHorno(i)) continue;
      let b = i;
      if (gola) { while (b + 1 < n && sinHorno(b + 1)) b++; perfil('L', xs[i].x0, xs[b].x1 - xs[i].x0, yTecho - GOLA.L.alto); }
      else pieza('amarre', 'Terminación', enMeson ? { x: xs[i].x0, y: yTecho - BIBLIOTECA.terminacion, z: F - e, dx: xs[i].x1 - xs[i].x0, dy: BIBLIOTECA.terminacion, dz: e }
        : { x: xs[i].x0, y: yTecho - e, z: F - BIBLIOTECA.terminacion, dx: xs[i].x1 - xs[i].x0, dy: e, dz: BIBLIOTECA.terminacion }, 'dx', enMeson ? 'dy' : 'dz', FRENTE);
      i = b;
    }
  } else if (techo === 'tapa') {
    const tx = tapaCompleta ? { x: 0, dx: A } : { x: e, dx: Wi };
    pieza('tapa', 'Tapa', { ...tx, y: yi1, z: zAtras, dy: e, dz: fTableros }, 'dx', 'dz', { ...FRENTE, a1: tapaCompleta, a2: tapaCompleta });
  } else {
    const w = R.amarre;
    const arribas = parados ? xs.map((q) => ({ x: q.x0, dx: q.x1 - q.x0 })) : [{ x: e, dx: Wi }];
    if (parados) {
      for (const q of arribas) for (const z of [F - e, zAtras]) pieza('amarre', 'Amarre superior parado', { ...q, y: yTecho - w, z, dy: w, dz: e }, 'dx', 'dy', FRENTE);
    } else if (fTableros < 2 * w + 20) error('El mueble es muy poco profundo para llevar amarres arriba: use tapa completa.');
    if (!parados) for (const z of [F - w, zAtras]) pieza('amarre', 'Amarre superior', { x: e, y: yi1, z, dx: Wi, dy: e, dz: w }, 'dx', 'dz', FRENTE);
  }

  // divisiones
  for (let i = 0; i < n - 1; i++) {
    const alPiso = m.zonas[i].hueco || m.zonas[i + 1].hueco;
    const y = alPiso ? 0 : yi0;
    const z = alPiso ? zAtras : zi;
    pieza('division', 'División vertical', { x: xs[i].x1, y, z, dx: e, dy: (parados ? yTecho : yz1) - y, dz: F - z }, 'dy', 'dz', FRENTE);
  }

  // refuerzos: donde no hay un trasero grueso que amarre el mueble
  const colgadoDelgado = apoyo === 'colgado' && (m.trasero === 'sobrepuesto' || m.trasero === 'ranurado');
  if ((linea === 'alto' || linea === 'torre') && m.trasero === 'ranurado') {
    // tres detrás del respaldo; en uno muy bajito caben menos
    const w = R.amarre, libre = yi1 - yi0, cuantos = Math.min(BIBLIOTECA.refuerzos, Math.floor(libre / w));
    for (let k = 0; k < cuantos; k++) pieza('refuerzo', 'Refuerzo trasero', { x: e, y: cuantos === 1 ? yi1 - w : yi0 + ((libre - w) * k) / (cuantos - 1), z: 0, dx: Wi, dy: w, dz: e }, 'dx', 'dy', SIN);
  } else if (colgadoDelgado && m.trasero === 'ranurado') {
    pieza('refuerzo', 'Refuerzo para colgar', { x: e, y: yi1 - R.amarre, z: 0, dx: Wi, dy: R.amarre, dz: e }, 'dx', 'dy', SIN);
  }
  if (linea === 'alto') accesorio('Herraje de cuelgue para alto', 1, 'par');
  if (zFondo) {
    const w = BIBLIOTECA.colaPato;
    pieza('colaPato', 'Cola de pato del mueble', { x: e, y: yi1 - w, z: 0, dx: Wi, dy: w, dz: e }, 'dx', 'dy', SIN);
    pieza('colaPato', 'Cola de pato de la pared', { x: e, y: yi1 - 2 * w, z: 0, dx: Wi, dy: w, dz: e }, 'dx', 'dy', SIN);
    accesorio('Juego cola de pato', 1);
    notas.push('Cola de pato: corte a 45° los dos bordes que se enganchan. Una tira va al mueble y la otra a la pared.');
  }
  const refuerzoPorZona = !bajo && (m.trasero === 'ninguno' || (colgadoDelgado && m.trasero === 'sobrepuesto'));

  cubierta();
  if (m.enMeson) equipoEnMeson();
  if (pideHumeda(m) && !conLavaplatos(m)) humeda(null);
  if (m.maletero) {
    pieza('cierre', 'División del maletero', { x: e, y: yz1, z: zi, dx: Wi, dy: e, dz: F - zi }, 'dx', 'dz', FRENTE);
    puertas({ alto: null, contenido: 'puertas', puertas: m.maletero.puertas, bisagra: 'izq', cajones: 1, reparto: 'iguales', entrepanos: 0, posiciones: null, tubo: false }, 0, ' del maletero',
      { x0: m.holguras.borde, x1: A - m.holguras.borde, y0: yz1 + e / 2 + m.holguras.junta / 2, y1: yTecho - m.holguras.borde }, true);
  }

  // ---------- lo que va en cada espacio ----------
  m.zonas.forEach((z, i) => {
    const { x0, x1 } = xs[i];
    const W = x1 - x0;
    const donde = n > 1 ? ` en el espacio ${i + 1}` : '';
    const calc: ZonaCalculada = { x0, x1, y0: z.hueco ? 0 : yi0, y1: yz1, huecos: [], niveles: [] };
    zonas.push(calc);

    if (z.hueco) {
      const h = Math.min(REGLAS.faldon, yi1 / 2);
      pieza('faldon', 'Faldón trasero', { x: x0, y: yi1 - h, z: zAtras, dx: W, dy: h, dz: e }, 'dx', 'dy', FRENTE, { zona: i });
      calc.huecos.push({ y0: 0, y1: yi1 });
      calc.niveles.push({ y0: 0, y1: yi1, huecos: calc.huecos });
      if (yi1 < 600) aviso(`Bajo el escritorio quedan ${mm(yi1)} mm libres; para las piernas se necesitan al menos 600.`);
      if (W < 500) aviso(`El hueco para las piernas mide ${mm(W)} mm; lo cómodo es desde 600.`);
      return;
    }

    if (refuerzoPorZona) {
      const alturas = [...(parados ? [] : [yi1 - R.amarre]), ...(m.trasero === 'ninguno' ? [yi0] : [])];
      alturas.forEach((y) => pieza('refuerzo', colgadoDelgado ? 'Refuerzo para colgar' : 'Refuerzo trasero',
        { x: x0, y, z: zAtras, dx: W, dy: R.amarre, dz: e }, 'dx', 'dy', FRENTE, { zona: i }));
    }
    const zCajon = refuerzoPorZona ? zAtras + e : zi;

    // los frentes tapan los tableros: media junta sobre una división compartida
    const H = m.holguras;
    const izq = i === 0 ? H.borde : m.zonas[i - 1].hueco ? x0 - e + H.borde : x0 - e / 2 + H.junta / 2;
    const der = i === n - 1 ? A - H.borde : m.zonas[i + 1].hueco ? x1 + e - H.borde : x1 + e / 2 - H.junta / 2;
    const larga = m.apertura === 'larga', J = gola ? GOLA.C.descuento : H.junta;
    const frentes: Rect = {
      x0: izq, x1: der, y0: larga ? -BIBLIOTECA.puertaLarga : zoc + H.borde,
      y1: m.maletero ? yz1 + e / 2 - J / 2 : larga ? yTecho : bajo ? yTecho - (gola ? GOLA.L.descuento - H.borde : BIBLIOTECA.sinGola) : yTecho - H.borde,
    };
    const nn = z.niveles.length;
    const altos = repartir(z.niveles.map((q) => q.alto), yz1 - yi0 - (nn - 1) * e);
    if (altos.valores.some((h) => h < NIVEL_MINIMO)) {
      error(`${nn > 1 ? `Los ${nn} niveles` : 'El contenido'}${donde} no caben: por dentro hay ${mm(yz1 - yi0)} mm de alto y alguno queda de menos de 60. Baje el alto de alguno o quite uno.`);
      return;
    }
    if (Math.abs(altos.sobra) > 0.5) aviso(`Los niveles${donde} no suman el alto por dentro: el de arriba quedó de ${mm(altos.valores[nn - 1])} mm.`);
    let y = yi0;
    let debajo = frentes.y0;
    z.niveles.forEach((q, k) => {
      const y0 = y, y1 = y + altos.valores[k];
      const ultimo = k === nn - 1;
      const encima = z.niveles[k + 1] as Nivel | undefined;
      if (!ultimo) pieza('cierre', 'Entrepaño fijo', { x: x0, y: y1, z: zi, dx: W, dy: e, dz: F - zi - (comoMueble && q.tras ? BIBLIOTECA.retiroPuerta : 0) }, 'dx', 'dz', FRENTE, { zona: i });
      // cada frente tapa la mitad del entrepaño fijo, menos media junta
      const corte = y1 + e / 2;
      let hasta = corte - J / 2, desde = corte + J / 2;
      // en la biblioteca la puerta que toca un banco de cajones para en su entrepaño
      if (comoMueble && !q.tras && (q.contenido === 'cajones' || encima?.contenido === 'cajones')) { hasta = y1 - H.borde; desde = y1 + e + H.borde; }
      if (bajo && gola && !q.tras && q.contenido !== 'cajones' && encima?.contenido === 'cajones') { hasta = y1 - 10; desde = y1 + e + 4; }
      const fr: Rect = { ...frentes, y0: debajo, y1: ultimo ? frentes.y1 : hasta };
      if (!q.tras) debajo = desde; // el que va detrás deja su frente al de encima
      if (gola && !ultimo && !q.tras && [q, encima!].some((v) => v.contenido === 'puertas' || v.contenido === 'cajones' || v.contenido === 'extraible')) perfil('C', x0, W, (hasta + desde - GOLA.C.alto) / 2);
      y = y1 + e;
      const sitio = nn > 1 ? `${donde || ' de este mueble'}, nivel ${k + 1}` : donde;
      const nivel: ZonaCalculada['niveles'][number] = { y0, y1, huecos: [] };
      calc.niveles.push(nivel);
      if (q.tras && z.niveles.slice(k + 1).find((v) => !v.tras)?.contenido !== 'puertas') error(`El nivel ${k + 1}${donde} quedó detrás de una puerta, pero encima no hay puertas.`);
      if (q.contenido === 'equipo') { if (q.tras) error(`Un equipo no puede ir detrás de la puerta${donde}.`); else nicho(q, i, sitio, { x0, x1, y0, y1 }, fr, ultimo); return; }
      if (q.contenido === 'extraible') { if (q.tras) error(`Un extraíble no puede ir detrás de la puerta${donde}: lleva su propio frente.`); else extraible(q, i, k, { x0, x1, y0, y1 }, fr); return; }
      if (q.contenido === 'cajones') { cajones(q, i, k, sitio, { x0, x1, y0, y1 }, fr, zCajon); return; }
      const nev = nichoNevera(m, i, k);
      if (nev) nichoDeNevera(nev, !!q.nevera, { x0, x1, y0, y1 });
      entrepanos(q, i, sitio, x0, W, nivel);
      calc.huecos.push(...nivel.huecos);
      if (q.platero) { accesorio(`Platero con bandeja para ${mm(W)} mm`, 1); equipos.push({ tipo: 'platero', nombre: 'Platero', caja: { x: x0 + 5, y: y0 + 60, z: zi + 5, dx: W - 10, dy: Math.min(220, y1 - y0 - 80), dz: F - zi - 40 }, tapado: q.contenido === 'puertas' || q.tras }); }
      if (q.contenido === 'puertas' && !q.tras) puertas(q, i, sitio, fr);
    });
  });

  function cajones(z: Nivel, i: number, nivel: number, donde: string, dentro: Rect, fr: Rect, zFondo: number) {
    const H = m.holguras;
    let Fz = F;
    if (z.tras) {
      // detrás de una puerta: metidos lo de las bisagras, y separados de los costados para que salgan
      Fz = F - REGLAS.retiroBisagras - m.espesorFrente;
      const alto = dentro.y1 - dentro.y0, hasta = F - REGLAS.retiroBisagras;
      for (const s of [0, 1]) {
        const x = s ? dentro.x1 - e : dentro.x0;
        for (const zs of [zFondo, hasta - REGLAS.separador]) pieza('separador', 'Separador de cajonera', { x, y: dentro.y0, z: zs, dx: e, dy: alto, dz: REGLAS.separador }, 'dy', 'dz', FRENTE, { zona: i });
        pieza('separador', 'Costado de cajonera', { x: s ? x - e : x + e, y: dentro.y0, z: zFondo, dx: e, dy: alto, dz: hasta - zFondo }, 'dy', 'dz', FRENTE, { zona: i });
      }
      dentro = { ...dentro, x0: dentro.x0 + 2 * e, x1: dentro.x1 - 2 * e };
      fr = { x0: dentro.x0 + 2.5, x1: dentro.x1 - 2.5, y0: dentro.y0 + H.borde, y1: dentro.y1 - H.borde };
    }
    const W = dentro.x1 - dentro.x0;
    const pesos = pesosDe(z);
    const util = fr.y1 - fr.y0 - (z.cajones - 1) * H.junta;
    const rielMinimo = Math.min(...MARCAS[marca].rieles);
    // la biblioteca deja libre, además, el grueso de un tablero
    const profundo = Fz - zFondo - H.rielFondo - (linea && !z.tras ? e : 0);
    const riel = rielPara(profundo, marca);
    if (riel === null) {
      error(`No cabe un riel de cajón${donde}: el más corto es de ${rielMinimo} mm y quedan ${mm(Math.max(0, profundo))}. Aumente el fondo del mueble.`);
      return;
    }
    const sinPush = faltaRielPush(marca, riel, m.apertura === 'push', !!z.tras);
    if (sinPush) aviso(sinPush);
    const ec = Math.min(e, REGLAS.espesorCajonMax);
    const wCaja = W - 2 * H.rielLado;
    const wDentro = wCaja - 2 * ec;
    if (wDentro < 80) { error(`El espacio${donde} es muy angosto para cajones (${mm(W)} mm).`); return; }
    let y = fr.y0;
    const plan: { yf: number; hf: number; yb: number; hb: number }[] = [];
    if (linea) {
      // cada caja mide 53 menos que su sitio; el sitio crece igual que su frente
      const banco = (bajo && !z.tras && dentro.y1 > yi1 - 1 ? yTecho - (gola ? GOLA.L.descuento : e) : dentro.y1) - dentro.y0;
      const enSitio = comoMueble || !!z.tras, J = enSitio ? BIBLIOTECA.frenteMueble : gola ? GOLA.C.descuento : H.junta, luz = enSitio ? banco : fr.y1 - fr.y0 + J;
      const neto = luz - z.cajones * J;
      let ys = dentro.y0;
      y = enSitio ? dentro.y0 + J / 2 : fr.y0;
      pesos.forEach((p, k) => {
        const hf = (neto * p) / suma(pesos), sitio = (banco * (hf + J)) / luz, yb = ys + (k ? 22 : 8);
        const hb = Math.min(sitio - BIBLIOTECA.cajon, tope - yb);
        plan.push({ yf: y, hf, yb, hb });
        if (gola && !enSitio && k) perfil('C', dentro.x0, W, y - J / 2 - GOLA.C.alto / 2);
        if (hb < sitio - BIBLIOTECA.cajon - 0.05) notas.push(`El cajón de arriba${donde} es ${mm(sitio - BIBLIOTECA.cajon - hb)} mm más bajo: deja libre lo que baja la estufa.`);
        ys += sitio; y += hf + J;
      });
    } else for (const p of pesos) {
      const hf = (util * p) / suma(pesos);
      const yb = Math.max(y + R.cajaBajoFrente, dentro.y0 + 10);
      const hb = Math.min(y + hf - R.cajaSobreFrente, dentro.y1 - 4, tope) - yb;
      plan.push({ yf: y, hf, yb, hb });
      y += hf + H.junta;
    }
    if (plan.some((c) => c.hb < REGLAS.cajaMinima)) {
      error(`${z.cajones} ${z.cajones === 1 ? 'cajón no cabe' : 'cajones no caben'} en ${mm(dentro.y1 - dentro.y0)} mm de alto${donde}. Quite cajones o deles más alto.`);
      return;
    }
    plan.forEach(({ yf, hf, yb, hb }, k) => {
      const abre = cajaCajon(i, `${i}-${nivel}-${k}`, dentro, Fz, riel, yb, hb);
      const w = fr.x1 - fr.x0;
      frente('frenteCajon', 'Frente de cajón', { x: fr.x0, y: yf, z: Fz, dx: w, dy: hf, dz: m.espesorFrente }, {
        zona: i, abre,
        manija: m.apertura === 'manija' ? { x: fr.x0 + w / 2, y: yf + (hf > 260 ? hf - 60 : hf / 2), sentido: 'horizontal', largo: Math.min(160, w * 0.5) } : undefined,
      });
      accesorio(nombreRiel(marca, riel, m.apertura === 'push', !!z.tras), 1, 'par');
      if (m.apertura === 'manija') accesorio('Manija', 1);
    });
    if (z.cubertero) {
      if (plan[plan.length - 1].hb < 49 + ec) error(`La bandeja de cubiertos mide 49 mm y no cabe en el cajón de arriba${donde}.`);
      else { accesorio(`Bandeja de cubiertos para cajón de ${mm(wDentro)} × ${mm(riel - 2 * ec)} mm`, 1); pedir('Bandeja de cubiertos: compre la de su cajón y recórtela; confirme la medida antes de cortar.'); }
    }
    if (dentro.y1 > yi1 - 1 && !z.tras) {
      if (enMeson?.tipo === 'lavaplatos') aviso(`El lavaplatos cae sobre el cajón de arriba${donde}: ponga puertas o un frente fijo.`);
      else if (m.sifon) notas.push('El cajón de arriba lleva un corte en U para el sifón: márquelo con la tubería a la vista.');
    }
    if (W > R.anchoCajonMax) aviso(`Los cajones${donde} miden más de ${R.anchoCajonMax} mm de ancho: se pueden torcer. Mejor divida el espacio.`);
  }

  /**
   * La biblioteca lleva la caja del cajón y el entrepaño fijo hasta el borde, donde pasa la gola.
   * La caja se hace más baja y el entrepaño se mete lo del perfil. Los frentes no cambian.
   */
  function librarGola() {
    const golas = piezas.filter((p) => p.rol === 'gola').map((p) => p.caja), L = BIBLIOTECA.libreGola;
    const anotar = (p: Pieza) => ajustes.push({ id: p.id, ancho: p.ancho });
    for (const p of piezas) if (p.rol === 'cierre') {
      const g = golas.find((q) => seCruzan(p.caja, q, 0.2));
      if (!g) continue;
      anotar(p);
      p.caja = { ...p.caja, dz: g.z - p.caja.z }; p.ancho = red1(p.caja.dz);
      notas.push(`«${p.nombre}» va ${mm(GOLA.C.fondo)} mm metido por delante, para que pase la gola.`);
    }
    let baja = 0;
    for (const cajon of new Set(piezas.flatMap((p) => (p.rol === 'cajonCostado' && p.abre?.como === 'cajon' ? p.abre.cajon : [])))) {
      const suyas = piezas.filter((p) => p.abre?.como === 'cajon' && p.abre.cajon === cajon && p.rol.startsWith('cajon')), c = suyas.find((p) => p.rol === 'cajonCostado')!.caja;
      let y0 = c.y, y1 = c.y + c.dy;
      for (const g of golas) {
        if (g.z >= c.z + c.dz || g.x >= c.x + c.dx || g.x + g.dx <= c.x) continue;
        if (g.y + g.dy / 2 > c.y + c.dy / 2) y1 = Math.min(y1, g.y - L); else y0 = Math.max(y0, g.y + g.dy + L);
      }
      const sube = y0 - c.y, menos = c.dy - (y1 - y0);
      if (menos < 0.05) continue;
      if (y1 - y0 < REGLAS.cajaMinima) { error(`Con gola, una caja de cajón queda de ${mm(Math.max(0, y1 - y0))} mm de alto y no sirve. Quite cajones, dele más alto o escoja manija.`); return; }
      const [i, nivel, k] = cajon.split('-').map(Number), z = m.zonas[i]?.niveles[nivel];
      if (z?.cubertero && k === z.cajones - 1 && y1 - y0 < 49 + c.dx) error(`La bandeja de cubiertos mide 49 mm y no cabe en el cajón de arriba con la gola. Dele más alto o quítela.`);
      for (const p of suyas) {
        if (p.rol === 'cajonFondo') { p.caja = { ...p.caja, y: p.caja.y + sube }; continue; }
        anotar(p);
        p.caja = { ...p.caja, y: y0, dy: y1 - y0 }; p.ancho = red1(y1 - y0);
      }
      for (const q of equipos) if (q.cajon === cajon) q.caja = { ...q.caja, y: q.caja.y + sube, dy: q.caja.dy - menos };
      baja = Math.max(baja, menos);
    }
    if (baja) notas.push(`Las cajas de cajón ya vienen más bajas, hasta ${mm(baja)} mm, y quedan a ${mm(L)} mm de la gola. Pruebe un cajón antes de cortar los demás.`);
    if (baja) confirmar.push({ texto: 'Voy a cortar primero un solo cajón y a probarlo con la gola y el riel puestos.' });
  }

  /** Costados, frentes, espaldar y fondo de un cajón. */
  function cajaCajon(i: number, cajon: string, dentro: Rect, Fz: number, riel: number, yb: number, hb: number) {
    const H = m.holguras, ec = Math.min(e, REGLAS.espesorCajonMax), wCaja = dentro.x1 - dentro.x0 - 2 * H.rielLado, wDentro = wCaja - 2 * ec;
      const abre = { como: 'cajon' as const, cajon, recorrido: riel * 0.75 };
      const xb = dentro.x0 + H.rielLado;
      const zb = Fz - riel;
      const base = { zona: i, abre };
      [xb, xb + wCaja - ec].forEach((x) => pieza('cajonCostado', 'Cajón: costado', { x, y: yb, z: zb, dx: ec, dy: hb, dz: riel }, 'dz', 'dy', FRENTE, base));
      pieza('cajonFrente', 'Cajón: frente interior', { x: xb + ec, y: yb, z: Fz - ec, dx: wDentro, dy: hb, dz: ec }, 'dx', 'dy', FRENTE, base);
      pieza('cajonAtras', 'Cajón: espaldar', { x: xb + ec, y: yb, z: zb, dx: wDentro, dy: hb, dz: ec }, 'dx', 'dy', FRENTE, base);
      if (m.fondoCajon === 'grueso') {
        pieza('cajonFondo', 'Cajón: fondo', { x: xb + ec, y: yb, z: zb + ec, dx: wDentro, dy: ec, dz: riel - 2 * ec }, 'dx', 'dz', SIN, base);
      } else {
        const r = R.ranura;
        const ef = t > 0 && t < 10 ? t : 6;
        pieza('cajonFondo', 'Cajón: fondo', { x: xb + ec - r, y: yb + 10, z: zb + ec - r, dx: wDentro + 2 * r, dy: ef, dz: riel - 2 * ec + 2 * r }, 'dx', 'dz', SIN, { ...base, enRanura: true });
      }
      return abre;
  }

  function frente(rol: 'puerta' | 'frenteCajon' | 'frenteFijo', nombre: string, caja: Caja3D, extra: Partial<Pieza>) {
    const parada = m.vetaFrente === 'vertical';
    pieza(rol, nombre, caja, parada ? 'dy' : 'dx', parada ? 'dx' : 'dy', CUATRO, { vista: true, material: m.materialFrente, ...extra });
  }

  function fijo(r: Rect, i: number) {
    frente('frenteFijo', 'Frente fijo', { x: r.x0, y: r.y0, z: F, dx: r.x1 - r.x0, dy: r.y1 - r.y0, dz: m.espesorFrente }, { zona: i });
  }

  function puertas(z: Nivel, i: number, donde: string, fr: Rect, suelta: boolean | ((lado: 'izq' | 'der') => boolean) = false) {
    const J = m.holguras.junta, Jv = gola ? GOLA.C.descuento : J;
    if (z.falso) { fijo({ ...fr, y0: fr.y1 - z.falso }, i); fr = { ...fr, y1: fr.y1 - z.falso - Jv }; if (gola) perfil('C', xs[i].x0, xs[i].x1 - xs[i].x0, fr.y1 + (Jv - GOLA.C.alto) / 2); }
    if (z.ciego) {
      const { lado, puerta } = z.ciego, ancho = puerta ? fr.x1 - fr.x0 - J - puerta : z.ciego.ancho;
      if (ancho < 40) { error(`La puerta de ${mm(puerta!)} mm no deja frente fijo${donde}: ensanche el mueble.`); return; }
      fijo(lado === 'izq' ? { ...fr, x1: fr.x0 + ancho } : { ...fr, x0: fr.x1 - ancho }, i);
      fr = lado === 'izq' ? { ...fr, x0: fr.x0 + ancho + J } : { ...fr, x1: fr.x1 - ancho - J };
    }
    if (fr.x1 - fr.x0 < 100 || fr.y1 - fr.y0 < 100) { error(`El frente fijo no deja sitio para la puerta${donde}.`); return; }
    const w = (fr.x1 - fr.x0 - (z.puertas - 1) * m.holguras.junta) / z.puertas;
    const h = fr.y1 - fr.y0;
    if (w < 100 || h < 100) { error(`Las puertas${donde} quedarían de ${mm(w)} × ${mm(h)} mm: son muy pequeñas.`); return; }
    if (z.sube) { suben(z.sube, z, i, donde, fr, w, h); return; }
    for (let k = 0; k < z.puertas; k++) {
      // la puerta de una esquina se cuelga del costado, no del frente fijo
      const lado = z.puertas === 2 ? (k === 0 ? 'izq' : 'der') : z.ciego ? (z.ciego.lado === 'izq' ? 'der' : 'izq') : z.bisagra;
      const x = fr.x0 + k * (w + m.holguras.junta);
      const largo = Math.min(160, h * 0.4);
      // la manija queda a la mano: abajo en los altos, arriba en los bajos
      const centro = m.y + fr.y0 + h / 2;
      const yManija = m.y + fr.y0 > 1200 ? fr.y0 + 50 + largo / 2
        : h > 1200 ? Math.min(fr.y1, Math.max(fr.y0, 1050 - m.y))
          : centro < 1100 ? fr.y1 - 50 - largo / 2 : fr.y0 + 50 + largo / 2;
      frente('puerta', 'Puerta', { x, y: fr.y0, z: F, dx: w, dy: h, dz: m.espesorFrente }, {
        ...deVidrio(z, w, h), zona: i, abre: { como: 'puerta', bisagra: lado },
        manija: m.apertura === 'manija' ? { x: lado === 'izq' ? x + w - 40 : x + 40, y: yManija, sentido: 'vertical', largo } : undefined,
      });
      // sobre una división compartida la puerta tapa solo la mitad del tablero
      const compartida = typeof suelta === 'function' ? suelta(lado) : !suelta && (lado === 'izq' ? i > 0 && !m.zonas[i - 1].hueco : i < n - 1 && !m.zonas[i + 1].hueco);
      accesorio(nombreBisagra(marca, compartida ? 'semiacodada' : 'recta', m.apertura === 'push'), bisagrasPara(h, w, R.anchoPuertaMax, marca));
      tirador(h > 1600 ? 2 : 1);
    }
    if (w > R.anchoPuertaMax) aviso(`La puerta${donde} mide ${mm(w)} mm de ancho: pesa mucho para las bisagras. Mejor ponga dos.`);
    if (w < (z.puertas === 2 ? 200 : 140)) aviso(`${z.puertas === 2 ? 'Las puertas' : 'La puerta'}${donde} de ${mm(w)} mm ${z.puertas === 2 ? 'son muy angostas' : 'es muy angosta'}.`);
  }

  /** La puerta de vidrio se manda a hacer: no sale de la lámina. */
  function deVidrio(z: Nivel, w: number, h: number): Partial<Pieza> {
    if (!z.vidrio) return {};
    accesorio('Puerta de vidrio con marco', (w * h) / 1e6, 'm²');
    return { material: 'vidrio', fueraDeCorte: true };
  }

  function suben(modo: NonNullable<Nivel['sube']>, z: Nivel, i: number, donde: string, fr: Rect, w: number, h: number) {
    const J = m.holguras.junta, hojas = modo === 'plegable' ? 2 : 1, hh = (h - (hojas - 1) * J) / hojas;
    // en la biblioteca las dos hojas se parten en la mitad de la caja
    const altos = linea && hojas === 2 ? [fr.y1 - yTecho / 2 - J, yTecho / 2 - fr.y0] : [hh, hh];
    const q = elevablePara(modo, h, w, F - zi, marca);
    if (!q) aviso(`Ningún elevable conocido sirve para una puerta de ${mm(h)} × ${mm(w)} mm${donde}. Cambie el alto o busque el herraje antes de cortar.`);
    for (let k = 0; k < z.puertas; k++) {
      const x = fr.x0 + k * (w + J);
      for (let j = 0; j < hojas; j++) {
        const y = j ? fr.y0 : fr.y1 - altos[0], abajo = j === hojas - 1, hh = altos[j];
        // la biblioteca cuenta también las bisagras de cada hoja
        if (linea) accesorio(nombreBisagra(marca, 'recta', m.apertura === 'push'), hh > 700 ? 3 : 2);
        frente('puerta', 'Puerta', { x, y, z: F, dx: w, dy: hh, dz: m.espesorFrente }, {
          ...deVidrio(z, w, hh), zona: i, abre: { como: 'sube', modo, hoja: j as 0 | 1 },
          manija: abajo && m.apertura === 'manija' ? { x: x + w / 2, y: y + 40, sentido: 'horizontal', largo: Math.min(160, w * 0.5) } : undefined,
        });
      }
      if (q) accesorio(q.nombre, q.cantidad);
      if (hojas === 2) accesorio('Bisagra entre hojas plegables', 2);
      tirador();
    }
    pedir(`Puerta que sube${donde}: pesa ${mm(pesoPuerta(h, w, m.espesorFrente))} kg. Escoja con ese peso la fuerza del elevable.`);
  }

  /** Horno o microondas dentro del mueble. Hasta 600 va directo; hasta 630, con refuerzos; más ancho, con panel. */
  function nicho(z: Nivel, i: number, donde: string, d: Rect, fr: Rect, ultimo: boolean) {
    const f = FICHAS[z.equipo ?? ''];
    if (!f?.hueco) { error(`Escoja qué equipo va${donde}.`); return; }
    const W = d.x1 - d.x0, afuera = W + 2 * e, y1 = ultimo ? Math.min(d.y1, tope) : d.y1, H = y1 - d.y0;
    if (W < f.hueco.ancho - 0.5 || H < f.alto - 0.5) { error(`${f.nombre}: no cabe${donde}. Necesita ${mm(f.hueco.ancho)} de ancho por dentro y ${mm(f.alto)} de alto; hay ${mm(W)} × ${mm(H)}.`); return; }
    if (F - (m.trasero === 'ninguno' ? 0 : zi) < f.fondo) aviso(`${f.nombre}: pide ${mm(f.fondo)} mm de fondo y hay ${mm(F - zi)}. Quite el trasero o aumente el fondo.`);
    // debajo del mesón va pegado arriba; en una torre se apoya en su entrepaño
    const y = (parados || (bajo && bajoEstufa)) && ultimo ? y1 - f.alto : d.y0, sube = y - d.y0, conPanel = !!z.panel || afuera > NICHO.refuerzos + 0.5;
    const ef = m.espesorFrente, zPieza = Math.max(zi, m.trasero === 'ninguno' ? zAtras + e : 0);
    if (bajo && !conPanel && f.tipo === 'horno') { hornoDebajo(z.equipo!, i, donde, d, afuera); return; }
    if (sube > e + 1 && !bajo) pieza('cierre', 'Repisa del horno', { x: d.x0, y: y - e, z: zPieza, dx: W, dy: e, dz: F - (conPanel ? ef : 0) - zPieza }, 'dx', 'dz', FRENTE, { zona: i });
    if (conPanel) {
      pieza('panelEquipo', `Panel para ${f.tipo}`, { x: d.x0, y: d.y0, z: F - ef, dx: W, dy: bajo ? d.y1 - d.y0 : H, dz: ef }, 'dy', 'dx', SIN, { vista: true, material: m.materialFrente, zona: i });
      if (bajo) pedir('El horno se fija por sus pestañas al panel: confirme el calado y los tornillos con su ficha.');
      notas.push(`Panel para ${f.tipo}${donde}: calado de ${mm(f.hueco.ancho)} de ancho × ${mm(f.hueco.alto)} de alto, a ${mm((W - f.hueco.ancho) / 2)} de cada lado y a ${mm(sube + (f.alto - f.hueco.alto) / 2)} del borde de abajo.`);
    } else {
      if (afuera > NICHO.directo + 0.5) for (const x of [d.x0, d.x1 - e]) pieza('refuerzo', `Refuerzo para ${f.tipo}`, { x, y, z: F - NICHO.refuerzo, dx: e, dy: Math.min(f.alto, y1 - y), dz: NICHO.refuerzo }, 'dy', 'dz', FRENTE, { zona: i });
      if (y - fr.y0 >= NICHO.tira) fijo({ ...fr, y1: y - 2 }, i);
      if (fr.y1 - y - f.alto >= NICHO.tira) fijo({ ...fr, y0: y + f.alto + 2 }, i);
    }
    equipos.push({ tipo: f.tipo, nombre: f.nombre, caja: { x: (d.x0 + d.x1 - f.ancho) / 2, y, z: F + ef - f.fondo, dx: f.ancho, dy: f.alto, dz: f.fondo } });
    confirmarFicha(z.equipo!);
  }

  /** Horno en un bajo de la biblioteca: contra el mesón, entre dos amarres parados al frente. */
  function hornoDebajo(id: string, i: number, donde: string, d: Rect, afuera: number) {
    const f = FICHAS[id], A0 = BIBLIOTECA.amarreHorno, arriba = Math.max(A0.arriba, bajoEstufa), abajo = Math.max(A0.arriba, A0.suma - arriba);
    const libre = d.y1 - d.y0 - arriba - abajo, r = afuera > NICHO.directo + 0.5 ? e : 0;
    if (libre < f.hueco!.alto - 10) { error(`${f.nombre}: no cabe${donde}. Entre los dos amarres quedan ${mm(libre)} mm y pide ${mm(f.hueco!.alto)}. Suba el alto del mueble.`); return; }
    if (r) for (const x of [d.x0, d.x1 - e]) pieza('refuerzo', 'Refuerzo para horno', { x, y: d.y0, z: F - NICHO.refuerzo, dx: e, dy: d.y1 - d.y0, dz: NICHO.refuerzo }, 'dy', 'dz', FRENTE, { zona: i });
    for (const [y, dy] of [[d.y0, A0.arriba], [d.y1 - arriba, arriba]]) pieza('amarre', 'Amarre del horno', { x: d.x0 + r, y, z: F - e, dx: d.x1 - d.x0 - 2 * r, dy, dz: e }, 'dx', 'dy', FRENTE, { zona: i });
    equipos.push({ tipo: f.tipo, nombre: f.nombre, caja: { x: (d.x0 + d.x1 - f.ancho) / 2, y: d.y0 + abajo + (libre - f.alto) / 2, z: F + m.espesorFrente - f.fondo, dx: f.ancho, dy: f.alto, dz: f.fondo } });
    if (libre < f.hueco!.alto) pedir(`El hueco del horno queda de ${mm(d.x1 - d.x0)} × ${mm(libre)} mm y la ficha nombra ${mm(f.hueco!.ancho)} × ${mm(f.hueco!.alto)}: confírmelo con la del horno que se compre.`);
    confirmarFicha(id);
  }

  function extraible(z: Nivel, i: number, k: number, d: Rect, fr: Rect) {
    const q = EXTRAIBLES[z.extraible ?? 'canecas'], w = fr.x1 - fr.x0, h = fr.y1 - fr.y0, cajon = `${i}-${k}-0`;
    frente('frenteCajon', 'Frente del extraíble', { x: fr.x0, y: fr.y0, z: F, dx: w, dy: h, dz: m.espesorFrente }, {
      zona: i, abre: { como: 'cajon', cajon, recorrido: (F - zi) * 0.75 },
      manija: m.apertura === 'manija' ? { x: fr.x0 + w / 2, y: fr.y1 - 60, sentido: 'horizontal', largo: Math.min(160, w * 0.5) } : undefined,
    });
    if (linea) {
      const riel = rielPara(F - zi - m.holguras.rielFondo - e, marca), hb = d.y1 - d.y0 - BIBLIOTECA.cajon, ec = Math.min(e, REGLAS.espesorCajonMax), wDentro = d.x1 - d.x0 - 2 * m.holguras.rielLado - 2 * ec;
      if (riel === null) { error('No cabe el riel del extraíble. Aumente el fondo del mueble.'); return; }
      if (wDentro < 40 || hb < REGLAS.cajaMinima) { error(`El espacio es muy pequeño para el extraíble (${mm(d.x1 - d.x0)} mm por dentro).`); return; }
      cajaCajon(i, cajon, d, F, riel, d.y0 + 8, hb);
      accesorio(nombreRiel(marca, riel, m.apertura === 'push'), 1, 'par');
      const sinPush = faltaRielPush(marca, riel, m.apertura === 'push');
      if (sinPush) aviso(sinPush);
      equipos.push({ tipo: z.extraible ?? 'canecas', nombre: q.nombre, cajon, tapado: true, caja: { x: d.x0 + m.holguras.rielLado + ec + 1, y: d.y0 + 8 + ec + 1, z: F - riel + ec + 1, dx: wDentro - 2, dy: hb - ec - 40, dz: riel - 2 * ec - 2 } });
    } else equipos.push({ tipo: z.extraible ?? 'canecas', nombre: q.nombre, cajon, tapado: true, caja: { x: d.x0 + 15, y: d.y0 + 20, z: zi + 20, dx: d.x1 - d.x0 - 30, dy: Math.min(d.y1, tope) - d.y0 - 60, dz: F - zi - 30 } });
    accesorio(`${q.kit} para ${mm(d.x1 - d.x0)} mm`, 1);
    tirador();
    pedir(`${q.kit}: compre el herraje antes de cortar y confirme el ancho libre (${mm(d.x1 - d.x0)} mm).`);
  }

  /** Dónde se apoya, cuánto mide y qué falta saber de la nevera. Las medidas son de su ficha. */
  function nichoDeNevera(q: NichoNevera, declarado: boolean, d: Rect) {
    const W = d.x1 - d.x0, H = d.y1 - d.y0, piso = m.y + d.y0, falta = faltaNevera(q);
    notas.push(`Nicho de la nevera: ${mm(W)} de ancho × ${mm(H)} de alto × ${mm(F)} de fondo. Empieza ${piso < 1 ? 'en el piso' : `a ${mm(piso)} mm del piso`} y termina a ${mm(m.y + d.y1)}.`);
    if (piso >= 1) confirmar.push({ texto: 'La nevera va encima de la base: ya revisé que la base aguanta su peso.' });
    if (piso >= 1) aviso(`La nevera queda elevada: a ${mm(piso)} mm del piso, encima de la base. ${declarado && q.modo === 'elevada' ? `Así se escogió${q.porque.trim() ? `: ${q.porque.trim().replace(/\.$/, '')}` : ''}. Confirme que la base aguanta el peso.` : 'Para apoyarla en el piso, escoja «En el piso» en su nivel; si va así, escoja «Elevada».'}`);
    if (falta.length) notas.push(`Nevera: falta ${falta.join(' y ')}. Salen de su ficha; sin eso no se sabe si cabe.`);
    if (q.ancho !== null && q.alto !== null && q.fondo !== null) {
      const lados = q.lados ?? 0, arriba = q.arriba ?? 0, atras = q.atras ?? 0;
      if (q.ancho + 2 * lados > W + 0.5) error(`La nevera no cabe de ancho: con su aire necesita ${mm(q.ancho + 2 * lados)} mm y el nicho tiene ${mm(W)}.`);
      if (q.alto + arriba > H + 0.5) error(`La nevera no cabe de alto: con su aire necesita ${mm(q.alto + arriba)} mm y el nicho tiene ${mm(H)}.`);
      notas.push(`Nevera de ${mm(q.ancho)} × ${mm(q.alto)} × ${mm(q.fondo)} mm. En el nicho sobran ${mm((W - q.ancho) / 2)} mm a cada lado y ${mm(H - q.alto)} arriba.${q.atras === null ? '' : ` Va a ${mm(atras)} mm de la pared y ${q.fondo + atras > F ? `sale ${mm(q.fondo + atras - F)} mm del mueble` : 'no sale del mueble'}.`}`);
      equipos.push({ tipo: 'nevera', nombre: 'Nevera', caja: { x: d.x0 + (W - q.ancho) / 2, y: d.y0, z: atras, dx: q.ancho, dy: q.alto, dz: q.fondo } });
    }
  }

  /** Sellado y protector, con la cantidad que sale de las piezas. Sin recorte conocido no se inventa su largo. */
  function humeda(r: { ancho: number; fondo: number } | null) {
    const h = m.humeda, b = piezas.find((p) => p.rol === 'base');
    if (!h) return;
    if (h.base === 'si' && b) { accesorio(`Sellado de la base: ${h.sellador.trim() || 'sellador por definir'}`, (2 * (b.largo + b.ancho)) / 1000, 'm'); notas.push('Sellado de la base: se cuenta todo el borde de la base.'); }
    if (h.recortes === 'si' && !r) { accesorio(`Sellado de recortes: ${h.sellador.trim() || 'sellador por definir'}`, 1, 'und'); notas.push('Sellado de recortes: el largo sale de la ficha del lavamanos y de los pasos de tubos.'); }
    if (h.recortes === 'si' && r) { accesorio(`Sellado de recortes: ${h.sellador.trim() || 'sellador por definir'}`, (2 * (r.ancho + r.fondo)) / 1000, 'm'); notas.push('Sellado de recortes: se cuenta el borde del recorte del mesón. Los pasos de tubos se sellan igual, según el sitio.'); }
    if ((h.protector === 'aluminio' || h.protector === 'otro') && b) accesorio(`Protector${h.protector === 'aluminio' ? ' de aluminio' : `: ${h.otro.trim() || 'por definir'}`}, para base de ${mm(Wi)} × ${mm(F - zi)} mm`, 1);
  }

  function equipoEnMeson() {
    const f = enMeson, r = m.enMeson!.recorte ?? f?.recorte;
    if (!f || !r) { error('No se conoce el equipo del mesón. Escójalo otra vez.'); return; }
    // centrado sobre el horno, si lo hay
    const j = m.zonas.findIndex((z) => z.niveles.some((q) => q.contenido === 'equipo'));
    const cx = j >= 0 ? (xs[j].x0 + xs[j].x1) / 2 : A / 2, nombre = f.tipo === 'cubierta' ? 'La estufa' : 'El lavaplatos';
    const z0 = Math.min(EN_MESON.atras + Math.max(0, f.fondo - r.fondo) / 2, F - (bajo && gola ? GOLA.L.fondo : e) - 1 - r.fondo);
    if (z0 < zAtras + (parados || refuerzoBajo ? e : 0)) error(`${nombre} no cabe de fondo: el recorte es de ${mm(r.fondo)} mm. Aumente el fondo del mueble o escoja otro equipo.`);
    const j0 = j >= 0 ? xs[j].x0 : e, j1 = j >= 0 ? xs[j].x1 : A - e;
    const pasa = Math.max(j0 - (cx - r.ancho / 2), cx + r.ancho / 2 - j1);
    if (pasa > 0.5) {
      // una estufa puede morder la punta de arriba de los costados; un lavaplatos no, porque baja
      if (linea && f.tipo === 'lavaplatos' && f.sobreponer && r.ancho <= A - 20) notas.push(`El recorte del lavaplatos pasa ${mm(pasa)} mm sobre cada costado: rebaje ahí el borde de arriba.`);
      else if (f.tipo === 'lavaplatos' || r.ancho > A - 20) error(`${nombre} no cabe: el recorte es de ${mm(r.ancho)} mm y por dentro hay ${mm(j1 - j0)}. Ensanche el mueble.`);
      else notas.push(`El recorte de la estufa pasa ${mm(pasa)} mm sobre los tableros de los lados: rebájelos arriba ${mm(f.alto + 10)} mm.`);
    }
    if (techo === 'tapa') error(`${nombre} choca con la tapa completa: en «Cómo se arma» ponga dos amarres.`);
    if (m.cubierta === 'ninguna') aviso(`${nombre} necesita un mesón encima de este mueble.`);
    notas.push(`Mesón: recorte de ${mm(r.ancho)} de ancho × ${mm(r.fondo)} de fondo, a ${mm(z0)} de la pared y con el centro a ${mm(cx)} del borde izquierdo del mueble (${f.nombre}).`);
    if (f.tipo === 'lavaplatos') {
      humeda(r);
      const debajo = m.zonas.some((z) => { const q = z.niveles[z.niveles.length - 1]; return q.entrepanos > 0 && !z.hueco; });
      if (debajo) aviso('Debajo del lavaplatos van el desagüe y la llave: quite los entrepaños de arriba.');
    }
    if (!m.enMeson!.recorte) confirmarFicha(m.enMeson!.ficha);
    equipos.push({ tipo: f.tipo, nombre: f.nombre, caja: { x: cx - f.ancho / 2, y: m.alto, z: z0 - (f.fondo - r.fondo) / 2, dx: f.ancho, dy: 12, dz: f.fondo } });
  }

  /** Piezas que cierran la línea: no son una caja. */
  function remate() {
    const colgado = m.apoyo === 'colgado', zoc = colgado ? 0 : m.zocalo, ef = m.espesorFrente, H = m.holguras, borde = linea ? 0 : H.borde;
    const deFrente = { vista: true, material: m.materialFrente };
    if (m.remate === 'rincon') { rincon(zoc, ef); return; }
    cubierta();
    if (m.remate !== 'panel' && m.remate !== 'relleno' && m.remate !== 'tapon') { otrosRemates(zoc, ef, deFrente); return; }
    if (m.remate === 'panel') {
      pieza('panel', 'Panel lateral', { x: 0, y: 0, z: 0, dx: A, dy: yTecho, dz: F + (linea ? BIBLIOTECA.detrasPanel : ef) }, 'dy', 'dz', { l1: true, l2: false, a1: m.cubierta === 'ninguna', a2: colgado }, { vista: true, material: m.materialFrente });
      return;
    }
    if (m.remate === 'relleno') {
      pieza('panel', 'Relleno', { x: 0, y: zoc + borde, z: F, dx: A, dy: yTecho - zoc - 2 * borde, dz: ef }, 'dy', 'dx', FRENTE, { vista: true, material: m.materialFrente });
      if (linea || A >= e) pieza('liston', 'Listón del relleno', { x: 0, y: zoc + borde, z: F - 60, dx: e, dy: yTecho - zoc - 2 * borde, dz: 60 }, 'dy', 'dz', SIN);
      notas.push('El relleno se ajusta en obra: el canto va del lado de la puerta y el otro lado se recorta contra la pared.');
    } else {
      pieza('panel', 'Tapón de esquina', { x: m.zonas[0].niveles[0].bisagra === 'der' ? 0 : A - e, y: 0, z: 0, dx: e, dy: yTecho, dz: F }, 'dy', 'dz', FRENTE);
      notas.push('El rincón queda cerrado. Al lado del tapón ponga un relleno de 50 a 100 mm, para que abran las puertas y los cajones de las dos paredes.');
    }
    if (zoc > 0 && m.remate === 'relleno') pieza('zocalo', 'Zócalo', { x: 0, y: 0, z: F - m.retiroZocalo - e, dx: A, dy: zoc, dz: e }, 'dx', 'dy', FRENTE, { vista: true, material: m.materialFrente });
  }

  function otrosRemates(zoc: number, ef: number, deFrente: Partial<Pieza>) {
    const TODO: Cantos = CUATRO;
    if (m.remate === 'barra') {
      pieza('panel', 'Costado de apoyo de la barra', { x: 0, y: 0, z: 0, dx: A, dy: yTecho, dz: e }, 'dx', 'dy', { ...SIN, a1: true, a2: true }, deFrente);
      accesorio('Ménsula metálica para la barra, de 370 mm', 2);
      if (F < 370) error('Las ménsulas de la barra miden 370 mm: la barra debe tener al menos ese fondo.');
      if (A > 1200) pedir('La biblioteca pone dos ménsulas. En una barra tan larga confirme cuántas necesita.', 'Cuántas ménsulas');
      notas.push('Deje 60 cm por puesto.');
    } else if (m.remate === 'listones') {
      const { ancho, luz } = BIBLIOTECA.liston, cuantos = Math.floor((A + luz) / (ancho + luz)), sobra = (A - cuantos * ancho - (cuantos - 1) * luz) / 2;
      pieza('panel', 'Tablero base de los listones', { x: 0, y: 0, z: 0, dx: A, dy: yTecho, dz: e }, 'dy', 'dx', TODO, deFrente);
      for (let k = 0; k < cuantos; k++) pieza('liston', 'Listón', { x: sobra + k * (ancho + luz), y: 0, z: e, dx: ancho, dy: yTecho, dz: e }, 'dy', 'dx', TODO, deFrente);
    } else if (m.remate === 'cabecera') {
      const alto = (yTecho - 100 - 4 * e) / 3, der = m.zonas[0].niveles[0].bisagra === 'der', x = der ? 0 : e;
      pieza('panel', 'Respaldo de la cabecera', { x: der ? A - e : 0, y: 0, z: 0, dx: e, dy: yTecho, dz: F }, 'dy', 'dz', FRENTE, deFrente);
      for (let k = 0; k < 4; k++) {
        const y = 100 + k * (alto + e);
        pieza('entrepano', 'Repisa curva', { x, y, z: 0, dx: A - e, dy: e, dz: F }, 'dz', 'dx', { l1: true, l2: false, a1: true, a2: true }, deFrente);
        if (k < 3) pieza('division', 'Paral de la cabecera', { x: der ? A - e - (A - 58) : e, y: y + e, z: (F - e) / 2, dx: A - 58, dy: alto, dz: e }, 'dy', 'dx', FRENTE, deFrente);
      }
      pedir('Las repisas van al corte rectas y después se les redondean las dos esquinas de afuera. La biblioteca no dice el radio: confírmelo.', 'Radio de las esquinas');
    } else if (m.remate === 'respaldo') {
      pieza('panel', 'Panel de espalda', { x: 0, y: 0, z: 0, dx: A, dy: yTecho, dz: F }, 'dy', 'dx', TODO, deFrente);
      notas.push('Atornille el panel desde adentro de los muebles de la isla.');
    } else if (m.remate === 'repisa') {
      pieza('panel', 'Repisa', { x: 0, y: 0, z: 0, dx: A, dy: m.alto, dz: F }, 'dx', 'dz', TODO, deFrente);
      accesorio('Soporte oculto para repisa', A > 1000 ? 4 : 2);
      pedir('Confirme el peso que aguanta el soporte y que la pared sirva para anclarlo.');
    } else {
      const arriba = yTecho - (gola ? GOLA.L.descuento - m.holguras.borde : BIBLIOTECA.sinGola), y = zoc + m.holguras.borde, w = A - 2 * m.holguras.borde;
      equipos.push({ tipo: 'lavavajillas', nombre: 'Lavavajillas para panelar', tapado: true, caja: { x: 2, y: 0, z: 0, dx: A - 4, dy: yTecho - 5, dz: F - 5 } });
      frente('frenteFijo', 'Frente del lavavajillas', { x: m.holguras.borde, y, z: F, dx: w, dy: arriba - y, dz: ef }, { zona: 0, manija: m.apertura === 'manija' ? { x: A / 2, y: arriba - 60, sentido: 'horizontal', largo: 160 } : undefined });
      if (m.apertura === 'manija') accesorio('Manija', 1);
      pieza('zocalo', 'Zócalo', { x: 0, y: 0, z: F + 1 - m.retiroZocalo - e, dx: A, dy: zoc, dz: e }, 'dx', 'dy', FRENTE, { ...deFrente, fueraDeCorte: false });
      equipos[equipos.length - 1].caja.dz = F - m.retiroZocalo - e;
      pedir('Solo sirve para un lavavajillas de los que llevan panel. Confirme en su ficha el alto y el peso del frente, los tornillos y el zócalo.');
      if (gola) notas.push('La gola de los muebles vecinos pasa corrida por encima de este frente.');
    }
  }

  /** Rincón cerrado: dos rellenos en ángulo que separan los frentes de las dos paredes. */
  function rincon(zoc: number, ef: number) {
    const ala = 72, x = A - ala - ef, z = F - ala - ef, h = yTecho - zoc, deFrente = { vista: true, material: m.materialFrente };
    if (x < 250 || z < 250) { error('El rincón es muy pequeño para la línea de muebles que llega a él.'); return; }
    if (m.cubierta !== 'ninguna') {
      const deTablero = m.cubierta === 'tablero', px = x + m.vueloCubierta, pz = z + m.vueloCubierta, extra = { vista: true, material: deTablero ? m.materialFrente : 'piedra', fueraDeCorte: !deTablero };
      pieza('cubierta', deTablero ? 'Cubierta' : 'Cubierta de piedra', { x: 0, y: yTecho, z: 0, dx: A, dy: m.espesorCubierta, dz: pz }, 'dx', 'dz', SIN, extra);
      pieza('cubierta', deTablero ? 'Cubierta' : 'Cubierta de piedra', { x: 0, y: yTecho, z: pz, dx: px, dy: m.espesorCubierta, dz: F - pz }, 'dx', 'dz', SIN, { ...extra, ...(deTablero ? {} : { id: 'cubierta1-0' }) });
      if (!deTablero) accesorio('Cubierta de piedra', (A * pz + px * (F - pz)) / 1e6, 'm²');
    }
    pieza('panel', 'Relleno del rincón', { x, y: zoc, z, dx: ala + ef, dy: h, dz: ef }, 'dy', 'dx', FRENTE, deFrente);
    pieza('panel', 'Relleno del rincón', { x, y: zoc, z: z + ef, dx: ef, dy: h, dz: ala }, 'dy', 'dz', FRENTE, deFrente);
    pieza('liston', 'Listón del relleno', { x: A - e, y: zoc, z: z - 60, dx: e, dy: h, dz: 60 }, 'dy', 'dz', SIN);
    pieza('liston', 'Listón del relleno', { x: x - 60, y: zoc, z: F - e, dx: 60, dy: h, dz: e }, 'dy', 'dx', SIN);
    if (zoc > 0) {
      const u = x - m.retiroZocalo, v = z - m.retiroZocalo;
      pieza('zocalo', 'Zócalo', { x: u, y: 0, z: v, dx: A - u, dy: zoc, dz: e }, 'dx', 'dy', FRENTE, deFrente);
      pieza('zocalo', 'Zócalo', { x: u, y: 0, z: v + e, dx: e, dy: zoc, dz: F - v - e }, 'dz', 'dy', FRENTE, deFrente);
    }
    notas.push(`Los muebles vecinos arrancan a ${mm(A)} mm del rincón por una pared y a ${mm(F)} por la otra. El espacio de adentro no se usa.`);
  }

  function entrepanos(z: Nivel, i: number, donde: string, x0: number, W: number, libre: ZonaCalculada['niveles'][number]) {
    const H = libre.y1 - libre.y0;
    const pos = posicionesEntrepanos(z, H, e);
    const fuera = pos.some((p, k) => p < 0 || p + e > H + 0.05 || (k > 0 && p < pos[k - 1] + e));
    if (fuera) {
      error(z.posiciones && z.posiciones.length === z.entrepanos
        ? `Los entrepaños${donde} se montan entre ellos o se salen: el espacio tiene ${mm(H)} mm de alto. Corrija las alturas o use «repartir parejo».`
        : `${z.entrepanos} entrepaños no caben en ${mm(H)} mm de alto${donde}.`);
      return;
    }
    const g = m.holguras;
    const retiro = g.entrepanoRetiro + (comoMueble && (z.contenido === 'puertas' || z.tras) ? BIBLIOTECA.retiroPuerta : 0);
    if (linea && z.ciego && pos.length) {
      // va solo del lado de la puerta, como si hubiera una división en la junta
      const parte = z.ciego.puerta ? z.ciego.puerta + g.borde + g.junta / 2 : A - g.borde - g.junta / 2 - z.ciego.ancho, ancho = parte - 1.5 * e;
      if (z.ciego.lado === 'izq') x0 = x0 + W - ancho;
      W = ancho;
      pedir('El entrepaño de la esquina va solo del lado de la puerta: la biblioteca no dice en qué se apoya por el lado ciego. Confírmelo con el taller.', 'En qué se apoya');
    }
    pos.forEach((p) => {
      pieza('entrepano', 'Entrepaño', { x: x0 + g.entrepanoLado, y: libre.y0 + p, z: zi, dx: W - 2 * g.entrepanoLado, dy: e, dz: F - zi - retiro }, 'dx', 'dz', FRENTE, { zona: i });
      accesorio('Soporte de entrepaño', 4);
    });
    const topes = [...pos.map((p) => ({ y0: p, y1: p + e })), { y0: H, y1: H }];
    let y = 0;
    for (const s of topes) { libre.huecos.push({ y0: libre.y0 + y, y1: libre.y0 + s.y0 }); y = s.y1; }
    const chico = Math.min(...libre.huecos.map((h) => h.y1 - h.y0));
    if (pos.length && chico < 100) aviso(`Entre dos entrepaños${donde} quedan solo ${mm(chico)} mm.`);
    if (pos.length && W > (R.luzEntrepano ?? luzMaximaEntrepano(e))) aviso(`Los entrepaños${donde} tienen ${mm(W)} mm de luz y con tablero de ${mm(e)} se pueden colgar. Ponga una división vertical.`);

    if (z.tubo) {
      const mayor = libre.huecos.reduce((a, b) => (b.y1 - b.y0 > a.y1 - a.y0 ? b : a));
      const cuantos = z.tubos ?? 1, alto = (mayor.y1 - mayor.y0) / cuantos, escritas = Array.from({ length: cuantos }, (_, k) => z.barras?.[k] ?? null);
      if (alto < 300 && escritas.some((v) => v === null)) { error(`No hay alto para un tubo de colgar${donde}: quedan ${mm(alto)} mm.`); return; }
      const largo = red1(W - REGLAS.tuboHolgura), ys = escritas.map((v, k) => (v === null ? mayor.y1 - k * alto - R.tuboBajoTablero : v - m.y));
      for (let k = 0; k < cuantos; k++) {
        const v = ys[k], cual = `La barra${cuantos > 1 ? ` ${k + 1}` : ''}${donde}`, a = `a ${mm(m.y + v)} mm del piso`;
        const h = libre.huecos.find((q) => v >= q.y0 - e && v <= q.y1 + 0.01);
        // debajo cuelga la ropa: hasta la otra barra o hasta el tablero
        const sigue = ys.filter((o, q) => q !== k && o < v && (!h || o >= h.y0)), baja = h ? v - Math.max(h.y0, ...sigue) : 0;
        if (escritas[k] !== null) {
          if (v < libre.y0 || v > libre.y1) { error(`${cual}, ${a}, queda por fuera de su nivel, que va de ${mm(m.y + libre.y0)} a ${mm(m.y + libre.y1)}.`); return; }
          if (!h || v > h.y1 - REGLAS.barraMinimo || v < h.y0 + REGLAS.barraMinimo) { error(`${cual}, ${a}, choca con un entrepaño o no deja meter el gancho: necesita ${REGLAS.barraMinimo} mm libres por encima y por debajo.`); return; }
          if (z.platero && v - 12 < libre.y0 + 280) { error(`${cual}, ${a}, choca con el platero.`); return; }
        }
        if (k > 0 && ys[k - 1] - v < 300) { error(`Las barras${donde} quedan ${ys[k - 1] <= v ? 'al revés: la 1 va arriba' : `a ${mm(ys[k - 1] - v)} mm una de otra y necesitan al menos 300`}.`); return; }
        tubos.push({ x: x0 + REGLAS.tuboHolgura / 2, y: v, z: zi + (F - zi) / 2, largo, zona: i, tapado: z.contenido === 'puertas' || !!z.tras, clave: `B${tubos.length + 1}`, nivel: zonas[i].niveles.length - 1, numero: k + 1, piso: red1(m.y + v), libre: red1(baja), escrita: escritas[k] !== null });
        accesorio(`Tubo para colgar de ${mm(largo)} mm`, 1);
        accesorio('Soporte de tubo', 2);
        if (escritas[k] !== null && baja < REGLAS.altoRopa) aviso(`${cual}, ${a}, deja ${mm(baja)} mm libres debajo: la ropa colgada necesita al menos ${REGLAS.altoRopa}.`);
      }
      if (alto < REGLAS.altoRopa && escritas.every((v) => v === null)) aviso(`Bajo el tubo${donde} quedan ${mm(alto)} mm: la ropa colgada necesita al menos ${REGLAS.altoRopa}.`);
      if (F - zi < REGLAS.fondoRopa) aviso(`Por dentro hay ${mm(F - zi)} mm de fondo: una percha necesita ${REGLAS.fondoRopa}.`);
    }
  }

  if (m.rango && !linea) {
    for (const [k, s] of [['ancho', 'ancho'], ['alto', 'alto'], ['fondo', 'fondo']] as const) {
      const [min, max] = m.rango[k];
      if (m[k] < min || m[k] > max) aviso(`Este mueble se hace de ${mm(min)} a ${mm(max)} mm de ${s} y tiene ${mm(m[k])}.`);
    }
  }

  if (gola) librarGola();

  // revisión final: dos piezas no pueden ocupar el mismo sitio
  const choque = primerCruce(piezas);
  if (choque && !avisos.some((a) => a.nivel === 'error')) {
    error(`«${choque[0].nombre}» y «${choque[1].nombre}» quedan en el mismo sitio. Mueva los entrepaños o cambie los cajones.`);
  }
  // la gola va aparte: el mueble se puede dibujar y cotizar, pero no cortar hasta definir la medida
  if (!avisos.some((a) => a.nivel === 'error')) cruces.push(...crucesGola(piezas, new Set(equipos.flatMap((q) => q.cajon ?? []))));
  cruces.forEach(aviso);
  return listo();
}

export function posicionesEntrepanos(z: Pick<Nivel, 'entrepanos' | 'posiciones' | 'tubo'>, alto: number, e: number): number[] {
  const n = z.entrepanos;
  if (n <= 0) return [];
  if (z.posiciones && z.posiciones.length === n) return [...z.posiciones].sort((a, b) => a - b);
  const paso = REGLAS.entrepanosSobreTubo + e;
  // con tubo, los entrepaños se van arriba y dejan el espacio de la ropa
  if (z.tubo && alto - n * paso >= REGLAS.altoRopa) return Array.from({ length: n }, (_, k) => alto - (n - k) * paso);
  const luz = (alto - n * e) / (n + 1);
  return Array.from({ length: n }, (_, k) => luz * (k + 1) + e * k);
}

/** Cuánto pesa cada frente de cajón, de abajo a arriba. */
export const pesosDe = (z: Pick<Nivel, 'cajones' | 'reparto' | 'frentes'>): number[] =>
  z.frentes?.length === z.cajones ? z.frentes : Array.from({ length: z.cajones }, (_, k) => (z.reparto === 'primeroBajo' && k === z.cajones - 1 && z.cajones > 1 ? 1 : 2));

/** Lo que sobra va por partes iguales a los automáticos; si no hay, al último. */
function repartir(medidas: (number | null)[], disponible: number): { valores: number[]; sobra: number } {
  const fijos = suma(medidas.map((v) => v ?? 0));
  const libres = medidas.filter((v) => v === null).length;
  if (libres) return { valores: medidas.map((v) => v ?? (disponible - fijos) / libres), sobra: 0 };
  const sobra = disponible - fijos;
  return { valores: medidas.map((v, k) => v! + (k === medidas.length - 1 ? sobra : 0)), sobra };
}

function repartirAnchos(zonas: Zona[], disponible: number, error: (t: string) => void, aviso: (t: string) => void): number[] {
  const { valores: w, sobra } = repartir(zonas.map((z) => z.ancho), disponible);
  if (Math.abs(sobra) > 0.5) aviso(`Los espacios suman ${mm(disponible - sobra)} mm y por dentro hay ${mm(disponible)}: el último quedó de ${mm(w[w.length - 1])}.`);
  if (w.some((x) => x < ESPACIO_MINIMO)) error(`Los ${zonas.length} espacios no caben: por dentro hay ${mm(disponible)} mm y alguno queda de menos de ${ESPACIO_MINIMO}. Quite divisiones o aumente el ancho.`);
  return w;
}
export { ESPACIO_MINIMO, NIVEL_MINIMO } from './medidas';

function revisarMedidas(m: Modulo, error: (t: string) => void) {
  const nombres = { ancho: 'ancho', alto: 'alto', fondo: 'fondo', zocalo: 'zócalo' } as const;
  (Object.keys(nombres) as (keyof typeof nombres)[]).forEach((k) => {
    const [min, max] = limitesDe(m)[k];
    const v = m[k];
    if (!Number.isFinite(v) || v < min || v > max) error(`El ${nombres[k]} debe estar entre ${min} y ${max} mm (ahora: ${Number.isFinite(v) ? mm(v) : 'sin dato'}).`);
  });
  const positivos = [m.espesor, m.espesorFrente, m.espesorCubierta, m.espesorTrasero];
  if (positivos.some((v) => !Number.isFinite(v) || v < 2 || v > 60)) error('Algún espesor no es válido: revise tablero, frentes, trasero y cubierta.');
  if ([...Object.values(m.holguras), m.retiroZocalo, m.vueloCubierta].some((v) => !Number.isFinite(v) || v < 0)) error('Las holguras no pueden ser negativas.');
  if (!m.zonas.length && m.tipo !== 'personalizado') error('El mueble debe tener al menos un espacio.');
  if (m.zocalo > 0 && m.apoyo !== 'colgado' && m.tipo !== 'equipo' && m.retiroZocalo > m.fondo - 100) error('El zócalo está demasiado metido para el fondo del mueble.');
  const r = m.reglas;
  if ([r.ranura, r.tuboBajoTablero, r.cajaBajoFrente, r.cajaSobreFrente].some((v) => !(v >= 0)) || [r.amarre, r.apoyoCada, r.anchoPuertaMax, r.anchoCajonMax, r.luzEntrepano ?? 1].some((v) => !(v > 0))) error('Alguna regla de taller no es válida: revise «Reglas de taller».');
  if (r.ranura >= m.espesor) error(`La ranura de ${mm(r.ranura)} mm atraviesa el tablero de ${mm(m.espesor)}.`);
  for (const z of m.zonas) {
    if (!z.niveles.length) error('Cada espacio debe tener al menos un nivel.');
    if ((z.ancho !== null && !(z.ancho > 0)) || z.niveles.some((q) => q.alto !== null && !(q.alto > 0))) error('Las medidas de los espacios deben ser mayores que cero.');
    if (z.niveles.some((q) => [q.entrepanos, q.cajones].some((c) => !Number.isInteger(c) || c < 0 || c > 20) || (q.contenido === 'cajones' && q.cajones < 1))) error('La cantidad de entrepaños va de 0 a 20 y la de cajones de 1 a 20.');
  }
  if (m.zonas.some((z) => z.niveles.some((q) => (q.falso !== undefined && !(q.falso >= 40)) || (q.ciego && !(q.ciego.ancho >= 40))))) error('Un frente fijo debe medir al menos 40 mm.');
  if (m.enMeson?.recorte && !(m.enMeson.recorte.ancho > 50 && m.enMeson.recorte.fondo > 50)) error('El recorte del mesón no es válido.');
  if (m.zonas.some((z) => z.niveles.some((q) => q.frentes && !(q.frentes.length === q.cajones && q.frentes.every((v) => v > 0))))) error('Los altos de los frentes no corresponden a los cajones.');
  if (m.maletero && !(m.maletero.alto >= 100)) error('El maletero debe tener al menos 100 mm de alto.');
  if (m.tipo !== 'equipo' && m.holguras.entrepanoRetiro > m.fondo / 2) error('El entrepaño está demasiado metido para el fondo del mueble.');
}

export function primerCruce(piezas: Pieza[], tolerancia = 0.2): [Pieza, Pieza] | null {
  for (let i = 0; i < piezas.length; i++) {
    for (let j = i + 1; j < piezas.length; j++) {
      const a = piezas[i], b = piezas[j];
      if (a.enRanura || b.enRanura) continue;
      if (seCruzan(a.caja, b.caja, tolerancia)) return [a, b];
    }
  }
  return null;
}

/** Solo costados y divisiones llevan escrito su cajeado para la gola. Cualquier otra pieza que la toque no cabe. */
export function crucesGola(piezas: Pieza[], extraibles: Set<string>): string[] {
  const peor = new Map<string, { que: string; gola: string; mide: number }>();
  for (const g of piezas) if (g.rol === 'gola') for (const p of piezas) {
    if (p.rol === 'gola' || p.rol === 'costado' || p.rol === 'division' || !seCruzan(p.caja, g.caja, 0.2)) continue;
    const que = p.abre?.como !== 'cajon' ? `«${p.nombre}»` : extraibles.has(p.abre.cajon) ? 'La caja del extraíble' : 'La caja del cajón';
    const mide = Math.min(p.caja.y + p.caja.dy, g.caja.y + g.caja.dy) - Math.max(p.caja.y, g.caja.y), k = `${que}|${g.nombre}`;
    if (mide > (peor.get(k)?.mide ?? 0)) peor.set(k, { que, gola: g.nombre, mide });
  }
  return [...peor.values()].map((c) => `${c.que} y el ${c.gola} quedan en el mismo sitio: se montan ${mm(c.mide)} mm. No se puede aprobar para cortar. Escoja manija o empujar; con gola, primero hay que definir esa medida con el perfil en la mano.`);
}

export const direccionVeta = (p: Pieza): 'A lo largo' | 'Sin veta' => (material(p.material).veta ? 'A lo largo' : 'Sin veta');

export const tieneFrentes = (m: Modulo) => m.tipo === 'remate' ? ['panel', 'relleno', 'frenteEquipo'].includes(m.remate ?? '') : m.tipo === 'personalizado' ? componentesDe(m).some((c) => c.clase === 'puertas' || c.clase === 'cajones') : m.tipo !== 'equipo' && m.zonas.some((z) => !z.hueco && z.niveles.some((q) => q.contenido !== 'abierto'));
