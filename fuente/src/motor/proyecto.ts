import { ANCLAJE_VACIO } from './anclaje';
import { ambienteNuevo, buscarSitio, NOMBRE_OBSTACULO, pegarAPared } from './ambiente';
import { CLAVE_PROPIA } from './acabados';
import { FICHAS } from './equipos';
import { PARTES_RH, PROTECTORES } from './humeda';
import { MARCAS } from './herrajes';
import { esDeMuestra, preciosDeMuestra, reconocerMuestra, sinMuestras } from './muestra';
import { ESPESORES, ESPESORES_CUBIERTA, ESPESORES_DELGADOS, existeMaterial, registrarPropios } from './materiales';
import { PARAMETROS, type Medidas, type Parametros } from './parametros';
import { PROPUESTA, TALLER_VACIO } from './propuesta';
import { AMBIENTES, FAMILIAS_BASE, moduloDeFamilia, recordarFamilia } from './familias';
import { moduloNuevo, nombreLibre, NOMBRE_TIPO, PLANTILLAS, zonaNueva } from './plantillas';
import { limitesDe } from './reglas';
import type { Apertura, Linea, Acabado, Ajustes, Ambiente, Extraible, Familia, Giro, Holguras, Marca, Modulo, Nivel, Precios, Propuesta, Proyecto, Reglas, Remate, Sube, Suministro, Taller, TipoModulo, VistaGuardada, Zona } from './tipos';
import { leerReferencias } from './configuracion';
import { SUMINISTROS } from './suministro';
import { leerAMedida, moduloPersonalizado, renovarIds, type DatosPersonalizado } from './personalizado';
import { copiar, nuevoId } from './util';

export const AJUSTES: Ajustes = { laminaLargo: 2440, laminaAncho: 1830, refilado: 20, cantoCaja: 0.45, cantoFrente: 1, sierra: 4, girar: {}, cobrar: 'area', desperdicio: 15 };
export const PRECIOS: Precios = { laminas: {}, cantoCajaMetro: 0, cantoFrenteMetro: 0, accesorios: {}, manoObraModulo: 0, manoObraFija: 0, extras: [], margen: 30 };
export const LIMITES_AMBIENTE = { ancho: [500, 20000], fondo: [500, 20000], alto: [1500, 6000] } as const;

export function proyectoNuevo(datos: { nombre: string; cliente?: Partial<Proyecto['cliente']>; ambiente?: Parameters<typeof ambienteNuevo>[0]; notas?: string; precios?: Precios }): Proyecto {
  const ahora = new Date().toISOString();
  return {
    version: VERSION, id: nuevoId(), nombre: datos.nombre.trim() || 'Proyecto sin nombre',
    cliente: { nombre: '', telefono: '', direccion: '', ...datos.cliente }, notas: datos.notas ?? '',
    ambiente: ambienteNuevo(datos.ambiente ?? { ancho: 3000, fondo: 3000, alto: 2400 }), modulos: [], familias: [], acabados: [], vistas: [], taller: null, propuesta: copiar(PROPUESTA),
    ajustes: copiar(AJUSTES), precios: sinMuestras({ ...copiar(datos.precios ?? PRECIOS), extras: [] }), aprobado: null, creado: ahora, modificado: ahora,
  };
}

/** El siguiente M1, M2… sin repetir los que ya están. */
export const codigoLibre = (ms: Pick<Modulo, 'codigo'>[]) => `M${Math.max(0, ...ms.map((m) => Number(/^M(\d+)$/.exec(m.codigo)?.[1] ?? 0))) + 1}`;

/** Mete al proyecto un mueble creado desde cero, en el primer sitio libre. */
export function agregarPersonalizado(p: Proyecto, d: DatosPersonalizado): Modulo {
  const m = { ...moduloPersonalizado(d), codigo: codigoLibre(p.modulos) };
  m.nombre = nombreLibre(m.nombre, p.modulos.map((q) => q.nombre));
  Object.assign(m, buscarSitio(m, p.modulos, p.ambiente));
  p.modulos.push(m);
  return m;
}

/** Agrega un mueble de la biblioteca en el primer sitio libre. */
export function agregarModulo(p: Proyecto, cual: string | Familia, cambios: Partial<Modulo> = {}): Modulo {
  const f = typeof cual === 'string' ? FAMILIAS_BASE.find((q) => q.id === `base:${cual}`)! : cual;
  const m = { ...moduloDeFamilia(f), ...cambios, codigo: codigoLibre(p.modulos) };
  p.familias = recordarFamilia(p, f);
  m.nombre = nombreLibre(m.nombre, p.modulos.map((q) => q.nombre));
  if (m.y + m.alto > p.ambiente.alto && m.y > 0) m.y = Math.max(0, p.ambiente.alto - m.alto);
  Object.assign(m, buscarSitio(m, p.modulos, p.ambiente));
  p.modulos.push(m);
  return m;
}

export function duplicarModulo(p: Proyecto, id: string): Modulo | null {
  const m = p.modulos.find((q) => q.id === id);
  if (!m) return null;
  const c = { ...copiar(m), id: nuevoId(), codigo: codigoLibre(p.modulos), nombre: nombreLibre(m.nombre, p.modulos.map((q) => q.nombre)) };
  if (c.aMedida) c.aMedida = renovarIds(c.aMedida);
  delete c.anclaje; // va en otro sitio: se define otra vez
  Object.assign(c, buscarSitio(c, p.modulos, p.ambiente));
  p.modulos.push(c);
  return c;
}

export function proyectoEjemplo(): Proyecto {
  const p = proyectoNuevo({
    nombre: 'Ejemplo: apartaestudio', cliente: { nombre: 'Cliente de ejemplo' }, ambiente: { ancho: 4200, fondo: 3600, alto: 2500 },
    notas: 'Proyecto de muestra: cámbielo sin miedo. Los precios son de ejemplo, no son precios reales.',
  });
  // la cocina, de izquierda a derecha
  agregarModulo(p, 'nevera');
  agregarModulo(p, 'panel_torre', { nombre: 'Panel de la nevera', x: 750, alto: 2200 });
  agregarModulo(p, 'fregadero', { x: 768 });
  agregarModulo(p, 'cajonera', { x: 1568 });
  agregarModulo(p, 'horno_bajo', { nombre: 'Horno y estufa', x: 2168 });
  agregarModulo(p, 'condimentero', { x: 2768 });
  agregarModulo(p, 'torre', { nombre: 'Despensa', x: 2968 });
  agregarModulo(p, 'alto_nevera', { ancho: 750 });
  agregarModulo(p, 'platero', { ancho: 800, x: 768 });
  agregarModulo(p, 'alto_abierto', { x: 1568, materialCaja: 'rovere' });
  agregarModulo(p, 'campana', { x: 2168 });
  const enPared = (clave: string, giro: Giro, z: number) => {
    const m = agregarModulo(p, clave);
    m.giro = giro; m.z = z;
    Object.assign(m, pegarAPared(m, p.ambiente));
  };
  enPared('escritorio', 270, 900);
  enPared('librero', 270, 2300);
  enPared('tv', 90, 1700);
  p.precios = preciosDeMuestra();
  p.ejemplo = true;
  return p;
}

// ---------- abrir lo guardado o un archivo que trae el usuario ----------

type Suelto = Record<string, unknown>;
const esObjeto = (v: unknown): v is Suelto => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, min = -Infinity, max = Infinity) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const txt = (v: unknown, def = '') => (typeof v === 'string' ? v.slice(0, 2000) : def);
const uno = <T>(v: unknown, opciones: readonly T[], def: T): T => (opciones.includes(v as T) ? (v as T) : def);
const bool = (v: unknown, def: boolean) => (typeof v === 'boolean' ? v : def);

export class ArchivoInvalido extends Error {}

const posiciones = (v: unknown) => (Array.isArray(v) && v.every((x) => typeof x === 'number' && Number.isFinite(x)) ? (v as number[]).slice(0, 20) : null);
const quizas = (v: unknown, def: number, max: number) => (v === null || v === undefined ? null : num(v, def, 1, max));

/** Lo que no trae todo nivel: si no viene, no se escribe. */
function leerExtras(q: Suelto): Partial<Nivel> {
  const r: Partial<Nivel> = {}, c = esObjeto(q.ciego) ? q.ciego : null;
  for (const k of ['tras', 'vidrio', 'panel', 'platero', 'cubertero'] as const) if (q[k] === true) r[k] = true;
  if (typeof q.sube === 'string') { const v = uno<Sube | null>(q.sube, ['una', 'plegable', 'paralelo', 'piston'], null); if (v) r.sube = v; }
  if (q.tubos === 2) r.tubos = 2;
  if (Array.isArray(q.barras)) { const l = q.barras.slice(0, 2).map((v) => (typeof v === 'number' && Number.isFinite(v) ? num(v, 0, 0, 6000) : null)); if (l.some((v) => v !== null)) r.barras = l; }
  if (esObjeto(q.nevera)) { const n = q.nevera, o = (v: unknown, min: number, max: number) => (typeof v === 'number' ? num(v, min, min, max) : null); r.nevera = { modo: uno(n.modo, ['piso', 'elevada'] as const, 'piso'), porque: txt(n.porque), ancho: o(n.ancho, 300, 1500), alto: o(n.alto, 500, 2500), fondo: o(n.fondo, 300, 1200), arriba: o(n.arriba, 0, 500), lados: o(n.lados, 0, 500), atras: o(n.atras, 0, 500) }; }
  if (typeof q.falso === 'number') r.falso = num(q.falso, 150, 40, 2000);
  if (c) r.ciego = { lado: uno(c.lado, ['izq', 'der'] as const, 'izq'), ancho: num(c.ancho, 600, 40, 3000), ...(typeof c.puerta === 'number' ? { puerta: num(c.puerta, 446, 100, 1200) } : {}) };
  if (Array.isArray(q.frentes) && q.frentes.length && q.frentes.length <= 20 && q.frentes.every((x) => typeof x === 'number' && x > 0 && x < 5000)) r.frentes = q.frentes as number[];
  if (typeof q.equipo === 'string' && q.equipo in FICHAS) r.equipo = q.equipo;
  if (typeof q.extraible === 'string') r.extraible = uno<Extraible>(q.extraible, ['canecas', 'botellero', 'bandejero', 'condimentero'], 'canecas');
  return r;
}
function leerExtrasModulo(v: Suelto): Partial<Modulo> {
  const r: Partial<Modulo> = {}, q = esObjeto(v.enMeson) ? v.enMeson : null, c = q && esObjeto(q.recorte) ? q.recorte : null;
  if (q && typeof q.ficha === 'string' && q.ficha in FICHAS) r.enMeson = { ficha: q.ficha, recorte: c && { ancho: num(c.ancho, 560, 60, 3000), fondo: num(c.fondo, 470, 60, 1200) } };
  if (esObjeto(v.suministro)) {
    const l = Object.entries(v.suministro).slice(0, 60).flatMap(([k, s]): [string, Suministro][] => { const w = SUMINISTROS.find(([c]) => c === s); return w ? [[k.slice(0, 80), w[0]]] : []; });
    if (l.length) r.suministro = Object.fromEntries(l);
  }
  if (esObjeto(v.anclaje)) { const a = v.anclaje; r.anclaje = { definido: bool(a.definido, false), muro: txt(a.muro) || ANCLAJE_VACIO.muro, solucion: txt(a.solucion), observaciones: txt(a.observaciones), responsable: txt(a.responsable), pared: txt(a.pared) }; }
  if (esObjeto(v.humeda)) {
    const h = v.humeda, sn = ['pendiente', 'si', 'no'] as const;
    r.humeda = { rh: uno(h.rh, PARTES_RH.map(([k]) => k), 'pendiente'), base: uno(h.base, sn, 'pendiente'), recortes: uno(h.recortes, sn, 'pendiente'), sellador: txt(h.sellador), protector: uno(h.protector, PROTECTORES.map(([k]) => k), 'pendiente'), otro: txt(h.otro), alcance: txt(h.alcance), observaciones: txt(h.observaciones) };
  }
  if (v.sifon === true) r.sifon = true;
  if (txt(v.especial).trim()) r.especial = txt(v.especial);
  if (typeof v.marca === 'string') r.marca = leerMarca(v.marca);
  if (typeof v.equipo === 'string' && v.equipo in FICHAS) r.equipo = v.equipo;
  if (v.tipo === 'remate') r.remate = uno<Remate>(v.remate, REMATES, 'panel');
  if (typeof v.linea === 'string') { const l = uno<Linea | null>(v.linea, ['bajo', 'alto', 'torre', 'mueble', 'bano'], null); if (l) r.linea = l; }
  if (esObjeto(v.maletero)) r.maletero = { alto: num(v.maletero.alto, 391, 100, 2000), puertas: uno(v.maletero.puertas, [1, 2] as const, 2) };
  return r;
}
const REMATES: Remate[] = ['panel', 'relleno', 'tapon', 'barra', 'listones', 'cabecera', 'rincon', 'frenteEquipo', 'respaldo', 'repisa'];
const leerMarca = (v: unknown) => uno(v, Object.keys(MARCAS) as Marca[], 'ninguna');

function leerZona(v: unknown): Zona {
  const o = esObjeto(v) ? v : {};
  const comun = { ancho: quizas(o.ancho, 400, 4000), hueco: bool(o.hueco, false) };
  const parte = (q: Suelto) => ({
    entrepanos: Math.round(num(q.entrepanos, 0, 0, 20)), posiciones: posiciones(q.posiciones), tubo: bool(q.tubo, false),
    bisagra: uno(q.bisagra, ['izq', 'der'] as const, 'izq'), reparto: uno(q.reparto, ['iguales', 'primeroBajo'] as const, 'iguales'),
  });
  if (Array.isArray(o.niveles) && o.niveles.length) {
    return { ...comun, niveles: o.niveles.slice(0, 12).map((n) => {
      const q = esObjeto(n) ? n : {};
      return { ...parte(q), ...leerExtras(q), alto: quizas(q.alto, 400, 3000), contenido: uno(q.contenido, ['abierto', 'puertas', 'cajones', 'equipo', 'extraible'] as const, 'abierto'), puertas: uno(q.puertas, [1, 2] as const, 2), cajones: Math.round(num(q.cajones, 3, 1, 20)) };
    }) };
  }
  // proyectos de la primera versión
  return zonaNueva({
    ...comun, ...parte(o), puertas: uno(o.puertas, [0, 1, 2] as const, 0), cajones: Math.round(num(o.cajones, 0, 0, 20)),
    altoCajones: quizas(o.altoCajones, 400, 3000), cajonesArriba: bool(o.cajonesArriba, false),
  });
}

const par = (v: unknown, [min, max]: readonly [number, number]): [number, number] => {
  const l = Array.isArray(v) ? v : [];
  const a = num(l[0], min, min, max);
  return [a, num(l[1], max, a, max)];
};

function leerHolguras(v: unknown, d: Holguras): Holguras {
  const h = esObjeto(v) ? v : {};
  return {
    borde: num(h.borde, d.borde), junta: num(h.junta, d.junta), rielLado: num(h.rielLado, d.rielLado),
    rielFondo: num(h.rielFondo, d.rielFondo), entrepanoLado: num(h.entrepanoLado, d.entrepanoLado), entrepanoRetiro: num(h.entrepanoRetiro, d.entrepanoRetiro),
  };
}
function leerReglas(v: unknown, R: Reglas): Reglas {
  const r = esObjeto(v) ? v : {};
  return {
    ranura: num(r.ranura, R.ranura), amarre: num(r.amarre, R.amarre), apoyoCada: num(r.apoyoCada, R.apoyoCada), tuboBajoTablero: num(r.tuboBajoTablero, R.tuboBajoTablero),
    cajaBajoFrente: num(r.cajaBajoFrente, R.cajaBajoFrente), cajaSobreFrente: num(r.cajaSobreFrente, R.cajaSobreFrente),
    luzEntrepano: typeof r.luzEntrepano === 'number' ? num(r.luzEntrepano, 900) : null, anchoPuertaMax: num(r.anchoPuertaMax, R.anchoPuertaMax), anchoCajonMax: num(r.anchoCajonMax, R.anchoCajonMax),
  };
}

/** Los parámetros guardados del taller, siempre dentro de lo que se puede fabricar. */
export function leerParametros(v: unknown): Parametros {
  const o = esObjeto(v) ? v : {}, d = PARAMETROS, q = esObjeto(o.medidas) ? o.medidas : {}, M = d.medidas;
  const en = (k: keyof Medidas, min: number, max: number) => num(q[k], M[k], min, max);
  // antes «manija» y «fondo delgado» eran lo de fábrica, no una decisión del taller
  const viejo = !!Object.keys(o).length && !('rev' in o);
  return {
    rev: 2, espesor: uno(o.espesor, ESPESORES, d.espesor), espesorFrente: uno(o.espesorFrente, ESPESORES, d.espesorFrente), espesorTrasero: uno(o.espesorTrasero, ESPESORES_DELGADOS, d.espesorTrasero),
    caja: uno<Modulo['caja'] | null>(o.caja, ['costados', 'tapas'], null), fondoCajon: viejo && o.fondoCajon === 'delgado' ? null : uno<Modulo['fondoCajon'] | null>(o.fondoCajon, ['delgado', 'grueso'], null),
    apertura: viejo && o.apertura === 'manija' ? null : uno<Parametros['apertura']>(o.apertura, ['manija', 'push'], null), marca: leerMarca(o.marca), holguras: leerHolguras(o.holguras, d.holguras), reglas: leerReglas(o.reglas, d.reglas),
    medidas: {
      altoBajo: en('altoBajo', 700, 1100), fondoBajo: en('fondoBajo', 300, 800), zocaloCocina: en('zocaloCocina', 0, 300), espesorCubierta: uno(q.espesorCubierta, ESPESORES_CUBIERTA, M.espesorCubierta),
      altoAlto: en('altoAlto', 300, 1200), fondoAlto: en('fondoAlto', 200, 600), alturaAltos: en('alturaAltos', 1200, 2000),
      altoTorre: en('altoTorre', 1800, 3000), altoCloset: en('altoCloset', 1800, 3000), fondoCloset: en('fondoCloset', 350, 900), zocaloCloset: en('zocaloCloset', 0, 300),
    },
  };
}

export function leerModulo(v: unknown): Modulo {
  if (!esObjeto(v)) throw new ArchivoInvalido('Uno de los muebles del archivo está dañado.');
  const tipo = uno(v.tipo, Object.keys(NOMBRE_TIPO) as TipoModulo[], 'base');
  const d = moduloNuevo(PLANTILLAS.find((p) => p.modulo.tipo === tipo)?.clave ?? 'base');
  for (const k of ['ancho', 'alto', 'fondo'] as const) {
    if (typeof v[k] !== 'number' || !Number.isFinite(v[k])) throw new ArchivoInvalido(`Al mueble «${txt(v.nombre, 'sin nombre')}» le falta el ${k}.`);
  }
  const L = limitesDe({ tipo, remate: v.tipo === 'remate' ? (v.remate as Remate) : undefined });
  const mat = (x: unknown, def: string) => (typeof x === 'string' && existeMaterial(x) ? x : def);
  return {
    id: txt(v.id) || nuevoId(), codigo: /^M\d{1,4}$/.test(txt(v.codigo)) ? txt(v.codigo) : '', tipo, familia: esObjeto(v.familia) && txt(v.familia.id) ? { id: txt(v.familia.id), version: Math.round(num(v.familia.version, 1, 1)), nombre: txt(v.familia.nombre) } : null,
    nombre: txt(v.nombre, d.nombre) || d.nombre,
    ancho: v.ancho as number, alto: v.alto as number, fondo: v.fondo as number,
    x: num(v.x, 0), y: num(v.y, d.y), z: num(v.z, 0), giro: uno(v.giro, [0, 90, 180, 270] as const, 0),
    espesor: num(v.espesor, d.espesor), espesorFrente: num(v.espesorFrente, d.espesorFrente),
    apoyo: uno(v.apoyo, ['costados', 'patas', 'colgado'] as const, d.apoyo), zocalo: num(v.zocalo, d.zocalo), retiroZocalo: num(v.retiroZocalo, d.retiroZocalo),
    caja: uno(v.caja, ['costados', 'tapas'] as const, d.caja), techo: uno(v.techo, ['tapa', 'amarres'] as const, d.techo),
    cubierta: uno(v.cubierta, ['ninguna', 'tablero', 'piedra'] as const, d.cubierta), espesorCubierta: num(v.espesorCubierta, d.espesorCubierta), vueloCubierta: num(v.vueloCubierta, d.vueloCubierta),
    trasero: uno(v.trasero, ['ninguno', 'sobrepuesto', 'ranurado', 'embutido'] as const, d.trasero), espesorTrasero: num(v.espesorTrasero, d.espesorTrasero),
    fondoCajon: uno(v.fondoCajon, ['delgado', 'grueso'] as const, d.fondoCajon),
    materialCaja: mat(v.materialCaja, d.materialCaja), materialFrente: mat(v.materialFrente, d.materialFrente),
    vetaFrente: uno(v.vetaFrente, ['vertical', 'horizontal'] as const, d.vetaFrente), apertura: uno<Apertura>(v.apertura, ['manija', 'push', 'gola', 'larga'], d.apertura),
    holguras: leerHolguras(v.holguras, d.holguras), reglas: leerReglas(v.reglas, d.reglas), ...leerExtrasModulo(v),
    rango: esObjeto(v.rango) ? { ancho: par(v.rango.ancho, L.ancho), alto: par(v.rango.alto, L.alto), fondo: par(v.rango.fondo, L.fondo) } : null,
    zonas: tipo === 'personalizado' ? [] : Array.isArray(v.zonas) && v.zonas.length ? v.zonas.slice(0, 12).map(leerZona) : d.zonas,
    ...(tipo === 'personalizado' ? { aMedida: leerAMedida(v.aMedida, (s) => { throw new ArchivoInvalido(`El mueble «${txt(v.nombre, 'sin nombre')}» ${s}. No se abre para no perder ni cambiar sus medidas.`); }) } : {}),
  };
}

export function leerFamilia(v: unknown): Familia {
  if (!esObjeto(v) || !esObjeto(v.modulo)) throw new ArchivoInvalido('Una de las familias del archivo está dañada.');
  const { id: _, familia: _f, codigo: _c, ...modulo } = leerModulo(v.modulo);
  return {
    id: txt(v.id) || nuevoId(), version: Math.round(num(v.version, 1, 1)), nombre: txt(v.nombre) || 'Familia sin nombre', ambiente: uno(v.ambiente, AMBIENTES, 'Otro'), categoria: txt(v.categoria),
    descripcion: txt(v.descripcion), ...(txt(v.ref) ? { ref: txt(v.ref).slice(0, 12) } : {}), imagen: leerImagen(v.imagen), varianteDe: txt(v.varianteDe) || null, propia: bool(v.propia, true), modulo, modificada: txt(v.modificada) || new Date().toISOString(),
  };
}
/** Solo fotos metidas en el archivo: nada que se vaya a buscar a internet. */
const leerImagen = (v: unknown): string | null => (typeof v === 'string' && v.length < 3e6 && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(v) ? v : null);

/** Lee los acabados propios y los da a conocer. */
export function leerAcabados(v: unknown): Acabado[] {
  const l = (Array.isArray(v) ? v : []).filter(esObjeto).slice(0, 300).flatMap((a): Acabado[] =>
    (CLAVE_PROPIA.test(txt(a.clave)) ? [{ clave: txt(a.clave), nombre: txt(a.nombre) || 'Acabado sin nombre', color: /^#[0-9a-f]{6}$/i.test(txt(a.color)) ? txt(a.color) : '#cccccc', veta: bool(a.veta, false), imagen: leerImagen(a.imagen) }] : []));
  registrarPropios(l);
  return l;
}

export function leerTaller(v: unknown): Taller | null {
  if (!esObjeto(v)) return null;
  const t = { ...TALLER_VACIO, logo: leerImagen(v.logo) };
  for (const k of ['nombre', 'nit', 'telefono', 'correo', 'direccion', 'web'] as const) t[k] = txt(v[k]);
  return t;
}
function leerPropuesta(v: unknown): Propuesta {
  const o = esObjeto(v) ? v : {}, ids = (x: unknown) => (Array.isArray(x) ? x.filter((s): s is string => typeof s === 'string').slice(0, 300) : null);
  return { presentacion: txt(o.presentacion), condiciones: txt(o.condiciones), validez: Math.round(num(o.validez, PROPUESTA.validez, 1, 365)), imagenes: ids(o.imagenes) ?? [...PROPUESTA.imagenes], planos: ids(o.planos), precio: bool(o.precio, true), tecnico: bool(o.tecnico, true) };
}
function leerVistas(v: unknown): VistaGuardada[] {
  const punto = (q: unknown): [number, number, number] | null => (Array.isArray(q) && q.length === 3 && q.every((n) => typeof n === 'number' && Math.abs(n) < 1e6) ? (q as [number, number, number]) : null);
  return (Array.isArray(v) ? v : []).filter(esObjeto).slice(0, 500).flatMap((o) => {
    const ojo = punto(o.ojo), mira = punto(o.mira);
    return ojo && mira ? [{ id: txt(o.id) || nuevoId(), nombre: txt(o.nombre) || 'Vista', ojo, mira, razon: num(o.razon, 1.6, 0.2, 5), frentes: uno(o.frentes, ['cerrados', 'abiertos', 'ocultos'] as const, 'cerrados') }] : [];
  });
}

/** Un archivo de biblioteca: {familias: [...], acabados: [...]}. */
export function leerTextoFamilias(texto: string): Familia[] {
  let v: unknown;
  try { v = JSON.parse(texto); } catch { v = null; }
  if (!esObjeto(v) || !Array.isArray(v.familias) || Array.isArray(v.modulos)) throw new ArchivoInvalido('Este archivo no es una biblioteca de esta aplicación.');
  leerAcabados(v.acabados);
  return v.familias.slice(0, 500).map(leerFamilia);
}

export function leerPrecios(v: unknown): Precios {
  const o = esObjeto(v) ? v : {};
  const tabla = (t: unknown) => Object.fromEntries(Object.entries(esObjeto(t) ? t : {}).filter(([, x]) => typeof x === 'number' && Number.isFinite(x) && x >= 0)) as Record<string, number>;
  const plata = (x: unknown, def = 0) => num(x, def, 0, 1e12);
  const r: Precios = {
    laminas: tabla(o.laminas), accesorios: tabla(o.accesorios), cantoCajaMetro: plata(o.cantoCajaMetro), cantoFrenteMetro: plata(o.cantoFrenteMetro),
    manoObraModulo: plata(o.manoObraModulo), manoObraFija: plata(o.manoObraFija), margen: num(o.margen, 30, 0, 500),
    extras: Array.isArray(o.extras) ? o.extras.filter(esObjeto).slice(0, 2000).map((x) => ({ id: txt(x.id) || nuevoId(), nombre: txt(x.nombre), cantidad: num(x.cantidad, 1, 0, 1e6), valor: plata(x.valor) })) : [],
  };
  if (typeof o.transporte === 'number') r.transporte = plata(o.transporte);
  if (typeof o.instalacion === 'number') r.instalacion = plata(o.instalacion);
  if (o.margenDecidido === true) r.margenDecidido = true;
  if (esObjeto(o.impuesto)) r.impuesto = { como: uno(o.impuesto.como, ['no', 'incluido', 'suma'] as const, 'no'), pct: num(o.impuesto.pct, 0, 0, 100) };
  // los de antes de la 5.2 no traían la marca: se reconocen por sus valores
  const muestra = Array.isArray(o.muestra) ? o.muestra.filter((k): k is string => typeof k === 'string' && esDeMuestra(r, k)) : reconocerMuestra(r);
  return muestra.length ? { ...r, muestra } : r;
}

function leerAmbiente(a: Suelto): Ambiente {
  const L = LIMITES_AMBIENTE;
  const ancho = num(a.ancho, 3000, ...L.ancho), fondo = num(a.fondo, 3000, ...L.fondo), alto = num(a.alto, 2400, ...L.alto);
  const lista = (v: unknown) => (Array.isArray(v) ? v.filter(esObjeto).slice(0, 1000) : []);
  const e = esObjeto(a.entrante) ? a.entrante : null;
  const largo = (v: unknown, def: number) => num(v, def, 0, 20000);
  return {
    ancho, fondo, alto,
    entrante: e && { esquina: uno(e.esquina, ['fondo-izquierda', 'fondo-derecha', 'entrada-derecha', 'entrada-izquierda'] as const, 'fondo-derecha'), ancho: num(e.ancho, 1000, 100, ancho - 100), fondo: num(e.fondo, 1000, 100, fondo - 100) },
    aberturas: lista(a.aberturas).map((o) => {
      const tipo = uno(o.tipo, ['puerta', 'ventana'] as const, 'puerta');
      return { id: txt(o.id) || nuevoId(), tipo, pared: txt(o.pared, 'fondo'), desde: largo(o.desde, 0), ancho: num(o.ancho, 800, 100, 10000), alto: num(o.alto, 2000, 100, 6000), alfeizar: tipo === 'puerta' ? 0 : largo(o.alfeizar, 1000),
        apertura: uno(o.apertura, ['adentro', 'afuera', 'corrediza'] as const, 'adentro'), bisagra: uno(o.bisagra, ['izq', 'der'] as const, 'izq') };
    }),
    obstaculos: lista(a.obstaculos).map((o) => {
      const tipo = uno(o.tipo, ['columna', 'viga', 'otro'] as const, 'otro');
      return { id: txt(o.id) || nuevoId(), tipo, nombre: txt(o.nombre) || NOMBRE_OBSTACULO[tipo], x: largo(o.x, 0), z: largo(o.z, 0), y: largo(o.y, 0), ancho: num(o.ancho, 300, 10, 20000), fondo: num(o.fondo, 300, 10, 20000), alto: num(o.alto, 300, 10, 6000) };
    }),
    puntos: lista(a.puntos).map((o) => ({ id: txt(o.id) || nuevoId(), tipo: uno(o.tipo, ['electricidad', 'agua', 'desague', 'gas'] as const, 'electricidad'), pared: txt(o.pared, 'fondo'), desde: largo(o.desde, 0), altura: largo(o.altura, 300) })),
  };
}

/** La forma del archivo. La 5 agrega los muebles personalizados (`Modulo.aMedida`). */
export const VERSION = 5 as const;
/**
 * De una versión del archivo a la siguiente, un paso a la vez. Las versiones 1 a 3 se leen con los valores
 * que les faltan, como siempre. De la 4 a la 5 no cambia ningún dato: solo existe un tipo de mueble más.
 * Sube el número para que una aplicación anterior rechace el archivo en vez de abrirlo sin sus tableros.
 */
export function migrar(v: Suelto): Suelto {
  const de = typeof v.version === 'number' ? v.version : 1;
  if (de > VERSION) throw new ArchivoInvalido('Este proyecto se hizo con una versión más nueva de la aplicación.');
  if (de < 5 && Array.isArray(v.modulos) && v.modulos.some((m) => esObjeto(m) && (m.tipo === 'personalizado' || m.aMedida !== undefined))) throw new ArchivoInvalido(`El archivo dice que es de la versión ${de}, pero trae muebles personalizados, que existen desde la 5. Está dañado o lo cambiaron a mano.`);
  return de === VERSION ? v : { ...v, version: VERSION };
}

/** Convierte lo que venga en un proyecto sano, o explica por qué no se puede. */
export function leerProyecto(archivo: unknown): Proyecto {
  if (!esObjeto(archivo) || !Array.isArray(archivo.modulos) || !esObjeto(archivo.ambiente)) throw new ArchivoInvalido('Este archivo no es un proyecto de esta aplicación.');
  const v = migrar(archivo) as Suelto & { modulos: unknown[]; ambiente: Suelto };
  const c = esObjeto(v.cliente) ? v.cliente : {};
  const a = v.ambiente, j = esObjeto(v.ajustes) ? v.ajustes : {};
  const ahora = new Date().toISOString();
  const acabados = leerAcabados(v.acabados); // antes que los muebles: ellos los nombran
  const vistos = new Set<string>();
  if (v.modulos.length > 1000) throw new ArchivoInvalido('Este proyecto tiene más de 1000 muebles: divídalo en varios.');
  const modulos = v.modulos.map(leerModulo).map((m) => {
    const id = vistos.has(m.id) ? nuevoId() : m.id;
    vistos.add(id);
    return { ...m, id };
  });
  // los de la versión anterior no traían código: se numeran en su orden
  modulos.forEach((m, i) => { if (!m.codigo || modulos.findIndex((q) => q.codigo === m.codigo) < i) m.codigo = codigoLibre(modulos); });
  return {
    version: VERSION, id: txt(v.id) || nuevoId(), nombre: txt(v.nombre) || 'Proyecto sin nombre',
    cliente: { nombre: txt(c.nombre), telefono: txt(c.telefono), direccion: txt(c.direccion) }, notas: txt(v.notas),
    ambiente: leerAmbiente(a),
    modulos, familias: Array.isArray(v.familias) ? v.familias.slice(0, 2000).map(leerFamilia) : [],
    acabados, vistas: leerVistas(v.vistas), taller: leerTaller(v.taller), propuesta: leerPropuesta(v.propuesta),
    ajustes: {
      laminaLargo: num(j.laminaLargo, AJUSTES.laminaLargo, 500, 6000), laminaAncho: num(j.laminaAncho, AJUSTES.laminaAncho, 500, 6000),
      refilado: num(j.refilado, AJUSTES.refilado, 0, 200), cantoCaja: num(j.cantoCaja, AJUSTES.cantoCaja, 0, 5), cantoFrente: num(j.cantoFrente, AJUSTES.cantoFrente, 0, 5),
      sierra: num(j.sierra, AJUSTES.sierra, 0, 20), cobrar: uno(j.cobrar, ['area', 'laminas'] as const, 'area'),
      girar: Object.fromEntries(Object.entries(esObjeto(j.girar) ? j.girar : {}).filter((x): x is [string, boolean] => typeof x[1] === 'boolean').slice(0, 5000)),
      desperdicio: num(j.desperdicio, AJUSTES.desperdicio, 0, 100),
    },
    precios: leerPrecios(v.precios), aprobado: esObjeto(v.aprobado) && txt(v.aprobado.huella) ? { cuando: txt(v.aprobado.cuando), huella: txt(v.aprobado.huella), ...(v.aprobado.definido === true ? { definido: true } : {}), ...(esObjeto(v.aprobado.respuestas) ? { respuestas: Object.fromEntries(Object.entries(v.aprobado.respuestas).flatMap(([k, s]) => (typeof s === 'string' ? [[k, s.slice(0, 200)]] : []))) } : {}) } : null, creado: txt(v.creado) || ahora, modificado: txt(v.modificado) || ahora,
    ...leerRevisado(v),
  };
}

/** Lo que solo traen los proyectos de la 5.2 en adelante: si no viene, no se escribe. */
function leerRevisado(v: Suelto): Partial<Proyecto> {
  const r: Partial<Proyecto> = {}, c = esObjeto(v.cliente) ? v.cliente : {};
  if (v.ejemplo === true || c.nombre === 'Cliente de ejemplo') r.ejemplo = true;
  if (esObjeto(v.referencias)) { const l = leerReferencias(v.referencias); if (Object.keys(l).length) r.referencias = l; }
  if (Array.isArray(v.revisiones)) r.revisiones = v.revisiones.filter(esObjeto).slice(0, 500).flatMap((q) => (txt(q.clave) ? [{ clave: txt(q.clave), cuando: txt(q.cuando), nota: txt(q.nota) }] : []));
  return r;
}

const PARTES: Record<string, string> = {
  nombre: 'el nombre', cliente: 'los datos del cliente', notas: 'las notas', ambiente: 'el cuarto', familias: 'los modelos de mueble', acabados: 'los acabados propios', vistas: 'las vistas guardadas',
  taller: 'los datos del taller', propuesta: 'la propuesta', ajustes: 'los ajustes de corte', precios: 'los precios', materialCaja: 'el acabado del mueble', materialFrente: 'el acabado de los frentes',
  ancho: 'el ancho', alto: 'el alto', fondo: 'el fondo', zonas: 'lo que lleva por dentro', x: 'el sitio', y: 'el sitio', z: 'el sitio',
};
/** ¿Se perdió o cambió algo de «a» al leerlo? Lo que «b» trae de más no importa. */
function cambio(a: unknown, b: unknown): boolean {
  if (Array.isArray(a)) return !Array.isArray(b) || a.length !== b.length || a.some((x, i) => cambio(x, b[i]));
  if (esObjeto(a)) return !esObjeto(b) || Object.keys(a).some((k) => a[k] !== undefined && cambio(a[k], b[k]));
  return a !== b && !(a === null && b === undefined);
}
/** Lo que un archivo traía y no entró igual, en palabras. Los de versiones viejas cambian de forma a propósito: solo se cuentan sus muebles. */
export function ajustesAlLeer(texto: string, p: Proyecto): string[] {
  const o = JSON.parse(texto) as Suelto, ms = o.modulos as Suelto[];
  const out: string[] = [];
  const de = (a: Suelto, b: Suelto, quien: string) => { const l = [...new Set(Object.keys(a).filter((k) => k !== 'id' && k !== 'codigo' && k !== 'version' && k !== 'modulos' && a[k] !== undefined && cambio(a[k], b[k])).map((k) => PARTES[k] ?? 'su construcción'))]; if (l.length) out.push(`${quien}: se ajustó ${l.join(', ')}.`); };
  if (o.version === 3 || o.version === 4 || o.version === VERSION) {
    de(o, p as unknown as Suelto, 'Proyecto');
    ms.forEach((m, i) => de(m, p.modulos[i] as unknown as Suelto, `«${p.modulos[i].nombre}»`));
  } else ms.forEach((m, i) => { for (const k of ['materialCaja', 'materialFrente'] as const) if (typeof m[k] === 'string' && m[k] !== p.modulos[i][k]) out.push(`«${p.modulos[i].nombre}»: se ajustó ${PARTES[k]}.`); });
  return out;
}

export function leerTextoProyecto(texto: string): Proyecto {
  let v: unknown;
  try { v = JSON.parse(texto); } catch { throw new ArchivoInvalido('El archivo no se puede leer: no es un proyecto o está incompleto.'); }
  return leerProyecto(v);
}
