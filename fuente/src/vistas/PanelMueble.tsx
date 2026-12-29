import { useState } from 'react';
import {
  AMBIENTES, anchoPared, equiposDe, pideAnclaje, pideHumeda, armar, paredDe, paredes, pasarAPared, enPared, familiaDesdeModulo, familiaUsada, girar, moverEnPared, NOMBRE_TIPO, pegarAPared, traerVersion, recordarFamilia, type AmbienteFamilia, type Aviso, type Modulo,
} from '../motor';
import { buscarFamilia, guardarFamilia, nombresFamilias, usePropias } from '../estado/biblioteca';
import { alEstiloDelTaller } from '../estado/parametros';
import { cambiar, cambiarModulo, decir, escogerComponente, useProyecto } from '../estado/tienda';
import { CampoMedida, CampoTexto, Dialogo, Icono, Lista } from './controles';
import { duplicar, eliminar } from './Diseno';
import { AnclajeDe, Equipos, HumedaDe } from './Revision';
import { Bloque, EditorModulo } from './EditorModulo';

export function PanelMueble({ m, avisos }: { m: Modulo; avisos: Aviso[] }) {
  const p = useProyecto();
  usePropias();
  const [guardar, setGuardar] = useState(false);
  const poner = (c: Partial<Modulo>) => cambiarModulo(m.id, c);
  const notas = armar(m).notas;
  const ultima = m.familia && buscarFamilia(m.familia.id), nueva = ultima && ultima.version > m.familia!.version ? ultima : null;
  const traer = (o: Modulo): Modulo => {
    const { ancho: _a, alto: _h, fondo: _f, y: _y, ...estilo } = alEstiloDelTaller(nueva!);
    return { ...traerVersion(o, nueva!), ...estilo, materialCaja: o.materialCaja, materialFrente: o.materialFrente, vetaFrente: o.vetaFrente };
  };
  /** Un cambio de tamaño no despega el mueble de su pared. */
  const talla = (c: Partial<Modulo>) => cambiarModulo(m.id, (q) => {
    const antes = pegarAPared(q, p.ambiente), n = { ...q, ...c };
    const pegado = Math.abs(antes.x - q.x) < 1 && Math.abs(antes.z - q.z) < 1;
    const u = enPared(q, p.ambiente);
    Object.assign(n, moverEnPared(n, p.ambiente, u));
    return { ...c, x: n.x, z: n.z, ...(pegado ? pegarAPared(n, p.ambiente) : {}) };
  });
  const enTodos = p.modulos.length > 1 && <button onClick={() => { cambiar((q) => ({ ...q, modulos: q.modulos.map((o) => ({ ...o, materialCaja: m.materialCaja, materialFrente: m.materialFrente, vetaFrente: m.vetaFrente })) })); decir('Todos los muebles quedaron con estos colores.'); }}>Usar estos colores en todos</button>;

  return (
    <div className="panel">
      <div className="panel-cabeza">
        <CampoTexto etiqueta={m.familia?.nombre || NOMBRE_TIPO[m.tipo]} valor={m.nombre} max={60} alCambiar={(s) => {
          const n = s.trim();
          if (!n) return;
          if (p.modulos.some((q) => q.id !== m.id && q.nombre === n)) { decir(`Ya hay un mueble llamado «${n}». Use otro nombre para no confundir el corte.`); return; }
          poner({ nombre: n });
        }} />
        <div className="acciones">
          <button onClick={() => poner(girar(m, p.ambiente))}><Icono de="girar" />Girar</button>
          <button onClick={() => duplicar(m.id)}><Icono de="duplicar" />Duplicar</button>
          <button className="peligro" onClick={() => eliminar(m.id)}><Icono de="borrar" />Eliminar</button>
        </div>
      </div>
      {avisos.map((a) => <p key={a.texto} className={`aviso ${a.nivel}`} role="alert">{a.texto}{a.componente && <> <button className="enlace" onClick={() => escogerComponente(a.componente!)}>Ver componente</button></>}</p>)}

      {m.familia && familiaUsada(p, m)?.propia && <p className="nota">Hecho con «{m.familia.nombre}», versión {m.familia.version}.</p>}
      {nueva && <p className="aviso">{nueva.propia ? `En su biblioteca hay una versión más nueva (${nueva.version}).` : `Este mueble se arma como en la versión ${m.familia!.version}. La versión ${nueva.version} ${nueva.id === 'base:torre_nevera' ? 'apoya la nevera en el piso, sin base ni zócalo debajo' : nueva.modulo.linea ? 'sigue la Biblioteca paramétrica' : 'va sin fondo, como todos los bajos de cocina'}: cambia por dentro, piezas y herrajes, y conserva sitio, tamaño y colores.`} <button onClick={() => { cambiar((q) => ({ ...q, familias: recordarFamilia(q, nueva), modulos: q.modulos.map((o) => (o.id === m.id ? traer(o) : o)) })); decir('Se trajo la versión nueva. Con «Deshacer» vuelve la anterior.'); }}>Traerla a este mueble</button></p>}
      <EditorModulo m={m} poner={poner} talla={talla} pieColores={enTodos} />
      {notas.length > 0 && <Bloque titulo={`Tenga en cuenta (${notas.length})`} abierto><ul className="notas">{notas.map((s) => <li key={s}>{s}</li>)}</ul></Bloque>}

      {equiposDe(m).length > 0 && <Bloque titulo="Quién pone los equipos" abierto><Equipos equipos={equiposDe(m)} /></Bloque>}
      {pideHumeda(m) && <Bloque titulo="Zona húmeda"><HumedaDe m={m} /></Bloque>}
      {pideAnclaje(m) && <Bloque titulo="Anclaje contra vuelco"><AnclajeDe m={m} /></Bloque>}
      <Bloque titulo="Algo que la aplicación no hace" abierto={!!m.especial}>
        <CampoTexto etiqueta="Qué lleva" pista="Un recorte por viga, una curva, un espejo, luces…" valor={m.especial ?? ''} max={300} varias alCambiar={(s) => poner({ especial: s || undefined })} />
        <p className="nota">Escríbalo en vez de dibujarlo parecido. La propuesta queda en borrador y no se puede aprobar para cortar.</p>
      </Bloque>
      <Bloque titulo="Ubicación" abierto>
        <Lista etiqueta="Espalda contra" valor={paredDe(m, p.ambiente).id} opciones={paredes(p.ambiente).map((q) => [q.id, q.nombre] as const)} alCambiar={(id: string) => poner(pasarAPared(m, id, p.ambiente))} />
        <div className="dos">
          <CampoMedida etiqueta="Desde la esquina izquierda" valor={redondo(enPared(m, p.ambiente))} min={0} max={20000} alCambiar={(u) => poner(moverEnPared(m, p.ambiente, u))} />
          <CampoMedida etiqueta="Altura desde el piso" valor={m.y} min={0} max={5000} alCambiar={(y) => poner({ y })} />
        </div>
        <div className="acciones">
          <button onClick={() => poner(moverEnPared(m, p.ambiente, 0))}>A la izquierda</button>
          <button onClick={() => poner(moverEnPared(m, p.ambiente, anchoPared(m, p.ambiente) - m.ancho))}>A la derecha</button>
          <button onClick={() => poner(pegarAPared(m, p.ambiente))}>Pegar a la pared</button>
        </div>
      </Bloque>
      <button onClick={() => setGuardar(true)}>Guardar en mi biblioteca</button>
      {guardar && <GuardarFamilia m={m} alCerrar={() => setGuardar(false)} />}
    </div>
  );
}
const redondo = (v: number) => Math.round(v * 10) / 10;

function GuardarFamilia({ m, alCerrar }: { m: Modulo; alCerrar(): void }) {
  const p = useProyecto();
  const de = familiaUsada(p, m);
  const [d, setD] = useState({ nombre: m.nombre, ambiente: (de?.ambiente ?? 'Otro') as AmbienteFamilia, categoria: de?.categoria ?? 'Mis muebles', descripcion: '' });
  return (
    <Dialogo titulo="Guardar en mi biblioteca" alCerrar={alCerrar}>
      <p className="nota">Queda con las medidas, componentes, materiales y reglas de este mueble, para usarlo en cualquier proyecto.</p>
      <CampoTexto etiqueta="Nombre" valor={d.nombre} max={60} foco alCambiar={(nombre) => setD({ ...d, nombre })} />
      <div className="dos">
        <Lista etiqueta="Ambiente" valor={d.ambiente} opciones={AMBIENTES.map((a) => [a, a] as const)} alCambiar={(ambiente) => setD({ ...d, ambiente })} />
        <CampoTexto etiqueta="Categoría" valor={d.categoria} max={40} alCambiar={(categoria) => setD({ ...d, categoria })} />
      </div>
      <CampoTexto etiqueta="Descripción" valor={d.descripcion} varias max={300} alCambiar={(descripcion) => setD({ ...d, descripcion })} />
      <div className="botones fin"><button onClick={alCerrar}>Cancelar</button><button className="principal" onClick={() => {
        const f = familiaDesdeModulo(m, d, nombresFamilias());
        decir(guardarFamilia(f) ? `«${f.nombre}» quedó en su biblioteca.` : 'No se pudo guardar: el navegador no tiene espacio.');
        alCerrar();
      }}>Guardar</button></div>
    </Dialogo>
  );
}
