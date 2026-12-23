// Genera las imágenes de arranque de iOS (apple-touch-startup-image) con el PRIMER fotograma de la pantalla de carga
// (brazo izquierdo de la V + nombre), para que la animación de la app continúe sin saltos.
// Uso: node tools/make-splash.mjs  → crea splash/*.png e imprime las etiquetas <link> para pegar en el <head>.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { chromium } from 'playwright';

// [ancho, alto, densidad] en puntos CSS, vertical. Cubre del iPhone SE al 17 Pro Max.
const DEVICES = [[440,956,3],[430,932,3],[420,912,3],[402,874,3],[393,852,3],[428,926,3],[390,844,3],[414,896,3],[375,812,3],[414,896,2],[375,667,2]];
const font = readFileSync('fonts/archivo.woff2').toString('base64');
const html = `<style>
@font-face{font-family:Archivo;font-weight:100 900;font-stretch:62% 125%;src:url(data:font/woff2;base64,${font}) format("woff2")}
html,body{margin:0;height:100%} body{display:grid;place-items:center;background:#0C3C41}
.s{display:flex;flex-direction:column;align-items:center;gap:20px;transform:translateY(-4vh)}
.s svg{display:block;width:min(38vw,156px);height:auto}
.w{font:800 expanded 40px/1 Archivo,sans-serif;letter-spacing:-.035em;color:#F1F7F6}
</style><div class="s"><svg viewBox="110 110 840 740"><path fill="#EAF3F2" d="M130 250H330L520 630L420 830Z"/></svg><div class="w">Vektra</div></div>`;

// Con sharp instalado (devDependency) se reducen a paleta de 256 colores: de ~1,8 MB a ~250 KB por imagen, sin diferencia visible.
let sharp = null;
try { sharp = (await import('sharp')).default; } catch { console.warn('sharp no está instalado: las imágenes saldrán sin comprimir.'); }

mkdirSync('splash', { recursive: true });
const browser = await chromium.launch();
const links = [];
for (const [w, h, r] of DEVICES) {
  const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: r });
  await page.setContent(html);
  await page.evaluate(() => document.fonts.ready);
  const file = `splash/apple-splash-${w * r}x${h * r}.png`;
  const png = await page.screenshot();
  writeFileSync(file, sharp ? await sharp(png).png({ palette: true, colors: 64, effort: 10 }).toBuffer() : png);
  await page.close();
  links.push(`<link rel="apple-touch-startup-image" href="${file}" media="(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${r}) and (orientation: portrait)">`);
}
await browser.close();
const out = links.join('\n');
writeFileSync('splash/links.html', `<!--SPLASH-IOS-INICI-->\n${out}\n<!--SPLASH-IOS-FI-->\n`);
console.log(out);
