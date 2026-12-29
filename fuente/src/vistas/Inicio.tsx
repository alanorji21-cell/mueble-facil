import { useEffect, useRef, useState } from 'react';
import { conConfiguracion, puntosConfiguracion, ajustesAlLeer, ArchivoInvalido, copiar, leerTextoProyecto, LIMITES_AMBIENTE, nombreLibre, nuevoId, proyectoEjemplo, proyectoNuevo, type Proyecto } from '../motor';
import { delTaller, abrirGuardado, borrarProyecto, guardarProyecto, hayAlmacenamiento, listarProyectos, preciosTaller, textoGuardado, tallerGuardado, type FichaProyecto } from '../estado/guardado';
import { hacerCopia, leerCopia, marcarCopia, traerCopia, ultimaCopia, type Copia } from '../estado/copia';
import { archivar, versiones, type Version } from '../estado/historial';
import { decir } from '../estado/tienda';
import { descargar } from '../exportar/archivos';
import { irA } from './App';
import { CampoMedida, CampoTexto, Dialogo, Icono, Marca } from './controles';
import { fechaHora } from '../planos/formato';
import { SelectorUnidad } from './SelectorUnidad';

export function Inicio() {
  const [lista, setLista] = useState(listarProyectos);
  const [ventana, setVentana] = useState<null | 'nuevo' | { que: 'nombre' | 'borrar'; de: FichaProyecto } | { ajustes: string[]; id: string; nombre: string } | { copia: Copia } | { antes: FichaProyecto | null }>(null);
  const deTodo = useRef<HTMLInputElement>(null), [viejas, setViejas] = useState<Version[]>([]), [copiado, setCopiado] = useState(ultimaCopia);
  const archivo = useRef<HTMLInputElement>(null);
  const [puede] = useState(hayAlmacenamiento);
  const refrescar = () => { setLista(listarProyectos()); void versiones().then(setViejas); };
  useEffect(() => { void versiones().then(setViejas); }, []);
  const borrados = viejas.filter((v) => !lista.some((p) => p.id === v.proyecto));
  const nombres = lista.map((p) => p.nombre);
  const puntos = puntosConfiguracion(delTaller()), listos = puntos.filter((q) => q.estado === 'listo').length;

  const guardar = (p: Proyecto): boolean => {
    if (guardarProyecto(p)) return true;
    decir('No se pudo guardar: el navegador no tiene espacio. Exporte y borre proyectos viejos.');
    return false;
  };
  const importar = async (f: File | undefined) => {
    if (!f) return;
    try {
      const texto = await f.text(), p = leerTextoProyecto(texto), ajustes = ajustesAlLeer(texto, p);
      p.id = nuevoId();
      p.nombre = nombreLibre(p.nombre, nombres);
      if (!guardar(p)) return;
      if (ajustes.length) { refrescar(); setVentana({ ajustes, id: p.id, nombre: p.nombre }); } else { decir(`Se importó «${p.nombre}» completo.`); irA(p.id); }
    } catch (e) { decir(e instanceof ArchivoInvalido ? e.message : 'No se pudo leer el archivo.'); }
  };
  const copiarTodo = () => {
    const c = hacerCopia(), hoy = new Date(), dia = [hoy.getFullYear(), hoy.getMonth() + 1, hoy.getDate()].map((n) => String(n).padStart(2, '0')).join('-');
    descargar(JSON.stringify(c), 'application/json', `mueble-facil-copia-${dia}.json`);
    marcarCopia(); setCopiado(ultimaCopia());
    const mal = lista.filter((p) => p.mal).length;
    decir(`Copia con ${c.proyectos.length} ${c.proyectos.length === 1 ? 'proyecto' : 'proyectos'}. Pásela a una memoria o a su correo.${mal ? ` ${mal === 1 ? 'El proyecto dañado no va' : `Los ${mal} dañados no van`} en ella.` : ''}`);
  };
  const abrirCopia = async (f: File | undefined) => {
    if (!f) return;
    try { setVentana({ copia: leerCopia(await f.text()) }); } catch (e) { decir(e instanceof ArchivoInvalido ? e.message : 'No se pudo leer el archivo.'); }
  };
  const recuperar = (v: Version) => {
    try {
      const p = { ...leerTextoProyecto(v.texto), id: nuevoId(), nombre: nombreLibre(`${v.nombre} (recuperado)`, nombres) };
      if (guardar(p)) irA(p.id);
    } catch { decir('Esa versión tampoco se puede abrir. Pruebe con otra.'); }
  };
  const duplicar = (id: string) => {
    const p = abrirGuardado(id);
    if (!p) return;
    const ahora = new Date().toISOString();
    if (guardar({ ...copiar(p), id: nuevoId(), nombre: nombreLibre(p.nombre, nombres), creado: ahora, modificado: ahora })) refrescar();
  };
  const ejemplo = () => {
    const p = proyectoEjemplo();
    p.nombre = nombreLibre(p.nombre, nombres);
    if (guardar(p)) irA(p.id);
  };

  return (
    <div className="inicio">
      <header>
        <h1>Mueble fácil</h1>
        <SelectorUnidad />
      </header>
      <main>
        {!puede && <p className="aviso error">Este navegador no deja guardar en el equipo (¿ventana privada?). Puede diseñar, pero exporte el proyecto antes de cerrar.</p>}
        <section className="arranque">
          <div>
            <h2>Del espacio del cliente a la lista de corte</h2>
            <p>Ponga las medidas del cuarto, agregue los muebles y ajústelos. El dibujo, el corte y el valor se calculan solos.</p>
          </div>
          <div className="botones">
            <button className="principal grande" onClick={() => setVentana('nuevo')}>Crear proyecto</button>
            <button onClick={() => archivo.current?.click()}>Importar proyecto</button>
            <button onClick={ejemplo}>Abrir un ejemplo</button>
            <a className="boton" href="#/biblioteca">Mi biblioteca</a>
            <a className="boton" href="#/configuracion">Configuración inicial</a>
            <a className="boton" href="#/parametros">Parámetros del taller</a>
            <input ref={archivo} type="file" accept=".json,application/json" hidden aria-label="Archivo del proyecto" onChange={(e) => { void importar(e.target.files?.[0]); e.target.value = ''; }} />
          </div>
        </section>
        {listos < puntos.length && <p className="aviso" data-configurar>Su taller tiene {listos} de {puntos.length} puntos configurados. Antes de cotizarle a un cliente, complete la <a href="#/configuracion">configuración inicial</a>.</p>}
        <h2>Mis proyectos</h2>
        {lista.length === 0 ? <p className="vacio">Todavía no hay proyectos. Cree el primero o abra el ejemplo.</p> : (
          <ul className="proyectos">
            {lista.map((p) => (
              <li key={p.id}>
                {p.mal ? <div className="danado"><strong>{p.nombre}</strong><span className="rojo">Este proyecto no se puede abrir. {p.mal}</span></div> : <a href={`#/${p.id}/diseno`}><strong>{p.nombre}{p.ejemplo && <em className="sello-ejemplo">Ejemplo</em>}</strong><span>{p.cliente || 'Sin cliente'} · {p.muebles} {p.muebles === 1 ? 'mueble' : 'muebles'}</span><small>{fechaHora(p.modificado)}</small></a>}
                <span className="acciones">
                  {p.mal ? <button onClick={() => descargar(textoGuardado(p.id), 'application/json', 'proyecto-danado.json')}>Descargar lo que quedó</button> : <>
                    <button onClick={() => setVentana({ que: 'nombre', de: p })}>Renombrar</button>
                    <button onClick={() => duplicar(p.id)} aria-label={`Duplicar ${p.nombre}`}><Icono de="duplicar" />Duplicar</button>
                  </>}
                  {viejas.some((v) => v.proyecto === p.id) && <button onClick={() => setVentana({ antes: p })}>Versiones anteriores</button>}
                  <button className="peligro" onClick={() => setVentana({ que: 'borrar', de: p })} aria-label={`Eliminar ${p.nombre}`}><Icono de="borrar" />Eliminar</button>
                </span>
              </li>
            ))}
          </ul>
        )}
        {borrados.length > 0 && <p><button onClick={() => setVentana({ antes: null })}>Recuperar un proyecto eliminado</button></p>}
        <h2>Copia de seguridad</h2>
        <p className="nota">Todo queda solo en este navegador y en este equipo. Si el equipo se daña o se borran los datos del navegador, lo único que lo salva es la copia. {copiado ? `La última la hizo el ${fechaHora(copiado)}.` : 'Todavía no ha hecho ninguna.'}</p>
        <div className="acciones">
          <button onClick={copiarTodo}>Guardar copia de todo</button>
          <button onClick={() => deTodo.current?.click()}>Traer una copia</button>
          <input ref={deTodo} type="file" accept=".json,application/json" hidden aria-label="Archivo de la copia" onChange={(e) => { void abrirCopia(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
      </main>
      {ventana === 'nuevo' && <Nuevo alCerrar={() => setVentana(null)} guardar={guardar} />}
      {ventana && ventana !== 'nuevo' && 'ajustes' in ventana && (
        <Dialogo titulo="El archivo entró con cambios" alCerrar={() => irA(ventana.id)}>
          <p>«{ventana.nombre}» se importó, pero esto no quedó como venía. Revíselo antes de cotizar:</p>
          <ul>{ventana.ajustes.slice(0, 12).map((s) => <li key={s}>{s}</li>)}{ventana.ajustes.length > 12 && <li>Y {ventana.ajustes.length - 12} más.</li>}</ul>
          <div className="botones fin"><button className="principal" onClick={() => irA(ventana.id)}>Entendido</button></div>
        </Dialogo>
      )}
      {ventana && ventana !== 'nuevo' && 'copia' in ventana && <Traer copia={ventana.copia} alCerrar={() => setVentana(null)} alTraer={refrescar} />}
      {ventana && ventana !== 'nuevo' && 'antes' in ventana && (
        <Dialogo titulo={ventana.antes ? `Versiones de «${ventana.antes.nombre}»` : 'Proyectos eliminados'} alCerrar={() => setVentana(null)}>
          <p>Al recuperar se crea un proyecto aparte. Lo que tiene ahora no cambia.</p>
          <ul className="versiones">{(ventana.antes ? viejas.filter((v) => v.proyecto === (ventana.antes as FichaProyecto).id) : borrados).map((v) => (
            <li key={v.clave}><span><b>{v.nombre}</b><small>{fechaHora(v.modificado)} · {v.muebles} {v.muebles === 1 ? 'mueble' : 'muebles'}</small></span><button onClick={() => recuperar(v)}>Recuperar</button></li>
          ))}</ul>
          <div className="botones fin"><button onClick={() => setVentana(null)}>Cerrar</button></div>
        </Dialogo>
      )}
      {ventana && ventana !== 'nuevo' && 'que' in ventana && ventana.que === 'borrar' && (
        <Dialogo titulo="Eliminar proyecto" alCerrar={() => setVentana(null)}>
          <p>Se va a eliminar «{ventana.de.nombre}» de sus proyectos. Mientras no borre los datos del navegador, lo puede traer con «Recuperar un proyecto eliminado».</p>
          <div className="botones fin">
            <button onClick={() => setVentana(null)}>Cancelar</button>
            <button className="rojo-lleno" onClick={() => { const p = abrirGuardado(ventana.de.id); if (p) archivar(p); borrarProyecto(ventana.de.id); setVentana(null); refrescar(); }}>Eliminar proyecto</button>
          </div>
        </Dialogo>
      )}
      {ventana && ventana !== 'nuevo' && 'que' in ventana && ventana.que === 'nombre' && (
        <Renombrar ficha={ventana.de} alCerrar={() => setVentana(null)} alGuardar={(n) => {
          const p = abrirGuardado(ventana.de.id);
          if (p && guardar({ ...p, nombre: n, modificado: new Date().toISOString() })) refrescar();
          setVentana(null);
        }} />
      )}
    </div>
  );
}

function Renombrar({ ficha, alCerrar, alGuardar }: { ficha: FichaProyecto; alCerrar(): void; alGuardar(n: string): void }) {
  const [n, setN] = useState(ficha.nombre);
  return (
    <Dialogo titulo="Renombrar proyecto" alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (n.trim()) alGuardar(n.trim()); }}>
        <div className="campo"><label htmlFor="nombre-nuevo">Nombre</label><span className="entrada"><input id="nombre-nuevo" value={n} maxLength={120} autoFocus onChange={(e) => setN(e.target.value)} /></span></div>
        <div className="botones fin"><button type="button" onClick={alCerrar}>Cancelar</button><button className="principal" disabled={!n.trim()}>Guardar nombre</button></div>
      </form>
    </Dialogo>
  );
}

function Traer({ copia, alCerrar, alTraer }: { copia: Copia; alCerrar(): void; alTraer(): void }) {
  const [taller, setTaller] = useState(true);
  const n = copia.proyectos.length;
  const traer = () => {
    const r = traerCopia(copia, taller);
    const partes = [
      r.nuevos && `${r.nuevos} ${r.nuevos === 1 ? 'entró' : 'entraron'}`, r.iguales && `${r.iguales} ya ${r.iguales === 1 ? 'estaba' : 'estaban'} igual`, r.aparte && `${r.aparte} ${r.aparte === 1 ? 'entró aparte porque aquí era distinto' : 'entraron aparte porque aquí eran distintos'}`,
      r.malos && `${r.malos} no se ${r.malos === 1 ? 'pudo' : 'pudieron'} leer`, r.noCaben && `${r.noCaben} no ${r.noCaben === 1 ? 'cupo' : 'cupieron'}: libere espacio y traiga la copia otra vez`, !r.tallerBien && 'los datos del taller no cupieron',
    ].filter(Boolean);
    alTraer(); alCerrar(); decir(`Proyectos: ${partes.join(' · ') || 'ninguno en la copia'}.`);
  };
  return (
    <Dialogo titulo="Traer una copia" alCerrar={alCerrar}>
      <p>Copia del {fechaHora(copia.fecha)} con {n} {n === 1 ? 'proyecto' : 'proyectos'}. No se borra nada de lo que hay aquí.</p>
      <Marca etiqueta="Usar también los parámetros, precios y datos del taller de la copia" valor={taller} alCambiar={setTaller} />
      <div className="botones fin"><button onClick={alCerrar}>Cancelar</button><button className="principal" onClick={traer}>Traer la copia</button></div>
    </Dialogo>
  );
}

function Nuevo({ alCerrar, guardar }: { alCerrar(): void; guardar(p: Proyecto): boolean }) {
  const [d, setD] = useState({ nombre: '', cliente: '', telefono: '' });
  const [a, setA] = useState({ ancho: 3000, fondo: 3000, alto: 2400 });
  const L = LIMITES_AMBIENTE;
  const crear = () => {
    const p = proyectoNuevo({ nombre: d.nombre || (d.cliente ? `Muebles de ${d.cliente}` : ''), cliente: { nombre: d.cliente.trim(), telefono: d.telefono.trim() }, ambiente: a, precios: preciosTaller() });
    p.taller = tallerGuardado();
    if (guardar(conConfiguracion(p, delTaller()))) irA(p.id, 'diseno');
  };
  return (
    <Dialogo titulo="Proyecto nuevo" alCerrar={alCerrar}>
      <div>
        <CampoTexto etiqueta="Nombre del proyecto" valor={d.nombre} pista="Ej.: Cocina apto 302" foco alCambiar={(nombre) => setD({ ...d, nombre })} />
        <div className="dos">
          <CampoTexto etiqueta="Cliente" valor={d.cliente} alCambiar={(cliente) => setD({ ...d, cliente })} />
          <CampoTexto etiqueta="Teléfono" tipo="tel" valor={d.telefono} alCambiar={(telefono) => setD({ ...d, telefono })} />
        </div>
        <h3>Medidas del ambiente</h3>
        <div className="tres">
          <CampoMedida etiqueta="Ancho" valor={a.ancho} min={L.ancho[0]} max={L.ancho[1]} alCambiar={(ancho) => setA({ ...a, ancho })} />
          <CampoMedida etiqueta="Fondo" valor={a.fondo} min={L.fondo[0]} max={L.fondo[1]} alCambiar={(fondo) => setA({ ...a, fondo })} />
          <CampoMedida etiqueta="Alto" valor={a.alto} min={L.alto[0]} max={L.alto[1]} alCambiar={(alto) => setA({ ...a, alto })} />
        </div>
        <p className="nota">Ancho: la pared del fondo, de lado a lado. Fondo: de esa pared hacia usted.</p>
        <div className="botones fin"><button type="button" onClick={alCerrar}>Cancelar</button><button type="button" className="principal" onClick={crear}>Crear proyecto</button></div>
      </div>
    </Dialogo>
  );
}
