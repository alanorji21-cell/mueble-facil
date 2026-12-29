# Lo que esta batería no cubre

- Cortar, armar y medir un mueble de verdad. Ningún prototipo está aprobado.
- Resistencia, tornillería y anclajes: la aplicación no los calcula, así que no hay qué comprobar.
- Firefox, Safari y un celular físico: solo se corrió en Chromium. El celular se imita, en las pruebas anteriores.
- Imprimir en papel: que las etiquetas y planos salgan a buen tamaño en una impresora.
- Si un dibujo se ve bien: se comprueban coordenadas, cotas y textos; las capturas son para mirarlas, no se comparan solas.
- La figura del 3D: se toma la captura, pero no se mide.
- Que los precios sean los del mercado: se usan precios ficticios.
- Los 102 módulos de la biblioteca uno por uno: eso lo hace la suite `pruebas-cobertura`, aparte.
- Otro navegador que el fijado: Chromium 153.0.8010.12, con el 3D dibujado por el procesador. Con tarjeta gráfica no se ha probado.
- Navegador sin espacio para guardar, dos pestañas a la vez, y otros sistemas operativos. Lo primero lo tocan en parte las pruebas anteriores.
