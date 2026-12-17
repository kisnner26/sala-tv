# sala

cine en casa para samsung tizen. abrí [app/index.html](app/index.html) en chrome para probarlo con teclado.

![inicio de sala](sala.jpg)

flechas para navegar, ok para reproducir o pausar, izquierda y derecha para saltar 15 segundos. atrás o esc vuelve al catálogo. las favoritas y el progreso quedan en el dispositivo.

## instalación de desarrollo

1. instalá tizen studio con tv extension y samsung certificate extension. conectá mac y tv a la misma red.
2. en apps del tv ingresá 12345 con el teclado numérico. activá developer mode, indicá la ip local de la mac y reiniciá el tv.
3. en device manager agregá la ip del tv por el puerto 26101 y conectalo. en certificate manager creá un perfil samsung de tipo tv con el duid del equipo conectado. en device manager seleccioná permit to install applications.
4. con el perfil activo, desde la raíz ejecutá lo siguiente con tizen cli en el path. reemplazá PERFIL por el nombre que elegiste.

```sh
tizen build-web -- app
tizen package -t wgt -s PERFIL -- app/.buildResult
```

5. instalá con `tizen install -n archivo.wgt -t nombre_del_tv -- app/.buildResult` usando el nombre real del paquete y el destino que muestra `tizen list targets`. si el paquete se generó en otra carpeta usá esa ruta.

[guía de samsung](https://developer.samsung.com/smarttv/develop/getting-started/using-sdk/tv-device.html). la instalación requiere firma y comprobación en el equipo real. el manifiesto apunta a tizen 6.5 o superior.

## catálogo

selección fija de [internet archive](https://archive.org/details/feature_films). las miniaturas y el fotograma de tizoc proceden de los archivos correspondientes. cada enlace en app/catalog.js identifica la fuente. la disponibilidad, los derechos y el idioma dependen de cada publicación. verificá los permisos antes de redistribuir. los videos se transmiten directamente desde internet.

pruebas de lógica con `node --test`.
