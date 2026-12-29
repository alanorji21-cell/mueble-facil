import { ponerUnidad, useEstado } from '../estado/tienda';
import { Opciones } from './controles';

export function SelectorUnidad() {
  const u = useEstado((e) => e.unidad);
  return <Opciones oculta etiqueta="Unidad de medida" valor={u} opciones={[['mm', 'mm'], ['cm', 'cm']] as const} alCambiar={ponerUnidad} />;
}
