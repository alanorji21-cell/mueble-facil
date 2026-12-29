import { useRef } from 'react';
import type { Taller } from '../motor';
import { decir } from '../estado/tienda';
import { achicarImagen } from '../exportar/archivos';
import { CampoTexto } from './controles';

type Cambio = (c: Partial<Taller>) => void;
export function LogoTaller({ taller, alCambiar }: { taller: Taller; alCambiar: Cambio }) {
  const logo = useRef<HTMLInputElement>(null);
  return (
    <div className="foto-familia">
      {taller.logo && <img src={taller.logo} alt="Logo del taller" />}
      <span className="acciones"><button onClick={() => logo.current?.click()}>{taller.logo ? 'Cambiar logo' : 'Poner logo'}</button>{taller.logo && <button onClick={() => alCambiar({ logo: null })}>Quitar logo</button>}</span>
      <input ref={logo} type="file" accept="image/*" hidden aria-label="Logo del taller" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ''; if (f) achicarImagen(f, 400, true).then((l) => alCambiar({ logo: l }), () => decir('Esa imagen no se pudo leer.')); }} />
    </div>
  );
}
export const DatosTaller = ({ taller, alCambiar }: { taller: Taller; alCambiar: Cambio }) => (
  <>
    <CampoTexto etiqueta="Nombre del taller o profesional" valor={taller.nombre} max={80} alCambiar={(nombre) => alCambiar({ nombre })} />
    <div className="dos">
      <CampoTexto etiqueta="NIT o cédula" valor={taller.nit} max={30} alCambiar={(nit) => alCambiar({ nit })} />
      <CampoTexto etiqueta="Teléfono del taller" tipo="tel" valor={taller.telefono} max={40} alCambiar={(telefono) => alCambiar({ telefono })} />
      <CampoTexto etiqueta="Correo del taller" tipo="email" valor={taller.correo} max={80} alCambiar={(correo) => alCambiar({ correo })} />
      <CampoTexto etiqueta="Página o red social" valor={taller.web} max={80} alCambiar={(web) => alCambiar({ web })} />
    </div>
    <CampoTexto etiqueta="Dirección del taller" valor={taller.direccion} max={120} alCambiar={(direccion) => alCambiar({ direccion })} />
  </>
);
