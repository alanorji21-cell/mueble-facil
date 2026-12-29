import { describe, expect, it } from 'vitest';
import { D, de, dentro, enProyecto, errores, figura, M, mueble, pieza, puntos, R, TOL_MM, TOL_MM2, trabajar, zapatero, type XY } from './taller';

const { p, m } = mueble(), izq = de(m, 'costadoIzq').id, A = 400, B = 1200, BRUTA = A * B; // el costado: 400 de fondo × 1200 de alto; x = 0 atrás, y = 0 abajo
const area = (n: M.Modulo, id = izq) => figura(pieza(n, id)).reduce((s, l) => s + zapatero(l), 0);
const cerca = (a: number, b: number, tol: number, que = '') => expect(Math.abs(a - b), `${que} ${a} contra ${b}`).toBeLessThanOrEqual(tol);
/** Con error, sin plan y sin aprobación. */
const bloquea = (n: M.Modulo, dice: RegExp) => { const q = enProyecto(p, n); expect(errores(n).join(' ')).toMatch(dice); expect(M.planBloqueado(q).length).toBeGreaterThan(0); expect(M.faltasTaller(q).length).toBeGreaterThan(0); };

describe('recorte rectangular', () => {
  it('válido: quita justo 120 × 80 donde se pidió, desde cada esquina', () => {
    for (const x of ['inicio', 'fin'] as const) for (const y of ['inicio', 'fin'] as const) {
      const n = trabajar(m, izq, R({ desde: { a: x, b: y }, a: 50, b: 100 })), f = figura(pieza(n, izq)), cx = x === 'inicio' ? 110 : A - 110, cy = y === 'inicio' ? 140 : B - 140;
      expect(errores(n)).toEqual([]); cerca(M.areaTerminada(pieza(n, izq)), BRUTA - 9600, TOL_MM2); expect(dentro(f, cx, cy), 'el centro del recorte está vacío').toBe(false);
      for (const [dx, dy, q] of [[59.9, 0, false], [60.1, 0, true], [0, 39.9, false], [0, 40.1, true]] as const) for (const s of [1, -1]) expect(dentro(f, cx + s * dx, cy + s * dy), `${x} ${y}, a ${dx} y ${dy}`).toBe(q);
    }
  });
  it('en la esquina deja seis puntos', () => { const f = figura(pieza(trabajar(m, izq, R()), izq)); expect(f).toHaveLength(1); expect(puntos(f[0])).toEqual(['120,0', '400,0', '400,1200', '0,1200', '0,80', '120,80'].sort()); });
  it('con medidas negativas o en cero', () => { for (const r of [{ ancho: -120 }, { alto: -80 }, { ancho: 0 }, { alto: 0 }]) bloquea(trabajar(m, izq, R(r)), /mayores que cero/); for (const r of [{ a: -1 }, { b: -1 }]) bloquea(trabajar(m, izq, R(r)), /no pueden ser negativas/); });
  it('fuera de la pieza, aunque sea por un milímetro', () => { expect(errores(trabajar(m, izq, R({ a: A - 120, b: B - 80 })))).toEqual([]); for (const r of [{ a: A - 119 }, { b: B - 79 }, { ancho: A + 1 }, { alto: 5000 }]) bloquea(trabajar(m, izq, R(r)), /se sale de la pieza/); });
  it('que elimina o invalida la pieza', () => { bloquea(trabajar(m, izq, R({ ancho: A, alto: B })), /se lleva la pieza entera/); bloquea(trabajar(m, izq, R({ ancho: A, alto: 100, b: 500 })), /partida en 2/); bloquea(trabajar(m, izq, R({ ancho: A - 17, alto: 100, b: 500 })), /tira de 17 mm/); });
  it('con una medida sin escribir', () => { for (const r of [{ ancho: null }, { alto: null }, { a: null }, { b: null }]) bloquea(trabajar(m, izq, R(r as Partial<M.Recorte>)), /sin escribir/); });
});

describe('diagonal', () => {
  it('de 200 × 300 en la esquina: 360,6 mm, cinco puntos y 30.000 mm² menos', () => {
    const n = trabajar(m, izq, D()), q = pieza(n, izq), d = M.diagonalesDe(q)[0]; cerca(d.largo, 360.555, TOL_MM); expect(d.texto).toMatch(/El corte mide 360,6$/); cerca(M.areaTerminada(q), BRUTA - 30_000, TOL_MM2); expect(puntos(figura(q)[0])).toEqual(['0,0', '400,0', '400,900', '200,1200', '0,1200'].sort());
  });
  it('de borde a borde: 509,9 mm', () => {
    const { m: g } = mueble({ fondo: 500 }), id = de(g, 'costadoIzq').id, q = pieza(trabajar(g, id, D({ forma: 'a', desde: { a: 'inicio', b: 'fin' }, a: 200, b: 300 })), id), d = M.diagonalesDe(q)[0];
    cerca(d.largo, 509.902, TOL_MM); expect(d.texto).toMatch(/El corte mide 509,9$/); cerca(M.areaTerminada(q), 500 * 1200 - 125_000, TOL_MM2); expect(puntos(figura(q)[0])).toEqual(['0,0', '500,0', '500,900', '0,1000'].sort());
  });
  it('en las cuatro esquinas, y conservando un lado o el otro', () => {
    for (const x of ['inicio', 'fin'] as const) for (const y of ['inicio', 'fin'] as const) {
      const una = (retira: 'cerca' | 'lejos') => trabajar(m, izq, D({ desde: { a: x, b: y }, retira })), f = figura(pieza(una('cerca'), izq)), px = x === 'inicio' ? 5 : A - 5, py = y === 'inicio' ? 5 : B - 5;
      expect(dentro(f, px, py), 'la esquina se fue').toBe(false); expect(dentro(f, A - px, B - py), 'la de enfrente sigue').toBe(true); cerca(area(una('cerca')) + zapatero(M.diagonalesDe(pieza(una('cerca'), izq))[0].quitado as XY[]), BRUTA, TOL_MM2, 'lo que queda + lo retirado');
      expect(dentro(figura(pieza(trabajar(m, izq, D({ desde: { a: x, b: y }, a: 390, b: 1100, retira: 'lejos' })), izq)), px, py), 'conservando la esquina').toBe(true);
    }
  });
  it('puntos coincidentes', () => { bloquea(trabajar(m, izq, D({ a: 0, b: 0 })), /misma esquina/); bloquea(trabajar(m, izq, D({ forma: 'a', a: 300, b: 300 })), /sale derecho/); bloquea(trabajar(m, izq, D({ forma: 'b', a: 150, b: 150 })), /sale derecho/); for (const c of [{ a: 0 }, { b: 0 }]) bloquea(trabajar(m, izq, D(c)), /no se corta nada/); });
  it('puntos fuera de la pieza', () => { for (const c of [{ a: A + 1 }, { b: B + 1 }, { forma: 'a' as const, a: B + 1 }, { forma: 'b' as const, b: A + 1 }]) bloquea(trabajar(m, izq, D(c)), /se sale de la pieza/); for (const c of [{ a: -1 }, { b: -200 }]) bloquea(trabajar(m, izq, D(c)), /no pueden ser negativas/); for (const v of [null, NaN, Infinity]) bloquea(trabajar(m, izq, D({ a: v as number })), /sin escribir/); });
  it('operaciones que se llevan la pieza', () => {
    bloquea(trabajar(m, izq, D({ forma: 'a', desde: { a: 'inicio', b: 'fin' }, a: B, b: B - 5 })), /«Costado izquierdo»/); bloquea(trabajar(m, izq, D({ a: 10, b: 10, retira: 'lejos' })), /«Costado izquierdo»/);
    bloquea(trabajar(m, izq, D({ desde: { a: 'inicio', b: 'fin' }, a: 400, b: 1200 }), D({ desde: { a: 'fin', b: 'inicio' }, a: 400, b: 1200 })), /«Costado izquierdo»/);
  });
});

describe('las dos cosas en la misma pieza', () => {
  const n = trabajar(m, izq, D(), R({ ancho: 80, alto: 60 })), q = pieza(n, izq), nada = pieza(m, izq);
  it('siete puntos y las dos áreas restadas', () => { expect(errores(n)).toEqual([]); expect(puntos(figura(q)[0])).toEqual(['80,0', '400,0', '400,900', '200,1200', '0,1200', '0,60', '80,60'].sort()); cerca(M.areaTerminada(q), BRUTA - 30_000 - 4_800, TOL_MM2); });
  it('el rectángulo inicial, lo retirado y lo terminado cuadran', () => {
    expect([q.largo, q.ancho], 'el rectángulo es el de antes').toEqual([nada.largo, nada.ancho]); cerca(q.largo * q.ancho, BRUTA, TOL_MM2); const quitado = [...M.rectosDe(q), ...M.diagonalesDe(q)].reduce((s, r) => s + zapatero(M.quitadoEnPieza(q, r) as XY[]), 0); cerca(quitado, 34_800, TOL_MM2, 'retirado'); cerca(M.areaTerminada(q) + quitado, BRUTA, TOL_MM2);
  });
  it('lo retirado no aumenta los retales ni se acomoda otra pieza encima', () => {
    const [g0, g1] = [m, n].map((x) => M.planCorte(enProyecto(p, x)).find((g) => g.hojas.some((h) => h.puestas.some((u) => u.de.pieza.id === q.id)))!); expect(g1.retales, 'los mismos retales').toBe(g0.retales); expect(g1.piezas, 'los mismos m² de piezas').toBe(g0.piezas); expect(g0.quitado).toBeUndefined(); cerca(g1.quitado! * 1e6, 34_800, 50, 'aparte, en m²');
    for (const h of g1.hojas) { const t = [...h.puestas.map((u) => ({ x: u.x, y: u.y, w: u.w, h: u.h })), ...h.retales]; t.forEach((a, i) => t.slice(i + 1).forEach((b) => expect(Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 0.01 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 0.01, 'ningún retal ni pieza sobre el rectángulo de otra').toBe(false))); }
    expect(M.verificarPlan(enProyecto(p, n), M.planCorte(enProyecto(p, n)))).toEqual([]);
  });
  it('si se montan, no se adivina', () => { bloquea(trabajar(m, izq, D(), R({ desde: { a: 'fin', b: 'fin' }, ancho: 150, alto: 200 })), /se monta sobre/); bloquea(trabajar(m, izq, R(), R({ a: 60 })), /se monta sobre/); bloquea(trabajar(m, izq, D(), D({ a: 100, b: 100 })), /se monta sobre/); });
});

describe('al cambiar el mueble', () => {
  it('los puntos guardan su distancia y no se voltean, en todas las orientaciones', () => {
    for (const forma of ['esquina', 'a', 'b'] as const) for (const x of ['inicio', 'fin'] as const) for (const y of ['inicio', 'fin'] as const) for (const [f1, h1] of [[450, 1300], [330, 700]]) {
      const [a, b] = [110, 150], n = { ...trabajar(m, izq, D({ forma, desde: { a: x, b: y }, a, b })), fondo: f1, alto: h1 }, q = pieza(n, izq), f = figura(q), nom = `${forma} ${x} ${y} ${f1}×${h1}`; expect(M.diagonalesDe(q), nom).toHaveLength(1);
      const X = (v: number) => (x === 'inicio' ? v : f1 - v), Y = (v: number) => (y === 'inicio' ? v : h1 - v), fin: XY[] = forma === 'esquina' ? [[X(a), Y(0)], [X(0), Y(b)]] : forma === 'a' ? [[0, Y(a)], [f1, Y(b)]] : [[X(a), 0], [X(b), h1]];
      for (const c of puntos(fin)) expect(puntos(f[0]), `${nom}: punto`).toContain(c); expect(dentro(f, X(forma === 'a' ? f1 / 2 : 3), Y(forma === 'b' ? h1 / 2 : 3)), `${nom}: del lado de la referencia no queda nada`).toBe(false); expect(dentro(f, X(f1 - 3), Y(h1 - 3)), `${nom}: del otro sí`).toBe(true);
    }
  });
  it('si deja de caber, bloquea y no se recorta sola', () => { const n = { ...trabajar(m, izq, D({ a: 350 })), fondo: 300 }; bloquea(n, /se sale de la pieza/); expect(M.componentesDe(n).find((c) => c.id === izq)!.operaciones[0]).toMatchObject({ a: 350, b: 300 }); });
});

describe('uniones y trabajos que no se saben hacer', () => {
  const preguntas = (n: M.Modulo) => M.armar(n).avisos.map((q) => q.texto).concat(M.preguntasTaller(enProyecto(p, n)).map((q) => q.texto)).join(' | ');
  it('detecta la unión con la tapa, con su porcentaje', () => { const t = preguntas(trabajar(m, izq, D())); expect(t).toMatch(/quita el 49 % de la unión con M1-04 «Tapa»/); expect(t, 'la base no se toca').not.toMatch(/unión con M1-03/); expect(preguntas(trabajar(m, izq, D({ desde: { a: 'fin', b: 'inicio' } })))).toMatch(/unión con M1-03 «Base»/); });
  it('si se lleva toda la unión, bloquea', () => bloquea(trabajar(m, izq, D({ forma: 'a', desde: { a: 'inicio', b: 'fin' }, a: 100, b: 200 })), /se lleva toda la unión con M1-04 «Tapa»/));
  it('lejos de toda unión no pregunta de más', () => { const t = preguntas(trabajar(m, izq, R({ a: 100, b: 500 }))); expect(t).not.toMatch(/quita parte de la unión/); expect(t).toMatch(/bordes cortados llevan canto/); });
  it('un arco, otro trabajo o uno desconocido se guardan, se nombran y bloquean', () => { for (const t of ['arco', 'otro', 'bisel_del_futuro']) { const n = trabajar(m, izq, M.noSoportadaNueva(t, 'Radio de 90')); bloquea(n, /todavía no sabe hacer.*Radio de 90.*No se cambió por un recorte rectangular/); expect(pieza(n, izq).recortes ?? [], 'no se dibuja parecido').toEqual([]); const v = M.leerTextoProyecto(JSON.stringify(enProyecto(p, n))); expect(M.componentesDe(v.modulos[0]).find((c) => c.clase === 'costadoIzq')!.operaciones[0].tipo).toBe(t); } });
});
