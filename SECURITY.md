# Seguridad

Vektra no tiene servidor: los datos de cada persona viven solo en su móvil.

## Avisar de un fallo
Escribe al correo del [aviso legal](legal.html#aviso) o usa «Report a vulnerability» en la pestaña Security de este repositorio. Cuenta qué pasa, cómo repetirlo y con qué móvil y navegador. No mandes datos reales de nadie. Contestamos en 7 días.

No lo publiques hasta que esté arreglado. No tomaremos medidas contra quien investigue de buena fe, sin tocar datos de otras personas.

## Qué versión tiene arreglos
Solo la última. La app se actualiza sola y avisa: «Hay una versión nueva».

## Cómo está protegida
- Política de seguridad de contenido: solo se ejecutan archivos propios y no hay conexiones a otros sitios.
- Todo lo que escribe la persona se limpia antes de enseñarlo, también lo que viene de una copia.
- Copias con contraseña: PBKDF2-SHA-256 (600.000 vueltas) y AES-256-GCM.
- App de Android: sin permiso de internet, con las copias automáticas del sistema apagadas y sin bibliotecas de terceros. Los botones de los widgets solo hablan con la propia app.
- Sin dependencias en la app. Las de desarrollo se revisan en cada cambio (`npm audit`) y con Dependabot.

## Límites que conviene saber
- Los datos dentro del móvil no van cifrados por la app: los protege el bloqueo del móvil.
- Todas las webs que cuelgan del mismo dominio comparten almacenamiento. En `usuario.github.io` hay que tenerlo en cuenta; para el público, mejor un dominio propio.

- Lo que enseñan los widgets lo ve quien mire la pantalla y lo dibuja el programa de inicio del móvil. Hay una opción para ocultar los detalles.
- La app instalada no tiene internet: `aviso.json` no le llega. Para un fallo grave hay que publicar una versión nueva en la tienda o en la página de descarga.

## Si hay un fallo grave
1. Pon un texto en `aviso.json` (`texto`). Sale en la app de todo el mundo al abrirla con conexión.
2. Publica el arreglo con una versión nueva.
3. Pon esa versión en `minima`: a quien tenga una anterior se le pide actualizar.
