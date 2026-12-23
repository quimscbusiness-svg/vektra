# Vektra

Tu dieta, tu entreno y tus hábitos, a tu medida. Cada persona contesta unas preguntas (unos 3 minutos) y la app le monta su plan:

- **Menú** con cantidades, según su objetivo, su tipo de dieta, sus alergias y lo que no le gusta. Cada plato se puede cambiar.
- **Entreno guiado** con los días, el tiempo y el material que tenga. Evita los ejercicios que cargan una zona con molestias.
- **Lista de la compra** hecha, con un botón «Enviar a…» para mandarla por WhatsApp a quien quiera.
- **Widgets** en la app instalada: agua, comidas, hábitos, entreno, sueño y compra desde la pantalla de inicio, sin abrir la app.
- **Tápers**, recordatorios de la noche, agua, sueño, hábitos, peso y progreso.

Es una guía general para personas adultas sanas, de 18 años o más. No la ha revisado un profesional sanitario y no sustituye a un médico, dietista-nutricionista o entrenador. Si alguien indica una situación de salud delicada, la app no muestra calorías, menú ni peso: solo hábitos, descanso y movimiento suave.

## Privacidad y seguridad
No hay servidor, cuentas, anuncios ni estadísticas. Los datos se guardan solo en el móvil de cada persona, con su permiso expreso. Desde Ajustes se puede hacer una copia (con contraseña si se quiere), recuperarla, retirar el permiso o borrarlo todo. Textos completos en [`legal.html`](legal.html). Fallos de seguridad: [`SECURITY.md`](SECURITY.md).

## Probarla en el ordenador
```
npm install
npm run serve      # http://localhost:4174  ·  http://localhost:4174/?ejemplo para ver datos inventados
npm test           # motor (Node) y app (Playwright)
```

## La app instalable
Es la misma web metida en una app propia, con sus widgets. Nada sale del móvil.
```
npm run casos                          # casos que comparan los widgets con la app
cd android && ./gradlew test lint assembleDebug
```
- `android/` · Java, sin bibliotecas. Hace falta el SDK de Android 36. Guía para publicarla: [`docs/publicar.md`](docs/publicar.md).
- `ios/` · Swift. Solo se puede compilar en un Mac: `cd ios && xcodegen generate`.

## Publicarla en la web
Es una web estática: sirve cualquier alojamiento. En GitHub Pages: Settings → Pages → Deploy from a branch → `main` / `(root)`.

Antes de abrirla al público: completa `titular.json`, pasa `npm run titular` y comprueba con `npm run listo`.

## Licencia
Todos los derechos reservados ([`LICENSE`](LICENSE)). Letra: [Archivo](https://github.com/Omnibus-Type/Archivo), SIL Open Font License 1.1 (`fonts/OFL.txt`).
