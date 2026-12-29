// Plan de corte: las mismas piezas del despiece, acomodadas en láminas.
import { acomodar, type Puesta, type Rect2 } from '../geometria/cortes';
import { armar } from './armado';
import { material } from './materiales';
import { areaTerminada, piezasDelProyecto, util, type PiezaTaller } from './piezas';
import type { Proyecto } from './tipos';
import { mm, suma } from './util';

export interface HojaCorte { puestas: (Puesta & { de: PiezaTaller })[]; retales: Rect2[]; aprovechado: number }
export interface PlanMaterial {
  clave: string;
  material: string;
  espesor: number;
  hojas: HojaCorte[];
  /** No salen de la lámina ni solas. */
  fuera: PiezaTaller[];
  /** m² de piezas, de retales que sirven y de lo que se pierde (sierra, refilado y tiras). */
  piezas: number;
  retales: number;
  perdido: number;
  /** m² que se quitan de las piezas después de cortarlas: van dentro de «piezas» y no son retal. Solo si hay. */
  quitado?: number;
}
/** Desde qué tamaño un sobrante se guarda como retal. */
export const RETAL_MINIMO = 200;

const ultimo = new WeakMap<Proyecto['modulos'], { ajustes: Proyecto['ajustes']; plan: PlanMaterial[] }>();

/** Las x van a lo largo de la lámina (la veta) y ya cuentan el refilado. */
export function planCorte(p: Pick<Proyecto, 'modulos' | 'ajustes'>): PlanMaterial[] {
  const ya = ultimo.get(p.modulos);
  if (ya?.ajustes === p.ajustes) return ya.plan;
  const a = p.ajustes, u = util(a), orilla = a.refilado / 2;
  const grupos = new Map<string, PiezaTaller[]>();
  for (const q of piezasDelProyecto(p)) {
    const k = `${q.pieza.material}|${q.pieza.espesor}`;
    grupos.set(k, [...(grupos.get(k) ?? []), q]);
  }
  const lamina = a.laminaLargo * a.laminaAncho;
  const plan = [...grupos].map(([clave, l]): PlanMaterial => {
    const { hojas, fuera } = acomodar(l.map((q, i) => ({ id: String(i), w: q.corteLargo, h: q.corteAncho, gira: q.gira })), u.largo, u.ancho, a.sierra);
    const listas = hojas.map((h): HojaCorte => {
      const puestas = h.puestas.map((q) => ({ ...q, id: l[Number(q.id)].codigo, x: q.x + orilla, y: q.y + orilla, de: l[Number(q.id)] }));
      return {
        puestas, retales: h.sobrantes.filter((r) => Math.min(r.w, r.h) >= RETAL_MINIMO).map((r) => ({ ...r, x: r.x + orilla, y: r.y + orilla })),
        aprovechado: suma(puestas.map((q) => q.w * q.h)) / lamina,
      };
    });
    const m2 = (v: { w: number; h: number }[]) => suma(v.map((r) => r.w * r.h)) / 1e6;
    const piezas = m2(listas.flatMap((h) => h.puestas)), retales = m2(listas.flatMap((h) => h.retales));
    return { clave, material: material(l[0].pieza.material).nombre, espesor: l[0].pieza.espesor, hojas: listas, fuera: fuera.map((i) => l[Number(i)]), piezas, retales, perdido: (lamina / 1e6) * listas.length - piezas - retales, ...(l.some((q) => q.pieza.recortes) ? { quitado: suma(l.map((q) => q.pieza.largo * q.pieza.ancho - areaTerminada(q.pieza))) / 1e6 } : {}) };
  }).sort((x, y) => y.espesor - x.espesor || x.material.localeCompare(y.material));
  ultimo.set(p.modulos, { ajustes: p.ajustes, plan });
  return plan;
}

/** Lo que se hace después de sacar cada rectángulo, pieza por pieza, con sus medidas. */
export const trabajosDespues = (plan: PlanMaterial[]): { codigo: string; clave: string; texto: string }[] =>
  plan.flatMap((g) => g.hojas.flatMap((h) => h.puestas)).filter((q) => q.de.pieza.recortes).sort((a, b) => a.id.localeCompare(b.id, 'es', { numeric: true })).flatMap((q) => q.de.pieza.recortes!.map((r) => ({ codigo: q.id, clave: r.clave, texto: r.texto })));

/** Por qué no se puede usar ningún plan: un tablero que no se sabe hacer no se puede acomodar por su rectángulo. */
export const planBloqueado = (p: Pick<Proyecto, 'modulos'>): string[] => p.modulos.filter((m) => m.tipo === 'personalizado').flatMap((m) => armar(m).avisos.filter((a) => a.nivel === 'error').map((a) => `${m.codigo} «${m.nombre}»: ${a.texto}`));

/**
 * Revisa el plan contra el despiece, sin usar nada de lo que lo calculó:
 * que cada pieza esté una sola vez, con su medida, en su material, dentro de
 * la lámina, con la veta bien y con sitio para la sierra. Vacío = todo bien.
 */
export function verificarPlan(p: Pick<Proyecto, 'modulos' | 'ajustes'>, plan: PlanMaterial[]): string[] {
  const a = p.ajustes, mal: string[] = [], T = 0.02, r = a.refilado / 2;
  const faltan = new Map(piezasDelProyecto(p).map((q) => [q.codigo, q]));
  if (faltan.size !== piezasDelProyecto(p).length) mal.push('Hay códigos de pieza repetidos.');
  const sacar = (codigo: string, clave: string): PiezaTaller | null => {
    const q = faltan.get(codigo);
    if (!q) { mal.push(`${codigo} está de más o repetida en el plan.`); return null; }
    faltan.delete(codigo);
    if (`${q.pieza.material}|${q.pieza.espesor}` !== clave) mal.push(`${codigo} está en la lámina de otro material.`);
    return q;
  };
  for (const g of plan) {
    g.hojas.forEach((h, n) => {
      h.puestas.forEach((q, i) => {
        const de = sacar(q.id, g.clave);
        if (!de) return;
        const [w, l] = q.girada ? [de.corteAncho, de.corteLargo] : [de.corteLargo, de.corteAncho];
        if (Math.abs(w - q.w) > T || Math.abs(l - q.h) > T) mal.push(`${q.id} cambió de medida: en la lista ${mm(w)} × ${mm(l)}, en el plan ${mm(q.w)} × ${mm(q.h)}.`);
        if (q.girada && !de.gira) mal.push(`${q.id} quedó con la veta atravesada.`);
        if (q.x < r - T || q.y < r - T || q.x + q.w > a.laminaLargo - r + T || q.y + q.h > a.laminaAncho - r + T) mal.push(`${q.id} se sale de la lámina ${n + 1}.`);
        for (const o of h.puestas.slice(i + 1)) {
          const lejos = Math.max(o.x - q.x - q.w, q.x - o.x - o.w, o.y - q.y - q.h, q.y - o.y - o.h);
          if (lejos < a.sierra - T) mal.push(`Entre ${q.id} y ${o.id} no cabe la sierra.`);
        }
      });
    });
    g.fuera.forEach((q) => sacar(q.codigo, g.clave));
  }
  faltan.forEach((_, codigo) => mal.push(`Falta ${codigo} en el plan.`));
  return mal;
}
