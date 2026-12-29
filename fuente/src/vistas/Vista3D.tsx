import { useEffect, useRef, useState } from 'react';
import { ajustarPosicion, nombreLibre, nuevoId, paredDe, paredes, tomas, type Proyecto, type VistaGuardada } from '../motor';
import { cambiar, cambiarModulo, decir, empezarGesto, seleccionar, terminarGesto, verEstado } from '../estado/tienda';
import { Escena, type OpcionesVista } from '../tres/escena';
import { UnidadDibujo } from '../planos/dibujo';
import { Frontal, Planta } from '../planos/Planos';
import { useTexto } from './controles';

const EVENTOS = {
  alTocar: seleccionar,
  alEmpezar: empezarGesto,
  alSoltar: terminarGesto,
  alMover(id: string, x: number, z: number) {
    const p = verEstado().proyecto;
    if (p) cambiarModulo(id, (m) => ajustarPosicion(m, { x, z }, p.modulos, p.ambiente));
  },
};

export function Vista3D({ proyecto, opciones, girando = false, alMirar, guarda = false }: {
  proyecto: Proyecto; opciones: OpcionesVista; girando?: boolean;
  /** Una vista guardada también dice cómo van las puertas. */
  alMirar?(f: VistaGuardada['frentes']): void;
  /** Deja guardar y quitar vistas. */
  guarda?: boolean;
}) {
  const caja = useRef<HTMLDivElement>(null);
  const escena = useRef<Escena | null>(null);
  const [falla, setFalla] = useState(false), [activa, setActiva] = useState('');
  useEffect(() => {
    try { escena.current = new Escena(caja.current!, EVENTOS, () => setFalla(true)); } catch { setFalla(true); return; }
    return () => { escena.current?.destruir(); escena.current = null; };
  }, [falla]); // al reintentar se arma de nuevo
  useEffect(() => { escena.current?.actualizar(proyecto, opciones); }, [proyecto, opciones, falla]);
  useEffect(() => { escena.current?.girarSola(girando); }, [girando]);
  if (falla) {
    const a = proyecto.ambiente, con = paredes(a).filter((w) => proyecto.modulos.some((m) => paredDe(m, a).id === w.id));
    return (
      <div className="sin-3d">
        <p className="aviso">Este equipo no puede mostrar el 3D en este momento. Estos dibujos son del mismo diseño, con las mismas medidas. <button onClick={() => setFalla(false)}>Volver a intentar</button></p>
        <UnidadDibujo value={opciones.enCm ? 'cm' : 'mm'}>
          {(con.length ? con : paredes(a).slice(0, 1)).map((w) => <figure key={w.id}><figcaption>{w.nombre}</figcaption><Frontal proyecto={proyecto} medidas={opciones.medidas || !opciones.presentacion} materiales={opciones.materiales} pared={w.id} porDentro={opciones.frentes !== 'cerrados'} /></figure>)}
          <figure><figcaption>Desde arriba</figcaption><Planta proyecto={proyecto} medidas={opciones.medidas || !opciones.presentacion} materiales={opciones.materiales} /></figure>
        </UnidadDibujo>
      </div>
    );
  }
  const guardar = () => {
    const c = escena.current?.verCamara();
    if (!c) return;
    const id = nuevoId(), nombre = nombreLibre('Vista', proyecto.vistas.map((v) => v.nombre));
    cambiar((p) => ({ ...p, vistas: [...p.vistas, { id, nombre, ...c, frentes: opciones.frentes }] }));
    setActiva(`vista:${id}`);
    decir(`Quedó guardada como «${nombre}». Ahí mismo le puede cambiar el nombre.`);
  };
  const renombrar = (id: string, nombre: string) => { if (nombre.trim()) cambiar((p) => ({ ...p, vistas: p.vistas.map((v) => (v.id === id ? { ...v, nombre: nombre.trim() } : v)) })); };
  const listas = alMirar ? tomas(proyecto).filter((t) => t.id.startsWith(guarda ? 'vista:' : 'pared:') || t.id.startsWith('vista:')) : [];
  return (
    <div className="tres-d">
      <div ref={caja} className="tres-d-lienzo" data-vista="3d" />
      {alMirar && (
        <div className="vistas" role="group" aria-label="Vistas del proyecto">
          {guarda && <button onClick={guardar}>Guardar vista</button>}
          {listas.map((t) => (
            <span key={t.id}>
              <button aria-pressed={activa === t.id} onClick={() => { setActiva(t.id); alMirar(t.frentes); escena.current?.mirar(t.camara); }}>{t.nombre}</button>
              {guarda && activa === t.id && <>
                <NombreVista nombre={t.nombre} alCambiar={(s) => renombrar(t.id.slice(6), s)} />
                <button aria-label={`Quitar ${t.nombre}`} onClick={() => cambiar((p) => ({ ...p, vistas: p.vistas.filter((v) => `vista:${v.id}` !== t.id) }))}>×</button>
              </>}
            </span>
          ))}
        </div>
      )}
      <div className="encuadres" role="group" aria-label="Desde dónde mirar">
        {([['esquina', 'Todo'], ['frente', 'Frente'], ['derecha', 'Lado'], ['arriba', 'Arriba']] as const).map(([k, s]) => <button key={k} onClick={() => escena.current?.encuadrar(k)}>{s}</button>)}
      </div>
    </div>
  );
}

function NombreVista({ nombre, alCambiar }: { nombre: string; alCambiar(s: string): void }) {
  const n = useTexto(nombre, alCambiar);
  return <input aria-label={`Nombre de ${nombre}`} value={n.t ?? nombre} maxLength={40} size={8} onChange={(e) => n.setT(e.target.value)} onBlur={n.cerrar} onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }} />;
}
