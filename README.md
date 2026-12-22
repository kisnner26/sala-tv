# sala

cine en casa para samsung tizen. abrí [app/index.html](app/index.html) en chrome para probarlo con teclado.

![inicio de sala](sala.jpg)

flechas para navegar, ok para reproducir o pausar, izquierda y derecha para saltar 15 segundos por defecto. atrás o esc vuelve al catálogo. abajo abre la barra de controles. elegí anterior, siguiente, volumen o silencio con las flechas y ok. arriba recupera los saltos rápidos. anterior y siguiente recorren la selección actual de forma circular. el volumen físico queda a cargo del televisor.

![ficha de sala](ficha.jpg)

la ficha ocupa toda la pantalla. si hay duración disponible, calcula a qué hora terminarías desde tu progreso actual. usá arriba y abajo para recorrer sinopsis largas. podés guardar para después y marcar me gusta o no me gusta. los datos quedan en el dispositivo. el icono de desarrollo está en app/icon.png y su diseño editable en design/sala.svg.

## personalizar

![vista previa del perfil](personalizar.jpg)

desde la barra lateral elegí personalizar. arriba y abajo recorren las opciones. con izquierda y derecha cambiás el cristal, el fondo, el tamaño del texto, las portadas, el movimiento y el reloj. guardar aplica la vista al perfil actual. atrás descarta la vista previa. para volver al diseño original elegí restablecer y después guardar.

desde la primera fila, pulsá arriba para llegar a las pestañas. cambiá de pestaña con izquierda o derecha y pulsá abajo para entrar.

- **aspecto** controla cristal, fondo, texto, portadas, movimiento y reloj.
- **televisión** permite elegir dónde entrar con el perfil, reforzar el foco, ajustar esquinas, mostrar el año y reducir la sinopsis. el modo ahorro quita el fondo dinámico, las animaciones y el desenfoque.
- **cine** simplifica la portada y oculta los controles a los dos segundos mientras se reproduce. permite ajustar la precarga a automática, solo imágenes o apagada.
- **reproductor** permite saltos de 5, 10, 15 o 30 segundos, ajustar cuánto duran los controles, agrandarlos, ocultar la hora de fin y alternar entre tiempo restante y duración.

probá la vista previa y la navegación con `node tests/appearance.cjs` y `node tests/custom.cjs`.

## perfiles

al abrir sala por primera vez, elegí un nombre y un avatar. el primer perfil conserva la biblioteca anterior. desde el menú lateral podés cambiar de perfil o administrar hasta seis en el dispositivo. cada uno tiene su propio historial, progreso, favoritos, pendientes y recomendaciones.

![edición del perfil](perfil.jpg)

podés elegir un icono, usar tus iniciales o cargar una foto si el dispositivo ofrece selector de archivos. pulsá forma para alternar entre círculo, cuadrado y arco. el pin opcional de cuatro dígitos limita el acceso desde la interfaz. requiere web crypto y no cifra la biblioteca. el progreso se comparte solo si vinculás el perfil al puente local. borrar los datos de la app elimina los perfiles locales.

para comprobar los perfiles en chrome con playwright ejecutá `node tests/profiles.cjs`.

## menú lateral

desde reproducir o la primera película, pulsá izquierda. recorré el menú con arriba y abajo. ok o derecha abre la sección. atrás recupera el foco anterior. en mi biblioteca están seguir viendo, ver después, favoritas e historial.

![menú de sala](menu.jpg)

## mando del iphone y progreso por wifi

la mac funciona como puente. mantenela encendida, en la misma red privada de confianza que los otros dispositivos. el puente usa http local sin cifrar. no abras el puerto a internet. el modo local es opcional y github pages funciona sin él.

1. desde la raíz, con node instalado, ejecutá `npm ci --prefix bridge` y después `npm start --prefix bridge`. dejá esa terminal abierta. la dirección y el código de ocho dígitos se muestran ahí. si hay varias interfaces usá la variable `SALA_IP` con la ip privada de la mac tanto al iniciar como al empaquetar.
2. en la tv, abrí la dirección que imprimió la mac en el navegador o usá la app instalada con el paso opcional de instalación indicado abajo. cada dirección guarda sus propios perfiles. para conservar los de la app instalada usá la actualización firmada. en navegadores http sin web crypto no se puede crear un pin.
3. entrá al perfil y abrí **información → mando y progreso**. ingresá el código de la mac, elegí **mostrar qr** y escanealo con la cámara del iphone. el qr vence a los dos minutos, admite un uso y al vincular otro mando se reemplaza el anterior.
4. en el mando, elegí **abrir sala y vincular progreso** si querés continuar en el teléfono. seleccioná el perfil local y confirmá. al volver a la pestaña del mando podés seguir controlando la tv. el mando actúa dentro de sala y no en los menús de perfiles o ajustes.
5. para revocar el acceso elegí **desvincular** en la tv. si reiniciás el puente o pasan 24 horas sin actividad, volvé a vincular ambos equipos. el progreso de cada perfil se conserva en su dispositivo.

el puente guarda en memoria identificador de película, segundo y fecha de reproducción. se usa el punto con fecha más reciente, incluso si retrocediste. mantené sincronizados los relojes. la reproducción activa conserva su posición. las fotos, los pin y las listas quedan en el dispositivo. el mando vinculado tiene acceso al progreso del perfil, así que compartí el qr solo con quien deba tenerlo.

## instalación de desarrollo

1. instalá tizen studio con tv extension y samsung certificate extension. conectá mac y tv a la misma red.
2. en apps del tv ingresá 12345 con el teclado numérico. activá developer mode, indicá la ip local de la mac y reiniciá el tv.
3. en device manager agregá la ip del tv por el puerto 26101 y conectalo. en certificate manager creá un perfil samsung de tipo tv con el duid del equipo conectado. en device manager seleccioná permit to install applications.
4. con el perfil activo, desde la raíz ejecutá lo siguiente con tizen cli en el path. reemplazá PERFIL por el nombre que elegiste.

```sh
tizen build-web -- app
# opcional para el mando local, con la ip de la mac que ejecuta el puente
node bridge/widget.cjs
tizen package -t wgt -s PERFIL -- app/.buildResult
```

si la mac cambia de ip, repetí la compilación y la firma. el paso opcional solo modifica la salida de build para permitir la conexión con esa mac.

5. instalá con `tizen install -n archivo.wgt -t nombre_del_tv -- app/.buildResult` usando el nombre real del paquete y el destino que muestra `tizen list targets`. si el paquete se generó en otra carpeta usá esa ruta.

[guía de samsung](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html). la instalación requiere firma y comprobación en el equipo real. el manifiesto apunta a tizen 6.5 o superior.

## catálogo

selección fija de [internet archive](https://archive.org/details/feature_films). las miniaturas y el fotograma de tizoc proceden de los archivos correspondientes. cada enlace en app/catalog.js identifica la fuente. la disponibilidad, los derechos y el idioma dependen de cada publicación. verificá los permisos antes de redistribuir. los videos se transmiten directamente desde internet.

pruebas de lógica con `node --test`.

![catálogo de sala](catalogo.jpg)

535 títulos con enlace directo, incluidos 15 cortos. 87 largometrajes son de 2023 en adelante. pulsá estrenos para ver los 23 de 2026. pulsaciones sucesivas muestran 2025, desde 2023 y todo el catálogo. al pasar un título de próximas al catálogo, se conservan las valoraciones y los guardados pasan a ver después.

en la última ampliación se comprobó el inicio de reproducción en chrome de 342 títulos. el idioma de las 326 incorporaciones del segundo lote no se verificó individualmente.

en seis películas, abrí la ficha y cambiá español por original + sub. es antes de reproducir. la elección se guarda por película y ambas versiones comparten el progreso. los subtítulos están integrados en la imagen. en otras seis incorporaciones solo está disponible la versión subtitulada.

para los 13 títulos de la ampliación anterior y las seis versiones alternativas se comprobó el inicio en chrome y se tomaron muestras cerca del final. se revisaron fragmentos de audio o fotogramas con subtítulos según la versión.

en las dos ampliaciones anteriores se añadieron 40 largometrajes. se comprobó el inicio en chrome, la duración declarada, una muestra de audio con detección automática de español y un fotograma a unos 95 segundos del final. son archivos de terceros. esas pruebas no verifican la integridad de todas las escenas, los derechos de los usuarios que subieron el material, la permanencia de los enlaces ni la ausencia de publicidad incrustada.

 combiná el filtro de año con duración para separar cortos y largometrajes. las 12 incorporaciones independientes incluyen autor y licencia declarada en el catálogo. siete tienen una segunda codificación de respaldo en el mismo servidor. inicio y películas muestran el catálogo completo en cinco columnas. bajá con el mando o desplazate con el trackpad. subí a la fila de filtros para combinar género, duración y títulos sin empezar. ordená por nombre, año o duración. buscar ignora tildes. desde la primera columna, izquierda abre el menú lateral.

el reproductor solo admite enlaces directos mp4 de archive.org. no integra anuncios, ventanas externas ni reproductores de terceros. la precarga automática espera 900 ms en navegador o 1,4 segundos en la app tizen antes de solicitar metadatos. se omite con ahorro activo, red lenta detectada o avplay seleccionado. el tiempo de inicio depende del servidor, la red y la ubicación de los metadatos en el archivo. si falla la carga, ok vuelve a intentar. el contenido grabado en cada archivo puede variar.

información en el menú lateral intenta leer el modelo y la versión de tizen en el televisor. no transmite esos datos. antes de dar la instalación por validada, probá ok, pausa, avance, volver, reanudar después de cerrar la app y recuperar la reproducción después de una desconexión.

para probar en chrome con playwright disponible, ejecutá `node tests/tv.cjs`. agregá `LIVE=1` para probar la recuperación y reanudación con internet. `CAPTURE=1` actualiza las dos capturas.

## para ti

hasta 30 recomendaciones reproducibles. las valoraciones positivas, ver después, las favoritas, el porcentaje visto y las fichas guardadas con género conocido suman afinidad. el peso de una reproducción cae a la mitad cada 60 días. los primeros segundos cuentan como exploración si se vio menos del 10 %. la lista alterna géneros y excluye favoritas e historial. las valoraciones negativas reducen la afinidad con el género. sin señales prioriza variedad y año. los datos de gustos se guardan localmente.

## próximas

![fichas de próximas](proximas.jpg)

1.489 fichas independientes del reproductor. ok abre la ficha para guardarla o valorarla. buscá por título o dirección y filtrá por año o guardadas. los títulos están mayormente en inglés. solo una parte tiene género asignado. guardar una ficha no garantiza su llegada ni activa descargas.

metadatos adaptados de las listas de wikipedia de [2024](https://en.wikipedia.org/wiki/List_of_American_films_of_2024), [2025](https://en.wikipedia.org/wiki/List_of_American_films_of_2025) y [2026](https://en.wikipedia.org/wiki/List_of_American_films_of_2026), bajo [cc by-sa 4.0](https://creativecommons.org/licenses/by-sa/4.0/). selección estática con títulos normalizados, traducciones parciales y deduplicación por año y título. puede incluir producciones anunciadas con fecha provisional.

los cortos wing it!, coffee run, charge y spring son de [blender studio](https://studio.blender.org/films/). la portada de wing it! es un fotograma del corto.

sinopsis e imágenes de próximas adaptadas en parte de [justwatch](https://www.justwatch.com/). hay 19 portadas de diseño propio. las coincidencias de título y traducciones automáticas pueden contener errores. revisá los derechos antes de distribuir la app.

para la prueba de mando ejecutá `node tests/tv.cjs` con chrome, playwright y ffmpeg disponibles. genera un video temporal de prueba. con `LIVE=1` usa internet archive para probar la reproducción. con `TEST_TITLE='sin retirada'` podés cambiar el título de la prueba.

## aislamiento del reproductor

sala crea el elemento de video dentro de un marco local vacío con sandbox. la app conserva acceso al elemento para manejarlo con el mando. el marco no permite scripts, ventanas emergentes ni navegación superior. solo se admiten archivos mp4 del catálogo en internet archive. una duración demasiado corta activa la copia alternativa si existe. esta comprobación no identifica publicidad grabada dentro de una película ni verifica su identidad.

ejecutá `node tests/isolation.cjs` con playwright y chrome. admite rutas adicionales de archivos html o mp4 breves para simular respuestas incorrectas de ambas fuentes. las pruebas verifican el rechazo, la ausencia de ventanas y la permanencia en sala.

## reproductor

![controles sobre video](reproductor.jpg)

arrastrá la línea de tiempo y soltá para saltar. la izquierda muestra el tiempo transcurrido y la derecha el restante. arrastrá el volumen o tocá el altavoz para silenciar. un clic en el video pausa o reanuda.

con el mando, pulsá abajo para seleccionar los iconos. al llegar a la barra de volumen pulsá ok y ajustá con izquierda y derecha. arriba devuelve el control a los saltos de 15 segundos.

## recuperación de reproducción

si el navegador avisa que se perdió la red, sala aprovecha el video ya descargado. al agotarse el búfer, espera a que vuelva la conexión. podés adelantar o retroceder mientras esperás. si pausás, la película espera a que presionés continuar.

si el video deja de avanzar con conexión, sala intenta recuperar la posición y usa una fuente alternativa cuando existe. tras varios cortes seguidos, espera a tener más video descargado antes de continuar. una fuente caída o una conexión más lenta que el video aún pueden interrumpirlo.

ejecutá `node tests/recovery.cjs` con chrome, playwright y ffmpeg para simular cortes, congelamiento, saltos, pausa y cambio de película.

si el navegador ofrece un contador de fotogramas que funciona, sala vigila también la imagen. si el reloj avanza 12 segundos sin nuevos fotogramas, intenta volver al último punto visible registrado. no se comparan los píxeles de las escenas. cuando falla la decodificación, sala limita los reintentos automáticos y permite reintentar con ok.

## reproducción en samsung

el motor web sigue activo por defecto. en televisores que exponen avplay, abrí información en la barra lateral, subí desde volver y pulsá ok sobre reproductor. la elección se aplica al abrir la siguiente película. para volver al motor web repetí la operación.

avplay usa velocidad normal. un error de reproducción o un cambio de velocidad durante la reproducción pasa al motor web desde la posición actual. la reserva solicitada a avplay para recuperarse de cortes varía entre 6 y 14 segundos según la sesión anterior.

al salir de la película, información muestra el último motor usado, el tiempo hasta la señal de reproducción, las esperas detectadas y las recargas. son indicadores locales de la sesión. para comparar motores usá el mismo título, posición y red. comprobá imagen, sonido, pausa y saltos en el televisor real.

con chrome, playwright y ffmpeg, ejecutá `node tests/native.cjs` para simular avplay y comprobar la transición al motor web con un mp4 local.


## diagnóstico y recuperación local

información mide durante un segundo la frecuencia de actualización de la interfaz, muestra el estado de red y, si el navegador los expone, el ancho de banda y la latencia estimados. los fps corresponden a la interfaz. la última sesión muestra el motor, el inicio, los cortes, los intentos de recuperación local y las recargas.

si el motor web deja de avanzar con datos disponibles, sala intenta reanudarlo o cruzar un hueco de hasta 0,4 segundos con al menos un segundo cargado después. si sigue bloqueado, se mantienen los reintentos limitados desde el punto guardado. una pausa voluntaria se respeta.

con playwright y chrome, ejecutá `node tests/cinema.cjs`. para `node tests/link.cjs` necesitás también jsqr y pngjs disponibles en node y las dependencias de bridge instaladas. la prueba usa dos sesiones independientes sobre loopback y el puerto 8791.
