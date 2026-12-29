import { useEffect, type ReactNode } from 'react';
import { CONDICIONES_EJEMPLO, laminasPorPreciar, material, MATERIALES, mm, nombreBisagra, nombreRiel, NOMBRE_ESTADO, puntosConfiguracion, quitarMarcas, REFERENCIAS, sinMuestras, TALLER_VACIO, type Configuracion as Datos, type Precios, type PuntoConfiguracion, type Referencia } from '../motor';
import { useAcabados } from '../estado/acabados';
import { guardarDelTaller, refrescarTaller, useDelTaller } from '../estado/configuracion';
import { guardarParametros } from '../estado/parametros';
import { decir } from '../estado/tienda';
import { holgurasDeMarca } from '../motor';
import { fotoDe } from '../tres/texturas';
import { CampoMarca } from './CamposTaller';
import { Ganancia, Impuestos, TransporteInstalacion } from './Comercial';
import { DatosTaller, LogoTaller } from './DatosTaller';
import { CampoMedida, CampoNumero, CampoPlata, CampoTexto, Icono, Marca, Opciones } from './controles';
import { SelectorUnidad } from './SelectorUnidad';

const PISTAS: Record<Referencia, string> = { bisagra: 'Marca, línea y ángulo', riel: 'Marca, línea y carga', manija: 'Modelo y largo', gola: 'Marca y acabado', pata: 'Modelo y altura', piston: 'Marca y fuerza', tubo: 'Tubo ovalado o redondo, y su soporte', union: 'Tornillo, minifix, tarugo…', cuelgue: 'Marca y carga por mueble', canto: 'Marca y calibre' };

/** Lo que el taller llena una vez antes de cotizar de verdad. */
export function Configuracion() {
  const t = useDelTaller(), { precios: p, config: c, parametros } = t, taller = t.taller ?? TALLER_VACIO, propios = useAcabados();
  useEffect(refrescarTaller, []);
  const puntos = puntosConfiguracion(t), listos = puntos.filter((q) => q.estado === 'listo').length;
  const guardar = (x: Parameters<typeof guardarDelTaller>[0]) => { if (!guardarDelTaller(x)) decir('No se pudo guardar: el navegador no tiene espacio.'); };
  const config = (x: Partial<Datos>) => guardar({ config: { ...c, ...x } });
  const ajuste = (x: Partial<Datos['ajustes']>) => config({ ajustes: { ...c.ajustes, ...x } });
  const precio = (x: Partial<Precios>) => guardar({ precios: quitarMarcas(p, { ...p, ...x }) });
  const plata = (clave: string, donde: 'laminas' | 'accesorios', nombre: string) => <CampoPlata key={clave} etiqueta={nombre} ayuda={p.muestra?.includes(`${donde}.${clave}`) ? 'Precio de ejemplo' : undefined} valor={p[donde][clave] ?? 0} max={1e10} alCambiar={(v) => precio({ [donde]: { ...p[donde], [clave]: v } })} />;
  const confirmar = (k: 'lamina' | 'corte') => (c.confirmado.includes(k) ? <p className="nota">Confirmado por el taller.</p> : <button onClick={() => config({ confirmado: [...c.confirmado, k] })}>{k === 'lamina' ? 'Esta es mi lámina' : 'Así corto yo'}</button>);
  const parte = (id: PuntoConfiguracion, ...hijos: ReactNode[]) => {
    const q = puntos.find((x) => x.id === id)!;
    return (
      <section key={id} id={`punto-${id}`} className="punto" data-punto-config={id} data-estado={q.estado}>
        <h2>{puntos.indexOf(q) + 1}. {q.titulo} <span className={`estado ${q.estado}`}>{NOMBRE_ESTADO[q.estado]}</span></h2>
        {q.falta.length > 0 && <ul className="faltan">{q.falta.map((s) => <li key={s}>{s}</li>)}</ul>}
        {hijos.map((h, i) => <div className="bloque-punto" key={i}>{h}</div>)}
      </section>
    );
  };
  const acabados = c.acabados ?? [], delgadas = acabados.map((k) => `${k}|${parametros.espesorTrasero}`);
  const deLamina = (k: string) => { const [m, e] = k.split('|'); return plata(k, 'laminas', `${material(m).nombre} de ${mm(Number(e))} mm`); };
  const herrajes = [nombreBisagra(parametros.marca, 'recta', false), nombreBisagra(parametros.marca, 'semiacodada', false), nombreRiel(parametros.marca, 450, false), nombreRiel(parametros.marca, 500, false), 'Manija', 'Soporte de entrepaño', 'Pata niveladora', 'Soporte de tubo', 'Herraje de cuelgue para alto', 'Perfil gola L', 'Perfil gola C', 'Escuadra de gola', 'Fijación de gola', 'Cubierta de piedra'];
  return (
    <div className="inicio">
      <header><h1>Configuración inicial</h1><SelectorUnidad /></header>
      <main className="configuracion">
        <div className="titulo-fila"><button onClick={() => { window.location.hash = '#/'; }}><Icono de="atras" />Mis proyectos</button></div>
        <p className="nota">Llénela con los datos de su taller antes de la primera cotización de verdad. Se guarda sola, solo en este equipo, y pasa a cada proyecto nuevo. A uno que ya existe se la lleva con «Usar la configuración de mi taller», en «Cotización».</p>
        <p className={`aviso${listos === puntos.length ? ' bien' : ''}`} data-resumen><b>{listos} de {puntos.length} puntos listos.</b> {listos === puntos.length ? 'Puede cotizar con sus datos.' : 'Con puntos pendientes puede diseñar, pero las propuestas pueden salir como borrador.'}</p>
        <ol className="indice">{puntos.map((q) => <li key={q.id}><button onClick={() => document.getElementById(`punto-${q.id}`)?.scrollIntoView({ block: 'start' })}>{q.titulo}</button><span className={`estado ${q.estado}`}>{NOMBRE_ESTADO[q.estado]}</span></li>)}</ol>

        {parte('datos', <DatosTaller taller={taller} alCambiar={(x) => guardar({ taller: { ...taller, ...x } })} />)}
        {parte('logo', <LogoTaller taller={taller} alCambiar={(x) => guardar({ taller: { ...taller, ...x } })} />, !taller.logo && <Marca etiqueta="Mi taller no usa logo" valor={c.sinLogo} alCambiar={(sinLogo) => config({ sinLogo })} />)}
        {parte('condiciones', <>
          <CampoTexto etiqueta="Condiciones para las propuestas nuevas" varias max={2000} valor={c.condiciones} pista="Forma de pago, tiempo de entrega, qué incluye y qué no" alCambiar={(condiciones) => config({ condiciones })} />
          {!c.condiciones && <button onClick={() => config({ condiciones: CONDICIONES_EJEMPLO })}>Poner unas de ejemplo para cambiarlas</button>}
          <CampoNumero etiqueta="Sus propuestas valen por" unidad="días" entero min={1} max={365} valor={c.validez} alCambiar={(validez) => config({ validez })} />
        </>)}
        {parte('precios',
          !!p.muestra?.length && <button onClick={() => guardar({ precios: sinMuestras(p) })}>Quitar los precios de ejemplo</button>,
          <><h3>Tableros, por lámina</h3>{acabados.length ? <div className="tres">{[...new Set([...laminasPorPreciar(t), ...delgadas])].map(deLamina)}</div> : <p className="nota">Primero marque en el punto 5 los acabados que vende.</p>}
            <p className="nota">Las delgadas son para traseros y fondos de cajón: ponga las que use. El tablero RH lleva su propio precio, que se pide en el proyecto donde se use.</p></>,
          <><h3>Canto, por metro</h3><div className="tres"><CampoPlata etiqueta="Canto delgado" valor={p.cantoCajaMetro} max={1e8} alCambiar={(cantoCajaMetro) => precio({ cantoCajaMetro })} /><CampoPlata etiqueta="Canto grueso" valor={p.cantoFrenteMetro} max={1e8} alCambiar={(cantoFrenteMetro) => precio({ cantoFrenteMetro })} /></div></>,
          <><h3>Herrajes que más se usan, por unidad</h3><div className="tres">{herrajes.map((n) => plata(n, 'accesorios', n))}</div><p className="nota">El riel va por par, y los perfiles y la piedra por metro. Deje en cero lo que no use. Los que falten se piden en la cotización del proyecto donde salgan.</p></>)}
        {parte('acabados', <>
          <span className="muestras" role="group" aria-label="Acabados que vende">{[...MATERIALES, ...propios].map((q) => { const si = acabados.includes(q.clave); return <button type="button" key={q.clave} title={q.nombre} aria-label={q.nombre} aria-pressed={si} onClick={() => config({ acabados: si ? acabados.filter((k) => k !== q.clave) : [...acabados, q.clave] })} style={{ backgroundColor: q.color, backgroundImage: fotoDe(q.clave) ? `url(${fotoDe(q.clave)})` : undefined }} />; })}</span>
          <p><b>{acabados.length ? `Vende: ${acabados.map((k) => material(k).nombre).join(', ')}.` : 'Todavía no ha marcado ninguno.'}</b> Toque los que tiene o consigue hoy. Los que no están aquí se agregan en <a href="#/biblioteca">Mi biblioteca</a>, en «Mis acabados».</p>
        </>)}
        {parte('lamina', <div className="tres"><CampoMedida etiqueta="Largo de lámina" valor={c.ajustes.laminaLargo} min={500} max={6000} alCambiar={(laminaLargo) => ajuste({ laminaLargo })} /><CampoMedida etiqueta="Ancho de lámina" valor={c.ajustes.laminaAncho} min={500} max={6000} alCambiar={(laminaAncho) => ajuste({ laminaAncho })} /></div>, confirmar('lamina'), <p className="nota">Un proyecto usa un solo formato de lámina para todos los tableros. Si compra dos, ponga el que más usa.</p>)}
        {parte('herrajes', <CampoMarca marca={parametros.marca} alCambiar={(marca) => { if (!guardarParametros({ ...parametros, marca, holguras: { ...parametros.holguras, ...holgurasDeMarca(marca) } })) decir('No se pudo guardar: el navegador no tiene espacio.'); }} />,
          <div className="dos">{(Object.keys(REFERENCIAS) as Referencia[]).map((k) => <CampoTexto key={k} etiqueta={REFERENCIAS[k]} valor={c.referencias[k] ?? ''} max={120} pista={PISTAS[k]} alCambiar={(v) => config({ referencias: { ...c.referencias, [k]: v } })} />)}</div>,
          <p className="nota">Cópielas de la factura o de la caja. Salen en el PDF del taller. La marca cambia el espacio que deja el riel: confírmelo con la ficha.</p>)}
        {parte('corte', <>
          <div className="tres">
            <CampoMedida etiqueta="Refilado, los dos lados" valor={c.ajustes.refilado} min={0} max={200} paso={5} alCambiar={(refilado) => ajuste({ refilado })} />
            <CampoNumero etiqueta="Corte de la sierra" unidad="mm" valor={c.ajustes.sierra} min={0} max={20} paso={0.5} alCambiar={(sierra) => ajuste({ sierra })} />
            <CampoNumero etiqueta="Desperdicio" unidad="%" valor={c.ajustes.desperdicio} min={0} max={100} alCambiar={(desperdicio) => ajuste({ desperdicio })} />
            <CampoNumero etiqueta="Espesor del canto delgado" unidad="mm" valor={c.ajustes.cantoCaja} min={0} max={5} paso={0.05} alCambiar={(cantoCaja) => ajuste({ cantoCaja })} />
            <CampoNumero etiqueta="Espesor del canto grueso" unidad="mm" valor={c.ajustes.cantoFrente} min={0} max={5} paso={0.5} alCambiar={(cantoFrente) => ajuste({ cantoFrente })} />
          </div>
          <Opciones etiqueta="El tablero se cobra" valor={c.ajustes.cobrar} opciones={[['area', 'Por lo que se usa, más desperdicio'], ['laminas', 'Por láminas completas']] as const} alCambiar={(cobrar) => ajuste({ cobrar })} />
        </>, confirmar('corte'), <p className="nota">Espesores, holguras y manera de armar están en <a href="#/parametros">Parámetros del taller</a>. La lámina y el corte pasan a los proyectos cuando los dos estén confirmados.</p>)}
        {parte('costos', <div className="tres"><CampoPlata etiqueta="Mano de obra por módulo" valor={p.manoObraModulo} max={1e10} alCambiar={(manoObraModulo) => precio({ manoObraModulo })} /><CampoPlata etiqueta="Mano de obra general" valor={p.manoObraFija} max={1e10} alCambiar={(manoObraFija) => precio({ manoObraFija })} /></div>, <TransporteInstalacion p={p} alCambiar={precio} />)}
        {parte('utilidad', <Ganancia p={p} alCambiar={precio} />, <Impuestos p={p} alCambiar={precio} />)}
      </main>
    </div>
  );
}
