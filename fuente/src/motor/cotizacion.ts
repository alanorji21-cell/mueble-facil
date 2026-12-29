import { calcularDespiece } from './despiece';
import { planCorte } from './plan';
import { clavePrecioEquipo, equiposProyecto, loCobra } from './suministro';
import type { Proyecto } from './tipos';
import { suma } from './util';

export interface Renglon { clave: string; nombre: string; cantidad: number; unidad: string; precio: number; total: number;
  /** El precio es del proyecto de ejemplo, no del taller. */ muestra?: true }

export interface Cotizacion {
  materiales: Renglon[];
  cantos: Renglon[];
  accesorios: Renglon[];
  /** Los que pone o fabrica el taller. Los demás no se cobran. */
  equipos: Renglon[];
  extras: Renglon[];
  manoObra: Renglon[];
  costo: number;
  ganancia: number;
  /** Costo más ganancia, antes de impuestos. */
  subtotal: number;
  impuesto: number;
  total: number;
  /** Lo que se usa en el proyecto y todavía vale cero. */
  sinPrecio: string[];
  /** Lo que se usa con un precio de ejemplo. */
  deMuestra: string[];
  /** Muebles que así como están no se pueden construir: su costo no sirve. */
  conError: string[];
  /** Piezas que no salen de ninguna lámina: no están cobradas en el plan. */
  sinLamina: number;
}

/** Costo + ganancia. La ganancia es un porcentaje sobre el costo. */
export function cotizar(p: Proyecto): Cotizacion {
  const d = calcularDespiece(p);
  const pr = p.precios;
  const renglon = (clave: string, nombre: string, cantidad: number, unidad: string, precio: number): Renglon => ({ clave, nombre, cantidad, unidad, precio, total: cantidad * precio });
  const son = new Set(pr.muestra), marcar = (donde: string, l: Renglon[], c: 'clave' | 'nombre' = 'clave') => l.map((r): Renglon => (son.has(`${donde}${r[c]}`) ? { ...r, muestra: true } : r));
  const plan = p.ajustes.cobrar === 'laminas' ? planCorte(p) : null;
  const laminas = (m: { clave: string; laminas: number }) => (plan ? plan.find((q) => q.clave === m.clave)?.hojas.length ?? 0 : m.laminas);
  const materiales = marcar('laminas.', d.materiales.map((m) => renglon(m.clave, `${m.material} de ${String(m.espesor).replace('.', ',')} mm`, laminas(m), 'lámina', pr.laminas[m.clave] ?? 0)));
  const cantos = marcar('', [
    renglon('cantoCajaMetro', 'Canto delgado', d.cantoCaja, 'm', pr.cantoCajaMetro),
    renglon('cantoFrenteMetro', 'Canto grueso', d.cantoFrente, 'm', pr.cantoFrenteMetro),
  ].filter((r) => r.cantidad > 0));
  const accesorios = marcar('accesorios.', d.accesorios.map((a) => renglon(a.nombre, a.nombre, a.cantidad, a.unidad, pr.accesorios[a.nombre] ?? 0)));
  const cobrados = equiposProyecto(p).filter((q) => loCobra(q.quien)).map((q) => q.nombre);
  const equipos = [...new Set(cobrados)].map((n) => renglon(clavePrecioEquipo(n), n, cobrados.filter((x) => x === n).length, 'und', pr.accesorios[clavePrecioEquipo(n)] ?? 0));
  const extras = [
    ...([['transporte', 'Transporte'], ['instalacion', 'Instalación']] as const).filter(([k]) => (pr[k] ?? 0) > 0).map(([k, n]) => renglon(k, n, 1, 'global', pr[k]!)),
    ...marcar('extras.', pr.extras.map((x) => renglon(x.id, x.nombre, x.cantidad, 'und', x.valor)), 'nombre'),
  ];
  const manoObra = marcar('', [
    renglon('manoObraModulo', 'Mano de obra por módulo', p.modulos.filter((m) => m.tipo !== 'equipo').length, 'módulo', pr.manoObraModulo),
    renglon('manoObraFija', 'Mano de obra general', 1, 'global', pr.manoObraFija),
  ]);
  const costo = suma([...materiales, ...cantos, ...accesorios, ...equipos, ...extras, ...manoObra].map((r) => r.total));
  const ganancia = (costo * pr.margen) / 100;
  const subtotal = costo + ganancia, impuesto = pr.impuesto?.como === 'suma' ? (subtotal * pr.impuesto.pct) / 100 : 0;
  const sinPrecio = [...materiales, ...cantos, ...accesorios, ...equipos].filter((r) => !(r.precio > 0)).map((r) => r.nombre);
  if (p.modulos.length && !(pr.manoObraModulo + pr.manoObraFija > 0)) sinPrecio.push('Mano de obra');
  return { materiales, cantos, accesorios, equipos, extras, manoObra, costo, ganancia, subtotal, impuesto, total: subtotal + impuesto, sinPrecio, deMuestra: [...materiales, ...cantos, ...accesorios, ...extras, ...manoObra].filter((r) => r.muestra).map((r) => r.nombre), conError: d.porModulo.filter((x) => x.avisos.some((a) => a.nivel === 'error')).map((x) => x.modulo.nombre), sinLamina: plan ? suma(plan.map((q) => q.fuera.length)) : 0 };
}
