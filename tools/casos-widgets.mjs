/* Casos para comprobar que los widgets de Android y iPhone cuentan igual que la app: node tools/casos-widgets.mjs
   Cada caso trae un resumen, unos toques y el resumen que deja la app después de aplicarlos. */
import { writeFileSync } from 'node:fs';
import { nativoFalso } from '../tests/nativo-falso.mjs';
import { BASE } from '../tests/perfiles.mjs';
const N = globalThis.VektraNativo = nativoFalso();
const E = await import('../js/estado.js'), W = await import('../js/widgets.js'), { todayISO, addDays } = await import('../js/util.js');
E.G.trasGuardar = W.publicar;
let semilla = 7; const azar = n => (semilla = (semilla*1103515245 + 12345) % 2147483648) % n, elige = a => a[azar(a.length)], hoy = todayISO(), casos = [];
const perfiles = [{}, {cuidado:true}, {nComidas:5, dias:[0,1,2,3,4,5,6]}, {nComidas:3, dias:[1]}, {dieta:'vegana', idiomaLista:'ca'}];
for (let c = 0; c < 25; c++){
  E.borrarTodo(); E.crearPerfil({...BASE, ...perfiles[c % perfiles.length]}, {acuerdo:true}); E.state.extras = [{t:'Café', on:false}, {t:'Papel & jabón', on:true}]; E.save(); N.origen = 'c' + c; const antes = structuredClone(N.resumen), toques = [];
  for (let i = 0; i < 12; i++){ const d = addDays(hoy, azar(2)), x = antes.dias[d], g = elige(antes.compras[x.compra].grupos.concat([null])) , v = azar(3) > 0;
    toques.push(elige([{k:'agua', d, ml:elige([250, 250, 250, -250, 1000])}, {k:'comida', d, id:elige(x.comidas).h, v}, {k:'habito', d, id:elige(x.habitos).id, v}, {k:'entreno', d, v}, {k:'sueno', d, bed:elige(['23:30','00:15','22:05'])}, {k:'sueno', d, wake:elige(['07:15','6:40'.padStart(5, '0'),'08:00'])}, {k:'calidad', d, q:1 + azar(5)}, {k:'extra', t:elige(['Café','Papel & jabón']), v}, g ? {k:'compra', mon:x.compra, id:elige(g.items).id, v} : {k:'agua', d, ml:250}])); }
  N.toca(...toques); const cola = structuredClone(N.cola); W.recoger();
  const pct = Object.fromEntries([hoy, addDays(hoy, 1)].map(d => { const p = E.dayItems(d, E.getDay(d) || E.blankDay()); return [d, [p.done, p.total]]; }));
  casos.push({hoy, antes, cola, despues:N.resumen, pct});
}
const recorta = r => { const d = Object.keys(r.dias).slice(0, 2); r.dias = Object.fromEntries(d.map(k => [k, r.dias[k]])); r.compras = Object.fromEntries(Object.entries(r.compras).filter(([k]) => d.some(x => r.dias[x].compra === k))); return r; };
for (const c of casos){ recorta(c.antes); recorta(c.despues); }
const f = process.argv[2] || 'android/app/src/test/resources/casos.json'; writeFileSync(f, JSON.stringify(casos)); console.log(casos.length, 'casos en', f); process.exit(0);
