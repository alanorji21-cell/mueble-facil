// Diseño libre por dentro: crear y quitar espacios y niveles, y poner cada
// tablero en una medida exacta. Mover un tablero solo cambia lo que tiene a
// los lados. Todas devuelven un mueble nuevo y nunca uno imposible.
import { armar, ESPACIO_MINIMO, NIVEL_MINIMO } from './armado';
import { nivelNuevo } from './plantillas';
import type { Modulo, Nivel, Zona, ZonaCalculada } from './tipos';
import { mm, red1 } from './util';

const encajar = (v: number, [min, max]: [number, number]) => red1(Math.min(max, Math.max(min, v)));
const cambiar = <T>(l: T[], k: number, f: (v: T) => T) => l.map((v, i) => (i === k ? f(v) : v));
const conZona = (m: Modulo, i: number, f: (z: Zona) => Zona): Modulo => ({ ...m, zonas: cambiar(m.zonas, i, f) });
export const conNivel = (m: Modulo, i: number, k: number, c: Partial<Nivel>): Modulo => conZona(m, i, (z) => ({ ...z, niveles: cambiar(z.niveles, k, (n) => ({ ...n, ...c })) }));
const luz = (z: ZonaCalculada) => z.x1 - z.x0;

/** Siempre queda uno automático que absorbe la diferencia: así nunca sobra ni falta. */
function conAutomatico<T, K extends keyof T>(l: T[], k: K, cual: number): T[] {
  return l.some((v) => v[k] === null) ? l : cambiar(l, cual, (v) => ({ ...v, [k]: null }));
}

/** Deja probar un cambio antes de hacerlo: si el mueble pasaría a ser imposible, dice por qué. */
export function motivoImposible(antes: Modulo, despues: Modulo): string | null {
  const errores = (m: Modulo) => armar(m).avisos.filter((a) => a.nivel === 'error').map((a) => a.texto);
  const malo = errores(despues);
  return malo.length && !errores(antes).length ? malo[0] : null;
}

const CORRIJA = 'Primero corrija las medidas del mueble.';

// ---------- espacios, de lado a lado ----------

/** Entre qué medidas puede ir la cara izquierda de la división i, desde el costado izquierdo del mueble. */
export function rangoDivision(m: Modulo, i: number): [number, number] {
  const z = armar(m).zonas;
  return [red1(z[i].x0 + ESPACIO_MINIMO), red1(z[i + 1].x1 - ESPACIO_MINIMO - m.espesor)];
}
export function moverDivision(m: Modulo, i: number, x: number): Modulo {
  const z = armar(m).zonas, v = encajar(x, rangoDivision(m, i));
  const zonas = m.zonas.map((q, k) => (k === i ? { ...q, ancho: red1(v - z[i].x0) } : k === i + 1 ? { ...q, ancho: red1(z[k].x1 - v - m.espesor) } : q));
  return { ...m, zonas: conAutomatico(zonas, 'ancho', i + 1) };
}
export function puedeDividir(m: Modulo, i: number): string | null {
  const z = armar(m).zonas[i];
  if (!z) return CORRIJA;
  const w = luz(z);
  return w < 2 * ESPACIO_MINIMO + m.espesor ? `Este espacio mide ${mm(w)} mm: partido en dos quedaría de menos de ${ESPACIO_MINIMO}.` : null;
}
/** Parte el espacio en dos iguales; el nuevo queda a la derecha y vacío. */
export function agregarZona(m: Modulo, i: number): Modulo {
  if (puedeDividir(m, i)) return m;
  const mitad = red1((luz(armar(m).zonas[i]) - m.espesor) / 2);
  const otro = m.zonas.some((q, k) => k !== i && q.ancho === null);
  const zonas = m.zonas.flatMap((q, k): Zona[] => (k !== i ? [q] : [{ ...q, ancho: mitad }, { ancho: otro ? mitad : null, hueco: false, niveles: [nivelNuevo()] }]));
  // si era automático y era el único, los dos quedan automáticos: se reparten solos
  return { ...m, zonas: m.zonas[i].ancho === null && !otro ? zonas.map((q, k) => (k === i ? { ...q, ancho: null } : q)) : zonas };
}
/** El vecino se queda con el sitio. */
export function quitarZona(m: Modulo, i: number): Modulo {
  if (m.zonas.length < 2) return m;
  const z = armar(m).zonas, j = i > 0 ? i - 1 : 1;
  // si el mueble tiene errores no hay medidas que heredar: el vecino queda automático
  if (!z[i] || !z[j]) return { ...m, zonas: cambiar(m.zonas, j, (q) => ({ ...q, ancho: null })).filter((_, k) => k !== i) };
  const zonas = cambiar(m.zonas, j, (q) => ({ ...q, ancho: q.ancho === null ? null : red1(luz(z[i]) + m.espesor + luz(z[j])) })).filter((_, k) => k !== i);
  return { ...m, zonas: conAutomatico(zonas, 'ancho', Math.min(j, zonas.length - 1)) };
}

// ---------- niveles, de abajo a arriba ----------

/** Altura del entrepaño fijo k, medida desde el piso del espacio hasta su cara de abajo. */
export function rangoCierre(m: Modulo, i: number, k: number): [number, number] {
  const z = armar(m).zonas[i];
  return [red1(z.niveles[k].y0 - z.y0 + NIVEL_MINIMO), red1(z.niveles[k + 1].y1 - z.y0 - NIVEL_MINIMO - m.espesor)];
}
export function moverCierre(m: Modulo, i: number, k: number, y: number): Modulo {
  const z = armar(m).zonas[i], v = encajar(y, rangoCierre(m, i, k));
  const alto = (q: number) => z.niveles[q];
  return conZona(m, i, (q) => ({
    ...q, niveles: conAutomatico(q.niveles.map((n, j) => (j === k ? { ...n, alto: red1(v - (alto(k).y0 - z.y0)) } : j === k + 1 ? { ...n, alto: red1(alto(j).y1 - z.y0 - v - m.espesor) } : n)), 'alto', k + 1),
  }));
}
export function puedePartirNivel(m: Modulo, i: number, k: number): string | null {
  if (m.zonas[i].hueco) return 'El hueco para las piernas no lleva niveles.';
  const n = armar(m).zonas[i]?.niveles[k];
  if (!n) return CORRIJA;
  const h = n.y1 - n.y0;
  return h < 2 * NIVEL_MINIMO + m.espesor ? `Este nivel mide ${mm(h)} mm de alto: partido en dos quedaría de menos de ${NIVEL_MINIMO}.` : null;
}
/** Parte el nivel en dos iguales; el nuevo queda arriba y vacío. */
export function agregarNivel(m: Modulo, i: number, k: number): Modulo {
  if (puedePartirNivel(m, i, k)) return m;
  const c = armar(m).zonas[i].niveles[k], q = m.zonas[i].niveles;
  const mitad = red1((c.y1 - c.y0 - m.espesor) / 2), otro = q.some((n, j) => j !== k && n.alto === null);
  const solo = q[k].alto === null && !otro;
  return conZona(m, i, (z) => ({
    ...z, niveles: z.niveles.flatMap((n, j): Nivel[] => (j !== k ? [n] : [{ ...n, alto: solo ? null : mitad, posiciones: null }, nivelNuevo({ alto: otro ? mitad : null })])),
  }));
}
export function quitarNivel(m: Modulo, i: number, k: number): Modulo {
  const ns = m.zonas[i].niveles;
  if (ns.length < 2) return m;
  const c = armar(m).zonas[i]?.niveles ?? [], j = k > 0 ? k - 1 : 1;
  if (!c[k] || !c[j]) return conZona(m, i, (z) => ({ ...z, niveles: cambiar(ns, j, (n) => ({ ...n, alto: null })).filter((_, q) => q !== k) }));
  const h = (q: number) => c[q].y1 - c[q].y0;
  const quedan = cambiar(ns, j, (n) => ({ ...n, alto: n.alto === null ? null : red1(h(k) + m.espesor + h(j)) })).filter((_, q) => q !== k);
  return conZona(m, i, (z) => ({ ...z, niveles: conAutomatico(quedan, 'alto', Math.min(j, quedan.length - 1)) }));
}

// ---------- entrepaños ----------

/** Alturas actuales de los entrepaños de un nivel, desde su piso. */
export function alturasEntrepanos(m: Modulo, i: number, k: number): number[] {
  const n = armar(m).zonas[i]?.niveles[k];
  return n ? n.huecos.slice(0, -1).map((h) => red1(h.y1 - n.y0)) : [];
}
export function rangoEntrepano(m: Modulo, i: number, k: number, j: number): [number, number] {
  const n = armar(m).zonas[i].niveles[k], p = alturasEntrepanos(m, i, k);
  return [j > 0 ? red1(p[j - 1] + m.espesor) : 0, red1((j < p.length - 1 ? p[j + 1] : n.y1 - n.y0) - m.espesor)];
}
export function moverEntrepano(m: Modulo, i: number, k: number, j: number, y: number): Modulo {
  const p = alturasEntrepanos(m, i, k);
  if (j >= p.length) return m;
  return conNivel(m, i, k, { posiciones: cambiar(p, j, () => encajar(y, rangoEntrepano(m, i, k, j))) });
}
/** Pone uno más en una altura exacta, sin mover los que ya están. */
export function agregarEntrepanoEn(m: Modulo, i: number, k: number, y: number): Modulo {
  const p = [...alturasEntrepanos(m, i, k), red1(y)].sort((a, b) => a - b);
  return conNivel(m, i, k, { entrepanos: p.length, posiciones: p });
}
export function quitarEntrepano(m: Modulo, i: number, k: number, j: number): Modulo {
  const p = alturasEntrepanos(m, i, k).filter((_, q) => q !== j);
  return conNivel(m, i, k, { entrepanos: p.length, posiciones: p.length ? p : null });
}

/** Pone la altura de una barra desde el piso; null la devuelve a la regla del taller. */
export function conBarra(m: Modulo, i: number, k: number, j: number, piso: number | null): Modulo {
  const n = m.zonas[i].niveles[k], l = Array.from({ length: n.tubos ?? 1 }, (_, q) => (q === j ? piso : n.barras?.[q] ?? null));
  return conNivel(m, i, k, { barras: l.some((v) => v !== null) ? l : undefined });
}
