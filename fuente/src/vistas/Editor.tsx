import { useEffect, useState } from 'react';
import { useEscribiendo } from '../estado/borradores';
import { cambiar, deshacer, guardarYa, rehacer, useEstado, useProyecto } from '../estado/tienda';
import { irA } from './App';
import { Ambiente } from './Ambiente';
import { Corte } from './Corte';
import { CotizacionVista } from './CotizacionVista';
import { Diseno } from './Diseno';
import { descargarCopia } from '../exportar/archivos';
import { Entrega } from './Entrega';
import { Icono, useTexto } from './controles';
import { Presentacion } from './Presentacion';
import { SelectorUnidad } from './SelectorUnidad';

export type Paso = 'ambiente' | 'diseno' | 'corte' | 'cotizacion' | 'entrega';
const PASOS: [Paso, string][] = [['ambiente', 'Ambiente'], ['diseno', 'Diseño'], ['corte', 'Lista de corte'], ['cotizacion', 'Cotización'], ['entrega', 'Entregar']];

export function Editor({ paso }: { paso: Paso }) {
  const p = useProyecto();
  const hayAtras = useEstado((e) => e.pasado.length > 0), hayAdelante = useEstado((e) => e.futuro.length > 0);
  const guardado = useEstado((e) => e.guardado);
  const escribiendo = useEscribiendo();
  const nombre = useTexto(p.nombre, (s) => { if (s.trim() && s.trim() !== p.nombre) cambiar((q) => ({ ...q, nombre: s.trim() })); });
  const [presenta, setPresenta] = useState(false);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t.matches('input:not([type=checkbox]), textarea')) return; // ahí manda el deshacer del texto
      const k = e.key.toLowerCase();
      if (k === 'z' && !e.shiftKey) { e.preventDefault(); deshacer(); }
      if (k === 'y' || (k === 'z' && e.shiftKey)) { e.preventDefault(); rehacer(); }
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  }, []);
  if (presenta) return <Presentacion alCerrar={() => setPresenta(false)} />;
  return (
    <div className="editor">
      <header className="barra">
        <button className="solo-icono" aria-label="Volver a mis proyectos" title="Mis proyectos" onClick={() => irA()}><Icono de="atras" /></button>
        <input className="titulo" aria-label="Nombre del proyecto" value={nombre.t ?? p.nombre} maxLength={120} onChange={(e) => nombre.setT(e.target.value)} onBlur={nombre.cerrar} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
        <span className={`guardado ${guardado}`} role="status" title={escribiendo ? 'Pulse Enter o toque fuera de la casilla' : ''}>{guardado === 'fallo' ? 'Sin guardar' : escribiendo ? 'Escribiendo…' : guardado === 'si' ? 'Guardado' : 'Guardando…'}</span>
        <span className="hueco" />
        <button className="solo-icono" aria-label="Deshacer" title="Deshacer (Ctrl+Z)" disabled={!hayAtras} onClick={deshacer}><Icono de="deshacer" /></button>
        <button className="solo-icono" aria-label="Rehacer" title="Rehacer (Ctrl+Y)" disabled={!hayAdelante} onClick={rehacer}><Icono de="rehacer" /></button>
        <SelectorUnidad />
        <button className="principal" onClick={() => setPresenta(true)} disabled={!p.modulos.length} title={p.modulos.length ? '' : 'Primero agregue un mueble'}><Icono de="ojo" />Presentar</button>
      </header>
      {p.ejemplo && <p className="aviso franja" data-ejemplo><b>Proyecto de ejemplo.</b> Muebles, cliente y precios son inventados. Todo lo que descargue sale marcado como ejemplo o borrador.</p>}
      {guardado === 'fallo' && <p className="aviso error franja">No se pudo guardar en este equipo: no hay espacio o el navegador no lo permite. Descargue una copia para no perder el trabajo. <button onClick={() => descargarCopia(p)}>Descargar copia</button> <button onClick={guardarYa}>Intentar de nuevo</button></p>}
      <nav className="pasos-nav" aria-label="Pasos del proyecto">
        {PASOS.map(([k, s], i) => <a key={k} href={`#/${p.id}/${k}`} aria-current={k === paso ? 'step' : undefined}><b>{i + 1}</b>{s}</a>)}
      </nav>
      {paso === 'ambiente' && <Ambiente />}
      {paso === 'diseno' && <Diseno />}
      {paso === 'corte' && <Corte />}
      {paso === 'cotizacion' && <CotizacionVista />}
      {paso === 'entrega' && <Entrega />}
    </div>
  );
}
