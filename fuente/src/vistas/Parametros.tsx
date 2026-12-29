import { ESPESORES, ESPESORES_CUBIERTA, ESPESORES_DELGADOS, holgurasDeMarca, mm, PARAMETROS, type Medidas, type Parametros as Datos } from '../motor';
import { guardarParametros, useParametros } from '../estado/parametros';
import { decir } from '../estado/tienda';
import { CampoMarca, CamposHolguras, CamposReglas } from './CamposTaller';
import { CampoMedida, Icono, Lista, Opciones } from './controles';
import { SelectorUnidad } from './SelectorUnidad';

const en = (l: number[]) => l.map((e) => [e, `${mm(e)} mm`] as const);

/** Cómo trabaja el taller: una sola vez, para todos los proyectos. */
export function Parametros() {
  const p = useParametros();
  const poner = (c: Partial<Datos>) => { if (!guardarParametros({ ...p, ...c })) decir('No se pudo guardar: el navegador no tiene espacio.'); };
  const medidas = (c: Partial<Medidas>) => poner({ medidas: { ...p.medidas, ...c } });
  const M = p.medidas, igual = JSON.stringify(p) === JSON.stringify(PARAMETROS);
  return (
    <div className="inicio">
      <header><h1>Parámetros del taller</h1><SelectorUnidad /></header>
      <main className="parametros">
        <div className="titulo-fila">
          <button onClick={() => (window.history.length > 1 ? window.history.back() : (window.location.hash = '#/'))}><Icono de="atras" />Volver</button>
          <span className="hueco" />
          <button disabled={igual} onClick={() => { poner(PARAMETROS); decir('Volvieron los parámetros de la aplicación.'); }}>Volver a los de la aplicación</button>
        </div>
        <p className="nota">Se guardan solos y se usan en cada mueble de la aplicación que agregue de aquí en adelante. Lo ya diseñado no cambia; para cambiarlo está el botón «Armar todos como mi taller», en el diseño.</p>
        <div className="dos-columnas">
          <section>
            <h2>Cómo arma los muebles</h2>
            <div className="dos">
              <Lista etiqueta="Tablero del mueble" valor={p.espesor} opciones={en(ESPESORES)} alCambiar={(espesor) => poner({ espesor })} />
              <Lista etiqueta="Puertas y frentes" valor={p.espesorFrente} opciones={en(ESPESORES)} alCambiar={(espesorFrente) => poner({ espesorFrente })} />
              <Lista etiqueta="Trasero" valor={p.espesorTrasero} opciones={en(ESPESORES_DELGADOS)} alCambiar={(espesorTrasero) => poner({ espesorTrasero })} />
              <Lista etiqueta="Fondo de los cajones" valor={p.fondoCajon ?? 'suyo'} opciones={[['suyo', 'Como viene cada mueble'], ['delgado', 'Delgado, en ranura'], ['grueso', 'Del mismo tablero']] as const} alCambiar={(v) => poner({ fondoCajon: v === 'suyo' ? null : v })} />
            </div>
            <Lista etiqueta="Base y tapa" valor={p.caja ?? ''} opciones={[['', 'Como viene cada mueble'], ['costados', 'Entre los costados'], ['tapas', 'Completas, sobre los costados']] as const} alCambiar={(v) => poner({ caja: v || null })} />
            <Opciones etiqueta="Se abre con" valor={p.apertura ?? 'suyo'} opciones={[['suyo', 'Como viene'], ['manija', 'Manija'], ['push', 'Empujando (push)']] as const} alCambiar={(v) => poner({ apertura: v === 'suyo' ? null : v })} />
            <h2>Herrajes y holguras</h2>
            <CampoMarca marca={p.marca} alCambiar={(marca) => poner({ marca, holguras: { ...p.holguras, ...holgurasDeMarca(marca) } })} />
            <CamposHolguras h={p.holguras} alCambiar={(c) => poner({ holguras: { ...p.holguras, ...c } })} />
          </section>
          <section>
            <h2>Medidas de cocina</h2>
            <div className="dos">
              <CampoMedida etiqueta="Alto de los bajos, con mesón" valor={M.altoBajo} min={700} max={1100} alCambiar={(altoBajo) => medidas({ altoBajo })} />
              <CampoMedida etiqueta="Fondo de los bajos" valor={M.fondoBajo} min={300} max={800} alCambiar={(fondoBajo) => medidas({ fondoBajo })} />
              <CampoMedida etiqueta="Zócalo de cocina" valor={M.zocaloCocina} min={0} max={300} alCambiar={(zocaloCocina) => medidas({ zocaloCocina })} />
              <Lista etiqueta="Espesor del mesón" valor={M.espesorCubierta} opciones={en(ESPESORES_CUBIERTA)} alCambiar={(espesorCubierta) => medidas({ espesorCubierta })} />
              <CampoMedida etiqueta="Alto de los altos" valor={M.altoAlto} min={300} max={1200} alCambiar={(altoAlto) => medidas({ altoAlto })} />
              <CampoMedida etiqueta="Fondo de los altos" valor={M.fondoAlto} min={200} max={600} alCambiar={(fondoAlto) => medidas({ fondoAlto })} />
              <CampoMedida etiqueta="Los altos se cuelgan a" valor={M.alturaAltos} min={1200} max={2000} alCambiar={(alturaAltos) => medidas({ alturaAltos })} />
              <CampoMedida etiqueta="Alto de las torres" valor={M.altoTorre} min={1800} max={3000} alCambiar={(altoTorre) => medidas({ altoTorre })} />
            </div>
            <h2>Medidas de clóset</h2>
            <div className="tres">
              <CampoMedida etiqueta="Alto del clóset" valor={M.altoCloset} min={1800} max={3000} alCambiar={(altoCloset) => medidas({ altoCloset })} />
              <CampoMedida etiqueta="Fondo del clóset" valor={M.fondoCloset} min={350} max={900} alCambiar={(fondoCloset) => medidas({ fondoCloset })} />
              <CampoMedida etiqueta="Zócalo del clóset" valor={M.zocaloCloset} min={0} max={300} alCambiar={(zocaloCloset) => medidas({ zocaloCloset })} />
            </div>
            <h2>Reglas de taller</h2>
            <CamposReglas r={p.reglas} espesor={p.espesor} alCambiar={(c) => poner({ reglas: { ...p.reglas, ...c } })} />
          </section>
        </div>
      </main>
    </div>
  );
}
