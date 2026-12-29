// Cuándo un documento está completo y cuándo es un borrador.
import { faltaAnclaje, pideAnclaje } from './anclaje';
import { paredDe, revisarAmbiente, revisarCuarto } from './ambiente';
import { acabadosUsados } from './acabados';
import { armar } from './armado';
import { faltasComerciales } from './configuracion';
import { cotizar } from './cotizacion';
import { porDefinir, revisarPlano } from './ensamble';
import { faltaHumeda } from './humeda';
import { sinReconocer } from './meson';
import { faltaNevera, nichosNevera } from './nevera';
import { planCorte, verificarPlan } from './plan';
import { equiposSinDefinir } from './suministro';
import { suma } from './util';
import type { Modulo, Proyecto } from './tipos';

/** Lo que impide construir este diseño tal como está. */
export function faltasDiseno(p: Proyecto): string[] {
  const malos = p.modulos.filter((m) => armar(m).avisos.some((a) => a.nivel === 'error'));
  return [
    ...(p.modulos.length ? [] : ['No hay muebles.']),
    ...malos.flatMap((m) => (m.tipo === 'personalizado' ? armar(m).avisos.filter((a) => a.nivel === 'error').map((a) => `${m.codigo} «${m.nombre}»: ${a.texto}`) : [`«${m.nombre}» tiene medidas que no se pueden construir.`])),
    ...p.modulos.filter((m) => m.especial?.trim()).map((m) => `${m.codigo} «${m.nombre}» lleva un trabajo que la aplicación no hace: ${m.especial!.trim()}. No está en las piezas ni en el precio, y no se puede aprobar para cortar.`),
    ...[...revisarCuarto(p.ambiente), ...revisarAmbiente(p)].filter((a) => a.nivel === 'error').map((a) => a.texto),
  ];
}
/** Vale para el cliente y para el taller: nadie entrega ni corta con un hueco que no ha visto. */
const huecos = (p: Proyecto) => sinReconocer(p).map((d) => `Revisar en «Entregar»: ${d.texto}`);
const lista = (l: string[]) => `${l.slice(0, 4).join(', ')}${l.length > 4 ? '…' : ''}`;
const equipos = (p: Proyecto) => { const l = equiposSinDefinir(p); return l.length ? [`Decir en «Entregar» quién pone ${l.length === 1 ? 'este equipo' : `estos ${l.length} equipos`}: ${lista(l.map((q) => `${q.nombre} (${q.modulo.codigo})`))}.`] : []; };
const humedas = (p: Proyecto) => p.modulos.flatMap((m) => { const l = faltaHumeda(m); return l.length ? [`Definir en «Entregar» la zona húmeda de ${m.codigo} «${m.nombre}»: ${l.join(', ')}.`] : []; });
const fueraDeLamina = (p: Proyecto) => suma(planCorte(p).map((g) => g.fuera.length));

const ES_EJEMPLO = 'Este es el proyecto de ejemplo: sirve para aprender. Para un cliente, use «Crear proyecto».';

/** Lo que le falta a la propuesta para entregarla como definitiva. */
export function faltasPropuesta(p: Proyecto): string[] {
  const out = [...(p.ejemplo ? [ES_EJEMPLO] : []), ...faltasDiseno(p)], q = p.propuesta, c = q.precio && p.modulos.length ? cotizar(p) : null;
  out.push(...huecos(p), ...equipos(p), ...humedas(p));
  if (!p.taller?.nombre.trim()) out.push('El nombre de su taller.');
  if (!p.taller?.telefono.trim() && !p.taller?.correo.trim()) out.push('Un teléfono o correo de su taller.');
  if (!p.cliente.nombre.trim()) out.push('El nombre del cliente, en «Ambiente».');
  if (c?.sinPrecio.length) out.push(`${c.sinPrecio.length === 1 ? 'Un precio' : `${c.sinPrecio.length} precios`} en «Cotización»: ${c.sinPrecio.slice(0, 4).join(', ')}${c.sinPrecio.length > 4 ? '…' : ''}.`);
  if (c?.deMuestra.length) out.push(`${c.deMuestra.length === 1 ? 'Un precio es' : `${c.deMuestra.length} precios son`} de ejemplo, no de su taller. Cámbielos en «Cotización»: ${lista(c.deMuestra)}.`);
  if (c) out.push(...faltasComerciales(p.precios));
  const fuera = p.modulos.length ? fueraDeLamina(p) : 0;
  if (fuera) out.push(`${fuera === 1 ? 'Una pieza no sale' : `${fuera} piezas no salen`} de la lámina: mire «Plan de corte».`);
  if (!q.condiciones.trim()) out.push('Las condiciones: forma de pago, tiempo de entrega y qué incluye.');
  if (/__/.test(q.condiciones)) out.push('Llenar el espacio «__» de las condiciones.');
  return out;
}

/** Los que piden anclaje y no lo tienen definido, o cambiaron de pared después. */
export function anclajesPendientes(p: Pick<Proyecto, 'ambiente' | 'modulos'>): { modulo: Modulo; porque: string }[] {
  return p.modulos.filter(pideAnclaje).flatMap((modulo) => {
    const l = faltaAnclaje(modulo);
    if (!l.length && modulo.anclaje!.pared !== paredDe(modulo, p.ambiente).id) l.push('cambió de pared después de definirlo');
    return l.length ? [{ modulo, porque: l.join(' y ') }] : [];
  });
}

/** Lo que impide mandar el diseño a cortar. */
export function faltasTaller(p: Proyecto): string[] {
  const out = [...(p.ejemplo ? [ES_EJEMPLO] : []), ...faltasDiseno(p)];
  if (!p.modulos.length) return out;
  for (const m of p.modulos) out.push(...armar(m).cruces.map((c) => `${m.codigo} «${m.nombre}»: ${c}`));
  out.push(...huecos(p), ...equipos(p), ...humedas(p));
  for (const m of p.modulos) for (const q of nichosNevera(m)) { const l = faltaNevera(q.nicho); if (l.length) out.push(`Poner en «Diseño» los datos de la nevera de ${m.codigo} «${m.nombre}»: ${l.join(' y ')}.`); }
  const anclar = anclajesPendientes(p);
  if (anclar.length) out.push(`Definir en «Entregar» el anclaje contra vuelco de ${anclar.map((q) => `${q.modulo.codigo} «${q.modulo.nombre}» (${q.porque})`).join(', ')}.`);
  const plan = planCorte(p), fuera = suma(plan.map((g) => g.fuera.length)), mal = verificarPlan(p, plan);
  if (fuera) out.push(`${fuera === 1 ? 'Una pieza no sale' : `${fuera} piezas no salen`} de la lámina.`);
  // lo que no sale de la lámina ya está contado arriba
  if (mal.length > 0 && !fuera) out.push(...mal.map((s) => `El plan de corte no coincide: ${s}`));
  if (!out.length) out.push(...p.modulos.flatMap(revisarPlano));
  return out;
}

/** Lo que los planos no traen y el taller debe definir, con los muebles en que falta. */
export function pendientesTaller(p: Pick<Proyecto, 'modulos'>): { texto: string; codigos: string[] }[] {
  const l = new Map<string, string[]>();
  for (const m of p.modulos) for (const s of porDefinir(m)) l.set(s, [...(l.get(s) ?? []), m.codigo]);
  return [...l].map(([texto, codigos]) => ({ texto, codigos }));
}

export interface PorConfirmar { texto: string; pide?: string; codigos: string[] }
/** Lo que alguien tiene que confirmar, uno por uno, para poder aprobar. */
export function preguntasTaller(p: Pick<Proyecto, 'modulos'>): PorConfirmar[] {
  const l = new Map<string, PorConfirmar>();
  for (const m of p.modulos) for (const q of armar(m).confirmar) {
    const x = l.get(q.texto) ?? { ...q, codigos: [] };
    if (!x.codigos.includes(m.codigo)) x.codigos.push(m.codigo);
    l.set(q.texto, x);
  }
  return [...l.values()];
}
/** Una casilla se contesta marcándola; un dato, escribiéndolo. */
export const contestada = (q: Pick<PorConfirmar, 'texto' | 'pide'>, r: Record<string, string> | undefined) => r !== undefined && Object.hasOwn(r, q.texto) && (!q.pide || r[q.texto].trim() !== '');

/** Al volver a abrirlo, los datos pueden venir en otro orden: eso no es un cambio. */
const enOrden = (_: string, v: unknown) => (typeof v === 'object' && v !== null && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
function resumen(v: unknown): string {
  let a = 0x811c9dc5, b = 5381;
  for (const c of JSON.stringify(v, enOrden)) { const n = c.charCodeAt(0); a = Math.imul(a ^ n, 0x01000193); b = (Math.imul(b, 33) + n) | 0; }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
type Aprobable = Pick<Proyecto, 'ambiente' | 'modulos' | 'ajustes' | 'referencias'>;
/**
 * Cambia si cambia cualquier cosa que se corte, se compre o se instale.
 * Son tres partes: diseño, referencias de herrajes y acabados propios. Las que están vacías no se escriben.
 */
export function huellaTaller(p: Aprobable): string {
  const refs = Object.entries(p.referencias ?? {}).flatMap(([k, v]) => (v?.trim() ? [[k, v.trim()]] : [])).sort(([x], [y]) => (x < y ? -1 : 1));
  const propios = acabadosUsados(p.modulos).map((q) => [q.clave, q.nombre, q.veta]);
  return [resumen([p.ambiente, p.modulos, p.ajustes]), refs.length ? resumen(refs) : '', propios.length ? resumen(propios) : ''].join('.').replace(/\.+$/, '');
}
/** Qué cambió desde que se aprobó, en palabras. Una aprobación anterior a la 5.2.6 no anotó referencias ni acabados: no se puede decir que cambiaron. */
export function queCambio(p: Aprobable & Pick<Proyecto, 'aprobado'>): string {
  const [d, r] = huellaTaller(p).split('.'), [d0, r0, a0] = (p.aprobado?.huella ?? '').split('.');
  if (d !== d0) return 'El diseño cambió';
  if ((r ?? '') !== (r0 ?? '')) return r0 ? 'La marca o referencia de un herraje cambió' : 'Se anotaron referencias de herrajes';
  return a0 ? 'Un acabado propio cambió' : 'Se anotó un acabado propio';
}
/** La que se imprime mide siempre lo mismo, para poderla comparar a ojo. */
const corta = (h: string) => (h.includes('.') ? resumen(h) : h);
/** Con esto se sabe si un papel es de este diseño o de otro: cambia con él. */
export const idDiseno = (p: Proyecto) => corta(huellaTaller(p)).toUpperCase().match(/.{1,4}/g)!.join('-');
/** Aprobado es aprobado y sin nada pendiente: una aprobación vieja no tapa lo que hoy falta. */
export function estadoTaller(p: Proyecto): 'borrador' | 'aprobado' | 'cambio' {
  if (!p.aprobado || p.ejemplo) return 'borrador';
  if (p.aprobado.huella !== huellaTaller(p)) return 'cambio';
  if (preguntasTaller(p).some((q) => !contestada(q, p.aprobado!.respuestas))) return 'borrador';
  return (!p.aprobado.definido && pendientesTaller(p).length) || faltasTaller(p).length ? 'borrador' : 'aprobado';
}
