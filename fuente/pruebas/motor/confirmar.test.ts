// Todo lo que dice «confírmelo» se pide al aprobar, uno por uno, y queda escrito.
import { describe, expect, it } from 'vitest';
import { armar, estadoTaller, FAMILIAS_BASE, huellaTaller, leerTextoProyecto, moduloDeFamilia, pendientesTaller, preguntasTaller, proyectoNuevo, type Modulo, type Proyecto } from '../../src/motor';
import { contestar, deCliente, respuestas } from './ayuda';

const base = (id: string): Modulo => moduloDeFamilia(FAMILIAS_BASE.find((f) => f.id === `base:${id}`)!);
const con = (...l: Modulo[]): Proyecto => { const p = proyectoNuevo({ nombre: 'Prueba', ambiente: { ancho: 9000, fondo: 4000, alto: 2600 } }); let x = 0; p.modulos = l.map((m, i) => { const q = { ...m, codigo: `M${i + 1}`, x }; x += m.ancho + 700; return q; }); return contestar(deCliente(p)); };
const aprobar = (p: Proyecto, r: Record<string, string> | undefined): Proyecto => ({ ...p, aprobado: { cuando: '2026-12-25T00:00:00.000Z', huella: huellaTaller(p), definido: true, ...(r ? { respuestas: r } : {}) } });
/** Palabras con que una nota le deja algo a quien arma. */
const DUDA = /confirm|confírm|no dice|escoja con|antes de cortar|no corte/i;

describe('lo que hay que confirmar', () => {
  it('ninguna nota con una duda se queda sin pedir, en toda la biblioteca y en tres medidas', () => {
    for (const f of FAMILIAS_BASE) for (const q of [0, 0.5, 1]) {
      const m = moduloDeFamilia(f), r = m.rango;
      if (r) for (const k of ['ancho', 'alto', 'fondo'] as const) m[k] = Math.round(r[k][0] + (r[k][1] - r[k][0]) * q);
      const a = armar(m), pide = a.confirmar.map((x) => x.texto), prueba = /un solo cajón/;
      expect([f.id, a.notas.filter((s) => DUDA.test(s) && !pide.includes(s) && !(/Pruebe un cajón/.test(s) && pide.some((x) => prueba.test(x))))]).toEqual([f.id, []]);
      expect(new Set(pide).size).toBe(pide.length);
    }
  });
  it('las patas, la gola, el horno, la esquina y la cabecera curva salen con su mueble', () => {
    const p = con(base('noche_3'), base('cajonera'), base('horno_bajo'), base('esquina_ciega'), base('cabecera')), l = preguntasTaller(p);
    const de = (r: RegExp) => l.filter((q) => r.test(q.texto)).map((q) => [q.codigos, q.pide]);
    expect(de(/Las patas van aparte/)).toEqual([[['M1'], 'Alto de las patas']]);
    expect(de(/^Gola: caje/)[0][0]).toContain('M2');
    expect(de(/hueco del horno queda/)).toEqual([[['M3'], undefined]]);
    expect(de(/entrepaño de la esquina/)).toEqual([[['M4'], 'En qué se apoya']]);
    expect(de(/no dice el radio/)).toEqual([[['M5'], 'Radio de las esquinas']]);
  });
  it('sin contestar todo no queda aprobado; un dato en blanco no vale', () => {
    const p = con(base('noche_3')), todo = respuestas(p), patas = Object.keys(todo).find((s) => /patas/.test(s))!;
    expect(pendientesTaller(p).length).toBeGreaterThan(0);
    expect(estadoTaller(aprobar(p, undefined))).toBe('borrador'); // una aprobación de antes
    expect(estadoTaller(aprobar(p, {}))).toBe('borrador');
    expect(estadoTaller(aprobar(p, { ...todo, [patas]: '  ' }))).toBe('borrador');
    expect(estadoTaller(aprobar(p, { ...todo, [patas]: '120 mm' }))).toBe('aprobado');
  });
  it('lo contestado se guarda y se vuelve a abrir; si el archivo viene dañado, vuelve a borrador', () => {
    const p = con(base('noche_3')), q = aprobar(p, respuestas(p)), otra = leerTextoProyecto(JSON.stringify(q));
    expect(otra.aprobado).toEqual(q.aprobado);
    expect(estadoTaller(otra)).toBe('aprobado');
    for (const mala of ['x', 3, [], { a: 1 }]) expect(estadoTaller(leerTextoProyecto(JSON.stringify({ ...q, aprobado: { ...q.aprobado, respuestas: mala } })))).toBe('borrador');
  });
  it('un mueble sin dudas no pregunta nada', () => {
    const p = con({ ...base('base'), apertura: 'manija' });
    expect(preguntasTaller(p)).toEqual([]);
    expect(estadoTaller(aprobar(p, undefined))).toBe('aprobado');
  });
});
