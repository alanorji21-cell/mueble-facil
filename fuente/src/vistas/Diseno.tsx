import { useEffect, useMemo, useState } from 'react';
import {
  agregarPersonalizado, componentesDe, dependientes, desdeInicio, nombreComponente, quitarComponente, type DatosPersonalizado, discontinuidades, revisionDe, ajustarEnPared, ajustarPosicion, agregarModulo, armar, categoriasDe, coincide, conConstruccion, avisosLamina, duplicarModulo, enPared, moverEnPared, AMBIENTES, FAMILIAS_BASE, origenFamilia, PENDIENTES, motivoImposible, paredDe, paredes, revisarCuarto, revisarAmbiente, revisarAperturas, type Aviso, type Familia, type Modulo, type Proyecto,
} from '../motor';
import { usePropias } from '../estado/biblioteca';
import { alEstiloDelTaller, verParametros } from '../estado/parametros';
import { cambiar, cambiarModulo, conCopia, decir, empezarGesto, escogerComponente, escogerEspacio, pedirQuitar, seleccionar, terminarGesto, useEstado, useProyecto, verEstado } from '../estado/tienda';
import type { Frentes, OpcionesVista } from '../tres/escena';
import { Marca, Opciones } from './controles';
import { UnidadDibujo } from '../planos/dibujo';
import { medida } from '../planos/formato';
import { Miniatura } from './Miniatura';
import { PanelMueble } from './PanelMueble';
import { Frontal, Planta, PlanoMueble, type Manejo } from '../planos/Planos';
import { DibujoPropio, ponerA } from '../planos/Propio';
import { NuevoPersonalizado } from './EditorPropio';
import { Vista3D } from './Vista3D';

const TACTIL = window.matchMedia('(pointer: coarse)').matches;
type Vista = '3d' | 'planta' | 'frente' | 'mueble';

export function avisosDe(m: Modulo, p: Proyecto): Aviso[] {
  const a = armar(m);
  const cortes = discontinuidades(p).filter((d) => d.modulos.includes(m.id) && !revisionDe(p, d)).map((d): Aviso => ({ nivel: 'aviso', texto: `${d.texto} Complételo, o reconózcalo en «Entregar».` }));
  return [...a.avisos, ...cortes, ...avisosLamina(a.piezas, m, p.ajustes), ...[...revisarAmbiente(p), ...revisarAperturas(p)].filter((x) => x.modulos.includes(m.id))];
}

export const insertar = (f: Familia) => {
  const m = conCopia((p) => agregarModulo(p, f, alEstiloDelTaller(f)));
  seleccionar(m.id);
  const p = verEstado().proyecto!;
  if (revisarAmbiente(p).some((a) => a.nivel === 'error' && a.modulos.includes(m.id))) decir(`No encontré espacio libre para «${m.nombre}». Muévalo o cámbiele las medidas.`);
};
export const eliminar = (id: string) => {
  const m = verEstado().proyecto?.modulos.find((q) => q.id === id);
  cambiar((p) => ({ ...p, modulos: p.modulos.filter((q) => q.id !== id) }));
  seleccionar(null);
  if (m) decir(`Se eliminó «${m.nombre}». Con «Deshacer» lo recupera.`);
};
export const duplicar = (id: string) => {
  const m = conCopia((p) => duplicarModulo(p, id));
  if (m) seleccionar(m.id);
};

const enPlanta: Omit<Manejo, 'seleccion'> = {
  tocar: seleccionar, empezar: empezarGesto, soltar: terminarGesto,
  mover(id, x, z) { const p = verEstado().proyecto!; cambiarModulo(id, (m) => ajustarPosicion(m, { x, z }, p.modulos, p.ambiente)); },
};
const deFrente: Omit<Manejo, 'seleccion'> = {
  ...enPlanta,
  mover(id, u, y) {
    const p = verEstado().proyecto!;
    cambiarModulo(id, (m) => {
      const q = ajustarEnPared(m, { u, y }, p.modulos, p.ambiente);
      return { ...moverEnPared(m, p.ambiente, q.u), y: q.y };
    });
  },
};

export function Diseno() {
  const p = useProyecto();
  const seleccion = useEstado((e) => e.seleccion), unidad = useEstado((e) => e.unidad);
  const [vista, setVista] = useState<Vista>('3d');
  const [pared, setPared] = useState('fondo');
  const [medidas, setMedidas] = useState(true);
  const [materiales, setMateriales] = useState(true);
  const [frentes, setFrentes] = useState<Frentes>('cerrados');
  const [zonaMovil, setZonaMovil] = useState<'muebles' | 'dibujo' | 'ajustes'>('dibujo');
  const m = p.modulos.find((q) => q.id === seleccion) ?? null;
  const avisos = useMemo(() => new Map(p.modulos.map((q) => [q.id, avisosDe(q, p)])), [p]);
  const opciones = useMemo<OpcionesVista>(() => ({ seleccion, medidas, materiales, frentes, presentacion: false, enCm: unidad === 'cm' }), [seleccion, medidas, materiales, frentes, unidad]);
  const paredes_ = paredes(p.ambiente), deSel = m && paredDe(m, p.ambiente).id;
  useEffect(() => { if (deSel) setPared(deSel); }, [deSel, seleccion]);
  const paredVista = paredes_.some((q) => q.id === pared) ? pared : 'fondo';
  const cuarto = useMemo(() => revisarCuarto(p.ambiente), [p.ambiente]);
  const adentro = m && { empezar: empezarGesto, soltar: terminarGesto, cambiar: (f: (q: Modulo) => Modulo) => cambiarModulo(m.id, (q) => { const n = f(q); return motivoImposible(q, n) ? {} : { zonas: n.zonas }; }) };

  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input, textarea, select, dialog') || e.ctrlKey || e.metaKey) return;
      const { seleccion: id, proyecto: q } = verEstado();
      if (!id || !q) return;
      const { componente: parte } = verEstado(), o = q.modulos.find((x) => x.id === id), c = parte ? componentesDe(o!).find((x) => x.id === parte) : undefined;
      if (c && vista === 'mueble') { // las teclas son para la pieza escogida, no para el mueble
        if (e.key === 'Escape') { escogerComponente(null); return; }
        if (e.key === 'Delete') { e.preventDefault(); if (dependientes(o!, c.id).length) pedirQuitar(c.id); else { cambiarModulo(id, (x) => quitarComponente(x, c.id, false)); escogerComponente(null); decir(`Se eliminó «${nombreComponente(c)}». Con «Deshacer» lo recupera.`); } return; }
        const s = c.clase === 'division' ? { ArrowLeft: -1, ArrowRight: 1 }[e.key] : c.clase === 'entrepano' ? { ArrowUp: 1, ArrowDown: -1 }[e.key] : undefined;
        if (s) { e.preventDefault(); cambiarModulo(id, (x) => ponerA(x, c.id, (desdeInicio(x, c) ?? 0) + s * (e.shiftKey ? 100 : e.altKey ? 1 : 10))); }
        return;
      }
      if (e.key === 'Delete') { e.preventDefault(); eliminar(id); return; }
      if (e.key === 'Escape') { seleccionar(null); return; }
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      const paso = e.shiftKey ? 100 : e.altKey ? 1 : 10;
      cambiarModulo(id, (o) => {
        if (vista !== 'frente') return { x: o.x + d[0] * paso, z: o.z + d[1] * paso };
        return { ...moverEnPared(o, q.ambiente, enPared(o, q.ambiente) + d[0] * paso), y: Math.max(0, o.y - d[1] * paso) };
      });
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, [vista]);

  const propias = usePropias();
  const [lugar, setLugar] = useState('');
  const [busca, setBusca] = useState(''), [abierta, setAbierta] = useState<string | null>(null);
  const familias = [...propias, ...FAMILIAS_BASE].filter((f) => (!lugar || (lugar === 'mias' ? f.propia : f.ambiente === lugar)) && (!busca.trim() || coincide(`${f.ref ?? ''} ${f.nombre} ${f.categoria} ${f.descripcion} ${origenFamilia(f)}`, busca)));
  const pendientes = busca.trim() ? PENDIENTES.filter((q) => coincide(`${q.ref} ${q.nombre}`, busca)) : [];
  const mias = familias.filter((f) => f.propia), deBase = familias.filter((f) => !f.propia);
  const grupos: [string, Familia[]][] = [...(mias.length ? [['Los míos', mias] as [string, Familia[]]] : []), ...categoriasDe(deBase).map((c): [string, Familia[]] => [c, deBase.filter((f) => f.categoria === c)])];
  // buscando se ve todo; si no, un grupo a la vez
  const visible = (g: string) => !!busca.trim() || lugar === 'mias' || grupos.length === 1 || g === abierta;
  const comoMiTaller = () => {
    const P = verParametros();
    let no = 0, si = 0;
    cambiar((q) => ({ ...q, modulos: q.modulos.map((o) => {
      const n = { ...o, ...conConstruccion(o, P) };
      if (motivoImposible(o, n)) { no++; return o; }
      if (o.tipo !== 'equipo') si++;
      return n;
    }) }));
    decir(`${si === 1 ? 'Un mueble quedó armado' : `${si} muebles quedaron armados`} como en su taller.${no ? ` ${no} no se ${no === 1 ? 'cambió' : 'cambiaron'}: así no ${no === 1 ? 'cabría' : 'cabrían'} lo que ${no === 1 ? 'lleva' : 'llevan'}.` : ''} Con «Deshacer» vuelven.`);
  };

  const [creando, setCreando] = useState(false);
  const crear = (d: DatosPersonalizado) => {
    const P = verParametros(), m = conCopia((q) => { const o = agregarPersonalizado(q, d), t = conConstruccion(o, P); Object.assign(o, { holguras: t.holguras ?? o.holguras, reglas: t.reglas ?? o.reglas, marca: t.marca ?? o.marca }); return o; });
    setCreando(false); seleccionar(m.id); setVista('mueble'); setZonaMovil('dibujo');
    if (d.nombre.trim() && m.nombre !== d.nombre.trim()) decir(`Ya había un mueble llamado «${d.nombre.trim()}». Este quedó como «${m.nombre}».`);
    else if (revisarAmbiente(verEstado().proyecto!).some((a) => a.nivel === 'error' && a.modulos.includes(m.id))) decir(`No encontré espacio libre para «${m.nombre}». Muévalo o cámbiele las medidas.`);
  };
  const componente = useEstado((e) => e.componente), espacio = useEstado((e) => e.espacio);
  const propio = m && { empezar: empezarGesto, soltar: terminarGesto, cambiar: (f: (q: Modulo) => Modulo) => cambiarModulo(m.id, f), componente, escoger: escogerComponente, espacio, escogerEspacio };

  const total = [...avisos.values()].flat().filter((a) => a.nivel === 'error').length;
  return (
    <div className={`diseno ve-${zonaMovil}`}>
      <aside className="lado-izq">
        <button className="principal crear-propio" onClick={() => setCreando(true)}>Crear mueble personalizado</button>
        <h2>Agregar mueble</h2>
        <label className="marca filtro">Mostrar <select value={lugar} onChange={(e) => setLugar(e.target.value)}>
          <option value="">Todos</option>{propias.length > 0 && <option value="mias">Los míos</option>}{AMBIENTES.map((a) => <option key={a} value={a}>{a}</option>)}
        </select></label>
        <input className="busca" type="search" aria-label="Buscar mueble" placeholder="Buscar: horno, esquina, CL04…" value={busca} onChange={(e) => setBusca(e.target.value)} />
        {grupos.map(([g, l]) => (
          <div key={g} className="grupo">
            <button className="grupo-titulo" aria-expanded={visible(g)} onClick={() => setAbierta(g === abierta ? null : g)}>{g}<small>{l.length}</small></button>
            {visible(g) && <div className="biblioteca">
              {l.map((q) => <button key={q.id} title={[q.ref, q.descripcion || q.nombre].filter(Boolean).join(' · ')} onClick={() => { insertar(q); setZonaMovil('dibujo'); }}>{q.imagen ? <img src={q.imagen} alt="" /> : <Miniatura de={q} />}<span>{q.nombre}</span></button>)}
            </div>}
          </div>
        ))}
        {!familias.length && !pendientes.length && <p className="vacio">No hay muebles aquí.</p>}
        {pendientes.map((q) => <p key={q.ref} className="nota"><b>{q.ref} {q.nombre}</b> todavía no se puede armar. {q.falta}</p>)}
        <p className="enlaces"><a className="enlace" href="#/biblioteca">Administrar mi biblioteca</a><a className="enlace" href="#/parametros">Parámetros del taller</a></p>
        <h2>En este proyecto</h2>
        {p.modulos.length === 0 ? <p className="vacio">Toque un mueble de arriba para agregarlo.</p> : (
          <ul className="muebles">
            {p.modulos.map((q) => {
              const a = avisos.get(q.id)!;
              const mal = a.some((x) => x.nivel === 'error');
              return (
                <li key={q.id}><button aria-pressed={q.id === seleccion} onClick={() => { seleccionar(q.id); setZonaMovil('ajustes'); }}>
                  <strong>{q.nombre}</strong><small>{medida(q.ancho, unidad)} × {medida(q.alto, unidad)} × {medida(q.fondo, unidad)}</small>
                  {a.length > 0 && <em className={mal ? 'error' : ''} title={a.map((x) => x.texto).join('\n')}>{mal ? 'Corregir' : 'Revisar'}</em>}
                </button></li>
              );
            })}
          </ul>
        )}
        {p.modulos.length > 0 && <button onClick={comoMiTaller} title="Tablero, frentes, marca de herrajes, holguras y reglas. No cambia el tamaño.">Armar todos como mi taller</button>}
      </aside>

      <section className="centro">
        <div className="herramientas">
          <Opciones oculta etiqueta="Vista" valor={vista} alCambiar={(v: Vista) => setVista(v)} opciones={[["3d", "3D"], ["planta", "Arriba"], ["frente", "Frente"], ["mueble", "Mueble"]] as const} />
          {vista === 'frente' && (
            <select aria-label="Pared que se mira" value={paredVista} onChange={(e) => setPared(e.target.value)}>
              {paredes_.map((q) => <option key={q.id} value={q.id}>{q.nombre} ({p.modulos.filter((o) => paredDe(o, p.ambiente).id === q.id).length})</option>)}
            </select>
          )}
          <Marca etiqueta="Medidas" valor={medidas} alCambiar={setMedidas} />
          <Marca etiqueta="Materiales" valor={materiales} alCambiar={setMateriales} />
          {(vista === '3d' || vista === 'frente') && (
            <label className="marca">Puertas y cajones
              <select value={vista === 'frente' && frentes === 'abiertos' ? 'ocultos' : frentes} onChange={(e) => setFrentes(e.target.value as Frentes)}>
                <option value="cerrados">Cerrados</option>{vista === '3d' && <option value="abiertos">Abiertos</option>}<option value="ocultos">Sin mostrar</option>
              </select>
            </label>
          )}
        </div>
        {total > 0 && <p className="aviso error franja">{total === 1 ? 'Hay un problema por corregir' : `Hay ${total} problemas por corregir`}. Toque el mueble marcado «Corregir» para ver cuál es.</p>}
        {cuarto.length > 0 && <p className="aviso error franja">Hay algo por corregir en «Ambiente»: {cuarto[0].texto}</p>}
        <div className="lienzo">
          <UnidadDibujo value={unidad}>
            {vista === '3d' && <Vista3D proyecto={p} opciones={opciones} alMirar={setFrentes} guarda />}
            {vista === 'planta' && <Planta proyecto={p} medidas={medidas} materiales={materiales} manejo={{ ...enPlanta, seleccion }} />}
            {vista === 'frente' && <Frontal proyecto={p} medidas={medidas} materiales={materiales} pared={paredVista} porDentro={frentes !== 'cerrados'} manejo={{ ...deFrente, seleccion }} />}
            {vista === 'mueble' && (m?.tipo === 'personalizado' ? <DibujoPropio m={m} medidas={medidas} materiales={materiales} manejo={propio!} /> : m ? <PlanoMueble m={m} medidas={medidas} materiales={materiales} manejo={adentro!} /> : <p className="vacio centrado">Elija un mueble de la lista para ver su plano.</p>)}
          </UnidadDibujo>
        </div>
        <p className="pie-lienzo">{vista === '3d' ? `${TACTIL ? 'Un dedo gira, dos dedos acercan y desplazan.' : 'Arrastre para girar · rueda para acercar · botón derecho para desplazar.'} Para mover un mueble, tóquelo y luego arrástrelo.`
          : vista === 'mueble' && m?.tipo === 'personalizado' ? 'Toque un tablero para escogerlo y arrástrelo para moverlo. Jale el círculo de su punta para que llegue a otro tablero.'
          : vista === 'mueble' ? 'En «Por dentro» arrastre las divisiones y los entrepaños para moverlos. En «De lado» se quita el costado.' : 'Arrastre un mueble para moverlo: se pega solo a paredes y vecinos.' + (TACTIL ? '' : ' Las flechas lo mueven de a 10 mm.')}</p>
      </section>

      <aside className="lado-der">
        {m ? <PanelMueble key={m.id} m={m} avisos={avisos.get(m.id)!} /> : <div className="vacio"><h2>Ajustes del mueble</h2><p>Elija un mueble en el dibujo o en la lista para cambiar sus medidas, puertas, cajones y colores.</p></div>}
      </aside>

      {creando && <NuevoPersonalizado inicial={{ espesor: verParametros().espesor }} alCrear={crear} alCerrar={() => setCreando(false)} />}
      <nav className="movil" aria-label="Qué ver">
        {([['muebles', 'Muebles'], ['dibujo', 'Dibujo'], ['ajustes', 'Ajustes']] as const).map(([k, s]) => <button key={k} aria-pressed={zonaMovil === k} onClick={() => setZonaMovil(k)}>{s}</button>)}
      </nav>
    </div>
  );
}

