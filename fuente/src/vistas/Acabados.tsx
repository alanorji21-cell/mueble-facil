import { useRef, useState } from 'react';
import { acabadoNuevo, type Acabado } from '../motor';
import { agregarAcabados, quitarAcabado, useAcabados } from '../estado/acabados';
import { usePropias } from '../estado/biblioteca';
import { decir } from '../estado/tienda';
import { achicarImagen, colorMedio } from '../exportar/archivos';
import { Dialogo, Icono, Marca } from './controles';

export const fondoDe = (a: { color: string; imagen?: string | null }) => ({ backgroundColor: a.color, backgroundImage: a.imagen ? `url(${a.imagen})` : undefined });

/** Crear un acabado, o cambiar uno: el cambio queda como acabado nuevo. */
export function FormaAcabado({ de, alCerrar, alGuardar }: { de?: Acabado; alCerrar(): void; alGuardar(a: Acabado): void }) {
  const [a, setA] = useState({ nombre: de?.nombre ?? '', color: de?.color ?? '#c9b79c', veta: de?.veta ?? false, imagen: de?.imagen ?? null });
  const foto = useRef<HTMLInputElement>(null);
  const poner = async (f: File | undefined) => {
    if (!f) return;
    try { const imagen = await achicarImagen(f, 512); const color = await colorMedio(imagen); setA((q) => ({ ...q, imagen, color })); } catch { decir('Esa imagen no se pudo leer.'); }
  };
  const guardar = () => {
    const n = acabadoNuevo(a);
    if (!agregarAcabados([n])) { decir('No se pudo guardar: el navegador no tiene espacio.'); return; }
    alGuardar(n);
  };
  return (
    <Dialogo titulo={de ? 'Cambiar acabado' : 'Acabado propio'} alCerrar={alCerrar}>
      <form onSubmit={(e) => { e.preventDefault(); if (a.nombre.trim()) guardar(); }}>
        <div className="campo"><label htmlFor="acabado-nombre">Nombre del acabado</label><span className="entrada"><input id="acabado-nombre" autoFocus maxLength={40} value={a.nombre} placeholder="Ej.: Verde oliva mate" onChange={(e) => setA({ ...a, nombre: e.target.value })} /></span></div>
        <div className="acabado-muestra"><span style={fondoDe(a)} />
          <div>
            <label className="marca">Color <input type="color" value={a.color} onChange={(e) => setA({ ...a, color: e.target.value })} /></label>
            <span className="acciones"><button type="button" onClick={() => foto.current?.click()}>{a.imagen ? 'Cambiar foto' : 'Poner foto de la lámina'}</button>{a.imagen && <button type="button" onClick={() => setA({ ...a, imagen: null })}>Quitar foto</button>}</span>
          </div>
          <input ref={foto} type="file" accept="image/*" hidden aria-label="Foto del acabado" onChange={(e) => { void poner(e.target.files?.[0]); e.target.value = ''; }} />
        </div>
        <Marca etiqueta="Tiene veta (no se gira al cortar)" valor={a.veta} alCambiar={(veta) => setA({ ...a, veta })} />
        <p className="nota">Si pone foto, que la veta vaya de abajo hacia arriba.{de && ' Lo ya diseñado con el acabado anterior no cambia.'}</p>
        <div className="botones fin"><button type="button" onClick={alCerrar}>Cancelar</button><button className="principal" disabled={!a.nombre.trim()}>Guardar acabado</button></div>
      </form>
    </Dialogo>
  );
}

/** Los acabados del taller, en la biblioteca. */
export function MisAcabados() {
  const l = useAcabados(), familias = usePropias();
  const [forma, setForma] = useState<null | 'nuevo' | Acabado>(null);
  const usan = (a: Acabado) => familias.filter((f) => f.modulo.materialCaja === a.clave || f.modulo.materialFrente === a.clave).map((f) => f.nombre);
  const quitar = (a: Acabado) => {
    const u = usan(a);
    if (u.length) decir(`No se quitó: lo usa ${u.length === 1 ? 'la familia' : 'las familias'} ${u.join(', ')}.`);
    else if (quitarAcabado(a.clave)) decir(`Se quitó «${a.nombre}». Los proyectos que ya lo usan lo conservan.`);
  };
  return (
    <>
      <div className="titulo-fila"><h2>Mis acabados</h2><span className="hueco" /><button onClick={() => setForma('nuevo')}>Agregar acabado</button></div>
      {l.length ? <ul className="acabados" data-lista="acabados">{l.map((a) => (
        <li key={a.clave}><span style={fondoDe(a)} /><strong>{a.nombre}</strong><small>{a.veta ? 'Con veta' : 'Sin veta'}</small>
          <span className="acciones"><button onClick={() => setForma(a)} aria-label={`Cambiar ${a.nombre}`}>Cambiar</button><button className="solo-icono peligro" aria-label={`Quitar ${a.nombre}`} onClick={() => quitar(a)}><Icono de="borrar" /></button></span></li>
      ))}</ul> : <p className="vacio">Agregue los colores o maderas que usted vende y no están en la lista. Aparecen al escoger el material de cualquier mueble.</p>}
      {forma && <FormaAcabado de={forma === 'nuevo' ? undefined : forma} alCerrar={() => setForma(null)} alGuardar={(n) => { if (forma !== 'nuevo' && !usan(forma).length) quitarAcabado(forma.clave); setForma(null); decir(`«${n.nombre}» quedó guardado.`); }} />}
    </>
  );
}
