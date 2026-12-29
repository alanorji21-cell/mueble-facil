// ¿Se puede abrir lo que se diseñó? Puertas, cajones y equipos contra columnas, muebles y paredes.
import { seCruzan as cruce } from '../geometria/cajas';
import { aMundo, cajaMundo, macizos, type AvisoAmbiente } from './ambiente';
import { armar } from './armado';
import type { Caja3D, Modulo, Proyecto } from './tipos';
import { mm } from './util';

/** Lo que barre cada cosa al abrirse, en el sitio del mueble. Es geometría, no una holgura de catálogo. */
function barridos(m: Modulo): { que: string; caja: Caja3D }[] {
  const e = armar(m), out: { que: string; caja: Caja3D }[] = [];
  for (const x of e.piezas) {
    const c = x.caja, frente = c.z + c.dz;
    if (x.abre?.como === 'puerta') out.push({ que: 'la puerta', caja: { x: c.x, y: c.y, z: frente, dx: c.dx, dy: c.dy, dz: c.dx } });
    // un cajón sale con todo; basta mirar su frente, que es lo más ancho
    else if (x.abre?.como === 'cajon' && x.rol === 'frenteCajon') out.push({ que: 'el cajón', caja: { x: c.x, y: c.y, z: frente, dx: c.dx, dy: c.dy, dz: x.abre.recorrido } });
  }
  for (const q of e.equipos) {
    if (q.tapado) continue;
    const c = q.caja, frente = c.z + c.dz;
    if (q.tipo === 'nevera') out.push({ que: 'la puerta de la nevera', caja: { x: c.x, y: c.y, z: frente, dx: c.dx, dy: c.dy, dz: c.dx > 800 ? c.dx / 2 : c.dx } });
    if (q.tipo === 'horno' || q.tipo === 'lavavajillas' || q.tipo === 'estufa_piso') { const dz = Math.min(c.dy, 700); out.push({ que: q.tipo === 'lavavajillas' ? 'la puerta del lavavajillas' : 'la puerta del horno', caja: { x: c.x, y: c.y, z: frente, dx: c.dx, dy: dz, dz } }); }
  }
  return out;
}

const guardado = new WeakMap<Proyecto['modulos'], { a: Proyecto['ambiente']; l: AvisoAmbiente[] }>();
export function revisarAperturas(p: Pick<Proyecto, 'ambiente' | 'modulos'>): AvisoAmbiente[] {
  const ya = guardado.get(p.modulos);
  if (ya?.a === p.ambiente) return ya.l;
  const out: AvisoAmbiente[] = [], a = p.ambiente, duros = macizos(a), cajas = p.modulos.map((m) => ({ m, c: cajaMundo(m) }));
  for (const m of p.modulos) {
    const peor = new Map<string, { que: string; libre: number; pide: number; ids: string[] }>();
    const anotar = (que: string, contra: string, libre: number, pide: number, ids: string[]) => {
      const k = `${que}|${contra}`, v = peor.get(k);
      if (!v || libre < v.libre) peor.set(k, { que: `${que} choca con ${contra}`, libre, pide, ids });
    };
    const largo = m.giro === 0 || m.giro === 180;
    for (const b of barridos(m)) {
      const c = aMundo(m, b.caja), pide = largo ? c.dz : c.dx;
      /** Cuánto alcanza a salir antes de tocar la caja q. */
      const libre = (q: Caja3D) => Math.max(0, m.giro === 0 ? q.z - c.z : m.giro === 180 ? c.z + c.dz - q.z - q.dz : m.giro === 90 ? q.x - c.x : c.x + c.dx - q.x - q.dx);
      for (const o of duros) if (cruce(c, o.caja, 5)) anotar(b.que, o.nombre, libre(o.caja), pide, []);
      for (const o of cajas) if (o.m !== m && cruce(c, o.c, 5)) anotar(b.que, `«${o.m.nombre}»`, libre(o.c), pide, [o.m.id]);
      const pared = m.giro === 0 ? a.fondo - c.z : m.giro === 180 ? c.z + c.dz : m.giro === 90 ? a.ancho - c.x : c.x + c.dx;
      if (pared < pide - 5) anotar(b.que, 'la pared de enfrente', Math.max(0, pared), pide, []);
    }
    for (const v of peor.values()) out.push({ nivel: 'aviso', modulos: [m.id, ...v.ids], texto: `En «${m.nombre}», ${v.que} al abrir: hay ${mm(v.libre)} mm y necesita ${mm(v.pide)}.` });
  }
  guardado.set(p.modulos, { a, l: out });
  return out;
}
