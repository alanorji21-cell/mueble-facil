// Prueba de oro: cada módulo contra su tabla de la Biblioteca paramétrica.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { armar, BIBLIOTECA_102, calcularDespiece, FAMILIAS_BASE, FAMILIAS_V1, moduloDeFamilia, PENDIENTES, primerCruce, proyectoNuevo, RESERVAS, type Modulo } from '../../src/motor';
import { errores } from './ayuda';

type Medida = [number, string];
type Fila = [string, number, Medida, Medida, number];
interface Fuente { id: string; nombre: string; pagina: number; rango: Record<'ancho' | 'alto' | 'fondo', [number, number]> | null; dibujo: [number, number, number] | null; texto: string; piezas: Fila[] }
export const FUENTE: Fuente[] = JSON.parse(readFileSync(new URL('../biblioteca/fuente.json', import.meta.url), 'utf8'));
const claveDe = (f: Fuente) => BIBLIOTECA_102.find((q) => q.ref === f.id && q.ficha.nombre === f.nombre)?.p.clave ?? RESERVAS.find((q) => q.ref === f.id)?.clave;
const hacer = (f: Fuente, [A, H, F]: [number, number, number]): Modulo => {
  const m = moduloDeFamilia(FAMILIAS_BASE.find((q) => q.id === `base:${claveDe(f)}`)!);
  // la aplicación apoya la nevera en el piso (I-24); aquí se compara lo que dice la biblioteca, que la sube
  if (f.id === 'TL05') m.zonas = structuredClone(BIBLIOTECA_102.find((q) => q.ref === 'TL05')!.p.modulo.zonas);
  return { ...m, ancho: A, alto: H + (m.cubierta === 'ninguna' ? 0 : m.espesorCubierta), fondo: F };
};
/** Los nombres de la biblioteca y los de la aplicación, a una palabra común. */
const clase = (n: string) => {
  const s = n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  for (const [r, c] of [
    [/gola/, 'gola'], [/perfil/, 'gola'], [/contrafrente|testero|cajon: (frente|espaldar|trasera|testero|contrafrente)/, 'cajon-traves'], [/fondo cajon|cajon: fondo/, 'cajon-fondo'], [/lateral cajon|cajon: costado/, 'cajon-costado'],
    [/frente de cajon|frente extraible|frente del extraible/, 'frente-cajon'], [/panelcajon|separador|division.*riel|riel gaveta|costado de cajonera/, 'riel'], [/puerta/, 'puerta'], [/frente (falso|fijo)/, 'fijo'],
    [/cabecera|curva|liston|barra|relleno|panel/, 'remate'], [/tapon/, 'remate'], [/cola de pato/, 'cola'], [/amarre/, 'amarre'], [/refuerzo/, 'refuerzo'], [/entrepano|maletero/, 'entrepano'], [/divis/, 'division'],
    [/lateral|costado/, 'costado'], [/respaldo|fondo|trasero/, 'fondo'], [/base|tapa/, 'base'], [/zocalo/, 'zocalo'],
  ] as const) if (r.test(s)) return c;
  return s;
};
const lista = (l: [string, number, number, number, number][]) => {
  const r = new Map<string, number>();
  for (const [n, cant, a, b, e] of l) { const k = `${clase(n)} ${Math.max(a, b).toFixed(1)}×${Math.min(a, b).toFixed(1)}×${Math.round(e)}`; r.set(k, (r.get(k) ?? 0) + cant); }
  return r;
};
/** Sin lo que se achicó para que pase la gola: eso se aparta de la biblioteca a propósito y se prueba en gola.test.ts. */
const sinAjuste = (m: Modulo) => { const a = armar(m), v = new Map(a.ajustes.map((q) => [q.id, q.ancho])); return a.piezas.map((p) => (v.has(p.id) ? { ...p, ancho: v.get(p.id)! } : p)); };
const deApp = (m: Modulo) => sinAjuste(m).filter((p) => p.rol !== 'cubierta').map((p): [string, number, number, number, number] => (p.rol === 'gola' ? [p.nombre, 1, p.largo, p.ancho, 26] : [p.nombre, 1, p.largo, p.ancho, p.espesor]));

/** El valor de una fórmula de la biblioteca en otra medida. Las fijas y escalonadas valen solo donde se midieron. */
const formula = (t: string, v: number, [A, H, F]: number[]): number | null => {
  if (t === 'fija') return v;
  const q = /^([AHF])(?:\/(\d))?(?: ([−+]) ([\d,]+))?$/.exec(t);
  if (!q) return null;
  return { A, H, F }[q[1]]! / Number(q[2] ?? 1) + (q[4] ? (q[3] === '−' ? -1 : 1) * Number(q[4].replace(',', '.')) : 0);
};
/** Compara con tolerancia: la biblioteca redondea al milímetro sus tercios y mitades. */
function diferencias(esperado: [string, number, number, number, number][], tiene: [string, number, number, number, number][], tol: number) {
  const suelto = (l: typeof esperado) => l.flatMap(([n, c, a, b, e]) => Array.from({ length: c }, () => ({ k: clase(n), a: Math.max(a, b), b: Math.min(a, b), e: Math.round(e) })));
  const quedan = suelto(tiene), faltan: string[] = [];
  for (const x of suelto(esperado)) {
    const i = quedan.findIndex((q) => q.k === x.k && q.e === x.e && Math.abs(q.a - x.a) <= tol && Math.abs(q.b - x.b) <= tol);
    if (i < 0) faltan.push(`falta ${x.k} ${x.a}×${x.b}×${x.e}`); else quedan.splice(i, 1);
  }
  return [...faltan, ...quedan.map((q) => `sobra ${q.k} ${q.a}×${q.b}×${q.e}`)];
}

const HECHOS = FUENTE.filter((f) => !PENDIENTES.some((p) => p.ref === f.id && p.nombre === f.nombre));

describe('los 102 módulos de la biblioteca', () => {
  it('están todos: 96 con piezas, 3 reservas y 3 que la biblioteca deja pendientes', () => {
    expect(FUENTE).toHaveLength(102);
    expect([BIBLIOTECA_102.length, RESERVAS.length, PENDIENTES.length]).toEqual([96, 3, 3]);
    expect(HECHOS.filter((f) => !claveDe(f)).map((f) => f.id)).toEqual([]);
    expect(new Set(HECHOS.map(claveDe)).size).toBe(99);
  });
  it.each(HECHOS.map((f) => [`${f.id} ${f.nombre}`, f] as const))('%s: pieza por pieza, al tamaño del dibujo', (_, f) => {
    const m = hacer(f, f.dibujo!), a = armar(m);
    expect(a.avisos.filter((x) => x.nivel === 'error').map((x) => x.texto)).toEqual([]);
    // tolerancia 1: la biblioteca redondea al milímetro
    expect(diferencias(f.piezas.map((p) => [p[0], p[1], p[2][0], p[3][0], p[4]]), RESERVAS.some((r) => r.ref === f.id) ? [] : deApp(m), 1)).toEqual([]);
    expect(primerCruce(a.piezas)).toBeNull();
  });
  it.each(HECHOS.filter((f) => f.piezas.length).map((f) => [`${f.id} ${f.nombre}`, f] as const))('%s: en otras medidas sigue sus fórmulas', (_, f) => {
    const [A, H, F] = f.dibujo!, r = f.rango!, dentro = (v: number, [a, b]: [number, number]) => Math.min(b, Math.max(a, v));
    const enH = /^(TL|CL|BI)/.test(f.id) ? 0 : 1; // en torres y clósets «fija» se midió a un solo alto
    for (const [da, dh, df] of [[60, 0, 0], [-60, 0, 0], [0, 40 * enH, 0], [0, -40 * enH, 0], [0, 0, 30], [40, 30 * enH, -20]]) {
      const t: [number, number, number] = [dentro(A + da, r.ancho), dentro(H + dh, r.alto), f.id === 'TR12' ? F : dentro(F + df, r.fondo)];
      const m = hacer(f, t), a = armar(m);
      if (a.avisos.some((x) => x.nivel === 'error')) { expect(f.id).toMatch(/^(MI05|MI07|MI14|TL02|TL03)$/); continue; } // un equipo que no cabe se rechaza
      const tiene = lista(deApp(m));
      for (const p of f.piezas) {
        const l = formula(p[2][1], p[2][0], t), w = formula(p[3][1], p[3][0], t);
        if (l === null || w === null || /listón/i.test(p[0]) || (dh !== 0 && /fija/.test(p[2][1] + p[3][1]) && /caj[oó]n|testero/i.test(p[0]) && !/^(MI04|H|TV|B)/.test(f.id))) continue;
        const k = clase(p[0]);
        const hay = [...tiene.keys()].some((q) => { const [c, d] = q.split(' '), [a1, b1] = d.split('×').map(Number); return c === k && Math.abs(a1 - Math.max(l, w)) <= 1.6 && Math.abs(b1 - Math.min(l, w)) <= 1.6; });
        expect([t, p[0], l, w, hay ? 'está' : [...tiene.keys()].filter((q) => q.startsWith(k))]).toEqual([t, p[0], l, w, 'está']);
      }
    }
  });
  it.each(HECHOS.filter((f) => f.piezas.length && /Herrajes:/.test(f.texto)).map((f) => [`${f.id} ${f.nombre}`, f] as const))('%s: los herrajes que nombra la biblioteca', (_, f) => {
    const lib = f.texto.slice(f.texto.indexOf('Herrajes:')), a = armar(hacer(f, f.dibujo!)).accesorios;
    const suma = (r: RegExp) => a.filter((x) => r.test(x.nombre)).reduce((s, x) => s + x.cantidad, 0);
    const pide = (r: RegExp) => [...lib.matchAll(new RegExp(`${r.source}[^,×]*× ?([\\d]+(?:,\\d+)?)`, 'g'))].reduce((s, x) => s + Number(x[1].replace(',', '.')), 0);
    const dice: Record<string, [number, number]> = {
      bisagras: [pide(/Bisagra (?:recta|semiacodada)/), suma(/^Bisagra (recta|semiacodada)/)], rieles: [pide(/Riel telescópico/), suma(/^Riel/)], golaL: [pide(/Perfil gola L/), suma(/^Perfil gola L/)], golaC: [pide(/Perfil gola C/), suma(/^Perfil gola C/)],
      escuadras: [pide(/Escuadra de gola/), suma(/^Escuadra de gola/)], patas: [pide(/Pata/), suma(/^Pata/)], manijas: [pide(/Manija/), suma(/^Manija/)], tubos: [pide(/Tubo colgador/), suma(/^Tubo/)], pistones: [pide(/Pistón a gas/), suma(/^Pistón/)],
      cuelgue: [pide(/Herraje de cuelgue para alto \(par\)/), suma(/^Herraje de cuelgue/)], cola: [pide(/Juego cola de pato/), suma(/^Juego cola/)], expulsores: [pide(/Expulsor push/), suma(/expuls/i)],
    };
    // el perfil: la biblioteca redondea a centímetros
    expect(Object.fromEntries(Object.entries(dice).filter(([, [x, y]]) => Math.abs(x - y) > 0.021))).toEqual({});
  });
  it('fuera de su rango se rechaza y dice cuánto puede medir', () => {
    for (const f of HECHOS.filter((q) => q.piezas.length && q.id !== 'TR12')) for (const [k, i] of [['ancho', 0], ['alto', 1], ['fondo', 2]] as const) for (const lado of [0, 1]) {
      const t = [...f.dibujo!] as [number, number, number]; t[i] = f.rango![k][lado] + (lado ? 1 : -1);
      const e = armar(hacer(f, t)).avisos.filter((x) => x.nivel === 'error').map((x) => x.texto).join(' ');
      expect([f.id, k, e !== '']).toEqual([f.id, k, true]);
    }
  });
  it('cada pieza del mueble está una vez en el despiece', () => {
    for (const q of BIBLIOTECA_102) {
      const p = proyectoNuevo({ nombre: 'x' }), m = moduloDeFamilia(FAMILIAS_BASE.find((f) => f.id === `base:${q.p.clave}`)!);
      p.modulos = [m];
      const enCorte = armar(m).piezas.filter((x) => !x.fueraDeCorte).length;
      expect([q.ref, calcularDespiece(p).total.reduce((s, x) => s + x.cantidad, 0)]).toEqual([q.ref, enCorte]);
    }
  });
  it('la versión 1 sigue ahí, sin las reglas nuevas', () => {
    expect(FAMILIAS_V1.every((f) => f.version === 1 && !f.modulo.linea)).toBe(true);
    // la torre de nevera va en la 3: la nevera se apoya en el piso
    for (const q of BIBLIOTECA_102) expect([q.ref, FAMILIAS_BASE.find((f) => f.id === `base:${q.p.clave}`)!.version]).toEqual([q.ref, q.ref === 'TL05' ? 3 : 2]);
  });
  it('ningún bajo de cocina lleva fondo, y los proyectos viejos conservan su receta', () => {
    const bajos = FAMILIAS_BASE.filter((f) => f.ambiente === 'Cocina' && f.modulo.tipo === 'base');
    expect(bajos.length).toBeGreaterThan(20);
    for (const f of bajos) {
      const m = moduloDeFamilia(f);
      expect([f.nombre, m.trasero, armar(m).piezas.filter((p) => p.rol === 'trasero').length, errores(m)]).toEqual([f.nombre, 'ninguno', 0, []]);
    }
    for (const c of ['bajo_estufa_cajones', 'condimentero']) {
      expect(FAMILIAS_V1.find((f) => f.id === `base:${c}`)!.modulo.trasero).toBe('ranurado');
      expect(FAMILIAS_BASE.find((f) => f.id === `base:${c}`)!.version).toBe(2);
    }
  });
  it('cualquier módulo aguanta otro trasero, si el taller lo prefiere', () => {
    for (const f of FAMILIAS_BASE) {
      const b = moduloDeFamilia(f);
      if (!b.linea || b.tipo === 'remate') continue;
      for (const trasero of ['ranurado', 'sobrepuesto', 'embutido', 'ninguno'] as const) {
        const m = { ...b, trasero, espesorTrasero: trasero === 'embutido' ? 18 : 6 };
        expect([f.nombre, trasero, errores(m), primerCruce(armar(m).piezas)]).toEqual([f.nombre, trasero, [], null]);
      }
    }
  });
});
