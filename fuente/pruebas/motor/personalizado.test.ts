// El mueble personalizado, de los datos a las piezas y de vuelta.
import { describe, expect, it } from 'vitest';
import { contornos, sobrante, resistencia } from '../../src/geometria/recortes';
import * as M from '../../src/motor';

type Clase = 'division' | 'entrepano' | 'puertas' | 'cajones';
const BASE = { ...M.DATOS_PERSONALIZADO, nombre: 'Prueba', ancho: 1200, alto: 1800, fondo: 450, espesor: 18 };
const proyecto = (d = BASE) => { const p = M.proyectoNuevo({ nombre: 'Personalizado' }); return { p, m: M.agregarPersonalizado(p, d) }; };
/** Agrega y falla si no se puede. */
const con = (m: M.Modulo, clase: Clase, c: Partial<M.Componente> = {}): [M.Modulo, string] => { const r = M.agregarComponente(m, clase); if ('no' in r) throw new Error(r.no); return [M.cambiarComponente(r.m, r.id, c), r.id]; };
const en = (valor: number, desde: 'inicio' | 'fin' | 'parte' = 'inicio') => ({ pos: { desde, valor } });
const uno = (m: M.Modulo, k: string) => M.componentesDe(m).find((c) => c.clase === k)!;
const pieza = (m: M.Modulo, id: string) => { const c = M.componentesDe(m).find((q) => q.id === id)!; return M.armar(m).piezas.find((p) => p.id.endsWith(`-${M.pad2(c.n)}`))!; };
const errores = (m: M.Modulo) => M.armar(m).avisos.filter((a) => a.nivel === 'error');
const recorte = (c: Partial<M.Recorte> = {}): M.Recorte => ({ ...M.recorteNuevo(), ancho: 120, alto: 80, ...c });
const conRecorte = (m: M.Modulo, id: string, ...l: M.Operacion[]) => M.conOperaciones(m, id, () => l);
/** El del encargo: una división y dos entrepaños. */
const pedido = () => {
  let { m } = proyecto(); let d, a, b;
  [m, d] = con(m, 'division', en(573)); [m, a] = con(m, 'entrepano', { ...en(500), lados: { de: uno(m, 'costadoIzq').id, a: d } }); [m, b] = con(m, 'entrepano', { ...en(900), lados: { de: d, a: uno(m, 'costadoDer').id } });
  return { m, d, a, b };
};

describe('geometría de los recortes', () => {
  const area = (l: { w: number; h: number }[]) => l.reduce((s, r) => s + r.w * r.h, 0);
  it('lo que queda más lo que se quita es la pieza entera', () => {
    const l = [{ x: 0, y: 0, w: 120, h: 80 }, { x: 200, y: 100, w: 50, h: 40 }];
    expect(area(sobrante(500, 300, l))).toBeCloseTo(500 * 300 - 120 * 80 - 50 * 40);
    expect(contornos(500, 300, l)).toHaveLength(2); // la esquina va en el borde; la ventana, aparte
  });
  it('sabe cuándo la pieza se parte y cuánto mide la tira más angosta', () => {
    expect(resistencia(500, 300, [{ x: 200, y: 0, w: 50, h: 300 }]).pedazos).toBe(2);
    expect(resistencia(500, 300, [{ x: 200, y: 0, w: 50, h: 290 }])).toMatchObject({ pedazos: 1, tira: 10 });
  });
});

describe('mueble desde cero', () => {
  it('el del encargo sale con sus piezas exactas y sin errores', () => {
    const { m, d, a, b } = pedido();
    expect(errores(m)).toEqual([]);
    const t = (rol: string) => M.armar(m).piezas.filter((p) => p.rol === rol).map((p) => [p.largo, p.ancho, p.espesor]);
    expect(t('costado')).toEqual([[1800, 450, 18], [1800, 450, 18]]);
    expect(t('base')).toEqual([[1164, 450, 18]]);
    expect(pieza(m, d).largo).toBe(1800 - 80 - 36);
    expect(pieza(m, a).largo).toBe(573); expect(pieza(m, b).largo).toBe(1164 - 573 - 18);
    expect(M.revisarPlano(m)).toEqual([]);
  });
  it('al ensanchar, lo que depende cambia y lo escrito se respeta', () => {
    const { m, d, a, b } = pedido(), n = { ...m, ancho: 1350 };
    expect(pieza(n, a).largo).toBe(573); expect(pieza(n, b).largo).toBe(1314 - 573 - 18); expect(M.armar(n).piezas.find((p) => p.rol === 'base')!.largo).toBe(1314);
    expect(M.desdeInicio(n, M.componentesDe(n).find((c) => c.id === d)!)).toBe(573);
    expect(M.armar(n).piezas.map((p) => p.id)).toEqual(M.armar(m).piezas.map((p) => p.id));
    // en porcentaje se corre con el mueble; desde la derecha guarda su distancia
    const p = M.cambiarComponente(m, d, en(50, 'parte')), q = M.cambiarComponente(m, d, en(300, 'fin'));
    expect(pieza({ ...p, ancho: 1350 }, a).largo).toBe((1314 - 18) / 2); expect(pieza({ ...q, ancho: 1350 }, b).largo).toBe(300);
  });
  it('decir la posición de otra manera no mueve el tablero', () => {
    const { m, d } = pedido(), c = M.componentesDe(m).find((q) => q.id === d)!;
    for (const k of ['fin', 'inicio'] as const) expect(pieza(M.cambiarComponente(m, d, { pos: M.dichaDesde(m, c, k) }), d).caja).toEqual(pieza(m, d).caja);
  });
  it('los códigos no cambian ni se vuelven a usar', () => {
    const { m, a, b } = pedido(), n = M.quitarComponente(m, a, false), codigo = pieza(m, b).id, [q, nuevo] = con(n, 'entrepano');
    expect(pieza(q, b).id).toBe(codigo);
    expect(pieza(q, nuevo).id).not.toBe(pieza(m, a).id);
    const ids = M.armar(q).piezas.map((p) => p.id.slice(p.id.lastIndexOf('-')));
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('al quitar una división se puede estirar lo que llegaba a ella, o quitarlo', () => {
    const { m, d, a, b } = pedido(), n = M.quitarComponente(m, d, true);
    expect(errores(n)).toEqual([]); expect(pieza(n, a).largo).toBe(1164); expect(pieza(n, b).largo).toBe(1164);
    expect(M.componentesDe(M.quitarComponente(m, d, false)).some((c) => c.id === a || c.id === b)).toBe(false);
  });
  it('copia con otro código, otro sitio y el mismo recorte', () => {
    const { m, a } = pedido(), r = M.copiarComponente(conRecorte(m, a, recorte()), a);
    if ('no' in r) throw new Error(r.no);
    expect(errores(r.m)).toEqual([]); expect(pieza(r.m, r.id).recortes).toHaveLength(1); expect(pieza(r.m, r.id).id).not.toBe(pieza(r.m, a).id);
  });
  it('puertas y cajones usan las reglas de siempre', () => {
    let { m } = pedido(); const { d } = pedido(); void d;
    [m] = con(m, 'puertas'); expect(errores(m)).toEqual([]);
    expect(M.armar(m).accesorios.some((x) => /^Bisagra/.test(x.nombre))).toBe(true);
    let q = proyecto().m; [q] = con(q, 'division', en(573)); [q] = con(q, 'cajones'); [q] = con(q, 'puertas');
    expect(errores(q)).toEqual([]); expect(M.armar(q).piezas.filter((p) => p.rol === 'frenteCajon')).toHaveLength(3); expect(M.revisarPlano(q)).toEqual([]);
    const f = M.armar(q).piezas.filter((p) => p.rol === 'puerta' || p.rol === 'frenteCajon'), x = f.map((p) => [p.caja.x, p.caja.x + p.caja.dx]);
    expect(Math.min(...x.map((v) => v[0]))).toBeCloseTo(q.holguras.borde); expect(Math.max(...x.map((v) => v[1]))).toBeCloseTo(1200 - q.holguras.borde);
  });
});

describe('lo que no se puede, con el nombre del componente y sin tocar la medida', () => {
  const caso = (m: M.Modulo, id: string | undefined, dice: RegExp) => { const antes = JSON.stringify(m), e = errores(m); expect(e.map((x) => x.texto).join('\n')).toMatch(dice); if (id) expect(e.some((x) => x.componente === id && dice.test(x.texto))).toBe(true); expect(JSON.stringify(m)).toBe(antes); };
  it('posiciones, choques y espacios', () => {
    const { m, d, a, b } = pedido();
    caso(M.cambiarComponente(m, d, en(1300)), d, /se sale del mueble/); caso(M.cambiarComponente(m, d, en(-5)), d, /se sale del mueble/);
    caso(M.cambiarComponente(m, d, en(null as never)), d, /no tiene posición/);
    caso(M.cambiarComponente(m, d, en(40)), d, /quedan 40 mm de ancho/);
    caso(M.cambiarComponente(m, a, en(20)), a, /quedan 20 mm de alto/);
    caso(M.cambiarComponente(m, a, { lados: { de: uno(m, 'costadoIzq').id, a: uno(m, 'costadoDer').id } }), undefined, /en el mismo sitio/);
    const [q, otro] = con(m, 'entrepano', { ...en(905), lados: M.componentesDe(m).find((c) => c.id === b)!.lados }); caso(q, otro, /en el mismo sitio/);
    caso({ ...m, ancho: 600 }, d, /./);
  });
  it('relaciones rotas', () => {
    const { m, d, a } = pedido();
    caso(M.cambiarComponente(m, a, { lados: { de: 'no-existe', a: d } }), a, /no tiene en qué apoyarse/);
    caso(M.cambiarComponente(m, a, { lados: { de: d, a: uno(m, 'costadoIzq').id } }), a, /no cabe/);
    // una división que solo llega a media altura no sostiene lo de arriba
    let [q, medio] = con(proyecto().m, 'entrepano', { ...en(600), fijo: true }), corta: string; [q, corta] = con(q, 'division', { ...en(500), altos: { de: uno(q, 'piso').id, a: medio } });
    expect(errores(q)).toEqual([]);
    [q, medio] = con(q, 'entrepano', { ...en(1000), lados: { de: uno(q, 'costadoIzq').id, a: corta } }); caso(q, medio, /ahí .* no está/);
  });
  it('material, espesor, código repetido y trasero sin caja', () => {
    const { m, a, b } = pedido(), nb = M.componentesDe(m).find((c) => c.id === b)!.n;
    caso(M.cambiarComponente(m, a, { material: 'no-existe' }), a, /no tiene material/); expect(pieza(M.cambiarComponente(m, a, { material: 'no-existe' }), a)).toBeUndefined();
    caso(M.cambiarComponente(m, a, { espesor: 0 }), a, /espesor válido/);
    caso(M.cambiarComponente(m, a, { n: nb }), b, /mismo código/);
    caso(M.quitarComponente(m, uno(m, 'techo').id, true), uno(m, 'trasero').id, /va metido entre cuatro/);
    caso({ ...m, reglas: { ...m.reglas, ranura: 18 } }, undefined, /atraviesa/);
  });
});

describe('recorte rectangular', () => {
  it('se mide desde cualquier esquina y llega igual a la pieza, al despiece y al plan', () => {
    const { p, m: m0 } = proyecto(); let m = m0, id: string; [m, id] = con(m, 'entrepano', en(600));
    for (const a of ['inicio', 'fin'] as const) for (const b of ['inicio', 'fin'] as const) {
      const n = conRecorte(m, id, recorte({ desde: { a, b }, a: 200, b: 30 })), z = pieza(n, id), r = M.rectosDe(z)[0];
      expect(errores(n)).toEqual([]);
      expect(r.caja.x).toBeCloseTo(a === 'inicio' ? z.caja.x + 200 : z.caja.x + z.caja.dx - 320); expect(r.caja.z).toBeCloseTo(b === 'inicio' ? z.caja.z + 30 : z.caja.z + z.caja.dz - 110);
      expect(M.solidosPieza(z).reduce((s, c) => s + c.dx * c.dy * c.dz, 0)).toBeCloseTo((z.largo * z.ancho - 9600) * 18);
      const q = { ...p, modulos: [n] };
      expect(M.calcularDespiece(q).total.find((f) => f.recortes)!.recortes![0]).toContain('120'); expect(M.despieceCSV(q)).toContain('Recorte rectangular de 120'); expect(M.verificarPlan(q, M.planCorte(q))).toEqual([]);
      expect(M.mecanizados(n).some((x) => x.texto.includes('Recorte rectangular de 120'))).toBe(true); expect(M.pasosArmado(n)[0].titulo).toBe(M.PASO_RECORTES);
      const t = M.piezasDeModulo(n, q.ajustes).find((x) => x.pieza === M.armar(n).piezas.find((y) => y.id === z.id) || x.pieza.id === z.id)!, h = M.recortesEnCorte(t, false)[0], g = M.recortesEnCorte(t, true)[0];
      expect([h.w, h.h]).toEqual([120, 80]); expect([g.w, g.h]).toEqual([80, 120]);
    }
  });
  it('sirve en todas las piezas compatibles', () => {
    for (const k of ['costadoIzq', 'costadoDer', 'piso', 'techo', 'trasero'] as const) { const { m } = proyecto(), n = conRecorte(m, uno(m, k).id, recorte({ a: 300, b: 200 })); expect([k, errores(n)]).toEqual([k, []]); expect(M.armar(n).piezas.filter((p) => p.recortes)).toHaveLength(1); }
    const { m } = proyecto(), z = conRecorte(m, uno(m, 'zocalo').id, recorte({ a: 300, b: 0, alto: 40 })); expect(errores(z)).toEqual([]);
  });
  it('dos piezas iguales, una con recorte, no se juntan en la lista', () => {
    const { p, m } = proyecto(); let n = m, a: string; [n, a] = con(n, 'entrepano', en(500)); [n] = con(n, 'entrepano', en(1000));
    const f = M.calcularDespiece({ ...p, modulos: [conRecorte(n, a, recorte())] }).total.filter((x) => x.nombre === 'Entrepaño');
    expect(f.map((x) => x.cantidad)).toEqual([1, 1]);
  });
  it('los que no se pueden hacer se explican y la pieza queda marcada', () => {
    let { m } = proyecto(), id: string; [m, id] = con(m, 'entrepano', en(600));
    const L = pieza(m, id).largo, A = pieza(m, id).ancho;
    for (const [r, dice] of [[{ ancho: 0 }, /mayores que cero/], [{ alto: -20 }, /mayores que cero/], [{ a: -10 }, /negativas/], [{ a: L - 50 }, /se sale de la pieza/], [{ ancho: L, alto: A }, /pieza entera/], [{ a: 300, alto: A }, /partida en 2/], [{ a: 300, b: 10 }, /tira de 10 mm/], [{ ancho: null }, /sin escribir/]] as const) {
      const n = conRecorte(m, id, recorte(r));
      expect(errores(n).map((e) => e.texto).join()).toMatch(dice); expect(errores(n)[0].componente).toBe(id); expect(pieza(n, id).recortes).toBeUndefined(); expect(pieza(n, id).sinHacer).toBeTruthy();
    }
    expect(errores(conRecorte(m, id, recorte({ a: 200, b: 100 }), recorte({ a: 250, b: 120 }))).map((e) => e.texto).join()).toMatch(/se monta sobre otro/);
  });
  it('un arco no se cambia por un rectángulo: se guarda, se dice y bloquea', () => {
    const { p, m } = proyecto(); let n = m, id: string; [n, id] = con(n, 'entrepano', en(600));
    n = conRecorte(n, id, { id: 'arco1', tipo: 'arco', datos: { radio: 90, texto: 'punta redonda' } });
    const q = { ...p, modulos: [n] }, v = M.leerTextoProyecto(JSON.stringify(q)), o = M.componentesDe(v.modulos[0]).find((c) => c.id === id)!.operaciones;
    expect(o).toEqual([{ id: 'arco1', tipo: 'arco', datos: { radio: 90, texto: 'punta redonda' } }]);
    expect(pieza(n, id).recortes).toBeUndefined(); expect(M.planBloqueado(v).join()).toMatch(/Entrepaño 07.*Arco o curva/); expect(M.faltasTaller(v).join()).toMatch(/Arco o curva/); expect(M.despieceCSV(v)).toMatch(/NO CORTAR/);
    expect(M.mecanizados(n).some((x) => /NO CORTAR/.test(x.texto))).toBe(true);
  });
});

describe('guardar y leer', () => {
  it('ida y vuelta idéntica, con sus relaciones y recortes', () => {
    const { p } = proyecto(), { m, a } = pedido(), q = { ...p, modulos: [conRecorte(m, a, recorte({ desde: { a: 'fin', b: 'inicio' }, a: 50 }))] }, v = M.leerTextoProyecto(JSON.stringify(q));
    expect(v.version).toBe(5); expect(v.modulos[0].aMedida).toEqual(q.modulos[0].aMedida); expect(M.armar(v.modulos[0]).piezas).toEqual(M.armar(q.modulos[0]).piezas); expect(M.idDiseno(v)).toBe(M.idDiseno(q));
  });
  it('pasa de la 4 a la 5 sin tocar nada, y rechaza lo que no cuadra', () => {
    expect(M.migrar({ version: 4, modulos: [], x: 1 })).toEqual({ version: 5, modulos: [], x: 1 });
    const q = JSON.parse(JSON.stringify(proyecto().p));
    expect(() => M.leerProyecto({ ...q, version: 4 })).toThrow(/versión 4/); expect(() => M.leerProyecto({ ...q, version: 6 })).toThrow(/más nueva/);
    const sin = structuredClone(q); delete sin.modulos[0].aMedida; expect(() => M.leerProyecto(sin)).toThrow(/no trae sus tableros/);
    const raro = structuredClone(q); raro.modulos[0].aMedida.componentes[0].clase = 'columna'; const v = M.leerProyecto(raro); expect(M.componentesDe(v.modulos[0])[0].clase).toBe('columna'); expect(errores(v.modulos[0]).map((e) => e.texto).join()).toMatch(/no conoce/);
  });
  it('la familia propia, el duplicado y los acabados llevan sus tableros', () => {
    const { p } = proyecto(), { m, a } = pedido(), n = M.cambiarComponente(m, a, { material: 'nogal' }), f = M.leerFamilia(JSON.parse(JSON.stringify(M.familiaDesdeModulo(n, { nombre: 'Mío' }, []))));
    expect(f!.modulo.aMedida).toEqual(n.aMedida);
    // sin mirar los identificadores: en una copia son otros (desde la 5.4.0)
    const sinIds = (v: M.Modulo) => { const l = M.componentesDe(v), de = (id?: string) => l.find((c) => c.id === id)?.n ?? id; return l.map(({ id: _, ...c }) => ({ ...c, lados: c.lados && [de(c.lados.de), de(c.lados.a)], altos: c.altos && [de(c.altos.de), de(c.altos.a)] })); };
    const q = { ...p, modulos: [n] }; const d = M.duplicarModulo(q, n.id)!; expect(sinIds(d)).toEqual(sinIds(n)); expect(M.componentesDe(d).filter((c) => M.componentesDe(n).some((o) => o.id === c.id))).toEqual([]); expect(M.armar(d).piezas.map((z) => z.largo)).toEqual(M.armar(n).piezas.map((z) => z.largo));
  });
  it('un cambio de relación o de recorte tumba la aprobación', () => {
    const { p } = proyecto(), { m, a } = pedido(), h = (n: M.Modulo) => M.idDiseno({ ...p, modulos: [n] });
    expect(h(conRecorte(m, a, recorte()))).not.toBe(h(m)); expect(h(conRecorte(m, a, recorte({ a: 10 })))).not.toBe(h(conRecorte(m, a, recorte())));
  });
});

describe('al azar', () => {
  // cada semilla arma un mueble distinto; si alguna falla, el mensaje trae su número
  const azar = (s: number) => () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  it('300 muebles: o tienen un error que se explica, o todo cuadra', () => {
    const fallas: string[] = []; let buenos = 0, frenados = 0;
    for (let s = 1; s <= 300; s++) {
      const r = azar(s), n = (a: number, b: number) => Math.round(a + r() * (b - a)), de = <T,>(l: readonly T[]) => l[Math.floor(r() * l.length)];
      const { p, m: m0 } = proyecto({ ...BASE, ancho: n(400, 2400), alto: n(400, 2400), fondo: n(250, 700), espesor: de([15, 18, 25]), trasero: de(['ranurado', 'sobrepuesto', 'embutido', 'ninguno']), apoyo: de(['costados', 'patas', 'colgado']), conZocalo: r() < 0.7, zocalo: n(50, 150) });
      let m = m0;
      for (let k = n(1, 6); k--;) { const c = M.agregarComponente(m, de(['entrepano', 'entrepano', 'division', 'puertas', 'cajones'] as const)); if ('no' in c) continue; m = c.m; const q = M.componentesDe(m).find((x) => x.id === c.id)!; if (q.pos && r() < 0.5) m = M.cambiarComponente(m, c.id, { pos: { desde: de(['inicio', 'fin']), valor: n(0, M.rangoPosicion(m, q)) } }); if (r() < 0.4) m = M.cambiarComponente(m, c.id, { fijo: true }); }
      const conCara = M.componentesDe(m).filter(M.admiteOperaciones), c = de(conCara); if (r() < 0.6) m = conRecorte(m, c.id, recorte({ desde: { a: de(['inicio', 'fin']), b: de(['inicio', 'fin']) }, a: de([0, n(0, 300)]), b: de([0, n(0, 200)]), ancho: n(20, 300), alto: n(20, 200) }));
      m = { ...m, ancho: m.ancho + n(-50, 200) };
      const mal = (t: string) => fallas.push(`semilla ${s}: ${t}`), a = M.armar(m), e = errores(m), q = { ...p, modulos: [m] };
      const nums = a.piezas.map((z) => z.id.slice(z.id.lastIndexOf('-') + 1)); if (!e.some((x) => /mismo código/.test(x.texto)) && new Set(nums).size !== nums.length) mal('códigos repetidos');
      if (JSON.stringify(M.armar(M.leerTextoProyecto(JSON.stringify(q)).modulos[0]).piezas) !== JSON.stringify(a.piezas)) mal('no vuelve igual del archivo');
      if (e.length) { frenados++; if (e.some((x) => !x.texto.trim())) mal('error sin explicación'); if (!M.planBloqueado(q).length || !M.faltasTaller(q).length) mal('con errores y no bloquea'); continue; }
      buenos++;
      if (a.piezas.some((z) => !(z.largo > 0 && z.ancho > 0 && z.espesor > 0))) mal('medida imposible');
      for (const z of a.piezas) if (z.caja.x < -0.1 || z.caja.x + z.caja.dx > m.ancho + 0.1 || z.caja.y < -0.1 || z.caja.y + z.caja.dy > m.alto + 0.1) mal(`${z.id} se sale`);
      const pl = M.verificarPlan(q, M.planCorte(q)); if (pl.length) mal(pl.join()); const rp = M.revisarPlano(m); if (rp.length) mal(rp.join());
      const d = M.calcularDespiece(q).total.reduce((x, f) => x + f.cantidad, 0); if (d !== a.piezas.filter((z) => !z.fueraDeCorte).length) mal('la lista no trae todas las piezas');
    }
    expect(fallas).toEqual([]); expect(buenos).toBeGreaterThan(100); expect(frenados).toBeGreaterThan(20);
  });
});
