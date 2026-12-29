# Mueble Fácil 5.4.1 — paquete de integración

Repositorio público para transferir a Code el avance verificado de Mueble Fácil.

**Este repositorio todavía no contiene la aplicación completa.** Contiene los archivos de integración que Code debe aplicar sobre su fuente 5.4.0. Después de integrarlos y verificarlos, Code debe subir la fuente completa y el HTML resultante.

## Cómo debe trabajar Code

1. Clonar este repositorio:

   ```sh
   git clone https://github.com/alanorji21-cell/mueble-facil.git
   ```

2. Leer este archivo y copiar los archivos de `integracion/` sobre una copia de su fuente 5.4.0, conservando las rutas indicadas.
3. Actualizar aplicación a 5.4.1 y batería a 2.1.0.
4. Agregar al inventario la prueba `04-resumen-comercial.test.ts`, conservando las 116 pruebas anteriores. Total esperado: 117.
5. Actualizar rutas, manifiesto y SHA-256 de forma consistente.
6. Ejecutar compilación, 117 pruebas, históricos, fuego y apertura web con y sin conexión.
7. Subir el proyecto completo en una rama `integracion/5.4.1` y abrir un pull request. No sobrescribir `main` con una fuente distinta sin revisión.

## Contenido

- `integracion/fuente/src/exportar/describir.ts`: corrección del resumen comercial. Cuenta entrepaños fijos y móviles sin confundir otros cierres.
- `integracion/unitarias/04-resumen-comercial.test.ts`: regresión de singular, plural, nombre personalizado, persistencia y biblioteca.
- `integracion/fuente/herramientas/web.mjs`: generador web con navegación network-first y respaldo sin conexión.
- `integracion/web/sw.js`: referencia del service worker verificado en la entrega web.
- `integracion/aplicacion/SHA256.txt`: identidad del HTML 5.4.1 verificado.

## Antecedente de verificación

Estos resultados se obtuvieron antes de crear este paquete; Code debe repetirlos y reportar solo sus propias ejecuciones:

- 117/117 pruebas superadas.
- 0 fallidas, 0 omitidas y 0 no ejecutadas.
- 2.501 comprobaciones históricas correctas.
- Fuego: línea base 88/88, cinco mutantes detectados y controles correctos.
- Apertura web y reapertura sin internet comprobadas.
- La propuesta del clóset dice «2 puertas, 2 entrepaños».

SHA-256 del HTML 5.4.1 de referencia:

```text
30e6e2c4d807186da7469feed6befeda035cfe5d78bdcca7ee31291b9e48dbea
```

## Alcance

No agregar módulos, radios, arcos ni curvas. No cambiar geometría, piezas, códigos, costos ni reglas de armado. No modificar pruebas o datos esperados para ocultar fallas. No declarar prototipos físicos ni fabricación aprobados.
