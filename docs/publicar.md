# Publicar Vektra

Hay tres sitios. Se pueden abrir uno a uno. Antes de cualquiera: `npm run listo` sin nada pendiente.

## 1. La web y la descarga directa para Android
1. Sube este proyecto a un repositorio público y activa GitHub Pages (`main`, carpeta raíz).
2. Escribe la dirección de la web en `WEB` (`js/config.js`).
3. En Releases, crea una versión `v1.1.0` y adjunta el `.apk` firmado. Pon en el texto la huella de la firma y el SHA-256 del archivo.
4. Escribe la dirección de esa descarga en `DESCARGA` (`js/config.js`). A partir de ahí, la web enseña la tarjeta de los widgets.

Quien la descargue así verá un aviso de Android: tiene que permitir instalar desde el navegador. Es normal fuera de Google Play.

Google está empezando a exigir que quien hace la app verifique su identidad, también fuera de Google Play. Empezó en cuatro países en septiembre de 2026 y se amplía al resto a partir de 2027. Mira la fecha de España antes de apostar solo por la descarga directa: https://developer.android.com/developer-verification

## 2. Google Play
- Cuenta de desarrollador a nombre de la persona responsable, con verificación de identidad.
- Cuentas personales nuevas: prueba cerrada con al menos 12 personas apuntadas durante 14 días seguidos antes de abrirla a todo el mundo. https://support.google.com/googleplay/android-developer/answer/14151465
- Se sube el `.aab`, no el `.apk`.
- Seguridad de los datos: la app no recoge ni comparte datos. Es así porque nada sale del móvil.
- Declaración de apps de salud: es de forma física y alimentación, no un producto sanitario. Lee cada pregunta: la formulación cambia.
- Edad: solo mayores de 18.
- Política de privacidad: la dirección pública de `legal.html#privacidad`.
- La ficha no puede prometer resultados ni hablar de curar o tratar.

## 3. App Store (iPhone)
- Hace falta la cuenta de pago del programa de desarrolladores de Apple y un Mac, o el trabajo «iphone» de `.github/workflows/movil.yml`, que compila y prueba en un simulador.
- Un iPhone no puede instalar la app desde una web cualquiera: tiene que pasar por la App Store o por TestFlight.
- En la cuenta: crea el identificador `app.vektra.plan`, el de los widgets `app.vektra.plan.widgets` y el grupo `group.app.vektra.plan`.
- Privacidad de la app: «No se recogen datos».

## La firma de Android
La clave está fuera del proyecto. Sin ella no se puede publicar ninguna actualización de la app ya instalada: guarda dos copias en sitios distintos y no la mandes por chat.

Para compilar firmando, `VEKTRA_FIRMA` apunta a un archivo privado con tres líneas: `archivo=`, `clave=` y `alias=`.
```
cd android
VEKTRA_FIRMA=/ruta/privada/vektra-firma.properties ./gradlew lint test assembleRelease bundleRelease
```

## Cada versión nueva
1. Sube la versión donde dice `CLAUDE.md` y pasa `npm test`, `npm run listo` y `bash tools/movil-virtual.sh`.
2. Compila con la misma firma. El número interno sale solo de la versión.
3. Publica la web y la app a la vez: la instalada no se entera de los cambios de la web.
