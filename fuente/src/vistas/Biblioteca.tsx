import { useEffect, useMemo, useRef, useState } from 'react';
import {
  acabadosUsados, AMBIENTES, ArchivoInvalido, armar, categoriasDe, coincide, calcularDespiece, copiar, crearVariante, duplicarFamilia, FAMILIAS_BASE, leerTextoFamilias, limitesDe, mm, motivoImposible, nombreLibre, nuevaVersion, PENDIENTES, nuevoId, origenFamilia, porConfirmar, proyectoNuevo, suma,
  type AmbienteFamilia, type Familia, type Modulo, type Rango,
} from '../motor';
import { agregarFamilias, borrarFamilia, buscarFamilia, guardarFamilia, nombresFamilias, usePropias } from '../estado/biblioteca';
import { alEstiloDelTaller } from '../estado/parametros';
import { decir, useEstado } from '../estado/tienda';
import { achicarImagen, descargar } from '../exportar/archivos';
import { UnidadDibujo } from '../planos/dibujo';
import { PlanoMueble } from '../planos/Planos';
import type { OpcionesVista } from '../tres/escena';
import { MisAcabados } from './Acabados';
import { CampoMedida, CampoTexto, Dialogo, Icono, Lista, Marca, Opciones } from './controles';
import { EditorModulo } from './EditorModulo';
import { Miniatura } from './Miniatura';
import { SelectorUnidad } from './SelectorUnidad';
import { Vista3D } from './Vista3D';

const irBiblioteca = (id = '') => { window.location.hash = `#/biblioteca${id ? `/${encodeURIComponent(id)}` : ''}`; };
const SIN_ESPACIO = 'No se pudo guardar: el navegador no tiene espacio. Exporte la biblioteca y borre fotos o familias.';

export function Biblioteca({ id }: { id: string | null }) {
  const f = id ? buscarFamilia(id) : null;
  return f?.propia ? <EditorFamilia key={f.id} original={f} /> : <Lista_ />;
}

function Lista_() {
  const propias = usePropias();
  const [ambiente, setAmbiente] = useState<'' | AmbienteFamilia>(''), [texto, setTexto] = useState('');
  const [borrar, setBorrar] = useState<Familia | null>(null);
  const archivo = useRef<HTMLInputElement>(null);
  const pasa = (f: Familia) => (!ambiente || f.ambiente === ambiente) && coincide(`${f.ref ?? ''} ${f.nombre} ${f.categoria} ${f.descripcion} ${origenFamilia(f)}`, texto);
  const mias = propias.filter(pasa), base = FAMILIAS_BASE.filter(pasa);
  /** Lo que se copia de la aplicación sale ya con los parámetros del taller. */
  const conTaller = (f: Familia): Familia => ({ ...f, modulo: { ...f.modulo, ...alEstiloDelTaller(f) } });
  const abrir = (f: Familia) => { if (guardarFamilia(f)) irBiblioteca(f.id); else decir(SIN_ESPACIO); };
  const importar = async (a: File | undefined) => {
    if (!a) return;
    try {
      const nombres = nombresFamilias(), ids = new Map<string, string>();
      const l = leerTextoFamilias(await a.text()).map((f) => { const n = { ...f, id: nuevoId(), propia: true, nombre: nombreLibre(f.nombre, nombres) }; ids.set(f.id, n.id); nombres.push(n.nombre); return n; });
      const listas = l.map((f) => ({ ...f, varianteDe: f.varianteDe && (ids.get(f.varianteDe) ?? (f.varianteDe.startsWith('base:') ? f.varianteDe : null)) }));
      decir(agregarFamilias(listas) ? `Se agregaron ${l.length} ${l.length === 1 ? 'familia' : 'familias'}.` : SIN_ESPACIO);
    } catch (e) { decir(e instanceof ArchivoInvalido ? e.message : 'No se pudo leer el archivo.'); }
  };
  const tarjeta = (f: Familia) => {
    const madre = f.varianteDe && buscarFamilia(f.varianteDe);
    return (
      <li key={f.id}>
        {f.imagen ? <img src={f.imagen} alt="" /> : <Miniatura de={f} />}
        <div><strong>{f.nombre}</strong>{f.ref && <span className="ref">{f.ref}</span>}<small>{f.ambiente}{f.categoria && ` · ${f.categoria}`}{f.propia && ` · versión ${f.version}`}</small>
          <small>{mm(f.modulo.ancho)} × {mm(f.modulo.alto)} × {mm(f.modulo.fondo)} mm</small>{madre && <small>Variante de «{madre.nombre}»</small>}{f.descripcion && <small>{f.descripcion}</small>}{origenFamilia(f) && <small className="origen">{origenFamilia(f)}{porConfirmar(f) && `. Por confirmar: ${porConfirmar(f)}`}</small>}</div>
        <span className="acciones">
          {f.propia && <button onClick={() => irBiblioteca(f.id)}>Editar</button>}
          <button onClick={() => abrir(duplicarFamilia(conTaller(f), nombresFamilias()))} aria-label={`Duplicar ${f.nombre}`}><Icono de="duplicar" />Duplicar</button>
          <button onClick={() => abrir(crearVariante(conTaller(f), nombresFamilias()))} aria-label={`Crear variante de ${f.nombre}`}>Crear variante</button>
          {f.propia && <button className="peligro" onClick={() => setBorrar(f)} aria-label={`Eliminar ${f.nombre}`}><Icono de="borrar" />Eliminar</button>}
        </span>
      </li>
    );
  };
  return (
    <div className="inicio">
      <header><h1>Mi biblioteca</h1><SelectorUnidad /></header>
      <main>
        <div className="titulo-fila">
          <a className="boton" href="#/">Mis proyectos</a>
          <a className="boton" href="#/parametros">Parámetros del taller</a>
          <span className="hueco" />
          <button onClick={() => archivo.current?.click()}>Importar biblioteca</button>
          <button disabled={!propias.length} onClick={() => descargar(JSON.stringify({ familias: propias, acabados: acabadosUsados(propias.map((f) => f.modulo)) }, null, 2), 'application/json', 'mi-biblioteca.json')}>Exportar biblioteca</button>
          <input ref={archivo} type="file" accept=".json,application/json" hidden aria-label="Archivo de biblioteca" onChange={(e) => { void importar(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <div className="buscar">
          <Lista etiqueta="Ambiente" valor={ambiente} opciones={[['', 'Todos'], ...AMBIENTES.map((a) => [a, a] as const)] as const} alCambiar={(v: '' | AmbienteFamilia) => setAmbiente(v)} />
          <div className="campo"><label htmlFor="buscar-familia">Buscar</label><span className="entrada"><input id="buscar-familia" type="search" value={texto} onChange={(e) => setTexto(e.target.value)} /></span></div>
        </div>
        <h2>Mis familias</h2>
        {mias.length ? <ul className="familias" data-lista="propias">{mias.map(tarjeta)}</ul> : <p className="vacio">{propias.length ? 'Ninguna coincide con la búsqueda.' : 'Todavía no tiene. Duplique una de abajo y cámbiela, o guarde un mueble ya diseñado desde el proyecto.'}</p>}
        <MisAcabados />
        <h2>Las que trae la aplicación <small>{base.length === FAMILIAS_BASE.length ? base.length : `${base.length} de ${FAMILIAS_BASE.length}`}</small></h2>
        <p className="nota">Ninguna está aprobada para fabricar. Arme una de prueba y confirme herrajes y equipos con sus fichas.</p>
        {base.length ? <div data-lista="base">{categoriasDe(base).map((c) => { const l = base.filter((f) => f.categoria === c); return <section key={c}><h3>{c} <small>{l.length}</small></h3><ul className="familias">{l.map(tarjeta)}</ul></section>; })}</div> : <p className="vacio">Ninguna coincide con la búsqueda.</p>}
        {!ambiente && PENDIENTES.some((q) => coincide(`${q.ref} ${q.nombre}`, texto)) && <>
          <h3>Todavía no se pueden armar</h3>
          <ul className="notas" data-lista="pendientes">{PENDIENTES.filter((q) => coincide(`${q.ref} ${q.nombre}`, texto)).map((q) => <li key={q.ref}><b>{q.ref} {q.nombre}.</b> {q.falta}</li>)}</ul>
        </>}
      </main>
      {borrar && (
        <Dialogo titulo="Eliminar familia" alCerrar={() => setBorrar(null)}>
          <p>Se quita «{borrar.nombre}» de su biblioteca. Los proyectos que ya la usan no cambian.</p>
          <div className="botones fin"><button onClick={() => setBorrar(null)}>Cancelar</button><button className="rojo-lleno" onClick={() => { borrarFamilia(borrar.id); setBorrar(null); }}>Eliminar familia</button></div>
        </Dialogo>
      )}
    </div>
  );
}

function EditorFamilia({ original }: { original: Familia }) {
  const unidad = useEstado((e) => e.unidad);
  const [f, setF] = useState(() => copiar(original));
  const [vista, setVista] = useState<'3d' | 'plano' | 'corte'>('3d');
  const [zona, setZona] = useState<'muebles' | 'dibujo' | 'ajustes'>('dibujo');
  const [salir, setSalir] = useState(false);
  const foto = useRef<HTMLInputElement>(null);
  const poner = (c: Partial<Familia>) => setF((q) => ({ ...q, ...c }));
  const modulo = (c: Partial<Modulo>) => setF((q) => ({ ...q, modulo: { ...q.modulo, ...c } }));
  const m = useMemo<Modulo>(() => ({ ...f.modulo, id: 'familia', codigo: 'M1', familia: null, nombre: f.nombre }), [f]);
  const limpio = JSON.stringify({ ...f, modificada: '' }) === JSON.stringify({ ...original, modificada: '' });
  const armado = useMemo(() => armar(m), [m]);
  useEffect(() => { // cerrar con cambios sin guardar: el navegador pregunta
    if (limpio) return;
    const g = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', g);
    return () => window.removeEventListener('beforeunload', g);
  }, [limpio]);
  // una sala de muestra a la medida del mueble
  const muestra = useMemo(() => {
    const lado = (v: number, min: number) => (Number.isFinite(v) ? Math.max(min, v) : min);
    const p = proyectoNuevo({ nombre: 'muestra', ambiente: { ancho: lado(m.ancho, 400) + 600, fondo: lado(m.fondo, 300) + 900, alto: lado(m.y + m.alto, 900) + 300 } });
    return { ...p, id: 'muestra', modulos: [{ ...m, x: 300, z: 0, giro: 0 as const }] };
  }, [m]);
  const corte = useMemo(() => calcularDespiece(muestra), [muestra]);
  const op = useMemo<OpcionesVista>(() => ({ seleccion: null, medidas: true, materiales: true, frentes: 'cerrados', presentacion: true, enCm: unidad === 'cm' }), [unidad]);
  const L = limitesDe(f.modulo);
  const errores = armado.avisos.some((a) => a.nivel === 'error');
  const guardar = () => {
    const n = nuevaVersion(original, f);
    if (guardarFamilia(n)) { decir(`«${n.nombre}» quedó guardada, versión ${n.version}.`); irBiblioteca(); } else decir(SIN_ESPACIO);
  };
  const rango = (k: keyof Rango, cual: 0 | 1, v: number) => { const r = copiar(f.modulo.rango!); r[k][cual] = v; if (r[k][0] <= r[k][1]) modulo({ rango: r }); else decir('El mínimo no puede ser mayor que el máximo.'); };
  return (
    <div className="editor">
      <header className="barra">
        <button className="solo-icono" aria-label="Volver a la biblioteca" onClick={() => (limpio ? irBiblioteca() : setSalir(true))}><Icono de="atras" /></button>
        <strong className="titulo">Familia: {f.nombre}</strong>
        <span className="guardado">{limpio ? `Versión ${original.version}` : 'Cambios sin guardar'}</span>
        <span className="hueco" /><SelectorUnidad />
        <button className="principal" disabled={limpio || errores} title={errores ? 'Corrija primero los errores' : ''} onClick={guardar}>Guardar familia</button>
      </header>
      <div className={`diseno ve-${zona}`}>
        <aside className="lado-izq"><div className="ficha">
          <h2>Ficha</h2>
          <CampoTexto etiqueta="Nombre de la familia" valor={f.nombre} max={60} alCambiar={(s) => { if (s.trim()) poner({ nombre: s.trim(), modulo: { ...f.modulo, nombre: s.trim() } }); }} />
          <Lista etiqueta="Ambiente" valor={f.ambiente} opciones={AMBIENTES.map((a) => [a, a] as const)} alCambiar={(ambiente) => poner({ ambiente })} />
          <CampoTexto etiqueta="Categoría" valor={f.categoria} max={40} alCambiar={(categoria) => poner({ categoria })} />
          <CampoTexto etiqueta="Descripción" varias max={300} valor={f.descripcion} alCambiar={(descripcion) => poner({ descripcion })} />
          <h3>Foto de referencia</h3>
          <div className="foto-familia">
            {f.imagen ? <img src={f.imagen} alt={`Foto de ${f.nombre}`} /> : <p className="nota">Sin foto se muestra el dibujo del mueble.</p>}
            <span className="acciones"><button onClick={() => foto.current?.click()}>{f.imagen ? 'Cambiar' : 'Poner foto'}</button>{f.imagen && <button onClick={() => poner({ imagen: null })}>Quitar</button>}</span>
            <input ref={foto} type="file" accept="image/*" hidden aria-label="Foto de la familia" onChange={(e) => { const a = e.target.files?.[0]; e.target.value = ''; if (a) achicarImagen(a).then((imagen) => poner({ imagen }), () => decir('Esa imagen no se pudo leer.')); }} />
          </div>
          <Marca etiqueta="Limitar las medidas" valor={!!f.modulo.rango} alCambiar={(si) => modulo({ rango: si ? { ancho: [...L.ancho], alto: [...L.alto], fondo: [...L.fondo] } : null })} />
          {f.modulo.rango && (['ancho', 'alto', 'fondo'] as const).map((k) => (
            <div className="dos" key={k}>
              <CampoMedida etiqueta={`Mínimo de ${k}`} valor={f.modulo.rango![k][0]} min={L[k][0]} max={L[k][1]} alCambiar={(v) => rango(k, 0, v)} />
              <CampoMedida etiqueta={`Máximo de ${k}`} valor={f.modulo.rango![k][1]} min={L[k][0]} max={L[k][1]} alCambiar={(v) => rango(k, 1, v)} />
            </div>
          ))}
          <CampoMedida etiqueta="Altura a la que se pone, desde el piso" valor={f.modulo.y} min={0} max={3000} alCambiar={(y) => modulo({ y })} />
        </div></aside>
        <section className="centro">
          <div className="herramientas"><Opciones oculta etiqueta="Vista" valor={vista} alCambiar={(v: typeof vista) => setVista(v)} opciones={[['3d', '3D'], ['plano', 'Plano'], ['corte', 'Piezas']] as const} />
            <span className="nota">{suma(corte.total.map((x) => x.cantidad))} piezas</span></div>
          <div className="lienzo">
            <UnidadDibujo value={unidad}>
              {vista === '3d' && <Vista3D proyecto={muestra} opciones={op} />}
              {vista === 'plano' && <PlanoMueble m={m} medidas materiales manejo={{ empezar() {}, soltar() {}, cambiar: (g) => setF((q) => { const antes: Modulo = { ...q.modulo, id: '', codigo: 'M1', familia: null }, n = g(antes); return motivoImposible(antes, n) ? q : { ...q, modulo: { ...q.modulo, zonas: n.zonas } }; }) }} />}
              {vista === 'corte' && <div className="hoja alto-completo"><table><thead><tr><th>Pieza</th><th className="n">Cant.</th><th className="n">Largo</th><th className="n">Ancho</th><th className="n">Espesor</th></tr></thead>
                <tbody>{corte.total.map((x, i) => <tr key={i}><td>{x.nombre}</td><td className="n">{x.cantidad}</td><td className="n">{mm(x.largo)}</td><td className="n">{mm(x.ancho)}</td><td className="n">{mm(x.espesor)}</td></tr>)}
                  {corte.accesorios.map((a) => <tr key={a.nombre}><td>{a.nombre}</td><td className="n">{mm(a.cantidad)}</td><td className="n" colSpan={3}>{a.unidad}</td></tr>)}</tbody></table></div>}
            </UnidadDibujo>
          </div>
        </section>
        <aside className="lado-der"><div className="panel">
          {armado.avisos.map((a) => <p key={a.texto} className={`aviso ${a.nivel}`} role="alert">{a.texto}</p>)}
          <EditorModulo m={m} poner={modulo} talla={modulo} />
        </div></aside>
        <nav className="movil" aria-label="Qué ver">{([['muebles', 'Ficha'], ['dibujo', 'Dibujo'], ['ajustes', 'Ajustes']] as const).map(([k, s]) => <button key={k} aria-pressed={zona === k} onClick={() => setZona(k)}>{s}</button>)}</nav>
      </div>
      {salir && <Dialogo titulo="Hay cambios sin guardar" alCerrar={() => setSalir(false)}><p>Si sale ahora, la familia queda como estaba.</p>
        <div className="botones fin"><button className="peligro" onClick={() => irBiblioteca()}>Salir sin guardar</button><button className="principal" disabled={errores} onClick={guardar}>Guardar y salir</button></div></Dialogo>}
    </div>
  );
}
