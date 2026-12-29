// Lo que se corrigió para la visita real de Juan (5.2). Una sección por incidencia.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { acabadosSinMarcar, conConfiguracion, CONDICIONES_EJEMPLO, CONFIGURACION, faltasComerciales, laminasPorPreciar, leerConfiguracion, PARAMETROS, PRECIOS, puntosConfiguracion, TALLER_VACIO, type DelTaller, conBarra, dondeBarra, mm, BIBLIOTECA_102, conModoNevera, FAMILIAS_BASE, letrerosNevera, nichosNevera, primerCruce, traerVersion, armar, calcularDespiece, faltaHumeda, material, planCorte, textoHumeda, type ZonaHumeda, agregarModulo, ajustesAlLeer, anclajesPendientes, duplicarModulo, estadoTaller, moverEnPared, pasarAPared, pasosArmado, pideAnclaje, porDefinir, revisarPlano, clavePrecioEquipo, conSuministro, cotizar, despieceCSV, discontinuidades, equiposDe, equiposProyecto, familiaDesdeModulo, faltasPropuesta, faltasTaller, huellaTaller, idDiseno, leerPrecios, leerTextoProyecto, preciosDeMuestra, proyectoEjemplo, quitarMarcas, sinMuestras, proyectoNuevo, sinReconocer, type Proyecto, type Suministro } from '../../src/motor';
import { errores, avisos, contestar, deCliente, respuestas } from './ayuda';
import { renderToStaticMarkup } from 'react-dom/server';
import { createElement } from 'react';
import { LaminaMueble } from '../../src/planos/Armado';
import { Frontal, PlanoMueble } from '../../src/planos/Planos';
import { describir } from '../../src/exportar/describir';

const abrir = (n: string) => leerTextoProyecto(readFileSync(new URL(`../datos/${n}.json`, import.meta.url), 'utf8'));
/** La cocina mediana como la dejó Juan: sin el especiero, con el hueco de 10 cm. */
const conHueco = () => { const p = leerTextoProyecto(readFileSync(new URL('../../../evaluaciones/2026-12-24-seis-proyectos-v4/CLN-M/proyecto.json', import.meta.url), 'utf8')); return { ...p, modulos: p.modulos.filter((m) => m.codigo !== 'M4') }; };
const volver = (p: Proyecto) => { const t = JSON.stringify(p), q = leerTextoProyecto(t); expect(ajustesAlLeer(t, q)).toEqual([]); return q; };
const reconocer = (p: Proyecto) => { p.revisiones = discontinuidades(p).map((d) => ({ clave: d.clave, cuando: '2026-12-25T00:00:00Z', nota: 'así va' })); return p; };
const cocina = (...ms: [string, object][]) => { const p = proyectoNuevo({ nombre: 'x', ambiente: { ancho: 3000, fondo: 3000, alto: 2400 } }); for (const [k, c] of ms) Object.assign(agregarModulo(p, k), { x: 0, z: 0, ...c }); return p; };

describe('I-08: huecos y cortes del mesón', () => {
  it('CLN-M: el hueco de 10 cm entre el gavetero y la estufa se dice, con los dos muebles y la medida', () => {
    const p = conHueco(), l = discontinuidades(p);
    expect(l.filter((d) => d.tipo === 'hueco').map((d) => d.texto)).toEqual(['Entre M3 «A3 Gavetero 75» y M5 «A5 Cocción» queda un hueco de 100 mm y el mesón se corta ahí.']);
    expect(faltasPropuesta(p).join()).toContain('hueco de 100 mm');
    expect(faltasTaller(p).join()).toContain('hueco de 100 mm');
  });
  it('reconocido deja de estorbar, aguanta guardar y abrir, y caduca si el hueco cambia', () => {
    const p = volver(reconocer(conHueco()));
    expect(sinReconocer(p)).toEqual([]);
    expect(faltasPropuesta(p).join()).not.toContain('hueco');
    p.modulos.find((m) => m.codigo === 'M3')!.ancho -= 20;
    expect(sinReconocer(p).map((d) => d.texto).join()).toContain('hueco de 120 mm');
  });
  it('una línea seguida no molesta; el ejemplo tampoco', () => {
    expect(discontinuidades(cocina(['cajonera', { x: 0 }], ['base', { x: 600 }]))).toEqual([]);
    expect(discontinuidades(proyectoEjemplo())).toEqual([]);
    expect(discontinuidades(abrir('KLA-F'))).toEqual([]);
  });
  it('CLN-F: el escalón de 20 mm del relleno se dice (I-16) y no hay huecos', () => {
    expect(discontinuidades(abrir('CLN-F')).map((d) => [d.tipo, d.texto])).toEqual([['escalon', 'Entre M9 «A5 Base 40» y M10 «R2 Relleno» el borde del mesón hace un escalón de 20 mm.']]);
  });
  it('un equipo sin mesón en medio, un salto de altura y un sobrante contra la pared también se dicen', () => {
    expect(discontinuidades(cocina(['cajonera', { x: 0 }], ['nevera', { x: 600 }], ['base', { x: 1350 }])).map((d) => d.tipo)).toEqual(['corte']);
    expect(discontinuidades(cocina(['cajonera', { x: 0 }], ['base', { x: 600, alto: 860 }])).map((d) => d.tipo)).toEqual(['altura']);
    expect(discontinuidades(cocina(['cajonera', { x: 2300 }])).map((d) => d.texto)).toEqual(['Entre M1 «Cajonera» y la pared queda un hueco de 100 mm, sin relleno.']);
  });
  it('lo que llena la otra pared en una esquina no es un hueco', () => {
    const p = cocina(['cajonera', { x: 578 }], ['base', { x: 0, z: 0, giro: 90, ancho: 800 }]);
    expect(discontinuidades(p).filter((d) => d.tipo === 'hueco')).toEqual([]);
  });
});

const ponen = (p: Proyecto, quien: Suministro) => { p.modulos = p.modulos.map((m) => equiposDe(m).reduce((q, e) => conSuministro(q, e.parte, quien), m)); return p; };
describe('I-17: quién pone cada equipo', () => {
  it('CLN-F: nevera, lavaplatos, grifería, estufa y campana nacen pendientes y así no hay propuesta ni aprobación', () => {
    const p = abrir('CLN-F');
    expect(equiposProyecto(p).map((q) => [q.modulo.codigo, q.quien])).toEqual([['M3', 'pendiente'], ['M6', 'pendiente'], ['M6', 'pendiente'], ['M8', 'pendiente'], ['M14', 'pendiente']]);
    expect(faltasPropuesta(p).join()).toContain('quién pone estos 5 equipos');
    expect(faltasTaller(p).join()).toContain('quién pone estos 5 equipos');
    for (const q of ['cliente', 'no'] as const) { const r = volver(ponen(abrir('CLN-F'), q)); expect(faltasPropuesta(r).join()).not.toContain('quién pone'); expect(cotizar(r).equipos).toEqual([]); expect(cotizar(r).total).toBe(cotizar(p).total); }
  });
  it('lo que pone o fabrica el taller entra a la cotización y sin precio no hay propuesta', () => {
    for (const q of ['taller', 'fabrica'] as const) {
      const p = ponen(abrir('CLN-F'), q), antes = cotizar(abrir('CLN-F')).costo;
      expect(cotizar(p).equipos).toHaveLength(5);
      expect(faltasPropuesta(p).join()).toMatch(/5 precios.*Nevera/);
      for (const r of cotizar(p).equipos) p.precios.accesorios[r.clave] = 1000;
      expect(cotizar(volver(p)).costo).toBe(antes + 5000);
      expect(cotizar(p).sinPrecio).toEqual([]);
    }
    expect(clavePrecioEquipo('Nevera')).toBe('Equipo: Nevera');
  });
  it('la lista de muebles lo dice al lado del equipo', () => {
    const p = ponen(abrir('CLN-F'), 'no');
    for (const m of p.modulos.filter((x) => equiposDe(x).length)) expect(describir(m)).toContain('[no está incluido]');
    expect(describir(abrir('CLN-F').modulos.find((m) => m.codigo === 'M3')!)).toContain('[pendiente de definir]');
  });
  it('si se cambia de equipo se vuelve a preguntar, y la respuesta no se va a la biblioteca', () => {
    const p = ponen(abrir('CLN-F'), 'cliente'), m = p.modulos.find((x) => x.codigo === 'M8')!;
    expect(equiposDe({ ...m, enMeson: { ficha: 'vitro_60', recorte: null } })[0].quien).toBe('pendiente');
    expect(familiaDesdeModulo(m, {}, []).modulo.suministro).toBeUndefined();
  });
});

describe('los precios de ejemplo no llegan a una propuesta', () => {
  it('el proyecto de ejemplo siempre es borrador, aunque se llene todo y se guarde', () => {
    const p = volver(contestar(proyectoEjemplo()));
    p.taller = { nombre: 'T', nit: '', telefono: '3', correo: '', direccion: '', web: '', logo: null };
    expect(p.ejemplo).toBe(true);
    expect(faltasPropuesta(p).join()).toMatch(/proyecto de ejemplo.*precios son de ejemplo/);
    expect(faltasTaller(p).join()).toContain('proyecto de ejemplo');
    expect(faltasPropuesta({ ...p, propuesta: { ...p.propuesta, precio: false } }).join()).toContain('proyecto de ejemplo');
  });
  it('uno hecho con la versión anterior, sin marca, también se reconoce', () => {
    const v = JSON.parse(JSON.stringify(proyectoEjemplo())); delete v.ejemplo; delete v.precios.muestra;
    expect(leerTextoProyecto(JSON.stringify(v))).toMatchObject({ ejemplo: true, precios: { muestra: expect.arrayContaining(['laminas.blanco|18', 'manoObraFija']) } });
    // aunque le cambien el cliente, los precios lo delatan
    v.cliente.nombre = 'Marta'; const p = leerTextoProyecto(JSON.stringify(v));
    expect(p.ejemplo).toBeUndefined(); expect(faltasPropuesta(p).join()).toContain('precios son de ejemplo');
  });
  it('escribir un precio le quita la marca solo a ese; vaciar deja ceros, no inventa', () => {
    const a = preciosDeMuestra(), b = quitarMarcas(a, { ...a, laminas: { ...a.laminas, 'blanco|18': 245000 } });
    expect(b.muestra).not.toContain('laminas.blanco|18'); expect(b.muestra).toContain('laminas.rovere|18');
    expect(sinMuestras(b)).toMatchObject({ laminas: { 'blanco|18': 245000 }, accesorios: {}, manoObraFija: 0, extras: [] });
    expect(proyectoNuevo({ nombre: 'x', precios: a }).precios).toMatchObject({ laminas: {}, accesorios: {}, manoObraModulo: 0 });
  });
  it('los precios de Juan no se confunden con los de muestra', () => {
    for (const n of ['CLN-F', 'KLA-F']) { const p = abrir(n); expect(p.precios.muestra).toBeUndefined(); expect(cotizar(p).deMuestra).toEqual([]); }
    expect(leerPrecios({ cantoCajaMetro: 900 }).muestra).toBeUndefined();
    expect(faltasPropuesta(deCliente(proyectoEjemplo())).join()).not.toContain('ejemplo');
  });
});

const aprobar = (p: Proyecto) => { p.aprobado = { cuando: '2026-12-25T15:30:00.000Z', huella: huellaTaller(p), definido: true, respuestas: respuestas(p) }; return p; };
const cabeza = (p: Proyecto) => despieceCSV(p).replace('\uFEFF', '').split('\r\n').slice(0, 4);
describe('I-23: el CSV dice adentro si se puede cortar', () => {
  const listo = () => contestar(deCliente(proyectoEjemplo()));
  it('sin aprobar, la primera fila es BORRADOR · NO CORTAR', () => {
    for (const p of [abrir('CLN-F'), abrir('KLA-F'), proyectoEjemplo(), listo()]) { expect(cabeza(p)[0]).toBe('BORRADOR · NO CORTAR'); expect(cabeza(p)[2]).toBe(`Identificación del diseño: ${idDiseno(p)}`); }
  });
  it('aprobado, trae la fecha y la identificación; si el diseño cambia vuelve a borrador y cambia de identificación', () => {
    const p = aprobar(listo()), id = idDiseno(p);
    expect(cabeza(p)[0]).toBe('APROBADO PARA EL TALLER');
    expect(cabeza(p)[1]).toMatch(/^Fecha de aprobación: 25 de diciembre de 2026/);
    expect(cabeza(p)[2]).toBe(`Identificación del diseño: ${id}`);
    expect(cabeza(volver(p))).toEqual(cabeza(p));
    p.modulos[3].ancho += 1;
    expect(cabeza(p)[0]).toBe('BORRADOR · NO CORTAR'); expect(cabeza(p)[1]).toMatch(/cambió después de aprobarlo el 25/); expect(cabeza(p)[2]).not.toContain(id);
  });
  it('una aprobación vieja no tapa lo que hoy falta', () => { const p = aprobar(deCliente(proyectoEjemplo())); expect(cabeza(p)[0]).toBe('BORRADOR · NO CORTAR'); });
});

describe('I-13: anclaje contra vuelco', () => {
  const pide = (n: string) => abrir(n).modulos.filter(pideAnclaje).map((m) => m.codigo);
  it('lo piden los altos apoyados en el piso y los paneles sueltos; no los colgados, los rellenos ni los equipos', () => {
    expect(pide('KLA-F')).toEqual(['M1', 'M2', 'M3']);
    expect(pide('CLN-F')).toEqual(['M2', 'M4']);
    const c = cocina(['comoda_3', { x: 0 }]).modulos[0];
    expect([pideAnclaje(c), pideAnclaje({ ...c, alto: 600 })]).toEqual([true, false]);
  });
  it('pendiente impide aprobar, aunque se marque la casilla general', () => {
    const p = contestar(abrir('KLA-F')); for (const m of p.modulos) delete m.anclaje;
    expect(faltasTaller(p)).toEqual([expect.stringMatching(/anclaje contra vuelco de M1.*M2.*M3/)]);
    aprobar(p); expect(estadoTaller(p)).toBe('borrador');
    expect(porDefinir(p.modulos[0]).join()).toContain('Anclaje a la pared contra vuelco: está pendiente');
    expect(pasosArmado(p.modulos[0]).find((q) => q.titulo === 'Fijar a la pared')!.texto).toContain('PENDIENTE');
  });
  it('marcarlo definido sin decir con qué ni quién no basta', () => {
    const p = contestar(abrir('KLA-F')), m = p.modulos[0];
    m.anclaje = { ...m.anclaje!, solucion: ' ' }; expect(anclajesPendientes(p).map((q) => q.porque)).toEqual(['falta con qué se fija']);
    m.anclaje = { ...m.anclaje!, solucion: 'x', responsable: '' }; expect(anclajesPendientes(p).map((q) => q.porque)).toEqual(['falta quién lo definió']);
  });
  it('definido se guarda, entra al armado, deja aprobar, y tocarlo después tumba la aprobación', () => {
    const p = volver(aprobar(contestar(abrir('KLA-F'))));
    expect(faltasTaller(p)).toEqual([]); expect(estadoTaller(p)).toBe('aprobado');
    const paso = pasosArmado(p.modulos[0]).find((q) => q.titulo === 'Fijar a la pared')!;
    expect(paso.texto).toContain('Lo que dijo el instalador'); expect(paso.detalles).toEqual(['Muro o soporte: Concreto', 'Lo definió: Ana, instaladora']);
    expect(p.modulos.flatMap(revisarPlano)).toEqual([]);
    p.modulos[0].anclaje!.solucion = 'otra'; expect(estadoTaller(p)).toBe('cambio');
  });
  it('no sirve para otra pared ni para una copia ni se va a la biblioteca', () => {
    const p = contestar(abrir('KLA-F')), m = p.modulos[0];
    p.modulos[0] = { ...m, ...pasarAPared(m, 'izquierda', p.ambiente) };
    expect(anclajesPendientes(p).map((q) => [q.modulo.codigo, q.porque])).toEqual([['M1', 'cambió de pared después de definirlo']]);
    p.modulos[0] = { ...m, ...moverEnPared(m, p.ambiente, 0) }; expect(anclajesPendientes(p)).toEqual([]);
    expect(duplicarModulo(p, m.id)!.anclaje).toBeUndefined();
    expect(familiaDesdeModulo(m, {}, []).modulo.anclaje).toBeUndefined();
  });
});

const LLENA: ZonaHumeda = { rh: 'caja', base: 'si', recortes: 'si', sellador: 'Poliuretano X', protector: 'aluminio', otro: '', alcance: 'Todo el bajo', observaciones: 'Revisar el desagüe' };
describe('I-14: zona húmeda del bajo de lavaplatos', () => {
  const con = (h: ZonaHumeda) => { const p = contestar(abrir('CLN-F')); p.modulos.find((m) => m.codigo === 'M6')!.humeda = h; return p; };
  const m6 = (p: Proyecto) => p.modulos.find((m) => m.codigo === 'M6')!;
  it('sin definir es un pendiente que se ve y no deja entregar ni aprobar; solo la pide el lavaplatos', () => {
    const p = contestar(abrir('CLN-F')); delete m6(p).humeda;
    for (const l of [faltasPropuesta(p), faltasTaller(p)]) expect(l.join()).toMatch(/zona húmeda de M6.*tablero RH.*sellado de la base.*recortes.*protector/);
    expect(porDefinir(m6(p)).join()).toContain('Zona húmeda');
    expect(p.modulos.filter((m) => faltaHumeda(m).length).map((m) => m.codigo)).toEqual(['M6']);
  });
  it('RH es otro tablero: cambia material, lámina, etiqueta y precio, no las medidas ni los códigos', () => {
    const a = con({ ...LLENA, rh: 'no' }), b = con(LLENA), sinMat = (p: Proyecto) => calcularDespiece(p).porModulo.flatMap((x) => x.filas.map(({ material: _, ...f }) => JSON.stringify(f))).sort();
    expect(sinMat(b)).toEqual(sinMat(a));
    expect([...new Set(armar(m6(b)).piezas.filter((z) => !z.fueraDeCorte).map((z) => `${z.rol} ${z.material}`))].sort()).toEqual(expect.arrayContaining(['base blanco+rh', 'costado blanco+rh', expect.stringMatching(/^puerta [a-z]+$/)]));
    expect(calcularDespiece(b).materiales.map((r) => r.material)).toContain('Blanco Nevado RH');
    expect(planCorte(b).map((g) => g.clave)).toContain('blanco+rh|18');
    expect(cotizar(b).sinPrecio).toContain('Blanco Nevado RH de 18 mm');
    expect(despieceCSV(b)).toMatch(/;Base;1;[^\n]*;Blanco Nevado RH;/);
    expect(material('rovere+rh')).toMatchObject({ nombre: 'Rovere RH', veta: true, foto: true });
    expect(armar(m6(con({ ...LLENA, rh: 'base' }))).piezas.filter((z) => z.material.endsWith('+rh')).map((z) => z.rol)).toEqual(['base']);
    expect(armar(m6(con({ ...LLENA, rh: 'todo' }))).piezas.filter((z) => !z.fueraDeCorte && !z.material.endsWith('+rh'))).toEqual([]);
  });
  it('sellado y protector son herrajes con cantidad, precio y paso de armado', () => {
    const p = volver(con(LLENA)), a = armar(m6(p)), base = a.piezas.find((z) => z.rol === 'base')!;
    const n = (s: string) => a.accesorios.find((x) => x.nombre.startsWith(s));
    expect(n('Sellado de la base: Poliuretano X')).toMatchObject({ unidad: 'm', cantidad: (2 * (base.largo + base.ancho)) / 1000 });
    expect(n('Sellado de recortes')).toMatchObject({ unidad: 'm', cantidad: (2 * (770 + 470)) / 1000 });
    expect(n('Protector de aluminio')).toMatchObject({ cantidad: 1 });
    expect(cotizar(p).sinPrecio.join()).toMatch(/Protector de aluminio.*Sellado de la base|Sellado de la base.*Protector/);
    const paso = pasosArmado(m6(p)).find((q) => q.titulo === 'Zona húmeda')!;
    expect(paso.herrajes).toHaveLength(3); expect(paso.detalles).toEqual(textoHumeda(m6(p))); expect(paso.detalles.join()).toMatch(/toda la caja.*Poliuretano X.*Todo el bajo.*Revisar el desagüe/);
    expect(revisarPlano(m6(p))).toEqual([]);
    expect(faltasTaller(p)).toEqual([]);
  });
  it('decir «sí» sin decir con qué no basta, y cambiarla tumba la aprobación', () => {
    expect(faltaHumeda(m6(con({ ...LLENA, sellador: ' ' })))).toEqual(['con qué se sella']);
    expect(faltaHumeda(m6(con({ ...LLENA, protector: 'otro' })))).toEqual(['cuál es el protector']);
    const p = aprobar(con(LLENA)); expect(estadoTaller(p)).toBe('aprobado'); m6(p).humeda = { ...LLENA, rh: 'base' }; expect(estadoTaller(p)).toBe('cambio');
  });
});

describe('I-24: la torre de nevera', () => {
  const nueva = () => cocina(['torre_nevera', { x: 0 }]);
  /** Como se guardaba antes: la receta de la biblioteca, con base y zócalo debajo. */
  const vieja = () => { const p = nueva(), m = p.modulos[0]; p.modulos[0] = { ...m, zonas: structuredClone(BIBLIOTECA_102.find((q) => q.ref === 'TL05')!.p.modulo.zonas), familia: { ...m.familia!, version: 2 } }; return p; };
  it('de fábrica la nevera va en el piso: sin base, zócalo ni patas, y se dice', () => {
    const m = nueva().modulos[0], a = armar(m);
    expect(errores(m)).toEqual([]); expect(avisos(m).join()).not.toContain('elevada');
    expect(a.piezas.filter((q) => ['base', 'zocalo', 'apoyoZocalo'].includes(q.rol))).toEqual([]); expect(a.patas).toEqual([]);
    expect(a.zonas[0].niveles[0].y0).toBe(0);
    expect(a.piezas.filter((q) => q.rol === 'costado').map((q) => q.caja.y)).toEqual([0, 0]);
    expect(a.notas.join()).toMatch(/Nicho de la nevera: 864 de ancho × 1764 de alto × \d+ de fondo. Empieza en el piso y termina a 1764/);
    // detrás de la nevera no hay trasero
    expect(a.piezas.find((q) => q.rol === 'trasero')!.caja.y).toBe(1764);
    expect(primerCruce(a.piezas)).toBeNull(); expect(revisarPlano(m)).toEqual([]);
    expect(pasosArmado(m)[0].texto).toContain('No lleva base');
  });
  it('la de antes no cambia de piezas, pero ya no calla: dice a cuánto queda', () => {
    const m = vieja().modulos[0], a = armar(m);
    expect(a.piezas.some((q) => q.rol === 'base')).toBe(true);
    expect(avisos(m).join()).toMatch(/La nevera queda elevada: a 118 mm del piso/);
    const f = FAMILIAS_BASE.find((q) => q.id === 'base:torre_nevera')!, n = traerVersion(m, f);
    const fijo = (q: typeof m) => armar(q).piezas.find((x) => x.rol === 'cierre')!.caja.y;
    expect(fijo(n)).toBe(fijo(m)); expect(armar(n).zonas[0].niveles[0].y0).toBe(0);
  });
  it('elevada solo si se escoge, con su porqué, y el entrepaño de encima no se mueve', () => {
    const p = nueva(), m = p.modulos[0], q = { ...m, zonas: conModoNevera(m, 0, 0, 'elevada') };
    q.zonas[0].niveles[0].nevera!.porque = 'hay un tubo en el piso';
    expect(errores(q)).toEqual([]);
    expect(avisos(q).join()).toMatch(/a 118 mm del piso.*Así se escogió: hay un tubo en el piso/);
    expect(armar(q).piezas.find((x) => x.rol === 'cierre')!.caja.y).toBe(1764);
    expect(conModoNevera(q, 0, 0, 'piso')[0].niveles[0].alto).toBe(1764);
  });
  it('sin la ficha no se aprueba; con ella dice si cabe y cuánto sobra', () => {
    const p = contestar(nueva()), m = p.modulos[0];
    expect(faltasTaller(p).join()).toMatch(/datos de la nevera de M1.*medidas de la nevera y el aire/);
    const con = (c: object) => ({ ...m, zonas: [{ ...m.zonas[0], niveles: m.zonas[0].niveles.map((n, k) => (k ? n : { ...n, nevera: { ...n.nevera!, ancho: 750, alto: 1700, fondo: 700, arriba: 50, lados: 30, atras: 50, ...c } })) }] });
    p.modulos[0] = con({}); expect(errores(p.modulos[0])).toEqual([]); expect(faltasTaller(volver(p))).toEqual([]);
    expect(armar(p.modulos[0]).notas.join()).toMatch(/sobran 57 mm a cada lado y 64 arriba. Va a 50 mm de la pared y sale 1[56]0 mm|sobran 57 mm a cada lado y 64 arriba/);
    expect(errores(con({ alto: 1780 })).join()).toContain('no cabe de alto'); expect(errores(con({ ancho: 850 })).join()).toContain('no cabe de ancho');
  });
  it('el plano lo muestra y la nevera entra a la pregunta de quién la pone', () => {
    const m = nueva().modulos[0];
    expect(nichosNevera(m)).toHaveLength(1); expect(letrerosNevera(m)[0].s).toBe('Nicho de nevera · desde el piso · hasta 1764 · falta la ficha');
    // un renglón por texto: el PDF pega los tspan en uno solo
    for (const s of [renderToStaticMarkup(createElement(LaminaMueble, { m })), renderToStaticMarkup(createElement(PlanoMueble, { m, medidas: true, materiales: true }))]) { expect(s).not.toContain('<tspan'); expect(s.match(/data-nicho=""[^>]*>[^<]+</g)?.map((q) => q.replace(/^.*>([^<]+)<$/, '$1'))).toEqual(['Nicho de nevera', 'desde el piso', 'hasta 1764', 'falta la ficha']); }
    for (const s of [renderToStaticMarkup(createElement(LaminaMueble, { m })), renderToStaticMarkup(createElement(PlanoMueble, { m, medidas: true, materiales: true }))]) { expect(s).toContain('Nicho de nevera'); expect(s).toContain('desde el piso'); }
    expect(equiposDe(m).map((q) => [q.nombre, q.quien])).toEqual([['Nevera del nicho', 'pendiente']]);
  });
});

describe('I-20: cada barra con su altura desde el piso', () => {
  const barras = (m: Parameters<typeof armar>[0]) => armar(m).tubos.map((t) => [t.clave, t.nivel, t.piso, t.libre]);
  it('KLA-F: las dos barras se dejan a 1800 exactos; antes daban 1814', () => {
    const p = abrir('KLA-F');
    expect(p.modulos.map((m) => armar(m).tubos.map((t) => t.piso))).toEqual([[1814], [1814], []]);
    p.modulos = p.modulos.map((m, i) => (i === 0 ? conBarra(m, 0, 0, 0, 1800) : i === 1 ? conBarra(m, 0, 1, 0, 1800) : m));
    const q = volver(p);
    expect(q.modulos.map(barras)).toEqual([[['B1', 0, 1800, 1782]], [['B1', 1, 1800, 1164]], []]);
    expect(q.modulos.flatMap(errores)).toEqual([]);
    // la barra no toca el corte ni los herrajes
    expect(calcularDespiece(q).total).toEqual(calcularDespiece(abrir('KLA-F')).total); expect(calcularDespiece(q).accesorios).toEqual(calcularDespiece(abrir('KLA-F')).accesorios);
    expect(huellaTaller(q)).not.toBe(huellaTaller(abrir('KLA-F')));
  });
  it('doble colgado: las dos quedan escritas, con nivel, y las dos acotadas en todas las vistas', () => {
    const p = cocina(['colgador_doble', { x: 0 }]), m0 = p.modulos[0], m = conBarra(conBarra(m0, 0, 0, 0, 1900), 0, 0, 1, 950); p.modulos[0] = m;
    expect(errores(m)).toEqual([]); expect(barras(m)).toEqual([['B1', 0, 1900, 950], ['B2', 0, 950, expect.any(Number)]]);
    expect(armar(m).tubos.map((t) => dondeBarra(m, t))).toEqual(['nivel 1', 'nivel 1']);
    const lamina = renderToStaticMarkup(createElement(LaminaMueble, { m })), plano = renderToStaticMarkup(createElement(PlanoMueble, { m, medidas: true, materiales: true })), pared = renderToStaticMarkup(createElement(Frontal, { proyecto: p, medidas: true, materiales: true, pared: 'fondo', porDentro: true, taller: true }));
    for (const s of [lamina, plano, pared]) for (const [b, v] of [['B1', '1900'], ['B2', '950']]) expect(s).toContain(`data-barra="${b}" data-piso="${v}"`);
    expect(lamina).toContain('data-cota="1900"'); expect(lamina).toContain('data-cota="950"'); expect(lamina).toContain('data-barra-lado="B2"');
    expect(pasosArmado(m).flatMap((q) => q.detalles).filter((s) => s.startsWith('Barra')).join()).toMatch(/B1.*1900 mm del piso.*B2.*950 mm del piso/);
  });
  it('no deja una barra fuera de su nivel, metida en un tablero, encima de otra o al revés', () => {
    const p = abrir('KLA-F'), m = p.modulos[1], con = (v: number) => errores(conBarra(m, 0, 1, 0, v)).join();
    expect(con(500)).toMatch(/por fuera de su nivel, que va de 636 a 1964/); expect(con(1950)).toMatch(/choca con un entrepaño/); expect(con(1934)).toBe('');
    const e = { ...m, zonas: [{ ...m.zonas[0], niveles: m.zonas[0].niveles.map((n, k) => (k ? { ...n, entrepanos: 1, posiciones: [900] } : n)) }] };
    const alto = armar(e).piezas.find((q) => q.rol === 'entrepano')!.caja.y;
    expect(errores(conBarra(e, 0, 1, 0, alto + 5)).join()).toMatch(/choca con un entrepaño/); expect(errores(conBarra(e, 0, 1, 0, alto - 60))).toEqual([]);
    const d = cocina(['colgador_doble', { x: 0 }]).modulos[0], dos = (a: number, b: number) => errores(conBarra(conBarra(d, 0, 0, 0, a), 0, 0, 1, b)).join();
    expect(dos(1500, 1300)).toMatch(/a 200 mm una de otra/); expect(dos(1000, 1500)).toMatch(/al revés/);
  });
  it('si el mueble cambia de alto la barra se queda donde se escribió; quitarla vuelve a la regla', () => {
    const m = conBarra(abrir('KLA-F').modulos[0], 0, 0, 0, 1800);
    expect(armar({ ...m, alto: 2350 }).tubos[0].piso).toBe(1800);
    expect(conBarra(m, 0, 0, 0, null).zonas).toEqual(abrir('KLA-F').modulos[0].zonas);
    expect(describir(m)).toContain(`barra para colgar a ${mm(1800)} mm del piso`);
  });
});

describe('Configuración inicial del taller', () => {
  const nuevo = (): DelTaller => ({ taller: null, precios: structuredClone(PRECIOS), parametros: structuredClone(PARAMETROS), config: structuredClone(CONFIGURACION) });
  const estados = (t: DelTaller) => Object.fromEntries(puntosConfiguracion(t).map((q) => [q.id, q.estado]));
  const lleno = (): DelTaller => ({
    taller: { ...TALLER_VACIO, nombre: 'Taller', telefono: '1' }, parametros: structuredClone(PARAMETROS),
    precios: { ...PRECIOS, laminas: { 'blanco|18': 7 }, accesorios: { Manija: 5 }, cantoCajaMetro: 1, cantoFrenteMetro: 2, manoObraFija: 3, transporte: 0, instalacion: 40, margen: 25, margenDecidido: true, impuesto: { como: 'suma', pct: 10 } },
    config: { ...CONFIGURACION, sinLogo: true, condiciones: 'Mitad y mitad.', acabados: ['blanco'], ajustes: { ...CONFIGURACION.ajustes, laminaLargo: 2800, sierra: 3 }, referencias: { bisagra: 'B1', riel: 'R1', manija: 'M1', union: 'U1' }, confirmado: ['lamina', 'corte'] },
  });
  it('recién instalada nada está listo, y lo que trae la aplicación sale como de ejemplo', () => {
    const e = estados(nuevo());
    expect(Object.values(e)).not.toContain('listo');
    expect([e.lamina, e.corte, e.utilidad]).toEqual(['ejemplo', 'ejemplo', 'ejemplo']);
    expect(estados({ ...nuevo(), precios: preciosDeMuestra() }).precios).toBe('ejemplo');
    expect(estados({ ...nuevo(), config: { ...CONFIGURACION, condiciones: CONDICIONES_EJEMPLO } }).condiciones).toBe('ejemplo');
  });
  it('llena, todo está listo; quitar una cosa la devuelve a pendiente', () => {
    expect(new Set(Object.values(estados(lleno())))).toEqual(new Set(['listo']));
    expect(estados({ ...lleno(), precios: { ...lleno().precios, laminas: {} } }).precios).toBe('pendiente');
    expect(estados({ ...lleno(), precios: { ...lleno().precios, impuesto: { como: 'suma', pct: 0 } } }).utilidad).toBe('pendiente');
    expect(laminasPorPreciar(lleno())).toEqual(['blanco|18']);
  });
  it('vuelve igual después de guardarla, y un archivo raro no la daña', () => {
    expect(leerConfiguracion(JSON.parse(JSON.stringify(lleno().config)))).toEqual(lleno().config);
    for (const v of [null, 3, 'x', [], { ajustes: { laminaLargo: 'x' }, acabados: [3], referencias: 4, confirmado: 'lamina' }]) expect(leerConfiguracion(v).ajustes).toEqual(CONFIGURACION.ajustes);
  });
  it('sin decidir ganancia, impuestos, transporte e instalación la propuesta es borrador y lo explica', () => {
    const p = abrir('KLA-F');
    expect(faltasComerciales(p.precios)).toHaveLength(4);
    expect(faltasPropuesta(p).join()).toMatch(/transporte.*instalación.*30 %.*impuestos/);
    const q = conConfiguracion(p, lleno());
    expect(faltasComerciales(q.precios)).toEqual([]); expect(faltasPropuesta(volver(q))).toEqual([]);
    p.propuesta.condiciones = ''; expect(faltasPropuesta(p).join()).toContain('Las condiciones');
  });
  it('lleva lo del taller al proyecto sin borrar lo que el taller no ha puesto', () => {
    const p = abrir('KLA-F'), q = volver(conConfiguracion(p, lleno()));
    expect(q.precios.laminas).toEqual({ ...p.precios.laminas, 'blanco|18': 7 }); expect(q.precios.accesorios['Bisagra recta']).toBe(6500);
    expect([q.ajustes.laminaLargo, q.ajustes.sierra, q.taller!.nombre, q.referencias]).toEqual([2800, 3, 'Taller', { bisagra: 'B1', riel: 'R1', manija: 'M1', union: 'U1' }]);
    expect(q.propuesta.condiciones).toBe(p.propuesta.condiciones);
    // sin nada configurado, el proyecto no cambia
    expect(conConfiguracion(p, nuevo())).toEqual(p);
  });
  it('transporte, instalación e impuesto entran a la cuenta una sola vez', () => {
    const p = abrir('KLA-F'), antes = cotizar(p);
    p.precios = { ...p.precios, transporte: 100000, instalacion: 50000, impuesto: { como: 'suma', pct: 19 } };
    const c = cotizar(volver(p));
    expect(c.costo).toBeCloseTo(antes.costo + 150000, 2); expect(c.subtotal).toBeCloseTo(c.costo * 1.3, 2);
    expect(c.total).toBeCloseTo(c.subtotal * 1.19, 2);
    p.precios.impuesto = { como: 'incluido', pct: 19 }; expect(cotizar(p).total).toBeCloseTo(c.subtotal, 2);
  });
  it('avisa si el proyecto usa un acabado que el taller no vende', () => {
    const p = abrir('KLA-F');
    expect(acabadosSinMarcar(p, CONFIGURACION)).toEqual([]);
    expect(acabadosSinMarcar(p, { ...CONFIGURACION, acabados: ['blanco'] })).toEqual(['rovere']);
  });
});
