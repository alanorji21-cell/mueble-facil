/** Quita de un texto lo único que cambia aunque el diseño sea el mismo: las fechas y horas, y la identificación del diseño (la huella de la aprobación, que cada versión calcula a su manera). */
export const sinSello = (t: string) => t.replace(/\d{1,2} de [a-z]+ de \d{4}/g, '<fecha>').replace(/\d{1,2}:\d{2}(\s[ap]\.\s?m\.)?/g, '<hora>').replace(/(Identificación del diseño: )[0-9A-Z-]+/g, '$1<huella>');

/**
 * Las únicas diferencias que la 5.4.0 trae a propósito en los papeles de un mueble con recorte, y solo de presentación. Se aplican al texto viejo y
 * después todo debe ser idéntico, así que cualquier otra diferencia hace fallar la prueba:
 *  - etiqueta: «Después, recorte de A × B» pasó de ir después del material a ir antes de la medida de corte. Las palabras son las mismas;
 *  - dibujo de la pieza: al final de la nota se agregó «Lo de color, a rayas, se retira.»;
 *  - plan de corte: después de la nota se agregó la lista de lo que se hace después, con el mismo texto que ya traía el CSV.
 */
export function conCambiosDe540(etiquetas: string, taller: string, csv: string) {
  const cambios = { etiqueta: 0, dibujo: 0, plan: 0 }, r = csv.match(/;(M\d+-\d+);[^;]*;(Recorte rectangular de [^;\n]*?)\. Medidas sobre la pieza terminada/);
  return {
    etiquetas: etiquetas.replace(/([\d.,]+ × [\d.,]+ Terminada (?:(?! Terminada ).)*? de \d+ mm) (Después, recorte de [\d.,]+ × [\d.,]+)/g, (_, medidas, trabajo) => { cambios.etiqueta++; return `${trabajo} ${medidas}`; }),
    taller: taller.replace(/(donde se mide\.)/g, (x) => { cambios.dibujo++; return `${x} Lo de color, a rayas, se retira.`; }).replace(/(ese pedazo no se cuenta como retal\.)/g, (x) => { cambios.plan++; return `${x} ${r![1]} R1: ${r![2]}`; }),
    cambios,
  };
}
