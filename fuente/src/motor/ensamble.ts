// Cómo se arma: pasos en orden, con los códigos de las piezas y sus herrajes,
// y hacia dónde se separa cada pieza en el dibujo despiezado.
import { seCruzan } from '../geometria/cajas';
import { anclajeListo, pideAnclaje, textoAnclaje } from './anclaje';
import { armar } from './armado';
import { MARCAS } from './herrajes';
import { faltaHumeda, pideHumeda, textoHumeda } from './humeda';
import { enElPiso, faltaNevera, nichosNevera } from './nevera';
import { codigoPieza } from './piezas';
import { pad2 } from './personalizado';
import type { Accesorio, Modulo, Pieza, RolPieza, Tubo } from './tipos';
import { mm } from './util';

/** Un cajón o extraíble con todas sus piezas; C1 es el de más abajo a la izquierda. */
export interface CajonArmado { id: string; clave: string; nombre: string; piezas: Pieza[] }
const DE_CAJON: RolPieza[] = ['cajonCostado', 'cajonFrente', 'cajonAtras', 'cajonFondo'];
export function cajonesDe(m: Modulo, piezas = armar(m).piezas): CajonArmado[] {
  const ids = [...new Set(piezas.filter((p) => DE_CAJON.includes(p.rol) && p.abre?.como === 'cajon').map((p) => (p.abre as { cajon: string }).cajon))];
  const l = ids.map((id) => ({ id, piezas: piezas.filter((p) => p.abre?.como === 'cajon' && p.abre.cajon === id) }));
  const en = (q: { piezas: Pieza[] }, k: 'x' | 'y') => Math.min(...q.piezas.filter((p) => p.rol === 'cajonCostado').map((p) => p.caja[k]));
  return l.sort((p, q) => en(p, 'x') - en(q, 'x') || en(p, 'y') - en(q, 'y')).map((q, i) => ({ ...q, clave: `C${i + 1}`, nombre: l.length > 1 ? `Cajón ${i + 1}` : 'Cajón' }));
}

export interface PasoArmado {
  titulo: string; texto: string; codigos: string[]; herrajes: string[];
  /** Lo que se pone en este paso, también lo que no es de tablero (gola, piedra, vidrio). */
  piezas: Pieza[];
  /** 'suelto': el cajón se arma aparte, sobre la mesa. 'montar': entran ya armados. */
  cajon?: 'suelto' | 'montar';
  /** Medidas que no son de una pieza: la altura del tubo, la de cada cajón. */
  detalles: string[];
}

/** Cantidad igual a la de la tabla de herrajes: dos decimales en metros. */
export const cantidadHerraje = (x: Accesorio) => String(Math.round(x.cantidad * 100) / 100).replace('.', ',');

export const PASO_RECORTES = 'Recortes';
export function pasosArmado(m: Modulo): PasoArmado[] {
  const a = armar(m), cajones = cajonesDe(m, a.piezas), enCaja = new Set(cajones.flatMap((c) => c.piezas));
  const pasos: PasoArmado[] = [];
  const las = (...roles: RolPieza[]) => a.piezas.filter((p) => roles.includes(p.rol));
  const herrajes = (...claves: string[]) => a.accesorios.filter((x) => claves.some((k) => x.nombre.startsWith(k))).map((x) => `${x.nombre} × ${cantidadHerraje(x)}${x.unidad === 'und' ? '' : ` ${x.unidad}`}`);
  const paso = (titulo: string, texto: string, piezas: Pieza[], h: string[] = [], mas: Partial<PasoArmado> = {}) => {
    if (piezas.length || h.length || mas.detalles?.length) pasos.push({ titulo, texto, piezas, codigos: piezas.filter((p) => !p.fueraDeCorte).map((p) => codigoPieza(m, p)), herrajes: h, detalles: [], ...mas });
  };
  const trasero = las('trasero'), ref = desdeDonde(m, a.piezas);
  const ranura = m.trasero === 'ranurado' ? ` Antes, abra la ranura de ${mm(m.espesorTrasero)} mm a ${mm(m.espesor)} mm del borde de atrás.` : '';
  const recortadas = a.piezas.filter((p) => p.recortes);
  // sus códigos salen en el paso donde se arman: aquí no se cuentan
  if (recortadas.length) paso(PASO_RECORTES, 'Con las piezas ya cortadas y con canto, márquelos desde el borde que se dice y hágalos antes de armar.' + (recortadas.some((p) => p.recortes!.some((r) => r.tipo === 'diagonal')) ? ' Marque todo sobre el rectángulo completo antes de quitar nada.' : ''), recortadas, [], { codigos: [], detalles: recortadas.flatMap((p) => p.recortes!.map((r) => `${codigoPieza(m, p)} ${r.clave}: ${r.texto}`)) });
  const sinBase = m.tipo === 'personalizado' && !las('base').length;
  if (enElPiso(m)) paso('Caja', `No lleva base: la nevera va en el piso. Pare los dos costados y únalos con el entrepaño fijo, los refuerzos de atrás y la tapa.${ranura}`, las('costado'));
  else paso('Caja', (sinBase ? 'Pare los costados: este mueble no lleva base.' : m.caja === 'tapas' && (m.apoyo !== 'costados' || m.linea) ? 'Atornille los costados sobre la base.' : 'Una los costados con la base, que va entre ellos.') + ranura, las('costado', 'base'));
  paso('Divisiones y entrepaños fijos', 'Marque la altura en los tableros y atornille cada uno a escuadra.', las('division', 'cierre'));
  paso('Remate', m.remate === 'relleno' ? 'Atornille el listón al mueble de al lado y ajuste el relleno contra la pared.' : 'Atorníllelo desde adentro del mueble de al lado, sin que el tornillo salga por la cara vista.', las('panel', 'liston'));
  if (m.trasero === 'ranurado') paso('Trasero', 'Deslícelo por las ranuras antes de cerrar el mueble por encima. No le ponga pegante.', trasero);
  paso(m.techo === 'tapa' ? 'Tapa' : 'Amarres', m.linea === 'bajo' ? 'Van al frente, entre los costados.' : m.techo === 'tapa' ? 'Cierre el mueble por encima.' : m.enMeson ? 'Van arriba y parados, uno adelante y otro atrás, para dejar pasar el recorte del mesón.' : 'Van arriba, uno adelante y otro atrás.', las('tapa', 'amarre'));
  paso('Refuerzos', m.apoyo === 'colgado' ? 'De aquí cuelga el mueble: fíjelos con tornillo a los dos costados.' : 'Mantienen el mueble a escuadra.', las('refuerzo', 'faldon'));
  paso('Gola', 'Con el mueble armado, caje el borde de adelante de costados y divisiones, y fije el perfil antes de poner los frentes.', las('gola'), herrajes('Perfil gola', 'Escuadra de gola', 'Fijación de gola'));
  if (m.trasero !== 'ranurado') paso('Trasero', m.trasero === 'sobrepuesto' ? 'Mida las dos diagonales: iguales, el mueble está a escuadra. Clave el trasero por detrás.' : 'Mida las dos diagonales y atornille el trasero entre los tableros.', trasero);
  paso(m.apoyo === 'patas' && a.patas.length ? 'Patas y zócalo' : 'Zócalo', 'Nivele el mueble en su sitio y ponga el zócalo.', las('apoyoZocalo', 'zocalo'), herrajes('Pata'));
  paso('Colgar', m.linea === 'bano' ? 'Atornille una cola de pato al mueble y la otra a la pared, a nivel. El mueble baja y queda enganchado.' : 'Fije el herraje a los costados y a los refuerzos de atrás.', las('colaPato'), herrajes('Juego cola de pato', 'Herraje de cuelgue'));
  paso('Cubierta', m.cubierta === 'piedra' ? 'La piedra se mide y se pone con el mueble ya nivelado.' : 'Fíjela desde adentro.', las('cubierta'), herrajes('Cubierta'));
  if (pideHumeda(m)) paso('Zona húmeda', faltaHumeda(m).length ? 'PENDIENTE: el taller debe definir lo que falta antes de cortar.' : 'Con el recorte hecho y antes de poner los equipos, selle y proteja lo que se dice aquí.', [], herrajes('Sellado', 'Protector'), { detalles: textoHumeda(m) });
  paso('Cajonera de adentro', 'Atornille los separadores a los costados del mueble y encima los costados de la cajonera: así los cajones salen sin rozar la puerta ni las bisagras.', las('separador'));
  // antes de los cajones y las puertas: es cuando más fácil se va de frente
  if (pideAnclaje(m)) paso('Fijar a la pared', anclajeListo(m) ? `Contra vuelco: ${m.anclaje!.solucion.trim().replace(/\.$/, '')}.` : 'Contra vuelco. PENDIENTE: nadie ha definido con qué se fija. No lo deje parado sin fijar.', [], [], { detalles: anclajeListo(m) ? textoAnclaje(m) : ['Se define en «Entregar», según el muro y el herraje'] });
  const suelto = { cajon: 'suelto' as const }, varios = cajones.length > 1 ? ` El dibujo muestra el cajón 1; ${cajones.length === 2 ? 'el otro se arma' : 'los demás se arman'} igual, con sus piezas.` : '';
  const conPuertas = las('frenteFijo', 'puerta').length > 0, frentes = las('frenteCajon'), tirador = herrajes('Manija', 'Expulsor');
  const deCaja = frentes.filter((p) => enCaja.has(p)), sinCaja = frentes.filter((p) => !enCaja.has(p));
  paso('Cajón: los costados', `Cada cajón se arma aparte, sobre la mesa. Empiece por los dos costados.${varios}`, las('cajonCostado'), [], suelto);
  paso('Cajón: el fondo', a.piezas.some((p) => p.rol === 'cajonFondo' && p.enRanura) ? 'Métalo en la ranura de los costados.' : 'Va entre los dos costados, a ras por debajo.', las('cajonFondo'), [], suelto);
  paso('Cajón: frente interior y espaldar', 'Únalos entre los dos costados y revise la escuadra.', las('cajonFrente', 'cajonAtras'), [], suelto);
  paso('Cajón: el frente', `Atorníllelo desde adentro del cajón.${tirador.length && (conPuertas || sinCaja.length) ? ' Sus manijas están contadas en el paso de las puertas.' : ''}`, deCaja, conPuertas || sinCaja.length ? [] : tirador, suelto);
  paso('Montar los cajones', `Fije los rieles al mueble y a cada cajón, dejando ${mm(m.holguras.rielLado)} mm a cada lado. Gradúe hasta que las juntas queden de ${mm(m.holguras.junta)} mm.`, [], herrajes('Riel'), {
    cajon: 'montar', detalles: cajones.map((c) => { const y = Math.min(...c.piezas.filter((p) => p.rol === 'cajonCostado').map((p) => p.caja.y)); return `${c.clave} · ${c.nombre}: la caja arranca a ${mm(y - ref.y)} mm ${ref.dicho}`; }),
  });
  paso('Entrepaños móviles y tubo', 'Se apoyan en los soportes.', las('entrepano'), herrajes('Soporte', 'Tubo'), { detalles: a.tubos.map((q) => `Barra ${q.clave}, tubo de ${mm(q.largo)} mm, ${dondeBarra(m, q)}: centro a ${mm(q.piso)} mm del piso${ref.dicho === 'sobre el piso' ? '' : ` (${mm(q.y - ref.y)} ${ref.dicho})`} y a ${mm(q.z)} mm de la pared`) });
  paso('Puertas y frentes', `Gradúe hasta que las juntas queden de ${mm(m.holguras.junta)} mm.`, [...las('frenteFijo', 'puerta'), ...sinCaja], [...herrajes('Bisagra', 'Elevable', 'Pistón', 'Puerta de vidrio'), ...(conPuertas || sinCaja.length || !deCaja.length ? tirador : [])]);
  paso('Equipos y extraíbles', 'Se ponen de último, con las medidas de su ficha.', las('panelEquipo'), herrajes('Kit', 'Platero', 'Bandeja', 'Ménsula'));
  return pasos;
}

/** «nivel 2», o «espacio 1, nivel 2» si hay varios. */
export const dondeBarra = (m: Modulo, q: Tubo) => `${m.zonas.length > 1 ? `espacio ${q.zona + 1}, ` : ''}nivel ${q.nivel + 1}`;

/** Desde dónde se miden las alturas: la cara de arriba de la base o, si no hay, el borde de abajo. */
function desdeDonde(m: Modulo, piezas: Pieza[]): { y: number; dicho: string } {
  const b = piezas.find((p) => p.rol === 'base');
  return b ? { y: b.caja.y + b.caja.dy, dicho: 'sobre la base' } : { y: 0, dicho: m.y > 0 ? 'sobre el borde de abajo' : 'sobre el piso' };
}

/** En un mueble personalizado, de qué pieza a qué pieza llega. */
function entreCuales(m: Modulo, p: Pieza): string {
  const c = m.aMedida?.componentes.find((q) => q.id && p.id.endsWith(`-${pad2(q.n)}`)), v = c?.clase === 'division' ? c.altos : c?.lados;
  const cod = (id: string) => { const q = m.aMedida!.componentes.find((x) => x.id === id); return q ? `${m.codigo}-${pad2(q.n)}` : 'el suelo'; };
  return v ? `, de ${cod(v.de)} a ${cod(v.a)}` : '';
}
/** Dónde va la pieza, con palabras. Sale de su caja, no se calcula aparte. */
export function sitioPieza(p: Pieza, m: Modulo, piezas = armar(m).piezas): string {
  const c = p.caja, lado = c.x + c.dx / 2 < m.ancho / 2 ? 'a la izquierda' : 'a la derecha', ref = desdeDonde(m, piezas);
  const otras = piezas.filter((q) => q.rol === p.rol);
  const altura = `cara de abajo a ${mm(c.y - ref.y)} mm ${ref.dicho}`;
  switch (p.rol) {
    case 'costado': return lado;
    case 'division': return `cara izquierda a ${mm(c.x)} mm del borde izquierdo${entreCuales(m, p)}`;
    case 'cierre': case 'entrepano': return altura + entreCuales(m, p);
    case 'amarre': return c.dy > c.dz ? `parado, ${c.z + c.dz / 2 > m.fondo / 2 ? 'adelante' : 'atrás'}` : c.z + c.dz / 2 > m.fondo / 2 ? 'adelante' : 'atrás';
    case 'refuerzo': return c.dx > c.dy ? `borde de abajo a ${mm(c.y - ref.y)} mm ${ref.dicho}` : lado;
    case 'separador': return `${lado}${p.nombre.startsWith('Separador') ? `, ${c.z + c.dz / 2 > m.fondo / 2 ? 'adelante' : 'atrás'}` : ''}`;
    case 'puerta': {
      const alturas = [...new Set(otras.map((q) => mm(q.caja.y)))].length > 1, medio = (Math.min(...otras.map((q) => q.caja.y)) + Math.max(...otras.map((q) => q.caja.y + q.caja.dy))) / 2;
      return [alturas ? (c.y + c.dy / 2 > medio ? 'arriba' : 'abajo') : '', p.abre?.como === 'puerta' ? `bisagra a la ${p.abre.bisagra === 'izq' ? 'izquierda' : 'derecha'}` : p.abre?.como === 'sube' ? 'abre hacia arriba' : ''].filter(Boolean).join(', ');
    }
    case 'cajonCostado': { const j = otras.filter((q) => q.abre?.como === 'cajon' && p.abre?.como === 'cajon' && q.abre.cajon === p.abre.cajon); return c.x <= Math.min(...j.map((q) => q.caja.x)) ? 'a la izquierda' : 'a la derecha'; }
    default: return '';
  }
}

/** Ranuras, cajeados y calados. Solo los que tienen una regla o la medida de una ficha. */
export function mecanizados(m: Modulo): { texto: string; codigos: string[] }[] {
  const { piezas, notas } = armar(m), out: { texto: string; codigos: string[] }[] = [];
  const corte = piezas.filter((p) => !p.fueraDeCorte), cod = (l: Pieza[]) => l.map((p) => codigoPieza(m, p));
  const conRanura = (de: Pieza[]) => corte.filter((p) => !de.includes(p) && de.some((t) => seCruzan(p.caja, t.caja, 0.5)));
  const trasero = corte.filter((p) => p.rol === 'trasero' && p.enRanura), fondos = corte.filter((p) => p.rol === 'cajonFondo' && p.enRanura);
  if (trasero.length) out.push({ texto: `Ranura para el trasero: ${mm(trasero[0].espesor)} de ancho × ${mm(m.reglas.ranura)} de hondo, a ${mm(m.espesor)} del borde de atrás.`, codigos: cod(conRanura(trasero)) });
  if (fondos.length) out.push({ texto: `Ranura para el fondo del cajón: ${mm(fondos[0].espesor)} de ancho × ${mm(m.reglas.ranura)} de hondo, a 10 del borde de abajo.`, codigos: cod(conRanura(fondos)) });
  for (const p of corte) for (const s of p.sinHacer ?? []) out.push({ texto: `NO CORTAR: lleva ${s}, y falta resolverlo.`, codigos: cod([p]) });
  for (const p of corte) for (const r of p.recortes ?? []) out.push({ texto: `${r.texto}. Primero se corta el rectángulo completo de ${mm(p.largo)} × ${mm(p.ancho)} y después se hace ${r.tipo === 'diagonal' ? 'la diagonal' : 'el recorte'}, con las medidas sobre la pieza terminada.`, codigos: cod([p]) });
  if (piezas.some((p) => p.rol === 'gola')) for (const s of notas.filter((x) => x.startsWith('Gola:'))) out.push({ texto: s, codigos: cod(corte.filter((p) => p.rol === 'costado' || p.rol === 'division')) });
  for (const s of notas.filter((x) => x.startsWith('Panel para'))) out.push({ texto: s, codigos: cod(corte.filter((p) => p.rol === 'panelEquipo')) });
  for (const s of notas.filter((x) => /^(El recorte|Cola de pato|La caja del extraíble|El cajón de arriba lleva)/.test(x))) out.push({ texto: s, codigos: /^El recorte/.test(s) ? cod(corte.filter((p) => p.rol === 'costado')) : /^Cola/.test(s) ? cod(corte.filter((p) => p.rol === 'colaPato')) : [] });
  return out;
}

/** Lo que el plano no trae porque la aplicación no tiene la regla. El taller lo define antes de cortar. */
export function porDefinir(m: Modulo): string[] {
  const { accesorios, piezas } = armar(m), hay = (k: string) => accesorios.some((x) => x.nombre.startsWith(k)), out: string[] = [];
  if (m.especial?.trim()) out.push(`Trabajo que la aplicación no hace: ${m.especial.trim()}. No está en piezas, herrajes, planos ni precio.`);
  if (!piezas.some((p) => !p.fueraDeCorte)) return out;
  const { recta, semiacodada, copa } = MARCAS[m.marca ?? 'ninguna'].ref;
  // el dato es de esas dos bisagras; las de push son otra referencia
  const conFicha = copa && accesorios.some((x) => x.nombre.startsWith('Bisagra')) && accesorios.filter((x) => x.nombre.startsWith('Bisagra')).every((x) => [recta, semiacodada].some((r) => r && x.nombre.includes(r)));
  if (conFicha) out.push(`Perforación de las bisagras: ${copa}. Falta la altura de cada bisagra y dónde va la base en el costado.`);
  else if (hay('Bisagra')) out.push('Perforación de las bisagras: diámetro, altura y distancia al borde, según la ficha de la bisagra.');
  if (hay('Riel')) out.push('Altura y perforación de los rieles, según su ficha.');
  if (hay('Manija')) out.push('Perforación de las manijas.');
  if (pideAnclaje(m) && !anclajeListo(m)) out.push('Anclaje a la pared contra vuelco: está pendiente. Se define en «Entregar».');
  if (faltaHumeda(m).length) out.push(`Zona húmeda: falta ${faltaHumeda(m).join(', ')}. Se define en «Entregar».`);
  for (const q of nichosNevera(m)) if (faltaNevera(q.nicho).length) out.push(`Nevera: falta ${faltaNevera(q.nicho).join(' y ')}, según su ficha.`);
  if (hay('Herraje de cuelgue')) out.push('Fijación del herraje de cuelgue a la pared, según el muro.');
  out.push('Tornillos y pegante: no están en la cuenta de herrajes.');
  return out;
}

/** El plano contra el despiece: nada sin dibujar ni dibujado de más. Vacío si todo cuadra. */
export function revisarPlano(m: Modulo): string[] {
  const a = armar(m), out: string[] = [], pasos = pasosArmado(m), veces = new Map<string, number>();
  if (a.avisos.some((x) => x.nivel === 'error')) return [`${m.codigo}: tiene medidas por corregir.`];
  for (const c of pasos.flatMap((q) => q.codigos)) veces.set(c, (veces.get(c) ?? 0) + 1);
  for (const p of a.piezas.filter((q) => !q.fueraDeCorte)) { const c = codigoPieza(m, p), n = veces.get(c) ?? 0; if (n !== 1) out.push(`${c} (${p.nombre}) ${n ? 'está repetida' : 'no aparece'} en el armado.`); veces.delete(c); }
  for (const c of veces.keys()) out.push(`${c} está en el armado y no en la lista de corte.`);
  const h = pasos.flatMap((q) => q.herrajes);
  for (const x of a.accesorios) if (h.filter((s) => s.startsWith(`${x.nombre} × `)).length !== 1) out.push(`${m.codigo}: «${x.nombre}» no aparece una sola vez en el armado.`);
  return out;
}

/** Cuánto se corre cada pieza para verla suelta. Las de un mismo cajón salen juntas. */
/** Lo que va detrás del trasero: solo se ve por la espalda. */
export function deAtras(m: Modulo, piezas = armar(m).piezas): Pieza[] {
  const t = piezas.filter((p) => p.rol === 'trasero');
  return t.length ? piezas.filter((p) => p.rol !== 'trasero' && p.caja.z + p.caja.dz <= Math.min(...t.map((q) => q.caja.z)) + 1) : [];
}
export function separacion(p: Pieza, m: Modulo): { x: number; y: number; z: number } {
  const s = Math.max(220, Math.max(m.ancho, m.alto) * 0.28);
  const izq = p.caja.x + p.caja.dx / 2 < m.ancho / 2;
  switch (p.rol) {
    case 'costado': return { x: izq ? -s : s, y: 0, z: 0 };
    case 'cubierta': return { x: 0, y: s * 1.3, z: 0 };
    case 'tapa': case 'amarre': return { x: 0, y: s * 0.7, z: 0 };
    case 'base': return { x: 0, y: -s * 0.35, z: 0 };
    case 'zocalo': case 'apoyoZocalo': return { x: 0, y: -s * 0.7, z: p.rol === 'zocalo' ? s * 0.3 : 0 };
    case 'trasero': return { x: 0, y: 0, z: -s * 1.1 };
    case 'refuerzo': case 'faldon': case 'colaPato': return { x: 0, y: 0, z: -s * (deAtras(m).some((q) => q.id === p.id) ? 1.7 : 0.6) };
    case 'gola': return { x: 0, y: 0, z: s * 0.9 };
    case 'puerta': case 'frenteCajon': case 'frenteFijo': case 'panelEquipo': return { x: 0, y: 0, z: s * 2.6 };
    case 'cajonCostado': case 'cajonFrente': case 'cajonAtras': case 'cajonFondo': return { x: 0, y: 0, z: s * 1.7 };
    case 'separador': return { x: izq ? -s * 0.4 : s * 0.4, y: 0, z: s * 0.6 };
    default: return { x: 0, y: 0, z: 0 };
  }
}

/** Lo que el plano dice dentro del nicho de la nevera, y dónde. */
export function letrerosNevera(m: Modulo): { x: number; y: number; s: string }[] {
  const a = armar(m);
  return nichosNevera(m).flatMap(({ i, k, nicho }) => {
    const z = a.zonas[i], n = z?.niveles[k];
    if (!n) return [];
    const piso = m.y + n.y0;
    return [{ x: (z.x0 + z.x1) / 2 + (z.x1 - z.x0) * 0.08, y: n.y0 + (n.y1 - n.y0) * 0.3, s: ['Nicho de nevera', piso < 1 ? 'desde el piso' : `elevada ${mm(piso)}`, `hasta ${mm(m.y + n.y1)}`, ...(faltaNevera(nicho).length ? ['falta la ficha'] : [])].join(' · ') }];
  });
}
