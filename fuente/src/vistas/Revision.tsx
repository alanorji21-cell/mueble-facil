// Lo que hay que mirar o definir antes de entregar. Aquí no se calcula nada:
// se pregunta lo que la aplicación no puede saber.
import { useState } from 'react';
import { faltaHumeda, HUMEDA_VACIA, PARTES_RH, pideHumeda, PROTECTORES, SELLADOS, type ZonaHumeda, ANCLAJE_VACIO, anclajesPendientes, MUROS, paredDe, pideAnclaje, porQueAnclaje, conSuministro, discontinuidades, equiposProyecto, revisionDe, SUMINISTROS, type Anclaje, type Discontinuidad, type EquipoDe, type Modulo, type Suministro } from '../motor';
import { fechaHora } from '../planos/formato';
import { cambiar, cambiarModulo, useProyecto } from '../estado/tienda';
import { CampoTexto, Lista, Opciones } from './controles';

export function Revision() {
  const p = useProyecto();
  if (!p.modulos.length) return null;
  return <section className="revision" aria-label="Antes de entregar"><Huecos /><TodosLosEquipos /><Humedas /><Anclajes /></section>;
}

function TodosLosEquipos() {
  const l = equiposProyecto(useProyecto());
  return l.length ? <div className="parte" data-parte="equipos"><Equipos equipos={l} /></div> : null;
}

/** Quién pone cada equipo. Se usa igual en «Cotización», en «Entregar» y en el panel del mueble. */
export function Equipos({ equipos: l }: { equipos: EquipoDe[] }) {
  const faltan = l.filter((q) => q.quien === 'pendiente').length;
  return (
    <>
      <h3>Equipos: quién los pone {faltan > 0 ? <small className="rojo">{faltan} por definir</small> : <small>definidos</small>}</h3>
      <p className="nota">Que un equipo salga en el dibujo no quiere decir que esté incluido. Lo que usted diga aquí sale en la propuesta; lo que pone el taller necesita precio.</p>
      {l.map((q) => <Lista key={q.modulo.id + q.parte} etiqueta={`${q.modulo.codigo} · ${q.nombre}`} valor={q.quien} opciones={SUMINISTROS} alCambiar={(quien: Suministro) => cambiarModulo(q.modulo.id, (m) => ({ suministro: conSuministro(m, q.parte, quien).suministro }))} />)}
    </>
  );
}

function Humedas() {
  const l = useProyecto().modulos.filter(pideHumeda);
  if (!l.length) return null;
  const faltan = l.filter((m) => faltaHumeda(m).length).length;
  return (
    <div className="parte" data-parte="humeda">
      <h3>Zona húmeda {faltan > 0 ? <small className="rojo">por definir</small> : <small>definida</small>}</h3>
      <p className="nota">El RH se cuenta como otro tablero, con su lámina y su precio. El sellado y el protector entran a los herrajes, a la cotización y al armado.</p>
      {l.map((m) => <div className="ficha" key={m.id} role="group" aria-label={`Zona húmeda de ${m.codigo}`}><h4>{m.codigo} · {m.nombre}</h4><HumedaDe m={m} /></div>)}
    </div>
  );
}

export function HumedaDe({ m }: { m: Modulo }) {
  const h = m.humeda ?? HUMEDA_VACIA, falta = faltaHumeda(m), poner = (c: Partial<ZonaHumeda>) => cambiarModulo(m.id, (q) => ({ humeda: { ...(q.humeda ?? HUMEDA_VACIA), ...c } }));
  return (
    <>
      <Lista etiqueta="Tablero RH" valor={h.rh} opciones={PARTES_RH} alCambiar={(rh: ZonaHumeda['rh']) => poner({ rh })} />
      <Opciones etiqueta="Sellar la base" valor={h.base} opciones={SELLADOS} alCambiar={(base) => poner({ base })} />
      <Opciones etiqueta="Sellar los recortes" valor={h.recortes} opciones={SELLADOS} alCambiar={(recortes) => poner({ recortes })} />
      {(h.base === 'si' || h.recortes === 'si') && <CampoTexto etiqueta="Con qué se sella" valor={h.sellador} max={80} alCambiar={(sellador) => poner({ sellador })} />}
      <Lista etiqueta="Protector de la base" valor={h.protector} opciones={PROTECTORES} alCambiar={(protector: ZonaHumeda['protector']) => poner({ protector })} />
      {h.protector === 'otro' && <CampoTexto etiqueta="Cuál protector" valor={h.otro} max={80} alCambiar={(otro) => poner({ otro })} />}
      <CampoTexto etiqueta="Alcance para el taller" valor={h.alcance} max={300} varias alCambiar={(alcance) => poner({ alcance })} />
      <CampoTexto etiqueta="Observaciones de la zona húmeda" valor={h.observaciones} max={300} alCambiar={(observaciones) => poner({ observaciones })} />
      {falta.length > 0 && <p className="por-definir">Por definir: {falta.join(', ')}.</p>}
    </>
  );
}

function Anclajes() {
  const p = useProyecto(), l = p.modulos.filter(pideAnclaje);
  if (!l.length) return null;
  const faltan = anclajesPendientes(p).length;
  return (
    <div className="parte" data-parte="anclajes">
      <h3>Anclaje contra vuelco {faltan > 0 ? <small className="rojo">{faltan} por definir</small> : <small>definidos</small>}</h3>
      <p className="nota">Estos muebles se pueden venir encima de alguien si no van fijos. La aplicación no recomienda con qué: depende del muro y del herraje, y lo define quien responde por la instalación. Sin esto no se aprueba para el taller. Si el anclaje cuesta, póngalo en «Cotización», en «Otros costos».</p>
      {l.map((m) => <AnclajeDe key={m.id} m={m} />)}
    </div>
  );
}

export function AnclajeDe({ m }: { m: Modulo }) {
  const p = useProyecto(), a = m.anclaje ?? ANCLAJE_VACIO, mal = anclajesPendientes(p).find((q) => q.modulo.id === m.id);
  const poner = (c: Partial<Anclaje>) => cambiarModulo(m.id, (q) => ({ anclaje: { ...(q.anclaje ?? ANCLAJE_VACIO), ...c, pared: paredDe(q, p.ambiente).id } }));
  const otros = p.modulos.filter((q) => pideAnclaje(q) && q.id !== m.id);
  return (
    <div className="ficha" role="group" aria-label={`Anclaje de ${m.codigo}`}>
      <h4>{m.codigo} · {m.nombre} <small>{porQueAnclaje(m)}</small></h4>
      <Opciones etiqueta="El anclaje está" valor={a.definido ? 'si' : 'no'} opciones={[['no', 'Pendiente'], ['si', 'Definido']] as const} alCambiar={(v) => poner({ definido: v === 'si' })} />
      {a.definido && <>
        <div className="dos">
          <Lista etiqueta="Muro o soporte" valor={a.muro} opciones={MUROS.map((s) => [s, s] as const)} alCambiar={(muro: string) => poner({ muro })} />
          <CampoTexto etiqueta="Quién lo definió" valor={a.responsable} max={80} pista="Nombre y cargo" alCambiar={(responsable) => poner({ responsable })} />
        </div>
        <CampoTexto etiqueta="Con qué se fija, según el responsable" valor={a.solucion} max={300} varias alCambiar={(solucion) => poner({ solucion })} />
        <CampoTexto etiqueta="Observaciones del anclaje" valor={a.observaciones} max={300} pista="Tubos, cables, guardaescobas…" alCambiar={(observaciones) => poner({ observaciones })} />
        {a.muro === 'Sin identificar' && <p className="aviso">Sin saber de qué es el muro no se puede confirmar que aguante. La carpeta del taller lo va a decir.</p>}
      </>}
      {mal ? <p className="por-definir">Por definir: {mal.porque}.</p> : otros.length > 0 && <button onClick={() => cambiar((q) => ({ ...q, modulos: q.modulos.map((o) => (o.id !== m.id && pideAnclaje(o) ? { ...o, anclaje: { ...a, pared: paredDe(o, q.ambiente).id } } : o)) }))}>El mismo para {otros.length === 1 ? 'el otro' : `los otros ${otros.length}`}</button>}
    </div>
  );
}

function Huecos() {
  const p = useProyecto(), l = discontinuidades(p);
  if (!l.length) return null;
  const faltan = l.filter((d) => !revisionDe(p, d)).length;
  return (
    <div className="parte" data-parte="huecos">
      <h3>Huecos y cortes del mesón {faltan > 0 ? <small className="rojo">{faltan} por revisar</small> : <small>revisados</small>}</h3>
      <p className="nota">La aplicación no sabe si falta un mueble o si va así. Mírelo y dígalo usted; si la medida cambia, se lo vuelve a preguntar.</p>
      {l.map((d) => <Hueco key={d.clave} d={d} />)}
    </div>
  );
}

function Hueco({ d }: { d: Discontinuidad }) {
  const p = useProyecto(), r = revisionDe(p, d), [nota, setNota] = useState('');
  const sin = () => cambiar((q) => ({ ...q, revisiones: (q.revisiones ?? []).filter((x) => x.clave !== d.clave) }));
  return (
    <div className={`aviso ${r ? 'bien' : 'error'}`} data-hueco={d.tipo}>
      <p>{d.texto}</p>
      {r ? <p><b>Va así.</b> {r.nota && `${r.nota}. `}Revisado el {fechaHora(r.cuando)}. <button onClick={sin}>Volver a revisarlo</button></p> : <>
        <CampoTexto etiqueta="Por qué va así, si quiere anotarlo" valor={nota} max={200} pista="Ej.: ahí va el especiero que compra el cliente" alCambiar={setNota} />
        <button onClick={() => cambiar((q) => ({ ...q, revisiones: [...(q.revisiones ?? []).filter((x) => x.clave !== d.clave), { clave: d.clave, cuando: new Date().toISOString(), nota: nota.trim().replace(/\.$/, '') }] }))}>Ya lo revisé: va así</button>
      </>}
    </div>
  );
}
