// La configuración inicial del taller: qué falta, qué sigue siendo de ejemplo y
// qué está listo. Aquí no hay ningún valor del taller: solo se revisa.
import { MATERIALES, sinRH } from './materiales';
import { armar } from './armado';
import type { Parametros } from './parametros';
import { AJUSTES } from './proyecto';
import { CONDICIONES_EJEMPLO } from './propuesta';
import type { Ajustes, Impuesto, Precios, Proyecto, Taller } from './tipos';
import { copiar } from './util';

/** Las piezas de compra que se nombran con marca y referencia. */
export const REFERENCIAS = { bisagra: 'Bisagras', riel: 'Rieles de cajón', manija: 'Manijas', gola: 'Perfil gola', pata: 'Patas y zócalo', piston: 'Pistones y elevables', tubo: 'Barras de colgar y soportes', union: 'Tornillos y unión de las cajas', cuelgue: 'Cuelgue de los altos', canto: 'Cantos' } as const;
export type Referencia = keyof typeof REFERENCIAS;
export type AjustesTaller = Omit<Ajustes, 'girar'>;
export const PUNTOS_CONFIGURACION = ['datos', 'logo', 'condiciones', 'precios', 'acabados', 'lamina', 'herrajes', 'corte', 'costos', 'utilidad'] as const;
export type PuntoConfiguracion = (typeof PUNTOS_CONFIGURACION)[number];
const CONFIRMABLES = ['lamina', 'corte'] as const;
export interface Configuracion {
  rev: 1;
  /** El taller no usa logo. */
  sinLogo: boolean;
  condiciones: string;
  validez: number;
  /** Los que vende hoy. null: no lo ha dicho. */
  acabados: string[] | null;
  ajustes: AjustesTaller;
  /** Marca y referencia que de verdad compra. */
  referencias: Partial<Record<Referencia, string>>;
  /** Valores que trae la aplicación y el taller dio por suyos. */
  confirmado: (typeof CONFIRMABLES)[number][];
}
const { girar: _, ...AJUSTES_TALLER } = AJUSTES;
export const CONFIGURACION: Configuracion = { rev: 1, sinLogo: false, condiciones: '', validez: 15, acabados: null, ajustes: AJUSTES_TALLER, referencias: {}, confirmado: [] };

const esObjeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown, def: number, min: number, max: number) => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : def);
const txt = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');
export function leerConfiguracion(v: unknown): Configuracion {
  const o = esObjeto(v) ? v : {}, a = esObjeto(o.ajustes) ? o.ajustes : {}, D = AJUSTES_TALLER, r = esObjeto(o.referencias) ? o.referencias : {};
  return {
    rev: 1, sinLogo: o.sinLogo === true, condiciones: txt(o.condiciones, 2000), validez: Math.round(num(o.validez, 15, 1, 365)),
    acabados: Array.isArray(o.acabados) ? o.acabados.filter((s): s is string => typeof s === 'string').slice(0, 500) : null,
    ajustes: {
      laminaLargo: num(a.laminaLargo, D.laminaLargo, 500, 6000), laminaAncho: num(a.laminaAncho, D.laminaAncho, 500, 6000), refilado: num(a.refilado, D.refilado, 0, 200), cantoCaja: num(a.cantoCaja, D.cantoCaja, 0, 5),
      cantoFrente: num(a.cantoFrente, D.cantoFrente, 0, 5), sierra: num(a.sierra, D.sierra, 0, 20), cobrar: a.cobrar === 'laminas' ? 'laminas' : 'area', desperdicio: num(a.desperdicio, D.desperdicio, 0, 100),
    },
    referencias: leerReferencias(r), confirmado: CONFIRMABLES.filter((k) => Array.isArray(o.confirmado) && o.confirmado.includes(k)),
  };
}
export const leerReferencias = (r: Record<string, unknown>): Partial<Record<Referencia, string>> => Object.fromEntries((Object.keys(REFERENCIAS) as Referencia[]).flatMap((k) => { const s = txt(r[k], 120); return s.trim() ? [[k, s]] : []; }));

// ---------- lo comercial de un proyecto ----------

export const textoImpuesto = (i: Impuesto | undefined) => (!i ? 'No se ha dicho si incluye impuestos.' : i.como === 'suma' ? `Incluye ${String(i.pct).replace('.', ',')} % de impuestos.` : i.como === 'incluido' ? 'Los impuestos ya están incluidos en el valor.' : 'No incluye impuestos.');
/** Lo que nadie ha decidido sobre el valor. La ganancia de fábrica no es una decisión. */
export function faltasComerciales(p: Precios): string[] {
  const suelto = (r: RegExp) => p.extras.some((x) => r.test(x.nombre) && x.cantidad * x.valor > 0);
  return [
    p.transporte === undefined && !suelto(/transporte|flete|acarreo/i) && 'Decir en «Cotización» cuánto cobra por el transporte, o que no lo cobra.',
    p.instalacion === undefined && !suelto(/instalaci|montaje/i) && 'Decir en «Cotización» cuánto cobra por la instalación, o que no la cobra aparte.',
    !p.margenDecidido && `Confirmar en «Cotización» la ganancia: ${String(p.margen).replace('.', ',')} % es el valor con que viene.`,
    !p.impuesto && 'Decir en «Cotización» si el valor lleva impuestos.',
    p.impuesto?.como === 'suma' && !(p.impuesto.pct > 0) && 'Escribir en «Cotización» el porcentaje de impuestos.',
  ].filter((s): s is string => !!s);
}

// ---------- la lista del taller ----------

export type EstadoPunto = 'ejemplo' | 'pendiente' | 'listo';
export const NOMBRE_ESTADO: Record<EstadoPunto, string> = { ejemplo: 'Datos de ejemplo', pendiente: 'Configuración pendiente', listo: 'Lista para trabajar' };
export interface DelTaller { taller: Taller | null; precios: Precios; parametros: Parametros; config: Configuracion }
export interface PuntoRevisado { id: PuntoConfiguracion; titulo: string; estado: EstadoPunto; falta: string[] }
/** Las láminas que el taller necesita con precio: sus acabados, en el espesor de las cajas y en el de los frentes. */
export const laminasPorPreciar = (t: Pick<DelTaller, 'parametros' | 'config'>): string[] => [...new Set((t.config.acabados ?? []).flatMap((c) => [`${c}|${t.parametros.espesor}`, `${c}|${t.parametros.espesorFrente}`]))];
export function puntosConfiguracion({ taller: t, precios: p, parametros, config: c }: DelTaller): PuntoRevisado[] {
  const punto = (id: PuntoConfiguracion, titulo: string, faltas: (string | false | null | undefined)[], ejemplo: string[] = []): PuntoRevisado => {
    const falta = faltas.filter((s): s is string => !!s);
    return { id, titulo, estado: ejemplo.length ? 'ejemplo' : falta.length ? 'pendiente' : 'listo', falta: [...ejemplo, ...falta] };
  };
  const sinValor = laminasPorPreciar({ parametros, config: c }).filter((k) => !((p.laminas[k] ?? 0) > 0)).length, comercial = faltasComerciales(p);
  const deFabrica = (k: 'lamina' | 'corte', s: string) => (c.confirmado.includes(k) ? [] : [`${s} Son los que trae la aplicación: revíselos y confirme que son los suyos.`]);
  return [
    punto('datos', 'Datos del taller', [!t?.nombre.trim() && 'El nombre.', !t?.telefono.trim() && !t?.correo.trim() && 'Un teléfono o un correo.']),
    punto('logo', 'Logo', [!t?.logo && !c.sinLogo && 'Poner el logo o marcar que no usa.']),
    punto('condiciones', 'Condiciones comerciales', [!c.condiciones.trim() && 'Escribir forma de pago, tiempo de entrega y qué incluye.', /__/.test(c.condiciones) && 'Llenar el espacio «__».'], c.condiciones.trim() === CONDICIONES_EJEMPLO ? ['Siguen siendo las de ejemplo.'] : []),
    punto('precios', 'Precios', [!c.acabados?.length && 'Escoger primero los acabados que vende.', sinValor > 0 && `${sinValor === 1 ? 'Una lámina' : `${sinValor} láminas`} sin precio.`, !(p.cantoCajaMetro > 0) && 'El metro de canto delgado.', !(p.cantoFrenteMetro > 0) && 'El metro de canto grueso.'],
      p.muestra?.length ? [`${p.muestra.length} precios son del ejemplo de la aplicación.`] : []),
    punto('acabados', 'Materiales y acabados', [!c.acabados?.length && 'Marcar los que vende hoy.']),
    punto('lamina', 'Formato de lámina', [], deFabrica('lamina', `Lámina de ${c.ajustes.laminaLargo} × ${c.ajustes.laminaAncho} mm.`)),
    punto('herrajes', 'Herrajes y referencias', (['bisagra', 'riel', 'manija', 'union'] as const).map((k) => !c.referencias[k]?.trim() && `Qué usa en: ${REFERENCIAS[k].toLowerCase()}.`)),
    punto('corte', 'Corte, cantos y desperdicio', [], deFabrica('corte', 'Refilado, sierra, cantos y desperdicio.')),
    punto('costos', 'Mano de obra, transporte e instalación', [!(p.manoObraModulo + p.manoObraFija > 0) && 'La mano de obra.', comercial.some((s) => /transporte/.test(s)) && 'El transporte.', comercial.some((s) => /instalación/.test(s)) && 'La instalación.']),
    punto('utilidad', 'Ganancia e impuestos', [!p.impuesto && 'Decir si cobra impuestos.', p.impuesto?.como === 'suma' && !(p.impuesto.pct > 0) && 'El porcentaje de impuestos.'], p.margenDecidido ? [] : [`${p.margen} % de ganancia es el valor que trae la aplicación.`]),
  ];
}

/** Lleva lo del taller a un proyecto que ya existe. Lo que el taller no ha puesto no borra lo del proyecto. */
export function conConfiguracion(p: Proyecto, t: DelTaller): Proyecto {
  const q = copiar(p), P = t.precios, con = (a: Record<string, number>, b: Record<string, number>) => ({ ...a, ...Object.fromEntries(Object.entries(b).filter(([, v]) => v > 0)) });
  if (t.taller?.nombre.trim()) q.taller = copiar(t.taller);
  const precios: Precios = { ...q.precios, laminas: con(q.precios.laminas, P.laminas), accesorios: con(q.precios.accesorios, P.accesorios) };
  for (const k of ['cantoCajaMetro', 'cantoFrenteMetro', 'manoObraModulo', 'manoObraFija'] as const) if (P[k] > 0) precios[k] = P[k];
  if (P.margenDecidido) { precios.margen = P.margen; precios.margenDecidido = true; }
  for (const k of ['transporte', 'instalacion'] as const) if (P[k] !== undefined) precios[k] = P[k];
  if (P.impuesto) precios.impuesto = { ...P.impuesto };
  // un valor de ejemplo que el taller reemplazó ya no lo es, aunque coincida
  if (precios.muestra) { const son = new Set(P.muestra); const m = precios.muestra.filter((k) => { const [g, ...r] = k.split('.'); const v = r.length ? (g === 'laminas' || g === 'accesorios' ? P[g][r.join('.')] : undefined) : P[g as 'manoObraFija']; return son.has(k) || !((v ?? 0) > 0); }); if (m.length) precios.muestra = m; else delete precios.muestra; }
  q.precios = precios;
  if (t.config.confirmado.length === CONFIRMABLES.length) q.ajustes = { ...t.config.ajustes, girar: q.ajustes.girar };
  if (Object.keys(t.config.referencias).length) q.referencias = { ...q.referencias, ...t.config.referencias };
  if (!q.propuesta.condiciones.trim() && t.config.condiciones.trim()) q.propuesta = { ...q.propuesta, condiciones: t.config.condiciones, validez: t.config.validez };
  return q;
}

/** Los acabados del proyecto que el taller no tiene marcados como disponibles. */
export function acabadosSinMarcar(p: Pick<Proyecto, 'modulos'>, c: Configuracion): string[] {
  if (!c.acabados?.length) return [];
  const si = new Set(c.acabados), tableros = new Set(MATERIALES.map((m) => m.clave));
  return [...new Set(p.modulos.flatMap((m) => armar(m).piezas.filter((z) => !z.fueraDeCorte).map((z) => sinRH(z.material))))].filter((k) => !si.has(k) && (tableros.has(k) || k.startsWith('propio')));
}
