/* ¿Se puede abrir al público? Uso: npm run listo
   Comprueba lo que una máquina puede comprobar. Lo demás (nombre, revisión de un abogado y de un dietista…) lo decide el titular. */
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { faltan, nifValido, rellena } from './titular.mjs';

const lee = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8'), mal = [], bien = [];
const mira = (ok, si, no) => (ok ? bien : mal).push(ok ? si : no);
const t = JSON.parse(lee('titular.json')), legal = lee('legal.html'), sw = lee('sw.js'), config = lee('js/config.js'), index = lee('index.html'), pkg = JSON.parse(lee('package.json'));
const q = faltan(t);
mira(!q.length, 'Datos del titular completos', `Faltan datos en titular.json: ${q.join(', ')}`);
if (t.nif) mira(nifValido(t.nif), 'El NIF tiene un formato correcto', 'El NIF de titular.json no es válido');
if (t.email) mira(/^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(t.email), 'El correo tiene un formato correcto', 'El correo de titular.json no es válido');
mira(rellena(legal, t) === legal, 'legal.html está al día con titular.json', 'Pasa los datos a legal.html: node tools/titular.mjs');
mira(t.actividad_economica === false, 'Declarado sin actividad económica', t.actividad_economica ? 'Hay actividad económica: las condiciones, la privacidad y el alojamiento están escritos para una app gratuita. Revísalos con un profesional antes de abrir' : 'Indica en titular.json si habrá actividad económica (true o false)');
const v = config.match(/version:'([\d.]+)'/)[1], lv = config.match(/LEGAL = \{version:'([\d.]+)', fecha:'([\d-]+)'/);
mira(sw.includes(`VERSION = '${v}'`) && pkg.version === v, `Misma versión en todas partes: ${v}`, 'La versión no coincide en config.js, sw.js y package.json');
mira(legal.includes(`data-legal-version="${lv[1]}"`) && legal.includes(`Versión ${lv[1]} ·`), `Textos legales en versión ${lv[1]}`, 'La versión de los textos legales no coincide con config.js');
const xy = lee('ios/project.yml'), nv = v.split('.').reduce((n, x) => n*100 + +x, 0);
mira(xy.includes(`MARKETING_VERSION: "${v}"`) && xy.includes(`CURRENT_PROJECT_VERSION: "${nv}"`) && lee('ios/Comun/Almacen.swift').includes(`legal = "${lv[1]}"`), 'La app de iPhone lleva la misma versión', `Pon ${v}, ${nv} y ${lv[1]} en ios/project.yml y ios/Comun/Almacen.swift`);
mira(!/<uses-permission/.test(lee('android/app/src/main/AndroidManifest.xml')), 'La app de Android no pide ningún permiso', 'La app de Android pide permisos: explícalos en legal.html o quítalos');
const lista = dir => readdirSync(new URL('../' + dir, import.meta.url)).flatMap(f => { const p = dir + f; return statSync(new URL('../' + p, import.meta.url)).isDirectory() ? lista(p + '/') : [p]; });
const pre = new Set([...sw.matchAll(/'\.\/([^']+)'/g)].map(m => m[1])), sinPre = ['js/','css/','fonts/'].flatMap(lista).filter(f => !pre.has(f));
mira(!sinPre.length && [...pre].every(f => existsSync(new URL('../' + f, import.meta.url))), 'Todo funciona sin conexión', `Revisa PRECACHE en sw.js: ${sinPre.join(', ')}`);
mira(/Content-Security-Policy/.test(index) && !/<script>|<script (?!type="module" src="js\/|src="js\/)/.test(index), 'Política de seguridad activa y sin código suelto en la página', 'Hay código suelto en index.html o falta la política de seguridad');
const codigo = lista('js/').map(f => [f, lee(f)]), raros = codigo.filter(([f, s]) => /\beval\(|new Function|document\.write|XMLHttpRequest|WebSocket|sendBeacon|importScripts/.test(s) || [...s.matchAll(/fetch\(([^)]*)/g)].some(m => !/^'\.\//.test(m[1])));
mira(!raros.length, 'La app no envía nada a ningún sitio', `Revisa las conexiones de: ${raros.map(x => x[0]).join(', ')}`);
bien.forEach(x => console.log('  ok  ' + x)); mal.forEach(x => console.log('FALTA  ' + x));
console.log(mal.length ? '\nTodavía no está lista para abrirla al público.' : '\nLista por la parte técnica. Falta lo que decide el titular: nombre, revisión legal y revisión de un dietista.');
process.exit(mal.length ? 1 : 0);
