// Arma docs/GUIA-RAPIDA.pdf. Las fotos salen de `node pruebas/confianza.cjs juan`.
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const R = path.resolve(import.meta.dirname, '..'), foto = (n) => `<img src="data:image/png;base64,${readFileSync(path.join(R, `pruebas/salida-confianza/juan-${n}.png`)).toString('base64')}">`;
const html = `<!doctype html><html lang="es"><meta charset="utf-8"><title>Mueble Fácil: guía rápida</title><style>@page{size:A4;margin:15mm}body{font:10.5pt/1.45 Helvetica,Arial,sans-serif;color:#1d2623;margin:0}h1{font-size:22pt;margin:0 0 2mm}h2{font-size:13.5pt;color:#234f43;margin:6mm 0 1.5mm;break-after:avoid}p{margin:0 0 2.5mm}ol,ul{margin:0 0 2mm;padding-left:6mm}li{margin-bottom:1.2mm}img{width:100%;border:.3mm solid #b7c2bd;border-radius:1mm;margin:2mm 0;display:block}.dos{display:grid;grid-template-columns:1fr 1fr;gap:4mm;break-inside:avoid}.caja{border-left:1mm solid #234f43;background:#eef3f0;padding:3mm 4mm;margin:3mm 0;break-inside:avoid}</style>
<h1>Mueble Fácil: guía rápida</h1><p>Para llegar donde el cliente, medir, diseñar y entregar una propuesta.</p>
<h2>Antes de salir del taller</h2><ol>
<li>Abra Mueble Fácil en el mismo equipo y el mismo navegador que va a llevar. Use Chrome o Edge.</li>
<li>Abra «Abrir un ejemplo» y dé una vuelta. Ahí nada se daña.</li>
<li>En «Parámetros del taller», revise sus medidas y su marca de herrajes.</li>
<li>Haga un proyecto de práctica y ponga sus precios en «Cotización». Quedan guardados para el siguiente.</li></ol>
<h2>Donde el cliente</h2><ol>
<li><b>Crear proyecto.</b> Nombre, cliente, teléfono y medidas del cuarto. Mida libre de guardaescobas y en la parte más angosta.</li>
<li><b>Ambiente.</b> Ponga puertas, ventanas, columnas y vigas. Después agua, desagüe, gas y tomas. La distancia va desde la esquina izquierda, mirando la pared de frente.</li>
<li><b>Diseño.</b> Busque el mueble por nombre o por código y tóquelo. Para moverlo, tóquelo en el dibujo y arrástrelo, o escriba «Desde la esquina izquierda».</li>
<li><b>Avisos.</b> En rojo, «Corregir»: así no se puede hacer. En amarillo, «Revisar»: se puede, pero mire eso antes. Toque el mueble para leerlos.</li>
<li><b>Cotización.</b> Ponga los precios que falten y su ganancia. El valor no trae impuestos.</li>
<li><b>Entregar.</b> Datos de su taller, condiciones y las imágenes que quiera. Si dice «Descargar borrador», debajo está lo que falta. Cuando diga «Descargar propuesta», está completa.</li></ol>
<div class="dos"><div>${foto('4-diseno')}<p>El aviso rojo dice qué mueble hay que corregir.</p></div><div>${foto('8-entregar')}<p>Si el botón dice «Descargar propuesta», ya no falta nada.</p></div></div>
<h2>Cuando el cliente aprueba</h2><ol>
<li>Vuelva a medir en el sitio y corrija el proyecto.</li>
<li>Confirme cada electrodoméstico con su ficha y cada herraje con su proveedor.</li>
<li>En «Entregar», toque «Aprobar para el taller». Antes de eso los papeles del taller salen marcados como BORRADOR. Si cambia el diseño, hay que aprobar otra vez.</li>
<li>Arme primero un mueble de prueba. Las cuentas están probadas; todavía no se ha cortado ninguno con esta aplicación.</li></ol>
<div class="caja"><h2 style="margin-top:0">Su copia de seguridad</h2>
<p><b>Todo queda solo en ese equipo y en ese navegador.</b> Si el equipo se daña, se pierde o se borran los datos del navegador, lo único que lo salva es la copia.</p>
<ul><li><b>Hacerla:</b> en la pantalla de inicio, «Guardar copia de todo». Baja un archivo con proyectos, biblioteca, precios y parámetros. Mándelo a su correo o a una memoria. Hágalo cada día que trabaje.</li>
<li><b>Volver a ponerla:</b> en el equipo nuevo, «Traer una copia» y escoja ese archivo. No borra lo que ya haya.</li>
<li><b>Un solo proyecto:</b> «Entregar», «Guardar copia (JSON)». En el otro equipo, «Importar proyecto».</li></ul></div>
<h2>Si algo sale mal</h2><ul>
<li><b>Dañó un diseño:</b> use la flecha de deshacer. Si ya lo cerró, en el inicio toque «Versiones anteriores».</li>
<li><b>Borró un proyecto:</b> en el inicio, «Recuperar un proyecto eliminado».</li>
<li><b>Arriba dice «Sin guardar»:</b> toque «Descargar copia» antes de cerrar.</li>
<li><b>No se ve el 3D:</b> trabaje con los dibujos «Arriba» y «Frente»: tienen las mismas medidas.</li>
<li><b>No hay internet:</b> no lo necesita. El archivo abre igual.</li>
<li><b>Tableta o celular:</b> no abra el archivo suelto. Pida que se la publiquen en una página; ábrala una vez con internet e instálela.</li></ul></html>`;
const b = await chromium.launch(), p = await b.newPage(); await p.setContent(html); await p.pdf({ path: path.join(R, 'docs/GUIA-RAPIDA.pdf'), format: 'A4', printBackground: true, preferCSSPageSize: true }); await b.close();
