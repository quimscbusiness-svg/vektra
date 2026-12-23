# Vektra · reglas del proyecto

PWA para que cualquier persona cree su plan de dieta, entreno y hábitos. Sin servidor: todo vive en el navegador de cada móvil. Web estática, módulos ES, sin compilación ni dependencias en la app.

## Estructura
- `index.html` · cascarón y pantalla de carga (CSS crítico inline). Etiquetas de arranque de iOS entre `<!--SPLASH-IOS-INICI-->` y `<!--SPLASH-IOS-FI-->`.
- `css/app.css` · sistema de diseño. Petróleo de base; `--mandarina` solo para «ahora» o «hacia dónde vas». Letra Archivo en tres anchos.
- `js/datos/` · alimentos (por 100 g, con etiquetas de alérgenos), recetas y ejercicios. Aquí se amplía el contenido.
- `js/motor/` · cálculo puro, sin pantalla: `nutricion`, `menu`, `compra`, `entreno`, `plan` (une todo).
- `js/estado.js` · datos guardados, migración, días, menús por semana, rachas.
- `js/onboarding.js` · cuestionario (también edita el perfil). `js/modos.js` · cocina y entreno guiados. `js/demo.js` · ejemplo ficticio. `js/pantallas/` · una por pestaña y `enviar.js`.
- `legal.html` · condiciones, privacidad, aviso legal y salud. `js/legal.js` lo abre dentro de la app. `titular.json` + `npm run titular` ponen los datos de la persona responsable.
- `js/cifrado.js` · copias con contraseña. `js/splash.js` · pantalla de carga. `aviso.json` · aviso urgente y versión mínima (nunca se guarda en caché).
- `js/almacen.js` · dónde se guarda: `localStorage` en la web, `VektraNativo` en la app instalada. `js/widgets.js` · resumen que leen los widgets y cola de toques.
- `android/` e `ios/` · la app instalada y sus widgets. La lógica de los widgets está en `Nucleo.java` y `Nucleo.swift`, y tiene que contar igual que `js/widgets.js`: lo comprueban los mismos casos (`npm run casos` los vuelve a crear).
- `sw.js` · service worker. `tools/` · iconos, imágenes de arranque y `listo.mjs` (¿se puede abrir al público?). `tests/` · motor (Node) y app (Playwright).

## Reglas que no se rompen
1. Los datos están en `localStorage['vektra.v1']` (en la app instalada, en su carpeta privada con el mismo nombre). No cambies la clave ni borres campos: solo se añaden, con `migrate()` y prueba.
2. Nada de datos personales de nadie en el código. El ejemplo («Alex») es inventado.
3. Alergias y dieta: cada alimento nuevo lleva sus etiquetas en `alimentos.js`. Ningún plato puede salir con algo vetado, ni nombrarlo en los pasos (hay prueba).
4. Con `cuidado` (salud delicada): sin calorías, menú, peso ni entreno intenso. Nunca se pregunta ni se guarda cuál es el motivo.
5. Solo mayores de 18. IMC bajo: nunca déficit. Suelo de energía en `nutricion.js` y freno por peso en `estado.js` (`vigilarPeso`).
6. Lo ya registrado no cambia al editar el perfil (`congelarPasado`).
7. Rutas relativas (`./`), sin CDN ni peticiones externas, funciona sin conexión. La caché del service worker usa el prefijo `vektra-` y no borra las de otras apps del mismo dominio.
8. Toda animación respeta `prefers-reduced-motion`. Todo texto del usuario pasa por `esc()`.
9. Sin acuerdo vigente (`state.legal`) no se enseña el plan. Si se guarda un dato nuevo, se usa para otra cosa o entra otra empresa, primero cambia `legal.html` y sube `LEGAL.version` en `js/config.js`.
10. Nada de código suelto en el HTML: lo bloquea la política de seguridad. Sin `eval`, sin conexiones fuera.
11. No prometas resultados ni hables de curar, tratar o adelgazar una cantidad: la app es información general, no un producto sanitario.
12. Widgets: el resumen no lleva peso, calorías, notas, alergias ni contactos. Cada toque es un aviso numerado que se aplica una sola vez (`state.toques`). Si cambia el formato, cambia en los tres sitios y en `tests/`.
13. La app de Android no pide permisos (tampoco internet) ni lleva bibliotecas. La clave con la que se firma nunca entra en el repositorio.
14. Textos en castellano, claros y cortos, en minúscula normal. La lista de la compra puede ir en catalán.

## Publicar cambios
Sube `VERSION` en `sw.js`, `MARKETING_VERSION` y `CURRENT_PROJECT_VERSION` en `ios/project.yml` (y `Version.legal` en `ios/Comun/Almacen.swift` si cambian los textos legales) y `version` en `js/config.js` y `package.json`, añade a `PRECACHE` los archivos nuevos, `npm test` en verde, commit y push. La app avisa: «Hay una versión nueva».
