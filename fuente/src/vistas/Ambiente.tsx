import type { ReactNode } from 'react';
import {
  LIMITES_AMBIENTE, NOMBRE_OBSTACULO, NOMBRE_PUNTO, nuevaAbertura, nuevoObstaculo, nuevoPunto, paredes, revisarAmbiente, revisarAperturas, revisarCuarto,
  type Abertura, type Ambiente as TipoAmbiente, type Obstaculo, type Punto,
} from '../motor';
import { cambiar, useEstado, useProyecto } from '../estado/tienda';
import { CampoMedida, CampoTexto, Icono, Lista, Opciones } from './controles';
import { UnidadDibujo } from '../planos/dibujo';
import { Planta } from '../planos/Planos';

const ESQUINAS = [['fondo-izquierda', 'Fondo izquierda'], ['fondo-derecha', 'Fondo derecha'], ['entrada-izquierda', 'Entrada izquierda'], ['entrada-derecha', 'Entrada derecha']] as const;

export function Ambiente() {
  const p = useProyecto();
  const u = useEstado((e) => e.unidad);
  const L = LIMITES_AMBIENTE, a = p.ambiente;
  const poner = (c: Partial<TipoAmbiente>) => cambiar((q) => ({ ...q, ambiente: { ...q.ambiente, ...c } }));
  const cliente = (c: Partial<typeof p.cliente>) => cambiar((q) => ({ ...q, cliente: { ...q.cliente, ...c } }));
  const problemas = [...revisarCuarto(a), ...revisarAmbiente(p), ...revisarAperturas(p)];
  const muros = paredes(a).map((w) => [w.id, w.nombre] as const);
  // si la pared ya no existe se muestra igual, para que se pueda cambiar
  const listaMuros = (id: string) => (muros.some(([k]) => k === id) ? muros : [...muros, [id, 'Pared que ya no existe'] as const]);
  const abertura = (id: string, c: Partial<Abertura>) => poner({ aberturas: a.aberturas.map((o) => (o.id === id ? { ...o, ...c } : o)) });
  const obstaculo = (id: string, c: Partial<Obstaculo>) => poner({ obstaculos: a.obstaculos.map((o) => (o.id === id ? { ...o, ...c } : o)) });
  const punto = (id: string, c: Partial<Punto>) => poner({ puntos: a.puntos.map((o) => (o.id === id ? { ...o, ...c } : o)) });
  const e = a.entrante;
  return (
    <main className="hoja dos-columnas">
      <section>
        <h2>Medidas del ambiente</h2>
        <Opciones etiqueta="Forma" valor={e ? 'L' : 'recta'} opciones={[['recta', 'Rectangular'], ['L', 'En L']] as const} alCambiar={(v) => poner({ entrante: v === 'L' ? { esquina: 'fondo-derecha', ancho: Math.round(a.ancho * 0.4), fondo: Math.round(a.fondo * 0.4) } : null })} />
        <div className="tres">
          <CampoMedida etiqueta="Ancho" valor={a.ancho} min={L.ancho[0]} max={L.ancho[1]} alCambiar={(ancho) => poner({ ancho })} />
          <CampoMedida etiqueta="Fondo" valor={a.fondo} min={L.fondo[0]} max={L.fondo[1]} alCambiar={(fondo) => poner({ fondo })} />
          <CampoMedida etiqueta="Alto" valor={a.alto} min={L.alto[0]} max={L.alto[1]} alCambiar={(alto) => poner({ alto })} />
        </div>
        {e && (
          <>
            <Lista etiqueta="Esquina que le falta al cuarto" valor={e.esquina} opciones={ESQUINAS} alCambiar={(esquina) => poner({ entrante: { ...e, esquina } })} />
            <div className="dos">
              <CampoMedida etiqueta="Ancho que le falta" valor={e.ancho} min={100} max={a.ancho - 100} alCambiar={(ancho) => poner({ entrante: { ...e, ancho } })} />
              <CampoMedida etiqueta="Fondo que le falta" valor={e.fondo} min={100} max={a.fondo - 100} alCambiar={(fondo) => poner({ entrante: { ...e, fondo } })} />
            </div>
          </>
        )}
        <p className="nota">Mida libre de guardaescobas, en la parte más angosta. Si las paredes no son parejas, use la medida menor.</p>
        {problemas.map((q) => <p key={q.texto} className={`aviso ${q.nivel}`}>{q.texto}</p>)}

        <h2>Puertas y ventanas</h2>
        <p className="nota">Mirando la pared de frente, la distancia va desde su esquina izquierda.</p>
        {a.aberturas.map((o, i) => (
          <Ficha key={o.id} titulo={`${o.tipo === 'puerta' ? 'Puerta' : 'Ventana'} ${a.aberturas.slice(0, i + 1).filter((q) => q.tipo === o.tipo).length}`} alQuitar={() => poner({ aberturas: a.aberturas.filter((q) => q.id !== o.id) })}>
            <Lista etiqueta="Pared" valor={o.pared} opciones={listaMuros(o.pared)} alCambiar={(pared: string) => abertura(o.id, { pared })} />
            <div className="dos">
              <CampoMedida etiqueta="Desde la esquina" valor={o.desde} max={20000} alCambiar={(desde) => abertura(o.id, { desde })} />
              <CampoMedida etiqueta="Ancho" valor={o.ancho} min={100} max={10000} alCambiar={(ancho) => abertura(o.id, { ancho })} />
              <CampoMedida etiqueta="Alto" valor={o.alto} min={100} max={6000} alCambiar={(alto) => abertura(o.id, { alto })} />
              {o.tipo === 'ventana' ? <CampoMedida etiqueta="Altura desde el piso" valor={o.alfeizar} max={5000} alCambiar={(alfeizar) => abertura(o.id, { alfeizar })} />
                : <Lista etiqueta="Abre" valor={o.apertura} opciones={[['adentro', 'Hacia adentro'], ['afuera', 'Hacia afuera'], ['corrediza', 'Corrediza']] as const} alCambiar={(apertura) => abertura(o.id, { apertura })} />}
              {o.tipo === 'puerta' && o.apertura !== 'corrediza' && <Lista etiqueta="Bisagras" valor={o.bisagra} opciones={[['izq', 'A la izquierda'], ['der', 'A la derecha']] as const} alCambiar={(bisagra) => abertura(o.id, { bisagra })} />}
            </div>
          </Ficha>
        ))}
        <div className="acciones">
          <button onClick={() => poner({ aberturas: [...a.aberturas, nuevaAbertura(a, 'puerta')] })}>Agregar puerta</button>
          <button onClick={() => poner({ aberturas: [...a.aberturas, nuevaAbertura(a, 'ventana')] })}>Agregar ventana</button>
        </div>

        <h2>Columnas, vigas y obstáculos</h2>
        {a.obstaculos.map((o) => (
          <Ficha key={o.id} titulo={o.nombre} alQuitar={() => poner({ obstaculos: a.obstaculos.filter((q) => q.id !== o.id) })}>
            <CampoTexto etiqueta="Nombre" max={40} valor={o.nombre} alCambiar={(s) => { if (s.trim()) obstaculo(o.id, { nombre: s.trim() }); }} />
            <div className="tres">
              <CampoMedida etiqueta="Ancho" valor={o.ancho} min={10} max={20000} alCambiar={(ancho) => obstaculo(o.id, { ancho })} />
              <CampoMedida etiqueta="Fondo" valor={o.fondo} min={10} max={20000} alCambiar={(fondo) => obstaculo(o.id, { fondo })} />
              <CampoMedida etiqueta="Alto" valor={o.alto} min={10} max={6000} alCambiar={(alto) => obstaculo(o.id, { alto })} />
              <CampoMedida etiqueta="Desde la izquierda" valor={o.x} max={20000} alCambiar={(x) => obstaculo(o.id, { x })} />
              <CampoMedida etiqueta="Desde el fondo" valor={o.z} max={20000} alCambiar={(z) => obstaculo(o.id, { z })} />
              <CampoMedida etiqueta="Desde el piso" valor={o.y} max={6000} alCambiar={(y) => obstaculo(o.id, { y })} />
            </div>
          </Ficha>
        ))}
        <div className="acciones">{(['columna', 'viga', 'otro'] as const).map((t) => <button key={t} onClick={() => poner({ obstaculos: [...a.obstaculos, nuevoObstaculo(a, t)] })}>Agregar {t === 'otro' ? 'otro obstáculo' : NOMBRE_OBSTACULO[t].toLowerCase()}</button>)}</div>

        <h2>Electricidad, agua, desagüe y gas</h2>
        {a.puntos.map((o) => (
          <Ficha key={o.id} titulo={NOMBRE_PUNTO[o.tipo]} alQuitar={() => poner({ puntos: a.puntos.filter((q) => q.id !== o.id) })}>
            <Lista etiqueta="Pared" valor={o.pared} opciones={listaMuros(o.pared)} alCambiar={(pared: string) => punto(o.id, { pared })} />
            <div className="dos">
              <CampoMedida etiqueta="Desde la esquina" valor={o.desde} max={20000} alCambiar={(desde) => punto(o.id, { desde })} />
              <CampoMedida etiqueta="Altura desde el piso" valor={o.altura} max={6000} alCambiar={(altura) => punto(o.id, { altura })} />
            </div>
          </Ficha>
        ))}
        <div className="acciones">{(['electricidad', 'agua', 'desague', 'gas'] as const).map((t) => <button key={t} onClick={() => poner({ puntos: [...a.puntos, nuevoPunto(a, t)] })}>Agregar {NOMBRE_PUNTO[t].toLowerCase()}</button>)}</div>

        <h2>Cliente</h2>
        <CampoTexto etiqueta="Nombre" valor={p.cliente.nombre} alCambiar={(nombre) => cliente({ nombre })} />
        <div className="dos">
          <CampoTexto etiqueta="Teléfono" tipo="tel" valor={p.cliente.telefono} alCambiar={(telefono) => cliente({ telefono })} />
          <CampoTexto etiqueta="Dirección" valor={p.cliente.direccion} alCambiar={(direccion) => cliente({ direccion })} />
        </div>
        <CampoTexto etiqueta="Notas (salen en el PDF del cliente)" varias max={1500} valor={p.notas} alCambiar={(notas) => cambiar((q) => ({ ...q, notas }))} />
        <a className="boton principal" href={`#/${p.id}/diseno`}>Seguir al diseño</a>
      </section>
      <section className="lienzo-fijo"><UnidadDibujo value={u}><Planta proyecto={p} medidas materiales /></UnidadDibujo></section>
    </main>
  );
}

const Ficha = ({ titulo, alQuitar, children }: { titulo: string; alQuitar(): void; children: ReactNode }) => (
  <fieldset className="objeto"><legend>{titulo}</legend>{children}
    <button className="peligro" aria-label={`Quitar ${titulo}`} onClick={alQuitar}><Icono de="borrar" />Quitar</button></fieldset>
);
