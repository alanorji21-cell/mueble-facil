// Lo que está fijado. Con otra cosa las pruebas no corren: un resultado de otro entorno no se puede comparar con este.
export const FIJO = {
  node: '22.24.0', npm: '10.9.9', playwright: '1.63.0', chromium: '153.0.8010.12', zona: 'UTC', idioma: 'C.UTF-8', pdftotext: '24.02.0',
  webgl: 'SwiftShader', argumentos: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'],
  sha256: '30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea', pruebas: 117,
  // Sin ventana: con ventana, la animación del 3D a veces no alcanza a quedarse quieta y las fotos cambian de una corrida a otra (INFORME.md).
  /** De a una: el 3D se dibuja con el procesador, y dos navegadores a la vez se quitan el tiempo uno al otro. */
  trabajadores: 1,
  /** Con 1 el 3D no alcanza. Con 2 fallaron 2 de 116, por lentitud. Con 4 pasan (evidencias-diagnostico/). */
  nucleos: 4,
};
