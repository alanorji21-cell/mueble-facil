// Los ajustes de un mueble personalizado: sus tableros uno por uno, con medidas
// exactas. Lo que se escribe entra como está; si no cuadra, el mueble lo dice.
import { useState, type ReactNode } from 'react';
import {
  admiteOperaciones, agregarComponente, agregarParte, armar, bordePieza, cambiarComponente, codigoPieza, compartimentos, componentesDe, conOperaciones, copiarComponente, DATOS_PERSONALIZADO, dependientes, dichaDesde, ESPESORES, ESPESORES_DELGADOS, esRecorte, existeMaterial, haciaPieza, holgurasDeMarca, material, MATERIALES, mm,
  cuantosTrabajos, diagonalNueva, esDiagonal, LIMITES, lugarEsquina, NO_SOPORTADAS, parteDe, noSoportadaNueva, NOMBRE_CLASE, nombreComponente, pad2, posiblesApoyos, quitarComponente, rangoPosicion, recorteNuevo, resolver, UNICAS, type Agregado, type Componente, type Diagonal, type Extremo, type DatosPersonalizado, type Modulo, type Operacion, type Recorte, type Trasero,
} from '../motor';
import { useAcabados } from '../estado/acabados';
import { decir, escogerComponente, pedirQuitar, useEstado } from '../estado/tienda';
import { medida } from '../planos/formato';
import { componenteDe, espacioEn } from '../planos/Propio';
import { PiezaRecortada } from '../planos/Recorte';
import { CampoMarca, CamposHolguras, CamposReglas } from './CamposTaller';
import { CampoLibre, CampoMedida, CampoTexto, Dialogo, Icono, Lista, Marca, Opciones, Pasos } from './controles';
import { Talla } from './EditorEquipo';
import { Bloque, Muestras } from './EditorModulo';

const enMm = (v: number[], actual: number) => [...new Set([...v, actual])].sort((a, b) => a - b).map((e) => [e, `${mm(e)} mm`] as const);
const TRASEROS = [['ranurado', 'Delgado, en ranura'], ['sobrepuesto', 'Clavado por detrás'], ['embutido', 'Grueso, entre costados'], ['ninguno', 'Sin trasero']] as const;
const APOYOS = [['costados', 'Los costados'], ['patas', 'Patas'], ['colgado', 'La pared']] as const;

/** La ventana para empezar uno. */
export function NuevoPersonalizado({ inicial, alCrear, alCerrar }: { inicial?: Partial<DatosPersonalizado>; alCrear(d: DatosPersonalizado): void; alCerrar(): void }) {
  const [d, setD] = useState<DatosPersonalizado>({ ...DATOS_PERSONALIZADO, ...inicial }), p = (c: Partial<DatosPersonalizado>) => setD((q) => ({ ...q, ...c })), L = LIMITES;
  const cerrada = d.costados && d.piso && d.techo;
  const falta = !cerrada && (d.trasero === 'ranurado' || d.trasero === 'embutido') ? 'Ese trasero va metido entre los costados, la base y la tapa. Póngalos todos o escoja «Clavado por detrás».' : !d.costados && (d.piso || d.techo) ? 'La base y la tapa necesitan los costados.' : !d.costados && !d.piso && !d.techo ? 'Escoja al menos los costados.' : '';
  return (
    <Dialogo titulo="Crear mueble personalizado" alCerrar={alCerrar}>
      <CampoTexto etiqueta="Nombre o referencia" pista="Mueble de entrada, REF-01…" valor={d.nombre} max={60} foco alCambiar={(nombre) => p({ nombre })} />
      <div className="tres">
        <CampoMedida etiqueta="Ancho" valor={d.ancho} min={L.ancho[0]} max={L.ancho[1]} alCambiar={(ancho) => p({ ancho })} />
        <CampoMedida etiqueta="Alto" valor={d.alto} min={L.alto[0]} max={L.alto[1]} alCambiar={(alto) => p({ alto })} />
        <CampoMedida etiqueta="Fondo" valor={d.fondo} min={L.fondo[0]} max={L.fondo[1]} alCambiar={(fondo) => p({ fondo })} />
      </div>
      <Lista etiqueta="Espesor del tablero" valor={d.espesor} opciones={enMm(ESPESORES, d.espesor)} alCambiar={(espesor) => p({ espesor })} />
      <Muestras etiqueta="Material" valor={d.material} alCambiar={(m) => p({ material: m })} />
      <div className="campo" role="group" aria-label="Lleva"><span className="etiqueta">Lleva</span><div className="acciones">
        <Marca etiqueta="Costados" valor={d.costados} alCambiar={(costados) => p({ costados })} /><Marca etiqueta="Base" valor={d.piso} alCambiar={(piso) => p({ piso })} /><Marca etiqueta="Tapa" valor={d.techo} alCambiar={(techo) => p({ techo })} />
      </div></div>
      <div className="dos">
        <Lista<Trasero> etiqueta="Trasero" valor={d.trasero} opciones={TRASEROS} alCambiar={(trasero) => p({ trasero })} />
        {(d.trasero === 'ranurado' || d.trasero === 'sobrepuesto') && <Lista etiqueta="Espesor del trasero" valor={d.espesorTrasero} opciones={enMm(ESPESORES_DELGADOS, d.espesorTrasero)} alCambiar={(espesorTrasero) => p({ espesorTrasero })} />}
      </div>
      <Opciones etiqueta="Se apoya en" valor={d.apoyo} opciones={APOYOS} alCambiar={(apoyo) => p({ apoyo })} />
      {d.apoyo !== 'colgado' && <div className="dos"><Marca etiqueta="Lleva zócalo" valor={d.conZocalo} alCambiar={(conZocalo) => p({ conZocalo })} />{(d.conZocalo || d.apoyo === 'patas') && <CampoMedida etiqueta={d.conZocalo ? 'Alto del zócalo' : 'Alto de las patas'} valor={d.zocalo} min={20} max={L.zocalo[1]} alCambiar={(zocalo) => p({ zocalo })} />}</div>}
      {falta && <p className="aviso error" role="alert">{falta}</p>}
      <p className="nota">Después le pone entrepaños, divisiones, puertas y cajones.</p>
      <div className="botones fin"><button onClick={alCerrar}>Cancelar</button><button className="principal" disabled={!!falta} onClick={() => alCrear(d)}>Crear</button></div>
    </Dialogo>
  );
}

export function EditorPropio({ m, poner, talla, pieColores }: { m: Modulo; poner(c: Partial<Modulo>): void; talla(c: Partial<Modulo>): void; pieColores?: ReactNode }) {
  const unidad = useEstado((e) => e.unidad), elegido = useEstado((e) => e.componente), punto = useEstado((e) => e.espacio), quitando = useEstado((e) => e.quitando);
  const [porque, setPorque] = useState('');
  const cs = componentesDe(m), r = resolver(m), a = armar(m), sel = cs.find((c) => c.id === elegido), aqui = espacioEn(compartimentos(r), punto), dice = (v: number) => `${medida(v, unidad)}`;
  const probar = (q: Agregado) => { if ('no' in q) { setPorque(q.no); return; } setPorque(''); poner(q.m); escogerComponente(q.id); };
  const de = (id: string) => a.avisos.filter((q) => q.componente === id);
  const tamano = (c: Componente) => {
    const t = r.tableros.get(c.id), l = a.piezas.filter((p) => componenteDe(m, p) === c);
    if (c.clase === 'puertas') return `${l.filter((p) => p.rol === 'puerta').length} · ${l[0] ? `${mm(l[0].caja.dx)} × ${mm(l[0].caja.dy)}` : 'sin medida'}`;
    if (c.clase === 'cajones') return `${l.filter((p) => p.rol === 'frenteCajon').length}`;
    return t && l[0] ? `${mm(l[0].largo)} × ${mm(l[0].ancho)} × ${mm(l[0].espesor)}` : 'sin medida';
  };
  const faltan = UNICAS.filter((k) => !cs.some((c) => c.clase === k)), marca = m.marca ?? 'ninguna', objetivo = cs.find((c) => c.id === quitando), llegan = objetivo ? dependientes(m, objetivo.id) : [];
  const quitar = (id: string, estirar: boolean) => { poner(quitarComponente(m, id, estirar)); pedirQuitar(null); escogerComponente(null); };
  return (
    <>
      <Talla m={m} talla={talla} nota="El alto incluye el zócalo. El fondo no incluye las puertas. Al cambiarlas, cada tablero sigue llegando a donde usted dijo." />
      <Bloque titulo={`Componentes (${cs.length})`} abierto>
        {porque && <p className="aviso error" role="alert">{porque}</p>}
        <p className="nota">{aqui ? `Lo nuevo va en el espacio escogido, de ${dice(aqui.x1 - aqui.x0)} × ${dice(aqui.y1 - aqui.y0)}.` : 'Toque un espacio en «Mueble» para escoger dónde va lo nuevo. Si no, va en el más grande.'}</p>
        <div className="acciones">
          <button onClick={() => probar(agregarComponente(m, 'entrepano', aqui))}>Agregar entrepaño</button><button onClick={() => probar(agregarComponente(m, 'division', aqui))}>Agregar división</button>
          <button onClick={() => probar(agregarComponente(m, 'puertas', aqui))}>Agregar puertas</button><button onClick={() => probar(agregarComponente(m, 'cajones', aqui))}>Agregar cajones</button>
          {faltan.map((k) => <button key={k} onClick={() => probar(agregarParte(m, k))}>Poner {NOMBRE_CLASE[k].toLowerCase()}</button>)}
        </div>
        <ul className="muebles" aria-label="Componentes del mueble">
          {cs.map((c) => { const av = de(c.id), mal = av.some((q) => q.nivel === 'error'); return (
            <li key={c.id}><button data-fila={c.id} aria-pressed={c.id === elegido} onClick={() => escogerComponente(c.id)}>
              <strong>{m.codigo ? `${m.codigo}-` : ''}{pad2(c.n)} {nombreComponente(c)}</strong><small>{tamano(c)}{c.operaciones.length ? ` · ${cuantosTrabajos(c.operaciones.map((o) => ({ tipo: esDiagonal(o) || o.tipo !== 'diagonal' ? o.tipo : 'nota' })))}` : ''}</small>
              {av.length > 0 && <em className={mal ? 'error' : ''}>{mal ? 'Corregir' : 'Revisar'}</em>}
            </button></li>); })}
        </ul>
      </Bloque>
      {sel && <Propiedades key={sel.id} m={m} c={sel} poner={poner} probar={probar} />}

      <Bloque titulo="Material y color">
        <Muestras etiqueta="Mueble por fuera y por dentro" valor={m.materialCaja} alCambiar={(materialCaja) => poner({ materialCaja })} />
        <Muestras etiqueta="Puertas, frentes y zócalo" valor={m.materialFrente} alCambiar={(materialFrente) => poner({ materialFrente })} />
        {material(m.materialFrente).veta && <Opciones etiqueta="Veta de los frentes" valor={m.vetaFrente} opciones={[['vertical', 'De arriba a abajo'], ['horizontal', 'De lado a lado']] as const} alCambiar={(vetaFrente) => poner({ vetaFrente })} />}
        <Opciones etiqueta="Se abre con" valor={m.apertura} opciones={[['manija', 'Manija'], ['push', 'Empujando (push)']] as const} alCambiar={(apertura) => poner({ apertura })} />
        {pieColores}
      </Bloque>
      <Bloque titulo="Cómo se arma">
        <div className="dos">
          <Lista etiqueta="Tablero del mueble" valor={m.espesor} opciones={enMm(ESPESORES, m.espesor)} alCambiar={(espesor) => poner({ espesor, ...(m.trasero === 'embutido' && m.espesorTrasero === m.espesor ? { espesorTrasero: espesor } : {}) })} />
          <Lista etiqueta="Puertas y frentes" valor={m.espesorFrente} opciones={enMm(ESPESORES, m.espesorFrente)} alCambiar={(espesorFrente) => talla({ espesorFrente })} />
        </div>
        <Opciones etiqueta="Se apoya en" valor={m.apoyo} opciones={APOYOS} alCambiar={(apoyo) => poner({ apoyo, ...(apoyo === 'colgado' ? (m.y > 0 ? {} : { y: 300 }) : { y: 0 }) })} />
        {m.apoyo !== 'colgado' && <div className="dos">
          <CampoMedida etiqueta="Alto del zócalo" valor={m.zocalo} min={LIMITES.zocalo[0]} max={LIMITES.zocalo[1]} alCambiar={(zocalo) => poner({ zocalo })} />
          <CampoMedida etiqueta="Zócalo metido" valor={m.retiroZocalo} min={0} max={150} alCambiar={(retiroZocalo) => poner({ retiroZocalo })} />
        </div>}
        {m.trasero !== 'ninguno' && <div className="dos">
          <Lista<Trasero> etiqueta="Trasero" valor={m.trasero} opciones={TRASEROS.filter(([k]) => k !== 'ninguno')} alCambiar={(trasero) => poner({ trasero, espesorTrasero: trasero === 'embutido' ? m.espesor : m.espesorTrasero > 9 ? 6 : m.espesorTrasero })} />
          <Lista etiqueta="Espesor del trasero" valor={m.espesorTrasero} opciones={enMm(m.trasero === 'embutido' ? ESPESORES : ESPESORES_DELGADOS, m.espesorTrasero)} alCambiar={(espesorTrasero) => poner({ espesorTrasero })} />
        </div>}
        <Lista etiqueta="Fondo de los cajones" valor={m.fondoCajon} opciones={[['delgado', 'Delgado, en ranura'], ['grueso', 'Del mismo tablero']] as const} alCambiar={(fondoCajon) => poner({ fondoCajon })} />
      </Bloque>
      <Bloque titulo="Holguras"><CampoMarca marca={marca} alCambiar={(q) => poner({ marca: q, holguras: { ...m.holguras, ...holgurasDeMarca(q) } })} /><CamposHolguras h={m.holguras} alCambiar={(c) => poner({ holguras: { ...m.holguras, ...c } })} /></Bloque>
      <Bloque titulo="Reglas de taller"><CamposReglas r={m.reglas} espesor={m.espesor} alCambiar={(c) => poner({ reglas: { ...m.reglas, ...c } })} /></Bloque>

      {objetivo && (
        <Dialogo titulo={`Eliminar «${nombreComponente(objetivo)}»`} alCerrar={() => pedirQuitar(null)}>
          <p>{llegan.length === 1 ? 'Hay un componente que llega' : `Hay ${llegan.length} componentes que llegan`} a este tablero: {llegan.map((c) => `«${nombreComponente(c)}»`).join(', ')}.</p>
          <div className="botones fin"><button onClick={() => pedirQuitar(null)}>Cancelar</button><button className="peligro" onClick={() => quitar(objetivo.id, false)}>Eliminarlos también</button><button className="principal" onClick={() => quitar(objetivo.id, true)}>Que lleguen al tablero siguiente</button></div>
        </Dialogo>
      )}
    </>
  );
}

function Propiedades({ m, c, poner, probar }: { m: Modulo; c: Componente; poner(q: Partial<Modulo>): void; probar(q: Agregado): void }) {
  const mios = useAcabados(), delProyecto = useEstado((e) => e.proyecto?.acabados), unidad = useEstado((e) => e.unidad);
  const cambia = (q: Partial<Componente>) => poner(cambiarComponente(m, c.id, q)), ops = (f: (l: Operacion[]) => Operacion[]) => poner(conOperaciones(m, c.id, f)), a = armar(m), pieza = a.piezas.find((p) => componenteDe(m, p) === c);
  const vertical = c.clase === 'division', suelto = vertical || c.clase === 'entrepano', frente = c.clase === 'puertas' || c.clase === 'cajones', rango = rangoPosicion(m, c), hayPiso = componentesDe(m).some((q) => q.clase === 'piso');
  const desde = vertical ? [['inicio', 'La izquierda'], ['fin', 'La derecha'], ['parte', 'En porcentaje']] as const : [['inicio', hayPiso ? 'La base' : 'El suelo'], ['fin', 'Arriba'], ['parte', 'En porcentaje']] as const;
  const apoyo = (eje: 'lados' | 'altos', cual: 'de' | 'a', etiqueta: string) => {
    const v = c[eje], l: (readonly [string, string])[] = [...(eje === 'altos' && cual === 'de' && vertical && (!hayPiso || v?.de === 'suelo') ? [['suelo', 'El suelo'] as const] : []), ...posiblesApoyos(m, c, eje).map((q) => [q.id, `${pad2(q.n)} ${nombreComponente(q)}`] as const)], roto = !v || !l.some(([k]) => k === v[cual]);
    return <Lista etiqueta={etiqueta} valor={roto ? '' : v[cual]} opciones={roto ? [['', 'Falta escoger'], ...l] : l} alCambiar={(id: string) => { if (id) cambia({ [eje]: { de: v?.de ?? '', a: v?.a ?? '', [cual]: id } }); }} />;
  };
  const materiales = [...MATERIALES, ...mios, ...(delProyecto ?? []).filter((q) => !mios.some((o) => o.clave === q.clave))].map((q) => [q.clave, q.nombre] as const), propio = c.clase === 'zocalo' ? m.materialFrente : m.materialCaja;
  const quitar = () => { if (dependientes(m, c.id).length) pedirQuitar(c.id); else { poner(quitarComponente(m, c.id, false)); escogerComponente(null); decir(`Se eliminó «${nombreComponente(c)}». Con «Deshacer» lo recupera.`); } };
  return (
    <section className="propiedades" aria-label={`Propiedades de ${nombreComponente(c)}`}>
      <h3>{m.codigo ? `${m.codigo}-` : ''}{pad2(c.n)} {nombreComponente(c)}</h3>
      {a.avisos.filter((q) => q.componente === c.id).map((q) => <p key={q.texto} className={`aviso ${q.nivel}`}>{q.texto}</p>)}
      <div className="acciones">
        {suelto && <button onClick={() => probar(copiarComponente(m, c.id))}><Icono de="duplicar" />Copiar</button>}
        <button className="peligro" onClick={quitar}><Icono de="borrar" />Eliminar componente</button>
      </div>
      <CampoTexto etiqueta="Nombre del componente" pista={NOMBRE_CLASE[c.clase]} valor={c.nombre} max={40} alCambiar={(nombre) => cambia({ nombre })} />
      {suelto && c.pos && <>
        <Opciones etiqueta={vertical ? 'Se mide desde, por dentro' : 'Se mide desde'} valor={c.pos.desde} opciones={desde} alCambiar={(d) => cambia({ pos: dichaDesde(m, c, d) })} />
        {c.pos.desde === 'parte' ? <CampoLibre etiqueta="Posición" unidad="%" valor={c.pos.valor} alCambiar={(valor) => cambia({ pos: { ...c.pos!, valor } })} ayuda="0 es un extremo y 100 el otro. Se mantiene al cambiar el tamaño del mueble." />
          : <CampoLibre etiqueta={vertical ? `Espacio que deja a la ${c.pos.desde === 'inicio' ? 'izquierda' : 'derecha'}` : c.pos.desde === 'inicio' ? `De ${hayPiso ? 'la base' : 'el suelo'} a su cara de abajo` : 'De su cara de arriba hasta arriba, por dentro'} valor={c.pos.valor} alCambiar={(valor) => cambia({ pos: { ...c.pos!, valor } })} ayuda={`Va de 0 a ${medida(Math.max(0, rango), unidad)}.`} />}
      </>}
      {(c.clase === 'entrepano' || frente) && <>{apoyo('lados', 'de', 'Desde el tablero')}{apoyo('lados', 'a', 'Hasta el tablero')}</>}
      {(vertical || frente) && <>{apoyo('altos', 'de', 'Abajo se apoya en')}{apoyo('altos', 'a', 'Arriba llega a')}</>}
      {c.clase === 'entrepano' && <Opciones etiqueta="Cómo va" valor={c.fijo ? 'fijo' : 'movil'} opciones={[['movil', 'Móvil, sobre soportes'], ['fijo', 'Fijo']] as const} alCambiar={(v) => cambia({ fijo: v === 'fijo' })} />}
      {suelto && <CampoLibre etiqueta="Metido desde el frente" valor={c.retiro ?? (c.clase === 'entrepano' && !c.fijo ? m.holguras.entrepanoRetiro : 0)} alCambiar={(retiro) => cambia({ retiro })} />}
      {c.clase === 'puertas' && <><Opciones etiqueta="¿Cuántas puertas?" valor={c.hojas} opciones={[[1, 'Una'], [2, 'Dos']] as const} alCambiar={(hojas) => cambia({ hojas })} />{c.hojas === 1 && <Opciones etiqueta="Bisagras al lado" valor={c.bisagra} opciones={[['izq', 'Izquierdo'], ['der', 'Derecho']] as const} alCambiar={(bisagra) => cambia({ bisagra })} />}</>}
      {c.clase === 'cajones' && <><Pasos etiqueta="¿Cuántos cajones?" valor={c.cuantos} min={1} max={8} alCambiar={(cuantos) => cambia({ cuantos })} />{c.cuantos > 1 && <Opciones etiqueta="Tamaño" valor={c.reparto} opciones={[['iguales', 'Iguales'], ['primeroBajo', 'El de arriba más bajo']] as const} alCambiar={(reparto) => cambia({ reparto })} />}</>}
      {!frente && <>
        {c.clase === 'trasero' ? <p className="nota">Su espesor está en «Cómo se arma».</p> : <Lista etiqueta="Espesor" valor={c.espesor ?? 0} opciones={[[0, `El del mueble (${mm(m.espesor)})`], ...enMm(ESPESORES, c.espesor ?? m.espesor)]} alCambiar={(v: number) => cambia({ espesor: v || null })} />}
        <Lista etiqueta="Material" valor={c.material ?? ''} opciones={[['', `El del mueble (${material(propio).nombre})`], ...(c.material !== null && !existeMaterial(c.material) ? [[c.material, 'Falta: ya no existe'] as const] : []), ...materiales]} alCambiar={(v: string) => cambia({ material: v || null })} />
      </>}

      {admiteOperaciones(c) && <div className="recortes">
        <h3>Recortes y diagonales</h3>
        {c.operaciones.map((o) => (esDiagonal(o) ? <DatosDiagonal key={o.id} c={c} o={o} k={c.operaciones.filter(esDiagonal).indexOf(o)} dice={pieza?.recortes?.find((r) => r.id === o.id)?.texto} alCambiar={(q) => ops((l) => l.map((x) => (x.id === o.id ? { ...o, ...q } : x)))} alQuitar={() => ops((l) => l.filter((x) => x.id !== o.id))} /> : esRecorte(o) ? <DatosRecorte key={o.id} c={c} o={o} k={c.operaciones.filter(esRecorte).indexOf(o)} alCambiar={(q) => ops((l) => l.map((x) => (x.id === o.id ? { ...o, ...q } : x)))} alQuitar={() => ops((l) => l.filter((x) => x.id !== o.id))} /> : (
          <fieldset key={o.id} data-operacion={o.tipo}><legend>{(NO_SOPORTADAS as Record<string, string>)[o.tipo] ?? (o.tipo === 'diagonal' ? 'Diagonal sin medidas' : o.tipo)}</legend>
            <p className="aviso error">{o.tipo === 'diagonal' ? 'Esta diagonal quedó anotada en una versión anterior, sin medidas. Agréguela con «Agregar corte en diagonal» y quite esta nota. Mientras tanto bloquea el plan de corte y la aprobación.' : 'La aplicación todavía no sabe hacer esto. Queda anotado y bloquea el plan de corte y la aprobación. No se cambia por un recorte rectangular.'}</p>
            <CampoTexto etiqueta="Qué se necesita" valor={typeof o.datos.texto === 'string' ? o.datos.texto : ''} max={200} varias alCambiar={(texto) => ops((l) => l.map((x) => (x.id === o.id ? { ...o, datos: { ...o.datos, texto } } : x)))} />
            <button className="peligro" onClick={() => ops((l) => l.filter((x) => x.id !== o.id))}>Quitar</button>
          </fieldset>
        )))}
        {pieza?.recortes && <div className="dibujo-recorte"><PiezaRecortada p={pieza} codigo={m.codigo ? codigoPieza(m, pieza) : pad2(c.n)} proporcion={1.3} /></div>}
        <div className="acciones"><button onClick={() => ops((l) => [...l, recorteNuevo()])}>Agregar recorte rectangular</button><button onClick={() => ops((l) => [...l, diagonalNueva()])}>Agregar corte en diagonal</button>
          <select aria-label="Agregar otro trabajo" value="" onChange={(e) => { if (e.target.value) ops((l) => [...l, noSoportadaNueva(e.target.value, '')]); }}><option value="">Otro trabajo…</option>{Object.entries(NO_SOPORTADAS).map(([k, s]) => <option key={k} value={k}>{s}</option>)}</select></div>
      </div>}
    </section>
  );
}

const mayuscula = (s: string) => s.replace(/^./, (x) => x.toUpperCase()), ESQUINAS = [['inicio', 'inicio'], ['fin', 'inicio'], ['inicio', 'fin'], ['fin', 'fin']] as const;
function DatosRecorte({ c, o, k, alCambiar, alQuitar }: { c: Componente; o: Recorte; k: number; alCambiar(q: Partial<Recorte>): void; alQuitar(): void }) {
  const n = (cual: 'a' | 'b', e: 'inicio' | 'fin') => bordePieza(c.clase, cual, e), esquina = (a: 'inicio' | 'fin', b: 'inicio' | 'fin') => [`${a}|${b}`, mayuscula(lugarEsquina(c.clase, a, b))] as const;
  return (
    <fieldset data-operacion="rectangulo"><legend>Recorte {k + 1}, rectangular</legend>
      <Lista etiqueta="Se mide desde la esquina" valor={`${o.desde.a}|${o.desde.b}`} opciones={[esquina('inicio', 'inicio'), esquina('fin', 'inicio'), esquina('inicio', 'fin'), esquina('fin', 'fin')]} alCambiar={(v: string) => { const [a, b] = v.split('|') as ('inicio' | 'fin')[]; alCambiar({ desde: { a, b } }); }} />
      <div className="dos"><CampoLibre etiqueta={`Desde el borde ${n('a', o.desde.a)}`} valor={o.a} alCambiar={(a) => alCambiar({ a })} /><CampoLibre etiqueta={`Desde el borde ${n('b', o.desde.b)}`} valor={o.b} alCambiar={(b) => alCambiar({ b })} /></div>
      <div className="dos"><CampoLibre etiqueta={`Mide ${haciaPieza(c.clase, 'a')}`} valor={o.ancho} alCambiar={(ancho) => alCambiar({ ancho })} /><CampoLibre etiqueta={`Mide ${haciaPieza(c.clase, 'b')}`} valor={o.alto} alCambiar={(alto) => alCambiar({ alto })} /></div>
      <button className="peligro" onClick={alQuitar}>Quitar recorte</button>
    </fieldset>
  );
}

/** Dos puntos sobre los bordes y qué se retira. Las etiquetas nombran los mismos bordes que el plano. */
function DatosDiagonal({ c, o, k, dice, alCambiar, alQuitar }: { c: Componente; o: Diagonal; k: number; dice?: string; alCambiar(q: Partial<Diagonal>): void; alQuitar(): void }) {
  const n = (cual: 'a' | 'b', e: Extremo) => bordePieza(c.clase, cual, e), otro = o.forma === 'a' ? 'b' as const : 'a' as const, hacia = (q: 'a' | 'b') => `Del borde ${n(q, 'inicio')} al ${n(q, 'fin')}`;
  return (
    <fieldset data-operacion="diagonal"><legend>Diagonal {k + 1}</legend>
      <Lista etiqueta="Cómo va la diagonal" valor={o.forma} opciones={[['esquina', 'En una esquina'], ['a', hacia('a')], ['b', hacia('b')]] as const} alCambiar={(forma: Diagonal['forma']) => alCambiar({ forma })} />
      {o.forma === 'esquina' ? <>
        <Lista etiqueta="Se mide desde la esquina" valor={`${o.desde.a}|${o.desde.b}`} opciones={ESQUINAS.map(([a, b]) => [`${a}|${b}`, mayuscula(lugarEsquina(c.clase, a, b))] as const)} alCambiar={(v: string) => { const [a, b] = v.split('|') as Extremo[]; alCambiar({ desde: { a, b } }); }} />
        <CampoLibre etiqueta={`Punto 1: por el borde ${n('b', o.desde.b)}, a cuánto del borde ${n('a', o.desde.a)}`} valor={o.a} alCambiar={(a) => alCambiar({ a })} />
        <CampoLibre etiqueta={`Punto 2: por el borde ${n('a', o.desde.a)}, a cuánto del borde ${n('b', o.desde.b)}`} valor={o.b} alCambiar={(b) => alCambiar({ b })} />
        <Opciones etiqueta="Se retira" valor={o.retira} opciones={[['cerca', 'La esquina'], ['lejos', 'Todo lo demás']] as const} alCambiar={(retira) => alCambiar({ retira })} />
      </> : <>
        <Opciones etiqueta="Se mide desde el borde" valor={o.desde[otro]} opciones={(['inicio', 'fin'] as const).map((e) => [e, mayuscula(n(otro, e))] as const)} alCambiar={(e) => alCambiar({ desde: { ...o.desde, [otro]: e }, retira: o.retira === 'cerca' ? 'lejos' : 'cerca' })} />
        <CampoLibre etiqueta={`Punto 1: por el borde ${n(o.forma, 'inicio')}, a cuánto del borde ${n(otro, o.desde[otro])}`} valor={o.a} alCambiar={(a) => alCambiar({ a })} />
        <CampoLibre etiqueta={`Punto 2: por el borde ${n(o.forma, 'fin')}, a cuánto del borde ${n(otro, o.desde[otro])}`} valor={o.b} alCambiar={(b) => alCambiar({ b })} />
        <Opciones etiqueta="Se retira" valor={o.desde[otro] === 'inicio' ? o.retira : o.retira === 'cerca' ? 'lejos' : 'cerca'} opciones={[['cerca', mayuscula(parteDe(c.clase, otro, 'inicio').replace('la parte ', ''))], ['lejos', mayuscula(parteDe(c.clase, otro, 'fin').replace('la parte ', ''))]] as const} alCambiar={(v) => alCambiar({ retira: o.desde[otro] === 'inicio' ? v : v === 'cerca' ? 'lejos' : 'cerca' })} />
      </>}
      {dice && <p className="nota" data-dice-diagonal="">{dice} mm.</p>}
      <p className="nota">Si el tablero cambia de tamaño, los dos puntos guardan estas distancias.</p>
      <button className="peligro" onClick={alQuitar}>Quitar diagonal</button>
    </fieldset>
  );
}
