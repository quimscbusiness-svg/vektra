// Genera los iconos de Vektra a partir de dos trazos. Uso: node tools/make-icons.mjs [carpeta]
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { chromium } from 'playwright';
const OUT = process.argv[2] || '.';
// La V: brazo izquierdo y brazo derecho en forma de flecha (caja 130–930 × 130–830)
export const IZQUIERDA = 'M130 250H330L520 630L420 830Z', FLECHA = 'M420 830L700 270H560L630 130H930V490H830L660 830Z';
const dentro = (izq, der, z) => `<g transform="translate(512 512) scale(${z}) translate(-530 -480)"><path fill="${izq}" d="${IZQUIERDA}"/><path fill="${der}" d="${FLECHA}"/></g>`;
const svg = c => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1024 1024">${c}</svg>`;
const icon = svg(`<rect width="1024" height="1024" fill="#0C3C41"/>${dentro('#EAF3F2', '#FF6A1F', .74)}`);
const mask = svg(`<rect width="1024" height="1024" fill="#0C3C41"/>${dentro('#EAF3F2', '#FF6A1F', .62)}`); // margen para los recortes de Android
const mono = svg(dentro('#FFFFFF', '#FFFFFF', .62));
writeFileSync(join(OUT, 'icon.svg'), icon); writeFileSync(join(OUT, 'icon-monochrome.svg'), mono);
const PNGS = [['icon-180.png', icon, 180], ['icon-192.png', icon, 192], ['icon-512.png', icon, 512], ['icon-maskable-512.png', mask, 512], ['icon-monochrome-512.png', mono, 512], ['favicon-32.png', icon, 32]];
const browser = await chromium.launch();
for (const [f, s, z] of PNGS){ const page = await browser.newPage({viewport:{width:z, height:z}}); await page.setContent(`<style>html,body{margin:0}svg{display:block;width:${z}px;height:${z}px}</style>${s}`); await page.screenshot({path:join(OUT, f), omitBackground:true}); await page.close(); }
await browser.close(); console.log('Iconos generados en', OUT);
