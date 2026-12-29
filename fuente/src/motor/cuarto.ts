// Cosas nuevas del cuarto: nacen con medidas comunes y donde no estorban.
import { macizos, NOMBRE_OBSTACULO, paredes } from './ambiente';
import type { Abertura, Ambiente, Obstaculo, Punto } from './tipos';
import { nuevoId } from './util';

export function nuevaAbertura(a: Ambiente, tipo: Abertura['tipo']): Abertura {
  const [ancho, alto, alfeizar] = tipo === 'puerta' ? [800, Math.min(2050, a.alto), 0] : [1200, Math.min(1000, a.alto - 200), Math.min(1000, Math.max(0, a.alto - 1200))];
  const l = paredes(a), orden = tipo === 'puerta' ? [...l].reverse().sort((x, y) => Number(y.id === 'entrada') - Number(x.id === 'entrada')) : l;
  for (const w of orden) {
    const otras = a.aberturas.filter((o) => o.pared === w.id);
    for (const desde of [100, ...otras.map((o) => o.desde + o.ancho + 100)].sort((x, y) => x - y)) {
      if (desde + ancho <= w.largo && !otras.some((o) => desde < o.desde + o.ancho && o.desde < desde + ancho)) return { id: nuevoId(), tipo, pared: w.id, desde, ancho, alto, alfeizar, apertura: 'adentro', bisagra: 'izq' };
    }
  }
  return { id: nuevoId(), tipo, pared: orden[0].id, desde: 0, ancho, alto, alfeizar, apertura: 'adentro', bisagra: 'izq' };
}

export function nuevoObstaculo(a: Ambiente, tipo: Obstaculo['tipo']): Obstaculo {
  const iguales = a.obstaculos.filter((o) => o.tipo === tipo).length;
  const comun = { id: nuevoId(), tipo, nombre: `${NOMBRE_OBSTACULO[tipo]}${iguales ? ` ${iguales + 1}` : ''}` };
  if (tipo === 'viga') { const w = paredes(a)[0]; return { ...comun, x: w.x, z: 0, y: a.alto - 300, ancho: w.largo, fondo: 200, alto: 300 }; }
  const [l, alto] = tipo === 'columna' ? [300, a.alto] : [400, 800];
  // contra la primera esquina que no esté ocupada
  const duros = macizos(a).map((o) => o.caja);
  const esquinas = [[a.ancho - l, 0], [0, 0], [0, a.fondo - l], [a.ancho - l, a.fondo - l]];
  const [x, z] = esquinas.find(([u, v]) => !duros.some((c) => u < c.x + c.dx && c.x < u + l && v < c.z + c.dz && c.z < v + l)) ?? esquinas[0];
  return { ...comun, x, z, y: 0, ancho: l, fondo: l, alto };
}

export const nuevoPunto = (a: Ambiente, tipo: Punto['tipo']): Punto =>
  ({ id: nuevoId(), tipo, pared: 'fondo', desde: Math.min(500 + 200 * a.puntos.length, paredes(a)[0].largo), altura: { electricidad: 1100, agua: 550, desague: 450, gas: 550 }[tipo] });
