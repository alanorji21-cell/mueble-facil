import { useState, type ReactNode } from 'react';
import {
  conBarra, conModoNevera, nichoNevera, type NichoNevera, agregarEntrepanoEn, agregarNivel, agregarZona, alturasEntrepanos, armar, conNivel, motivoImposible, moverCierre, moverDivision, moverEntrepano, puedeDividir, puedePartirNivel, quitarEntrepano, quitarNivel, quitarZona, rangoCierre, rangoDivision, rangoEntrepano, ESPESORES, ESPESORES_CUBIERTA, ESPESORES_DELGADOS, EXTRAIBLES, FICHAS, fichasDe, holgurasDeMarca, LIMITES, MATERIALES, material, mm, zonaNueva, type Extraible, type Modulo, type Nivel, type Trasero, type Zona,
} from '../motor';
import { useAcabados } from '../estado/acabados';
import { configuracionTaller } from '../estado/guardado';
import { decir, useEstado } from '../estado/tienda';
import { fotoDe } from '../tres/texturas';
import { FormaAcabado } from './Acabados';
import { CampoMarca, CamposHolguras, CamposReglas } from './CamposTaller';
import { EditorEquipo, EditorRemate, Talla } from './EditorEquipo';
import { EditorPropio } from './EditorPropio';
import { CampoFicha, CampoMedida, CampoTexto, Icono, Lista, Marca, Opciones, Pasos } from './controles';
import { medida } from '../planos/formato';

export const Bloque = ({ titulo, abierto, children }: { titulo: string; abierto?: boolean; children: ReactNode }) =>
  <details className="bloque" open={abierto}><summary>{titulo}</summary><div>{children}</div></details>;
const redondo = (v: number) => Math.round(v * 10) / 10;
const enMm = (v: number[], actual: number) => [...new Set([...v, actual])].sort((a, b) => a - b).map((e) => [e, `${mm(e)} mm`] as const);

/** Los controles de un mueble, iguales para uno del proyecto y para una familia de la biblioteca. */
export function EditorModulo(q: { m: Modulo; poner(c: Partial<Modulo>): void; talla(c: Partial<Modulo>): void; pieColores?: ReactNode }) {
  if (q.m.tipo === 'equipo') return <EditorEquipo m={q.m} talla={q.talla} />;
  if (q.m.tipo === 'remate') return <EditorRemate m={q.m} poner={q.poner} talla={q.talla} />;
  if (q.m.tipo === 'personalizado') return <EditorPropio {...q} />;
  return <EditorCaja {...q} />;
}

function EditorCaja({ m, poner, talla, pieColores }: { m: Modulo; poner(c: Partial<Modulo>): void; talla(c: Partial<Modulo>): void; pieColores?: ReactNode }) {
  const unidad = useEstado((e) => e.unidad);
  const [sel, setSel] = useState(0), [piso, setPiso] = useState(0), [porque, setPorque] = useState(''), [altura, setAltura] = useState(300);
  const i = Math.min(sel, m.zonas.length - 1), z = m.zonas[i];
  const k = Math.min(piso, z.niveles.length - 1), n = z.niveles[k];
  const calc = armar(m).zonas[i], alto = calc?.niveles[k];
  const L = LIMITES;
  const conHueco = m.zonas.some((q) => q.hueco);
  /** Lo que no se puede construir no se aplica: se explica. */
  const probar = (q: Modulo) => {
    const mal = motivoImposible(m, q);
    setPorque(mal ? `No se hizo el cambio. ${mal}` : '');
    if (!mal) poner({ zonas: q.zonas });
    return !mal;
  };
  const nivel = (c: Partial<Nivel>) => probar(conNivel(m, i, k, c));
  const encimaHayPuertas = z.niveles.slice(k + 1).find((q) => !q.tras)?.contenido === 'puertas';
  /** Si el de abajo ya está detrás de una puerta, este también queda detrás: si no, la puerta se cortaría a la mitad. */
  const sigueDetras = k > 0 && !!z.niveles[k - 1].tras && encimaHayPuertas;
  /** Al cambiar lo que lleva se quita lo que ya no aplica. */
  const lleva = (contenido: Nivel['contenido']) => nivel({
    contenido, tras: (sigueDetras && (contenido === 'abierto' || contenido === 'cajones')) || undefined, sube: undefined, vidrio: undefined, falso: undefined, ciego: undefined, equipo: undefined, panel: undefined, extraible: undefined, platero: undefined, frentes: undefined, cubertero: undefined, tubos: undefined,
    ...(contenido === 'equipo' ? { equipo: (alto?.y1 ?? 0) - (alto?.y0 ?? 0) >= FICHAS.horno_electrico.alto ? 'horno_electrico' : 'microondas' } : contenido === 'extraible' ? { extraible: 'canecas' as const } : {}),
  });
  const zona = (c: Partial<Zona>) => probar({ ...m, zonas: m.zonas.map((q, j) => (j === i ? { ...q, ...c } : q)) });
  const espacios = (cuantos: number) => {
    const zs = cuantos > m.zonas.length ? [...m.zonas, zonaNueva()] : m.zonas.slice(0, cuantos);
    if (probar({ ...m, zonas: zs.map((q) => ({ ...q, ancho: null })) })) setSel(cuantos - 1);
  };
  const alturas = calc && !z.hueco ? alturasEntrepanos(m, i, k) : [];
  const exactas = n.posiciones?.length === n.entrepanos;
  const linea = m.linea, frentes = n.contenido === 'cajones' ? armar(m).piezas.filter((q) => q.rol === 'frenteCajon' && q.abre?.como === 'cajon' && q.abre.cajon.startsWith(`${i}-${k}-`)).map((q) => redondo(q.caja.dy)) : [];
  /** Al cambiar un frente, los demás se reparten lo que queda. */
  const frenteDe = (j: number, v: number) => {
    const total = frentes.reduce((s, x) => s + x, 0), otros = total - frentes[j], queda = total - v;
    if (queda < 40 * (frentes.length - 1)) { setPorque('Ese frente no deja sitio para los otros cajones.'); return; }
    nivel({ frentes: frentes.map((x, q) => redondo(q === j ? v : (x * queda) / otros)) });
  };
  const aperturas: (readonly [Modulo['apertura'], string])[] = [...(linea === 'bajo' || linea === 'torre' ? [['gola', 'Gola'] as const] : linea === 'alto' ? [['larga', 'Sin manija'] as const] : []), ['manija', 'Manija'], ['push', 'Empujando (push)']];
  const dice = (v: number) => `${medida(v, unidad)} ${unidad}`;

  return (
    <>
      <Talla m={m} talla={talla} nota="El alto incluye zócalo y cubierta. El fondo no incluye las puertas." />

      <Bloque titulo="Por dentro" abierto>
        {porque && <p className="aviso error" role="alert">{porque}</p>}
        <Pasos etiqueta="Espacios iguales, de lado a lado" valor={m.zonas.length} min={1} max={8} alCambiar={espacios} />
        {m.zonas.length > 1 && <Opciones etiqueta="Espacio que va a cambiar (de izquierda a derecha)" valor={i} opciones={m.zonas.map((_, q) => [q, String(q + 1)] as const)} alCambiar={(q: number) => { setSel(q); setPiso(0); }} />}
        <div className="acciones">
          <button disabled={!calc || m.zonas.length >= 8} onClick={() => { const no = puedeDividir(m, i); if (no) setPorque(no); else if (probar(agregarZona(m, i))) setSel(i + 1); }}>Partir en dos</button>
          {m.zonas.length > 1 && <button className="peligro" onClick={() => { if (probar(quitarZona(m, i))) setSel(Math.max(0, i - 1)); }}>Quitar espacio</button>}
        </div>
        {m.zonas.length > 1 && calc && (
          <>
            <Marca etiqueta={`Ancho automático${z.ancho === null ? ` (${dice(calc.x1 - calc.x0)})` : ''}`} valor={z.ancho === null} alCambiar={(si) => zona({ ancho: si ? null : Math.round(calc.x1 - calc.x0) })} />
            {z.ancho !== null && <CampoMedida etiqueta="Ancho del espacio, por dentro" valor={z.ancho} min={100} max={3900} alCambiar={(ancho) => zona({ ancho })} />}
            {i < m.zonas.length - 1 && <CampoMedida etiqueta="La división de su derecha queda a (desde el borde izquierdo)" valor={redondo(calc.x1)} min={rangoDivision(m, i)[0]} max={rangoDivision(m, i)[1]} alCambiar={(x) => probar(moverDivision(m, i, x))} />}
          </>
        )}
        <Marca etiqueta="Dejar libre para las piernas" valor={z.hueco} alCambiar={(hueco) => zona({ hueco })} />
        {!z.hueco && (
          <>
            <h3>Niveles, de abajo a arriba</h3>
            {z.niveles.length > 1 && <Opciones etiqueta="Nivel que va a cambiar" valor={k} opciones={z.niveles.map((_, q) => [q, q === 0 ? '1 (abajo)' : String(q + 1)] as const)} alCambiar={(q: number) => setPiso(q)} />}
            <div className="acciones">
              <button disabled={!alto || z.niveles.length >= 12} onClick={() => { const no = puedePartirNivel(m, i, k); if (no) setPorque(no); else if (probar(agregarNivel(m, i, k))) setPiso(k + 1); }}>Agregar nivel encima</button>
              {z.niveles.length > 1 && <button className="peligro" onClick={() => { if (probar(quitarNivel(m, i, k))) setPiso(Math.max(0, k - 1)); }}>Quitar nivel</button>}
            </div>
            {z.niveles.length > 1 && alto && (
              <>
                <Marca etiqueta={`Alto automático${n.alto === null ? ` (${dice(alto.y1 - alto.y0)})` : ''}`} valor={n.alto === null} alCambiar={(si) => nivel({ alto: si ? null : Math.round(alto.y1 - alto.y0) })} />
                {n.alto !== null && <CampoMedida etiqueta="Alto libre del nivel" valor={n.alto} min={60} max={2900} alCambiar={(v) => nivel({ alto: v })} />}
                {k < z.niveles.length - 1 && <CampoMedida etiqueta="El entrepaño fijo de encima queda a (desde el piso del espacio)" valor={redondo(alto.y1 - calc!.y0)} min={rangoCierre(m, i, k)[0]} max={rangoCierre(m, i, k)[1]} alCambiar={(y) => probar(moverCierre(m, i, k, y))} />}
              </>
            )}
            {nichoNevera(m, i, k) && <DeNevera m={m} i={i} k={k} poner={poner} />}
            <Opciones etiqueta="Este nivel lleva" valor={n.contenido} opciones={[['abierto', 'Abierto'], ['puertas', 'Puertas'], ['cajones', 'Cajones'], ['equipo', 'Horno'], ['extraible', 'Extraíble']] as const} alCambiar={lleva} />
            {(encimaHayPuertas || n.tras) && (n.contenido === 'abierto' || n.contenido === 'cajones') && <Marca etiqueta="Queda detrás de la puerta de encima" valor={!!n.tras} alCambiar={(si) => nivel({ tras: si || undefined })} />}
            {n.contenido === 'equipo' && (
              <>
                <Lista etiqueta="Equipo" valor={n.equipo ?? ''} opciones={fichasDe('horno', 'microondas').map(([q, f]) => [q, f.nombre] as const)} alCambiar={(equipo: string) => nivel({ equipo })} />
                <Marca etiqueta="Con panel alrededor (Panel Electro)" valor={!!n.panel} alCambiar={(si) => nivel({ panel: si || undefined })} />
                <p className="nota">Directo hasta 600 mm de ancho del mueble, con refuerzos hasta 630, y más ancho lleva panel siempre.</p>
              </>
            )}
            {n.contenido === 'extraible' && <Lista etiqueta="Extraíble" valor={n.extraible ?? 'canecas'} opciones={(Object.keys(EXTRAIBLES) as Extraible[]).map((q) => [q, EXTRAIBLES[q].nombre] as const)} alCambiar={(extraible) => nivel({ extraible })} />}
            {n.contenido === 'cajones' ? (
              <>
                <Pasos etiqueta="¿Cuántos cajones?" valor={n.cajones} min={1} max={8} alCambiar={(cajones) => nivel({ cajones, frentes: undefined })} />
                {n.cajones > 1 && <Opciones etiqueta="Tamaño" valor={n.frentes ? 'propio' : n.reparto} opciones={[['iguales', 'Iguales'], ['primeroBajo', 'El de arriba más bajo'], ['propio', 'Uno por uno']] as const} alCambiar={(v) => (v === 'propio' ? nivel({ frentes }) : nivel({ reparto: v, frentes: undefined }))} />}
                {n.frentes && frentes.map((v, j) => <CampoMedida key={j} etiqueta={`Frente ${j + 1}${j === 0 ? ' (abajo)' : j === frentes.length - 1 ? ' (arriba)' : ''}`} valor={v} min={40} max={2000} alCambiar={(q) => frenteDe(j, q)} />)}
                <Marca etiqueta="Bandeja de cubiertos en el de arriba" valor={!!n.cubertero} alCambiar={(si) => nivel({ cubertero: si || undefined })} />
              </>
            ) : n.contenido === 'equipo' || n.contenido === 'extraible' ? null : (
              <>
                {n.contenido === 'puertas' && <Opciones etiqueta="¿Cuántas puertas?" valor={n.puertas} opciones={[[1, 'Una'], [2, 'Dos']] as const} alCambiar={(puertas) => nivel({ puertas })} />}
                {n.contenido === 'puertas' && n.puertas === 1 && !n.sube && !n.ciego && <Opciones etiqueta="Bisagras al lado" valor={n.bisagra} opciones={[['izq', 'Izquierdo'], ['der', 'Derecho']] as const} alCambiar={(bisagra) => nivel({ bisagra })} />}
                {n.contenido === 'puertas' && (
                  <>
                    <Lista etiqueta="Las puertas abren" valor={n.sube ?? 'lado'} opciones={[['lado', 'De lado, con bisagras'], ['una', 'Hacia arriba, de una pieza'], ['plegable', 'Hacia arriba, plegable'], ['paralelo', 'Hacia arriba, derecha'], ['piston', 'Hacia arriba, con pistón']] as const} alCambiar={(v) => nivel({ sube: v === 'lado' ? undefined : v })} />
                    <Marca etiqueta="Puertas de vidrio" valor={!!n.vidrio} alCambiar={(si) => nivel({ vidrio: si || undefined })} />
                    <Marca etiqueta="Frente fijo encima de las puertas" valor={!!n.falso} alCambiar={(si) => nivel({ falso: si ? 150 : undefined })} />
                    {n.falso && <CampoMedida etiqueta="Alto del frente fijo" valor={n.falso} min={40} max={600} alCambiar={(falso) => nivel({ falso })} />}
                    <Marca etiqueta="Esquina: un lado lo tapa otro mueble" valor={!!n.ciego} alCambiar={(si) => nivel({ ciego: si ? { lado: 'izq', ancho: Math.round(m.ancho * 0.55) } : undefined })} />
                    {n.ciego && (
                      <>
                        <Opciones etiqueta="Lado tapado" valor={n.ciego.lado} opciones={[['izq', 'Izquierdo'], ['der', 'Derecho']] as const} alCambiar={(lado) => nivel({ ciego: { ...n.ciego!, lado } })} />
                        {n.ciego.puerta ? <CampoMedida etiqueta="Ancho de la puerta" valor={n.ciego.puerta} min={100} max={1200} alCambiar={(puerta) => nivel({ ciego: { ...n.ciego!, puerta } })} />
                          : <CampoMedida etiqueta="Ancho tapado" valor={n.ciego.ancho} min={40} max={2000} alCambiar={(ancho) => nivel({ ciego: { ...n.ciego!, ancho } })} />}
                      </>
                    )}
                  </>
                )}
                <h3>Entrepaños</h3>
                <Pasos etiqueta="¿Cuántos entrepaños?" valor={n.entrepanos} max={12} alCambiar={(entrepanos) => nivel({ entrepanos, posiciones: null })} />
                {n.entrepanos > 0 && <Marca etiqueta="Repartirlos solos" valor={!exactas} alCambiar={(si) => nivel({ posiciones: si || alturas.length !== n.entrepanos ? null : alturas })} />}
                {exactas && alturas.length > 0 && (
                  <>
                    <p className="nota">Altura desde el piso del nivel hasta debajo de cada entrepaño:</p>
                    {alturas.map((v, j) => (
                      <div className="con-quitar" key={j}>
                        <CampoMedida etiqueta={`Entrepaño ${j + 1}`} valor={v} min={rangoEntrepano(m, i, k, j)[0]} max={rangoEntrepano(m, i, k, j)[1]} alCambiar={(y) => probar(moverEntrepano(m, i, k, j, y))} />
                        <button className="solo-icono" aria-label={`Quitar entrepaño ${j + 1}`} onClick={() => probar(quitarEntrepano(m, i, k, j))}><Icono de="borrar" /></button>
                      </div>
                    ))}
                  </>
                )}
                {alto && (
                  <div className="con-quitar">
                    <CampoMedida etiqueta="Poner un entrepaño a esta altura" valor={altura} min={0} max={3000} alCambiar={setAltura} />
                    <button onClick={() => probar(agregarEntrepanoEn(m, i, k, altura))}>Poner</button>
                  </div>
                )}
                <Marca etiqueta="Platero" valor={!!n.platero} alCambiar={(si) => nivel({ platero: si || undefined })} />
                <Marca etiqueta="Tubo para colgar ropa" valor={n.tubo} alCambiar={(tubo) => nivel({ tubo, tubos: undefined, barras: undefined })} />
                {n.tubo && <Marca etiqueta="Dos tubos, uno debajo del otro" valor={n.tubos === 2} alCambiar={(si) => nivel({ tubos: si ? 2 : undefined, barras: si ? n.barras : n.barras?.slice(0, 1) })} />}
                {n.tubo && Array.from({ length: n.tubos ?? 1 }, (_, j) => {
                  const q = armar(m).tubos.find((v) => v.zona === i && v.nivel === k && v.numero === j + 1), fija = n.barras?.[j] ?? null, valor = fija ?? q?.piso;
                  return valor === undefined ? null : (
                    <div className="con-quitar" key={j} data-barra={j + 1}>
                      <CampoMedida etiqueta={`${q ? `Barra ${q.clave}` : `Barra ${j + 1} del nivel`}: altura desde el piso`} valor={valor} min={0} max={5000} alCambiar={(v) => probar(conBarra(m, i, k, j, v))} />
                      {fija === null ? <small>Sale de la regla del taller. Escriba la que pide el cliente.</small> : <button onClick={() => probar(conBarra(m, i, k, j, null))}>Volver a la regla</button>}
                    </div>
                  );
                })}
              </>
            )}
          </>
        )}
      </Bloque>

      {(m.cubierta !== 'ninguna' || m.enMeson) && (
        <Bloque titulo="Estufa o lavaplatos en el mesón" abierto={!!m.enMeson}>
          <Lista etiqueta="En el mesón va" valor={m.enMeson?.ficha ?? ''} opciones={[['', 'Nada'], ...fichasDe('cubierta', 'lavaplatos').map(([q, f]) => [q, f.nombre] as const)]} alCambiar={(ficha: string) => poner({ enMeson: ficha ? { ficha, recorte: null } : undefined, ...(ficha ? { techo: 'amarres' as const } : {}) })} />
          {m.enMeson && (
            <>
              <Marca etiqueta={`Recorte de la ficha (${dice(FICHAS[m.enMeson.ficha].recorte!.ancho)} × ${dice(FICHAS[m.enMeson.ficha].recorte!.fondo)})`} valor={!m.enMeson.recorte} alCambiar={(si) => poner({ enMeson: { ficha: m.enMeson!.ficha, recorte: si ? null : { ...FICHAS[m.enMeson!.ficha].recorte! } } })} />
              {m.enMeson.recorte && (
                <div className="dos">
                  <CampoMedida etiqueta="Ancho del recorte" valor={m.enMeson.recorte.ancho} min={100} max={1500} alCambiar={(ancho) => poner({ enMeson: { ...m.enMeson!, recorte: { ...m.enMeson!.recorte!, ancho } } })} />
                  <CampoMedida etiqueta="Fondo del recorte" valor={m.enMeson.recorte.fondo} min={100} max={800} alCambiar={(fondo) => poner({ enMeson: { ...m.enMeson!, recorte: { ...m.enMeson!.recorte!, fondo } } })} />
                </div>
              )}
            </>
          )}
        </Bloque>
      )}

      <Bloque titulo="Material y color">
        <Muestras etiqueta="Mueble por fuera y por dentro" valor={m.materialCaja} alCambiar={(materialCaja) => poner({ materialCaja })} />
        <Muestras etiqueta="Puertas, frentes y zócalo" valor={m.materialFrente} alCambiar={(materialFrente) => poner({ materialFrente })} />
        {material(m.materialFrente).veta && <Opciones etiqueta="Veta de los frentes" valor={m.vetaFrente} opciones={[['vertical', 'De arriba a abajo'], ['horizontal', 'De lado a lado']] as const} alCambiar={(vetaFrente) => poner({ vetaFrente })} />}
        <Opciones etiqueta="Se abre con" valor={m.apertura} opciones={aperturas} alCambiar={(apertura) => poner({ apertura })} />
        {pieColores}
      </Bloque>

      <Bloque titulo="Cómo se arma">
        <div className="dos">
          <Lista etiqueta="Tablero del mueble" valor={m.espesor} opciones={enMm(ESPESORES, m.espesor)} alCambiar={(espesor) => poner({ espesor, ...(m.trasero === 'embutido' && m.espesorTrasero === m.espesor ? { espesorTrasero: espesor } : {}) })} />
          <Lista etiqueta="Puertas y frentes" valor={m.espesorFrente} opciones={enMm(ESPESORES, m.espesorFrente)} alCambiar={(espesorFrente) => talla({ espesorFrente })} />
        </div>
        {linea && <p className="nota">Se arma con las reglas de la Biblioteca paramétrica. Base, tapa y refuerzos salen de ella.</p>}
        {!linea && !conHueco && <Opciones etiqueta="Se apoya en" valor={m.apoyo} opciones={[['patas', 'Patas'], ['costados', 'Los costados'], ['colgado', 'La pared']] as const} alCambiar={(apoyo) => poner({ apoyo, zocalo: apoyo === 'colgado' ? 0 : m.zocalo || 80, ...(apoyo === 'colgado' ? (m.y > 0 ? {} : { y: 300 }) : { y: 0 }) })} />}
        {linea === 'mueble' && m.tipo === 'closet' && <Marca etiqueta="Maletero aparte, con sus puertas" valor={!!m.maletero} alCambiar={(si) => { const q = { ...m, maletero: si ? { alto: 391, puertas: 2 as const } : undefined }, mal = motivoImposible(m, q); if (mal) decir(mal); else poner({ maletero: q.maletero }); }} />}
        {m.maletero && <CampoMedida etiqueta="Alto del maletero, por dentro" valor={m.maletero.alto} min={100} max={900} alCambiar={(v) => { const q = { ...m, maletero: { ...m.maletero!, alto: v } }, mal = motivoImposible(m, q); if (mal) decir(mal); else poner({ maletero: q.maletero }); }} />}
        {m.apoyo !== 'colgado' && (!linea || linea === 'bajo' || linea === 'torre') && (
          <div className="dos">
            <CampoMedida etiqueta="Alto del zócalo" valor={m.zocalo} min={L.zocalo[0]} max={L.zocalo[1]} alCambiar={(zocalo) => poner({ zocalo })} />
            <CampoMedida etiqueta="Zócalo metido" valor={m.retiroZocalo} min={0} max={150} alCambiar={(retiroZocalo) => poner({ retiroZocalo })} />
          </div>
        )}
        {!linea && <><Lista etiqueta="Base y tapa" valor={m.caja} opciones={[['costados', 'Entre los costados'], ['tapas', 'Completas, sobre los costados']] as const} alCambiar={(caja) => poner({ caja })}
          ayuda={m.caja === 'tapas' && (m.apoyo === 'costados' || conHueco) ? 'Apoyado en los costados, solo la tapa va completa.' : undefined} />
        <Lista etiqueta="Arriba lleva" valor={m.techo} opciones={[['tapa', 'Tapa completa'], ['amarres', 'Dos amarres (para mesón)']] as const} alCambiar={(techo) => poner({ techo })} /></>}
        <Lista etiqueta="Cubierta" valor={m.cubierta} opciones={[['ninguna', 'Sin cubierta'], ['tablero', 'De tablero'], ['piedra', 'De piedra']] as const} alCambiar={(cubierta) => talla({ cubierta })} />
        {m.cubierta !== 'ninguna' && (
          <div className="dos">
            <Lista etiqueta="Espesor de la cubierta" valor={m.espesorCubierta} opciones={enMm(ESPESORES_CUBIERTA, m.espesorCubierta)} alCambiar={(espesorCubierta) => poner({ espesorCubierta })} />
            <CampoMedida etiqueta="Sale al frente" valor={m.vueloCubierta} min={0} max={400} alCambiar={(vueloCubierta) => talla({ vueloCubierta })} />
          </div>
        )}
        <div className="dos">
          <Lista<Trasero> etiqueta="Trasero" valor={m.trasero} opciones={[['ranurado', 'Delgado, en ranura'], ['sobrepuesto', 'Clavado por detrás'], ['embutido', 'Grueso, entre costados'], ['ninguno', 'Sin trasero']] as const}
            alCambiar={(trasero) => poner({ trasero, espesorTrasero: trasero === 'embutido' ? m.espesor : trasero === 'ninguno' ? m.espesorTrasero : m.espesorTrasero > 9 ? 6 : m.espesorTrasero })} />
          {m.trasero !== 'ninguno' && <Lista etiqueta="Espesor del trasero" valor={m.espesorTrasero} opciones={enMm(m.trasero === 'embutido' ? ESPESORES : ESPESORES_DELGADOS, m.espesorTrasero)} alCambiar={(espesorTrasero) => poner({ espesorTrasero })} />}
        </div>
        {(m.tipo === 'bano' || (m.trasero === 'ninguno' && !linea)) && <Marca etiqueta="Hay sifón: los cajones de arriba llevan corte" valor={!!m.sifon} alCambiar={(si) => poner({ sifon: si || undefined })} />}
        <Lista etiqueta="Fondo de los cajones" valor={m.fondoCajon} opciones={[['delgado', 'Delgado, en ranura'], ['grueso', 'Del mismo tablero']] as const} alCambiar={(fondoCajon) => poner({ fondoCajon })} />
      </Bloque>

      <Bloque titulo="Holguras">
        <CampoMarca marca={m.marca ?? 'ninguna'} alCambiar={(marca) => poner({ marca, holguras: { ...m.holguras, ...holgurasDeMarca(marca) } })} />
        <p className="nota">Vienen con las medidas usuales de taller. Cámbielas solo si su herraje lo pide.</p>
        <CamposHolguras h={m.holguras} alCambiar={(c) => poner({ holguras: { ...m.holguras, ...c } })} />
      </Bloque>

      <Bloque titulo="Reglas de taller">
        <p className="nota">Cómo se construye este mueble. Déjelas como están si no está seguro.</p>
        <CamposReglas r={m.reglas} espesor={m.espesor} alCambiar={(c) => poner({ reglas: { ...m.reglas, ...c } })} />
      </Bloque>
    </>
  );
}

export function Muestras({ etiqueta, valor, alCambiar }: { etiqueta: string; valor: string; alCambiar(v: string): void }) {
  const mios = useAcabados(), delProyecto = useEstado((e) => e.proyecto?.acabados);
  const [nuevo, setNuevo] = useState(false), [todos, setTodos] = useState(false), vende = configuracionTaller().acabados;
  // los de la biblioteca y los que trajo el proyecto de otro equipo
  const propios = [...mios, ...(delProyecto ?? []).filter((a) => !mios.some((q) => q.clave === a.clave))];
  return (
    <div className="campo" role="group" aria-label={etiqueta}>
      <span className="etiqueta">{etiqueta}: <b>{material(valor).nombre}</b></span>
      <span className="muestras">
        {[...MATERIALES, ...propios].filter((q) => todos || !vende?.length || vende.includes(q.clave) || q.clave === valor).map((q) => <button type="button" key={q.clave} title={q.nombre} aria-label={q.nombre} aria-pressed={q.clave === valor} onClick={() => { if (q.clave !== valor) alCambiar(q.clave); }}
          style={{ backgroundColor: q.color, backgroundImage: fotoDe(q.clave) ? `url(${fotoDe(q.clave)})` : undefined }} />)}
        <button type="button" className="mas" title="Agregar un acabado propio" aria-label={`Agregar acabado propio para ${etiqueta}`} onClick={() => setNuevo(true)}>+</button>
      </span>
      {!!vende?.length && !todos && <button type="button" className="enlace" onClick={() => setTodos(true)}>Ver también los que no vendo hoy</button>}
      {nuevo && <FormaAcabado alCerrar={() => setNuevo(false)} alGuardar={(a) => { setNuevo(false); alCambiar(a.clave); }} />}
    </div>
  );
}

/** El nicho de la nevera: dónde se apoya y lo que dice su ficha. */
function DeNevera({ m, i, k, poner }: { m: Modulo; i: number; k: number; poner(c: Partial<Modulo>): void }) {
  const q = nichoNevera(m, i, k)!, puedePiso = m.y < 1 && m.zonas.length === 1 && k === 0;
  const con = (c: Partial<NichoNevera>) => poner({ zonas: m.zonas.map((z, a) => (a !== i ? z : { ...z, niveles: z.niveles.map((n, b) => (b === k ? { ...n, nevera: { ...q, ...c } } : n)) })) });
  const campo = (etiqueta: string, c: 'ancho' | 'alto' | 'fondo' | 'arriba' | 'lados' | 'atras', max: number) => <CampoFicha key={c} etiqueta={etiqueta} valor={q[c]} max={max} alCambiar={(v) => con({ [c]: v })} />;
  return (
    <div className="ficha" data-nevera={q.modo}>
      <h4>Nicho de la nevera</h4>
      <Opciones etiqueta="La nevera va" valor={q.modo} opciones={[...(puedePiso || q.modo === 'piso' ? [['piso', 'En el piso'] as const] : []), ['elevada', 'Elevada, sobre la base'] as const]} alCambiar={(modo) => poner({ zonas: conModoNevera(m, i, k, modo) })} />
      {q.modo === 'elevada' && <CampoTexto etiqueta="Por qué va elevada" valor={q.porque} max={160} alCambiar={(porque) => con({ porque })} />}
      <p className="nota">Copie esto de la ficha de la nevera. Mientras falte, no se aprueba para el taller.</p>
      <div className="tres">{campo('Ancho de la nevera', 'ancho', 1500)}{campo('Alto de la nevera', 'alto', 2500)}{campo('Fondo de la nevera', 'fondo', 1200)}</div>
      <div className="tres">{campo('Aire arriba', 'arriba', 500)}{campo('Aire a cada lado', 'lados', 500)}{campo('Aire atrás', 'atras', 500)}</div>
    </div>
  );
}
