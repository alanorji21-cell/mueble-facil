// El libro de herrajes. Los números vienen de la aplicación anterior
// (js/02b-herrajes.js): la regla del taller y los catálogos de cada marca.
import { REGLAS_TALLER } from './reglas';
import type { Marca, Sube } from './tipos';

const TODOS = [250, 300, 350, 400, 450, 500, 550, 600];
interface DatosMarca {
  nombre: string;
  /** Medidas de riel que vende. */
  rieles: number[];
  /** Lo que pide el riel a cada lado y detrás del cajón. */
  rielLado: number;
  rielFondo: number;
  /** [hasta este alto de puerta, cuántas bisagras] */
  bisagras: [number, number][];
  ref: { recta?: string; semiacodada?: string; push?: string; riel?: string; rielPush?: string; copa?: string; expulsor?: string; elevables?: Partial<Record<Elevable['id'], string>> };
}
const TALLER = { rieles: TODOS, rielLado: 13.5, rielFondo: 27, bisagras: [[900, 2], [1600, 3], [2000, 4]] as [number, number][] };

export const MARCAS: Record<Marca, DatosMarca> = {
  ninguna: { nombre: 'Sin marca', ...TALLER, ref: {} },
  bonuit: { nombre: 'Bonuit', ...TALLER, ref: {
    recta: 'HBM554-01', semiacodada: 'HBM554-02', push: 'HBM997', riel: 'HRE126 o HRE320', rielPush: 'HRE677',
    copa: 'copa de 35 mm de diámetro y 11,8 de hondo; dos tornillos a 48 mm entre sí, 6 mm más adentro que el centro. El borde de la copa va de 3 a 7 mm del canto, según lo que tape la puerta',
    elevables: { liftSQ: 'HSL101', liftSF: 'HSL104', maxi: 'Maxi', foldST: 'HSL201', freeFold: 'Free fold', airSE: 'HSL302' } } },
  blum: { nombre: 'Blum', ...TALLER, ref: {
    recta: 'CLIP top BLUMOTION 110°', semiacodada: 'CLIP top BLUMOTION 110° medio codo', push: 'CLIP top 110° sin muelle', riel: 'STANDARD con BLUMOTION', expulsor: 'TIP-ON',
    elevables: { liftSQ: 'AVENTOS HK-S', liftSF: 'AVENTOS HK top', maxi: 'AVENTOS HK top', foldST: 'AVENTOS HF top', freeFold: 'AVENTOS HF top', airSE: 'AVENTOS HL top' } } },
  hettich: { nombre: 'Hettich', rieles: TODOS.slice(1), rielLado: 12.7, rielFondo: 4, bisagras: [[1000, 2], [1700, 3], [2200, 4], [2400, 5], [2600, 6], [2800, 7]], ref: {
    recta: 'Sensys 8645i', semiacodada: 'Sensys 8645i semiacodada', push: 'Sensys 8675 sin muelle', riel: 'KA 4532 Silent System', rielPush: 'KA 4532 Push to open', expulsor: 'P2O Universal Maxi',
    elevables: { liftSQ: 'Lift Advanced HK', liftSF: 'Lift Advanced HK', maxi: 'Lift Advanced HK', foldST: 'Lift Advanced HF', freeFold: 'Lift Advanced HF', airSE: 'Lift Advanced HL' } } },
  hafele: { nombre: 'Häfele', ...TALLER, rielLado: 12.7, ref: {
    recta: 'Duomatic Plus 110°', semiacodada: 'Duomatic Plus 110° semiacodada', push: 'Duomatic Push 110°', riel: 'Matrix BB A',
    elevables: { liftSQ: 'Free flap H 1.5', liftSF: 'Free flap H 1.5', maxi: 'Free flap H 1.5', foldST: 'Free fold', freeFold: 'Free fold', airSE: 'Free up' } } },
  alsada: { nombre: 'Alsada (Blum)', ...TALLER, ref: {
    recta: 'CLIP top BLUMOTION parche', semiacodada: 'CLIP top BLUMOTION semiparche', push: 'CLIP top sin muelle', riel: 'STANDARD con BLUMOTION', expulsor: 'TIP-ON',
    elevables: { liftSQ: 'AVENTOS HK-XS', liftSF: 'AVENTOS HK top', maxi: 'AVENTOS HK top', foldST: 'AVENTOS HF top', freeFold: 'AVENTOS HF top', airSE: 'AVENTOS HL' } } },
};
/** El nombre con que se pide: «Bisagra recta (Hettich Sensys 8645i)». Sin marca queda el genérico. */
const con = (nombre: string, marca: Marca, ref: string | undefined) => (ref ? `${nombre} (${MARCAS[marca].nombre} ${ref})` : nombre);
export const nombreBisagra = (marca: Marca, tipo: 'recta' | 'semiacodada', push: boolean) =>
  con(`Bisagra ${tipo}`, marca, (push && MARCAS[marca].ref.push) || MARCAS[marca].ref[tipo]);
/** Catálogo Madecentro 2026, págs. 3, 4 y 6: el HRE126 va de 250 a 550, el HRE320 de 300 a 700 y el push HRE677 de 300 a 550, solo con el frente embutido. */
const rielBonuit = (largo: number, push: boolean, embutido: boolean) =>
  push ? (embutido && largo >= 300 && largo <= 550 ? 'HRE677' : undefined) : largo < 300 ? 'HRE126' : largo > 550 ? 'HRE320' : 'HRE126 o HRE320';
export const nombreRiel = (marca: Marca, largo: number, push: boolean, embutido = false) => {
  const q = MARCAS[marca].ref;
  return con(`Riel para cajón de ${largo} mm${push ? ' (push)' : ''}`, marca, marca === 'bonuit' ? rielBonuit(largo, push, embutido) : (push && q.rielPush) || q.riel);
};
/** Por qué no hay riel push de esa marca para ese cajón, o null. */
export const faltaRielPush = (marca: Marca, largo: number, push: boolean, embutido = false) => (marca !== 'bonuit' || !push || rielBonuit(largo, push, embutido) ? null
  : embutido ? `Bonuit no vende el riel push HRE677 de ${largo} mm: va de 300 a 550.` : 'El riel push Bonuit HRE677 es solo para cajones embutidos, y aquí el frente va por fuera. Defina otro riel o cambie la apertura.');
export const nombreExpulsor = (marca: Marca) => con('Expulsor push', marca, MARCAS[marca].ref.expulsor);

/** Bisagras según el alto; una más si la puerta es muy ancha. */
export function bisagrasPara(alto: number, ancho: number, anchoMax = REGLAS_TALLER.anchoPuertaMax, marca: Marca = 'ninguna'): number {
  const t = MARCAS[marca].bisagras, [tope, max] = t[t.length - 1];
  let n = t.find(([hasta]) => alto <= hasta)?.[1] ?? max + Math.ceil((alto - tope) / 500);
  if (ancho > anchoMax && alto >= 400) n += 1;
  return n;
}
/** El riel más largo que cabe, o null si ni el más corto. */
export const rielPara = (profundidad: number, marca: Marca = 'ninguna') => [...MARCAS[marca].rieles].reverse().find((r) => r <= profundidad + 0.01) ?? null;

interface Elevable { id: 'liftSQ' | 'liftSF' | 'maxi' | 'foldST' | 'freeFold' | 'airSE'; nombre: string; uso: Sube; alto: [number, number]; ancho: [number, number]; fondo: number; cantidad: number }
/** Alto de la puerta; en la plegable, el de las dos hojas juntas. */
export const ELEVABLES: Elevable[] = [
  { id: 'liftSQ', nombre: 'Lift SQ', uso: 'una', alto: [250, 600], ancho: [0, 599], fondo: 0, cantidad: 1 },
  { id: 'liftSF', nombre: 'Lift SF', uso: 'una', alto: [400, 700], ancho: [0, 599], fondo: 0, cantidad: 1 },
  { id: 'maxi', nombre: 'Maxi', uso: 'una', alto: [0, 9999], ancho: [600, 9999], fondo: 0, cantidad: 2 },
  { id: 'foldST', nombre: 'Fold ST', uso: 'plegable', alto: [590, 959], ancho: [0, 9999], fondo: 0, cantidad: 1 },
  { id: 'freeFold', nombre: 'Free fold', uso: 'plegable', alto: [580, 970], ancho: [0, 9999], fondo: 0, cantidad: 1 },
  { id: 'airSE', nombre: 'Air SE', uso: 'paralelo', alto: [240, 600], ancho: [0, 9999], fondo: 125, cantidad: 1 },
];
/** Peso de la puerta, con tablero de 700 kg/m³ ●. */
export const pesoPuerta = (alto: number, ancho: number, espesor: number) => (alto * ancho * espesor * 700) / 1e9;
export function elevablePara(uso: Sube, alto: number, ancho: number, fondo: number, marca: Marca = 'ninguna'): { nombre: string; cantidad: number } | null {
  if (uso === 'piston') return { nombre: 'Pistón a gas', cantidad: ancho > 600 ? 2 : 1 };
  const q = ELEVABLES.find((v) => v.uso === uso && alto >= v.alto[0] && alto <= v.alto[1] && ancho >= v.ancho[0] && ancho <= v.ancho[1] && fondo >= v.fondo);
  return q ? { nombre: con(`Elevable ${q.nombre}`, marca, MARCAS[marca].ref.elevables?.[q.id]), cantidad: q.cantidad } : null;
}
