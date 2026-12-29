import { Component, useEffect, useState, type ReactNode } from 'react';
import { proyectoEjemplo } from '../motor';
import { abrirGuardado, guardarProyecto, marcarAbierta, primeraVez } from '../estado/guardado';
import { abrir, cerrar, decir, guardarTodo, useEstado, verEstado } from '../estado/tienda';
import { descargarCopia } from '../exportar/archivos';
import { Dialogo } from './controles';
import { Biblioteca } from './Biblioteca';
import { Configuracion } from './Configuracion';
import { Editor, type Paso } from './Editor';
import { Inicio } from './Inicio';
import { Parametros } from './Parametros';

const PASOS: Paso[] = ['ambiente', 'diseno', 'corte', 'cotizacion', 'entrega'];
/** La dirección dice qué proyecto y qué paso: al recargar se vuelve al mismo sitio. */
export const irA = (id?: string, paso: Paso = 'diseno') => { window.location.hash = id ? `#/${id}/${paso}` : '#/'; };

function leerRuta(): { id: string | null; paso: Paso; familia?: string | null; parametros?: boolean; configuracion?: boolean } {
  const [, id, paso] = window.location.hash.split('/');
  if (id === 'biblioteca') return { id: null, paso: 'diseno', familia: paso ? decodeURIComponent(paso) : null };
  if (id === 'configuracion') return { id: null, paso: 'diseno', configuracion: true };
  if (id === 'parametros') return { id: null, paso: 'diseno', parametros: true };
  return { id: id || null, paso: PASOS.includes(paso as Paso) ? (paso as Paso) : 'diseno' };
}

if (primeraVez()) { guardarProyecto(proyectoEjemplo()); marcarAbierta(); }

export function App() {
  const [ruta, setRuta] = useState(leerRuta);
  const abierto = useEstado((e) => e.proyecto?.id ?? null);
  const mensaje = useEstado((e) => e.mensaje);
  const [salida, setSalida] = useState<string | null>(null);
  const p = useEstado((e) => e.proyecto);
  useEffect(() => {
    const f = (e: HashChangeEvent) => {
      const r = leerRuta(), { proyecto: p } = verEstado();
      if (p && r.id !== p.id) {
        guardarTodo();
        if (verEstado().guardado === 'fallo') { setSalida(window.location.hash); window.history.replaceState(null, '', new URL(e.oldURL).hash); return; }
      }
      setRuta(r);
    };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  useEffect(() => {
    const actual = verEstado().proyecto?.id ?? null;
    if (ruta.id === actual) return;
    if (!ruta.id) { cerrar(); return; }
    const p = abrirGuardado(ruta.id);
    if (p) abrir(p); else { cerrar(); decir('Ese proyecto no está en este equipo o está dañado. Mírelo en la lista.'); irA(); }
  }, [ruta.id]);
  return (
    <Resguardo>
      {ruta.configuracion ? <Configuracion /> : ruta.parametros ? <Parametros /> : ruta.familia !== undefined ? <Biblioteca id={ruta.familia} /> : ruta.id ? abierto === ruta.id && <Editor key={ruta.id} paso={ruta.paso} /> : <Inicio />}
      {salida !== null && p && (
        <Dialogo titulo="Este proyecto no se ha podido guardar" alCerrar={() => setSalida(null)}>
          <p>Si sale ahora se pierden los últimos cambios de «{p.nombre}». Descargue una copia: después la abre con «Importar proyecto».</p>
          <div className="botones fin">
            <button className="peligro" onClick={() => { cerrar(); window.location.hash = salida; setSalida(null); setRuta(leerRuta()); }}>Salir sin guardar</button>
            <button onClick={() => setSalida(null)}>Seguir en el proyecto</button>
            <button className="principal" onClick={() => descargarCopia(p)}>Descargar copia</button>
          </div>
        </Dialogo>
      )}
      <div className="mensaje" role="status" aria-live="polite">{mensaje && <span>{mensaje.texto}</span>}</div>
    </Resguardo>
  );
}

/** Si algo se rompe, se explica y se deja sacar el trabajo: nunca una pantalla en blanco. */
class Resguardo extends Component<{ children: ReactNode }, { mal: boolean }> {
  state = { mal: false };
  static getDerivedStateFromError() { return { mal: true }; }
  componentDidCatch(e: unknown) { console.error(e); guardarTodo(); }
  render() {
    if (!this.state.mal) return this.props.children;
    const { proyecto: p, guardado } = verEstado();
    return (
      <main className="hoja">
        <h2>Algo falló en esta pantalla</h2>
        <p>{!p ? 'Sus proyectos siguen guardados.' : guardado === 'si' ? `«${p.nombre}» quedó guardado hasta el último cambio.` : `Los últimos cambios de «${p.nombre}» no se pudieron guardar: descargue la copia antes de seguir.`}</p>
        <div className="acciones">
          {p && <button className="principal" onClick={() => descargarCopia(p)}>Descargar copia</button>}
          <button onClick={() => window.location.reload()}>Volver a intentar</button>
          <button onClick={() => { window.location.hash = '#/'; window.location.reload(); }}>Mis proyectos</button>
        </div>
        <p className="nota">Si pasa otra vez en el mismo sitio, use «Versiones anteriores» en la lista de proyectos.</p>
      </main>
    );
  }
}
