import { armar } from './armado';
import { material } from './materiales';
import { areaTerminada, cabeEnLamina, codigoPieza, medidaCorte, nombreCantos, grosorCanto, puedeGirar, util } from './piezas';
import type { Accesorio, Ajustes, Aviso, Cantos, Modulo, Pieza, Proyecto } from './tipos';
import { mm } from './util';

export interface FilaCorte {
  nombre: string;
  /** M1-01, M1-02… uno por pieza. */
  codigos: string[];
  /** En qué lados va el canto, con palabras. */
  lados: string;
  cantidad: number;
  /** Medidas terminadas, con el canto pegado. */
  largo: number;
  ancho: number;
  /** Medidas para cortar, descontando el canto. */
  corteLargo: number;
  corteAncho: number;
  espesor: number;
  material: string;
  veta: string;
  cantos: Cantos;
  grosorCanto: number;
  /** Módulos donde va esta pieza y cuántas en cada uno. */
  donde: { modulo: string; cantidad: number }[];
  aviso: string;
  /** Lo que se le quita al rectángulo después de cortarlo. Solo si lleva. */
  recortes?: string[];
  /** Lo que lleva y no se sabe hacer: no se corta. */
  sinHacer?: string[];
}

export interface ResumenMaterial { clave: string; material: string; espesor: number; /** Lo que se corta en rectángulos: de ahí salen láminas y precio. */ area: number; /** Lo que queda después de recortes y diagonales. Solo si hay. */ terminada?: number; laminas: number }

export interface DespieceModulo { modulo: Modulo; filas: FilaCorte[]; accesorios: Accesorio[]; avisos: Aviso[]; notas: string[] }

export interface Despiece {
  porModulo: DespieceModulo[];
  total: FilaCorte[];
  materiales: ResumenMaterial[];
  accesorios: Accesorio[];
  /** Metros de canto. */
  cantoCaja: number;
  cantoFrente: number;
}

export function filaDe(p: Pieza, m: Modulo, a: Ajustes): FilaCorte {
  const g = grosorCanto(p, a);
  const mat = material(p.material);
  const u = util(a);
  const { corteLargo, corteAncho } = medidaCorte(p, a);
  const cabe = cabeEnLamina(corteLargo, corteAncho, puedeGirar(p, m.id, a), a);
  return {
    nombre: p.nombre, codigos: [codigoPieza(m, p)], lados: nombreCantos(p, m), cantidad: 1, largo: p.largo, ancho: p.ancho,
    corteLargo, corteAncho,
    espesor: p.espesor, material: mat.nombre, veta: mat.veta ? 'A lo largo' : 'Sin veta', cantos: p.cantos, grosorCanto: g,
    donde: [{ modulo: m.nombre, cantidad: 1 }],
    aviso: cabe ? '' : `No sale de la lámina (útil ${mm(u.largo)} × ${mm(u.ancho)})`,
    ...(p.sinHacer ? { sinHacer: p.sinHacer } : {}),
    ...(p.recortes ? { recortes: p.recortes.map((r) => r.texto) } : {}),
  };
}

const orden = ['Costado', 'Base', 'Tapa', 'Amarre superior', 'Amarre superior parado', 'Amarre del horno', 'División vertical', 'División del maletero', 'Entrepaño fijo', 'Entrepaño', 'Zócalo', 'Apoyo del zócalo',
  'Cola de pato del mueble', 'Cola de pato de la pared', 'Trasero', 'Refuerzo trasero', 'Refuerzo para colgar', 'Faldón trasero', 'Cubierta', 'Panel lateral', 'Relleno', 'Listón del relleno', 'Tapón de esquina', 'Relleno del rincón', 'Panel de espalda', 'Repisa', 'Costado de apoyo de la barra', 'Tablero base de los listones', 'Listón', 'Respaldo de la cabecera', 'Paral de la cabecera', 'Repisa curva',
  'Repisa del horno', 'Refuerzo para horno', 'Refuerzo para microondas', 'Panel para horno', 'Panel para microondas', 'Separador de cajonera', 'Costado de cajonera',
  'Frente fijo', 'Puerta', 'Frente del extraíble', 'Frente del lavavajillas', 'Frente de cajón'];
const puesto = (nombre: string) => { const i = orden.indexOf(nombre); return i < 0 ? orden.length : i; };

/** Junta las piezas iguales. */
export function agrupar(filas: FilaCorte[]): FilaCorte[] {
  const grupos = new Map<string, FilaCorte>();
  for (const f of filas) {
    const c = f.cantos;
    const k = [f.nombre, f.material, f.espesor, f.largo, f.ancho, c.l1, c.l2, c.a1, c.a2, f.grosorCanto, ...(f.recortes ?? []), ...(f.sinHacer ?? [])].join('|');
    const g = grupos.get(k);
    if (!g) { grupos.set(k, { ...f, codigos: [...f.codigos], donde: f.donde.map((d) => ({ ...d })) }); continue; }
    g.cantidad += f.cantidad;
    g.codigos.push(...f.codigos);
    if (g.lados !== f.lados) g.lados = 'Ver pieza por pieza';
    for (const d of f.donde) {
      const ya = g.donde.find((x) => x.modulo === d.modulo);
      if (ya) ya.cantidad += d.cantidad; else g.donde.push({ ...d });
    }
  }
  return [...grupos.values()].sort((a, b) =>
    a.material.localeCompare(b.material) || b.espesor - a.espesor || puesto(a.nombre) - puesto(b.nombre) || a.nombre.localeCompare(b.nombre) || b.largo - a.largo || b.ancho - a.ancho);
}

export function sumarAccesorios(listas: Accesorio[][]): Accesorio[] {
  const t = new Map<string, Accesorio>();
  for (const a of listas.flat()) {
    const ya = t.get(a.nombre);
    if (ya) ya.cantidad += a.cantidad; else t.set(a.nombre, { ...a });
  }
  return [...t.values()].sort((a, b) => a.nombre.localeCompare(b.nombre));
}

export function avisosLamina(piezas: Pieza[], m: Modulo, a: Ajustes): Aviso[] {
  const malas = new Map<string, Pieza>();
  for (const p of piezas) {
    const c = medidaCorte(p, a);
    if (!p.fueraDeCorte && !cabeEnLamina(c.corteLargo, c.corteAncho, puedeGirar(p, m.id, a), a)) malas.set(p.nombre, p);
  }
  const u = util(a);
  return [...malas.values()].map((p) => ({
    nivel: 'aviso' as const,
    texto: `La pieza «${p.nombre}» mide ${mm(p.largo)} × ${mm(p.ancho)} y de la lámina salen ${mm(u.largo)} × ${mm(u.ancho)}. Reduzca el mueble, divídalo en dos o cambie la lámina.`,
  }));
}

export function calcularDespiece(p: Proyecto): Despiece {
  const areas = new Map<string, ResumenMaterial>();
  let cantoCaja = 0, cantoFrente = 0;
  const filas: FilaCorte[] = [];
  const porModulo = p.modulos.map((modulo): DespieceModulo => {
    const armado = armar(modulo);
    const mias = armado.piezas.filter((z) => !z.fueraDeCorte).map((z) => {
      const clave = `${z.material}|${z.espesor}`;
      const r = areas.get(clave) ?? { clave, material: material(z.material).nombre, espesor: z.espesor, area: 0, laminas: 0 };
      r.area += (z.largo * z.ancho) / 1e6;
      if (z.recortes) r.terminada = (r.terminada ?? 0) + (areaTerminada(z) - z.largo * z.ancho) / 1e6; // mientras suma, lo que se quita
      areas.set(clave, r);
      const metros = ((Number(z.cantos.l1) + Number(z.cantos.l2)) * z.largo + (Number(z.cantos.a1) + Number(z.cantos.a2)) * z.ancho) / 1000;
      if (z.vista) cantoFrente += metros; else cantoCaja += metros;
      return filaDe(z, modulo, p.ajustes);
    });
    filas.push(...mias);
    return { modulo, filas: agrupar(mias), accesorios: armado.accesorios, avisos: [...armado.avisos, ...avisosLamina(armado.piezas, modulo, p.ajustes)], notas: armado.notas };
  });
  const lamina = (p.ajustes.laminaLargo * p.ajustes.laminaAncho) / 1e6;
  const materiales = [...areas.values()].map((r) => ({ ...r, laminas: (r.area * (1 + p.ajustes.desperdicio / 100)) / lamina }))
    .sort((a, b) => b.espesor - a.espesor || a.material.localeCompare(b.material));
  for (const r of materiales) if (r.terminada !== undefined) r.terminada += r.area;
  return { porModulo, total: agrupar(filas), materiales, accesorios: sumarAccesorios(porModulo.map((d) => d.accesorios)), cantoCaja, cantoFrente };
}

export function textoCantos(c: Cantos): string {
  const l = Number(c.l1) + Number(c.l2), a = Number(c.a1) + Number(c.a2);
  if (l + a === 0) return 'Sin canto';
  if (l + a === 4) return 'Los 4 lados';
  return [l && `${l} ${l > 1 ? 'largos' : 'largo'}`, a && `${a} ${a > 1 ? 'cortos' : 'corto'}`].filter(Boolean).join(' + ');
}
