// Fichas de equipos, en milímetros. Vienen de la aplicación anterior
// (js/05c-equipos-cocina.js). «confirmar»: es medida de referencia del mercado
// colombiano; manda la ficha del fabricante.
import type { EquipoArmado, Extraible, TipoEquipo } from './tipos';

export interface Ficha {
  tipo: TipoEquipo;
  nombre: string;
  ancho: number;
  fondo: number;
  alto: number;
  /** Lo que se corta en el mesón. */
  recorte?: { ancho: number; fondo: number };
  /** El nicho que pide dentro del mueble. */
  hueco?: { ancho: number; alto: number };
  confirmar: boolean;
  /** Lavaplatos con borde: apoya sobre el mesón y puede medir lo mismo que el mueble. */
  sobreponer?: boolean;
}
const f = (tipo: TipoEquipo, nombre: string, ancho: number, fondo: number, alto: number, extra: Partial<Ficha> = {}): Ficha => ({ tipo, nombre, ancho, fondo, alto, confirmar: true, ...extra });
const r = (ancho: number, fondo: number) => ({ recorte: { ancho, fondo } });

export const FICHAS: Record<string, Ficha> = {
  gas_60: f('cubierta', 'Estufa a gas de 4 puestos, 60 (Haceb)', 600, 510, 50, { ...r(570, 472), confirmar: false }),
  gas_76: f('cubierta', 'Estufa a gas de 5 puestos, 76 (Challenger)', 760, 510, 50, r(730, 470)),
  vitro_60: f('cubierta', 'Estufa eléctrica de vidrio, 60 (Challenger)', 590, 520, 55, r(560, 490)),
  induccion_60: f('cubierta', 'Estufa de inducción, 60 (Teka)', 600, 520, 56, r(560, 490)),
  sobreponer_80: f('lavaplatos', 'Lavaplatos de sobreponer, 1 poza y escurridor, 80 (Haceb)', 800, 500, 180, { ...r(770, 470), sobreponer: true }),
  sobreponer_100: f('lavaplatos', 'Lavaplatos de sobreponer, poza y media, 100 (Challenger)', 1000, 520, 180, { ...r(970, 490), sobreponer: true }),
  sobreponer_120: f('lavaplatos', 'Lavaplatos de sobreponer, 2 pozas, 120 (Challenger)', 1200, 520, 180, { ...r(1170, 490), sobreponer: true }),
  submontar_54: f('lavaplatos', 'Lavaplatos de submontar, 1 poza (Teka)', 540, 440, 200, r(510, 410)),
  submontar_64: f('lavaplatos', 'Lavaplatos de submontar, poza y media (Teka)', 640, 450, 200, r(610, 420)),
  submontar_79: f('lavaplatos', 'Lavaplatos de submontar, 2 pozas (Teka)', 790, 450, 200, r(760, 420)),
  horno_electrico: f('horno', 'Horno eléctrico de empotrar, 60 (Teka)', 595, 548, 595, { hueco: { ancho: 560, alto: 590 } }),
  horno_gas: f('horno', 'Horno a gas de empotrar, 60 (Haceb)', 595, 560, 595, { hueco: { ancho: 560, alto: 590 } }),
  microondas: f('microondas', 'Microondas de empotrar', 595, 400, 390, { hueco: { ancho: 560, alto: 380 } }),
  estufa_piso: f('estufa_piso', 'Estufa de piso con horno, 76 (Haceb)', 760, 620, 930),
  nevera: f('nevera', 'Nevera', 750, 700, 1780),
  nevecon: f('nevera', 'Nevecón', 910, 750, 1790),
  lavavajillas: f('lavavajillas', 'Lavavajillas, 60', 600, 580, 820),
  campana_60: f('campana', 'Campana de pared con chimenea, 60 (Challenger)', 600, 500, 650),
  campana_76: f('campana', 'Campana de pared con chimenea, 76 (Challenger)', 760, 500, 650),
  campana_90: f('campana', 'Campana de pared con chimenea, 90 (Challenger)', 900, 500, 650),
  campana_slim_60: f('campana', 'Campana bajo alacena, 60 (Haceb)', 600, 500, 150),
  campana_slim_76: f('campana', 'Campana bajo alacena, 76 (Haceb)', 760, 500, 150),
};
export const fichasDe = (...tipos: TipoEquipo[]) => Object.entries(FICHAS).filter(([, q]) => tipos.includes(q.tipo));

/** Distancias que pide el equipo del mesón. */
export const EN_MESON = { atras: 50, lados: 200, bajoEstufa: 50 };
/** Del mesón al borde de abajo de la campana. */
export const CAMPANA = { minimo: 450, desde: 650, hasta: 750 };
/** El horno va directo hasta este ancho por fuera; luego con refuerzos y luego con panel. */
export const NICHO = { directo: 600, refuerzos: 630, refuerzo: 80, tira: 60 };

export const EXTRAIBLES: Record<Extraible, { nombre: string; kit: string }> = {
  canecas: { nombre: 'Canecas', kit: 'Kit extraíble de canecas' },
  botellero: { nombre: 'Botellero', kit: 'Kit extraíble de botellero' },
  bandejero: { nombre: 'Bandejero', kit: 'Kit extraíble de bandejero' },
  condimentero: { nombre: 'Condimentero', kit: 'Kit extraíble de condimentero' },
};

/** Un trozo del dibujo de un equipo. Los redondos se miran desde arriba. */
export interface Trozo { x: number; y: number; z: number; dx: number; dy: number; dz: number; color: string; redondo?: boolean }
const ACERO = '#c4c8cb', NEGRO = '#1f2224', VIDRIO = '#363d42', BARRA = '#8d9397', BLANCO = '#f2f3f2';

/** Cómo se ve cada equipo: lo usan igual el 3D, los planos y las miniaturas. */
export function dibujoEquipo(q: Pick<EquipoArmado, 'tipo' | 'caja'>): Trozo[] {
  const { x, y, z, dx, dy, dz } = q.caja;
  // en fracciones del equipo, para que sirva a cualquier medida
  const t = (color: string, a: number, b: number, c: number, da: number, db: number, dc: number, redondo?: boolean): Trozo => ({ color, x: x + a, y: y + b, z: z + c, dx: da, dy: db, dz: dc, ...(redondo ? { redondo } : {}) });
  const puestos = (alto: number, base: number, cerca = 0.1): Trozo[] => {
    const cinco = dx > 700, r = Math.min(dx, dz) * 0.3;
    const l = [[0.25, 0.28, 1], [0.75, 0.28, 0.8], [0.25, 0.72, 0.8], [0.75, 0.72, 1], ...(cinco ? [[0.5, 0.5, 1.15]] : [])];
    return l.map(([u, v, k]) => { const d = r * k * (cinco ? 0.85 : 1); return t('#4a4f52', dx * u - d / 2, base, dz * (v * (1 - cerca)) + dz * 0.02 - d / 2, d, alto, d, true); });
  };
  const puerta = (a: number, b: number, da: number, db: number, f: number): Trozo[] => [t(NEGRO, a, b, f, da, db, 18), t(VIDRIO, a + da * 0.12, b + db * 0.14, f + 18, da * 0.76, db * 0.55, 2), t(BARRA, a + da * 0.08, b + db * 0.86, f + 18, da * 0.84, 16, 30)];
  switch (q.tipo) {
    case 'cubierta': return [t(NEGRO, 0, 0, 0, dx, 8, dz), ...puestos(14, 8), ...[0.38, 0.46, 0.54, 0.62].map((u) => t(ACERO, dx * u - 12, 8, dz - 48, 24, 16, 24, true))];
    case 'lavaplatos': {
      const dos = dx > 700, w = dos ? dx * 0.42 : dx * 0.82;
      return [t(ACERO, 0, 0, 0, dx, 8, dz), t('#7f878c', dx * 0.06, 8, dz * 0.2, w, 1, dz * 0.68), ...(dos ? [t('#9aa1a5', dx * 0.52, 8, dz * 0.2, dx * 0.42, 1, dz * 0.68)] : []),
        t(BARRA, dx / 2 - 14, 8, dz * 0.05, 28, 260, 28), t(BARRA, dx / 2 - 11, 246, dz * 0.05, 22, 22, 170)];
    }
    case 'horno': return [t(BARRA, 20, 6, 0, dx - 40, dy - 12, dz - 22), t(ACERO, 0, dy * 0.83, dz - 20, dx, dy * 0.17, 20), t(NEGRO, dx * 0.4, dy * 0.875, dz, dx * 0.2, dy * 0.075, 2), ...puerta(0, 0, dx, dy * 0.82, dz - 20)];
    case 'microondas': return [t(BARRA, 20, 6, 0, dx - 40, dy - 12, dz - 22), t(ACERO, 0, 0, dz - 20, dx, dy, 20), t(VIDRIO, dx * 0.06, dy * 0.14, dz, dx * 0.64, dy * 0.72, 3), t(NEGRO, dx * 0.76, dy * 0.14, dz, dx * 0.18, dy * 0.72, 3)];
    case 'estufa_piso': return [t(ACERO, 0, 40, 0, dx, dy - 60, dz - 20), t(NEGRO, 0, dy - 20, 0, dx, 12, dz), ...puestos(8, dy - 8, 0.04), t(ACERO, 0, dy - 130, dz - 20, dx, 110, 20), ...[0.14, 0.32, 0.5, 0.68, 0.86].map((u) => t(NEGRO, dx * u - 18, dy - 95, dz, 36, 36, 20)), ...puerta(0, 190, dx, dy - 330, dz - 20), t(ACERO, 0, 45, dz - 20, dx, 140, 20)];
    case 'nevera': {
      const f = dz - 40, dos = dx > 850, corte = dos ? 0 : dy * 0.68;
      const hojas = dos ? [[0, 0, dx / 2 - 2, dy], [dx / 2 + 2, 0, dx / 2 - 2, dy]] : [[0, 0, dx, corte - 3], [0, corte + 3, dx, dy - corte - 3]];
      const barras = dos ? [[dx / 2 - 48, dy * 0.3, 18, dy * 0.4], [dx / 2 + 30, dy * 0.3, 18, dy * 0.4]] : [[40, corte - dy * 0.32, 18, dy * 0.28], [40, corte + dy * 0.04, 18, dy * 0.18]];
      return [t(BARRA, 4, 0, 0, dx - 8, dy - 4, f - 4), ...hojas.map(([a, b, c, d]) => t(ACERO, a, b, f, c, d, 40)), ...barras.map(([a, b, c, d]) => t('#6d7377', a, b, dz, c, d, 30))];
    }
    case 'lavavajillas': return [t(BARRA, 6, 90, 0, dx - 12, dy - 94, dz - 22), t(NEGRO, 6, 0, dz - 80, dx - 12, 90, 20), t(ACERO, 2, 95, dz - 20, dx - 4, dy - 205, 20), t(NEGRO, 2, dy - 106, dz - 20, dx - 4, 104, 20), t(BARRA, dx * 0.08, dy - 145, dz, dx * 0.84, 16, 28)];
    case 'campana': {
      const h = Math.min(70, dy * 0.45), w = dy > 300 ? 260 : dx * 0.9, c = dy > 300 ? 260 : dz * 0.7;
      return [t(ACERO, 0, 0, 0, dx, h, dz), t(NEGRO, dx * 0.38, h * 0.3, dz, dx * 0.24, h * 0.4, 2), t(ACERO, (dx - w) / 2, h, 0, w, dy - h, c)];
    }
    case 'canecas': return [t('#5b6b62', dx * 0.06, 0, dz * 0.04, dx * 0.88, dy * 0.72, dz * 0.44), t('#8a9690', dx * 0.06, 0, dz * 0.52, dx * 0.88, dy * 0.72, dz * 0.44)];
    case 'botellero': case 'condimentero': {
      const n = Math.max(2, Math.floor(dz / 95)), alto = q.tipo === 'botellero' ? 0.36 : 0.2, color = q.tipo === 'botellero' ? '#33513f' : '#a5673a', w = Math.min(75, dx * 0.7), pisos = q.tipo === 'botellero' ? [0.04, 0.54] : [0.04, 0.38, 0.72];
      return pisos.flatMap((v) => [t(BARRA, 0, dy * v - 6, 0, dx, 6, dz), ...Array.from({ length: n }, (_, k) => t(color, (dx - w) / 2, dy * v, (dz * (k + 0.5)) / n - w / 2, w, dy * alto, w, true))]);
    }
    case 'bandejero': return [t(BARRA, 0, 0, 0, dx, 6, dz), ...[0.15, 0.45, 0.75].map((u) => t(ACERO, dx * u, 6, dz * 0.05, 8, dy * 0.75, dz * 0.9))];
    case 'platero': { const n = Math.max(3, Math.floor(dx / 45)); return [t(ACERO, 0, 0, 0, dx, 10, dz), ...Array.from({ length: n }, (_, k) => t(BLANCO, (dx * (k + 0.5)) / n - 6, 10, dz * 0.1, 12, dy - 10, dz * 0.8))]; }
  }
}
