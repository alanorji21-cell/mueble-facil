# Reglas constructivas

Milímetros. `e` = espesor del tablero. Los valores son los que trae la
aplicación; los marcados ● son práctica común **por confirmar con el taller**.

## Caja
- Ancho y alto son totales (con zócalo y cubierta). El fondo no cuenta puertas.
- Base y tapa **entre costados**: ancho − 2e. **Completas**: todo el ancho y el
  costado se acorta. Si se apoya en los costados, solo la tapa va completa.
- Sobre patas: el costado arranca encima del zócalo y el zócalo cruza todo el
  ancho. Sobre costados: el zócalo va entre ellos, con un apoyo cada 900 ●.
- Zócalo metido 50 ●. Patas: un par en cada punta y otro cada 900 ●.
- Amarres (en vez de tapa) y refuerzos: 80 de ancho.
- Cubierta: se descuenta del alto; vuela 20 al frente. La piedra no va a corte.

## Trasero
- En ranura: a `e` de la espalda, entra 6 por cada lado (luz + 12).
- Clavado: todo el mueble menos 1 por lado; los tableros pierden su espesor.
- Embutido: la luz exacta. Sin trasero: refuerzo arriba y abajo por espacio.
- Colgado con trasero delgado: lleva refuerzo para colgar.

## Interior
- Los espacios automáticos se reparten lo que sobra. División = `e`.
- Entrepaño: la luz completa, metido 20 desde el frente, 4 soportes.
- Con tubo, los entrepaños se van arriba dejando 350 y al menos 900 para ropa.
  Tubo a 60 del tablero ●, 10 más corto que la luz.
- Se avisa si el entrepaño pasa de 900 de luz (750 en 15 mm, 1200 en 25) ●.

## Frentes
- 2 al borde del mueble, 4 entre frentes. Sobre un tablero compartido, cada
  frente tapa la mitad menos media junta.
- Bisagras: 2 hasta 900, 3 hasta 1600, 4 hasta 2000, una más cada 500; una más
  si pasa de 600 de ancho. Semiacodada cuando comparte división.

## Cajones
- Riel: el más largo de 250 a 600 (de 50 en 50) que quepa dejando 27 atrás.
- Caja: luz − 27 (13,5 por lado). Alto = frente − 50 (30 abajo, 20 arriba), sin
  tocar base (10) ni tapa (4). Tablero de máximo 18.
- Fondo delgado: +6 por lado en ranura, a 10 del borde. Grueso: entre costados.
- «El de arriba más bajo»: mide la mitad de los otros.
- Se avisa si pasa de 800 de ancho ●.

## Cantos y corte
- Delgado (0,45): frente de costados, base, tapa, divisiones y entrepaños; más
  las puntas que quedan a la vista. Grueso (1): puertas y frentes por los
  cuatro lados, zócalo arriba.
- Medida de corte = terminada − cantos. **Si cabe en la lámina se mira con la
  medida de corte.**
- El largo de la pieza va con la veta. Con veta no se gira en la lámina.
- Lámina 2440 × 1830; refilado 20 en total por sentido (10 por borde).
- Sierra: 4 mm entre piezas ●. Los cortes van siempre de lado a lado.
- Sobrante de 200 × 200 o más: retal que se guarda ●.
- El permiso de girar se puede cambiar pieza por pieza.

## Equipos, herrajes y puertas que suben
- Las medidas de equipos (`equipos.ts`) son de referencia ●.
- Horno en mueble de hasta 600: directo; hasta 630, con refuerzos; más ancho,
  con panel alrededor. El calado se dice en las notas del mueble.
- Con estufa o lavaplatos encima, el mueble lleva amarres en vez de tapa.
- La marca cambia el espacio del riel, las bisagras y las referencias
  (`herrajes.ts`) ●. El elevable sale según el alto y el peso de la puerta ●.
- Los parámetros del taller no cambian lo ya diseñado.

## Costo
Láminas (área + desperdicio, o láminas completas del plan de corte) + canto + herrajes + mano de obra + otros, y sobre
eso el porcentaje de ganancia. Lo que no tiene precio se avisa. Un mueble que no
se puede construir marca la cotización como no válida.

## Muebles de la Biblioteca paramétrica (versión 4.0)
Lo de arriba vale para los muebles hechos con versiones anteriores y para los
que se arman desde cero. Los de la biblioteca (`linea` en el mueble) usan las
fórmulas del PDF, que están en `biblioteca.ts`, `armado.ts` y la constante
`BIBLIOTECA` de `reglas.ts`:
- «H» del PDF es sin mesón: el alto de la aplicación es H + mesón.
- Fuera del rango del módulo es un error, no un aviso.
- Bajos de cocina sin tapa ni trasero (ninguno lleva fondo: decisión del dueño,
  25-dic-2026), con refuerzos de 100; torres y altos con trasero
  en ranura; clósets, bibliotecas y baños con trasero de 18.
- Gola L arriba y gola C entre frentes. Los costados se cajean 26 × 74 ●.
- Un parámetro del taller solo pisa la biblioteca si el taller lo cambió.

## Al abrir, y punto de gas (versión 5.0)
- Avisa si una puerta, un cajón, la nevera, el horno o el lavavajillas chocan al
  abrir contra una columna, otro mueble o la pared de enfrente. Las puertas se
  miran a 90°. Es un aviso, no un error: el taller decide.
- No mira contra camas sueltas, personas ni puertas del cuarto.
- El punto de gas detrás de un mueble se avisa: dejar cómo llegar a la llave y
  pedir a un técnico certificado la conexión y la ventilación. La aplicación no
  da medidas de seguridad de gas.

## Aprobar para el taller
Confirmar medidas tomadas otra vez, equipos y herrajes contra su ficha, el
cliente de acuerdo y, si los planos dejan algo sin definir (perforación de
bisagras, rieles y manijas, tornillos, anclajes), que el taller ya lo definió.
La aplicación no tiene regla para eso: lo avisa y no lo dibuja. Sin eso, lista, etiquetas, plan y carpeta salen
como BORRADOR. No quiere decir que un módulo esté probado: ninguno lo está.

## Visita supervisada (versión 5.2)
- La propuesta es borrador mientras haya huecos o cortes del mesón sin reconocer,
  equipos sin decir quién los pone, zona húmeda sin definir, precios de ejemplo o
  en cero, o datos comerciales vacíos.
- El anclaje se registra por mueble: muro, solución, observaciones y quién lo
  definió. Pendiente, no deja aprobar. La aplicación no propone ninguno.
- El tablero RH es otro material: otra lámina y otro precio. Sellado y protector
  van a herrajes, costo, planos y pasos.
- La nevera de una torre va en el piso: sin base, zócalo ni trasero detrás.
  Elevada, solo si se escoge. Sin la ficha no se aprueba.
- La barra de colgar puede llevar su altura desde el piso, medida al centro. Sin
  escribirla, sale de la regla «Tubo, bajo el tablero».
- La zona húmeda aplica a todo mueble con lavaplatos o sifón, también de baño. En
  un lavamanos el largo del sellado de recortes no se calcula: falta su ficha.
- Lo que la aplicación no sabe hacer se escribe en «Algo que la aplicación no
  hace». Mientras esté escrito, la propuesta es borrador y no se aprueba para cortar.
