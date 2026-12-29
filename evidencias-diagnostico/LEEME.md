# Evidencia del diagnóstico

- `paquete-1.0-en-el-contenedor.txt`: el paquete anterior, sin cambios, en el contenedor de referencia. 114 superadas y 2 fallidas.
- `con-navegador-visible.txt`: ya de a una, pero con navegador visible. Falla la comparación de fotos del 3D. «confianza» sale mal porque a esa versión del ejecutor le faltaban tres partes: lo descubrió el inventario.
- `atras.txt` y `vista.txt`: lo que dieron `herramientas/diagnostico-atras.cjs` y `herramientas/diagnostico-vista.cjs`. En `vista.txt`, el 4,33 % es el letrero «Quedó guardada como…» en la foto: de ahí salió el arreglo.
- `primer-ciclo-2.0-no-cierra.txt`: 116 de 116, pero un defecto sin reconocer por un error de `fuego.mjs`, ya corregido.
- `vista-guardada-repetida.txt`: la comparación de la vista guardada, repetida con 4, 2 y 1 núcleos, y en un equipo rápido imitado, antes y después del arreglo. `VISTA hora 1.51 true` quiere decir 1,51 % de diferencia y el 3D ya quieto.
- `116-con-2-nucleos.txt`: 114 de 116. Por eso se exigen 4.
- `partes-delicadas-10-veces.txt`: siete partes de «recorrido» y «confianza», 10 veces cada una con 4 núcleos. Solo falló una: «lleno», 1 de 10.
- `lleno-antes-y-despues.txt`: esa parte, repetida antes y después del arreglo, y con la aplicación dañada a propósito.
