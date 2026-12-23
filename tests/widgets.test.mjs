// Puente con los widgets del móvil: node --test tests/widgets.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { nativoFalso } from './nativo-falso.mjs';
import { BASE } from './perfiles.mjs';
const N = globalThis.VektraNativo = nativoFalso();
const E = await import('../js/estado.js'), W = await import('../js/widgets.js'), { almacen, plataforma } = await import('../js/almacen.js'), { todayISO, addDays, mondayOf, weekday } = await import('../js/util.js'), { LEGAL, CLAVE } = await import('../js/config.js'), { ALIMENTOS } = await import('../js/datos/alimentos.js');
E.G.trasGuardar = W.publicar; const hoy = todayISO(), todos = [0,1,2,3,4,5,6];
const nuevo = (extra = {}) => { E.borrarTodo(); E.G.demo = false; E.crearPerfil({...BASE, dias:todos, ...extra}, {acuerdo:true}); };
const dia = () => N.resumen.dias[hoy], guardado = () => JSON.parse(N.mapa.get(CLAVE));

test('En la app instalada todo se guarda en la carpeta de la app, no en el navegador', () => {
  assert.equal(plataforma, 'android'); const usado = []; Object.defineProperty(globalThis, 'localStorage', {configurable:true, get(){ usado.push(1); throw new Error('no se usa'); }}); nuevo(); E.recargar(); E.G.demo = false;
  assert.equal(guardado().perfil.nombre, BASE.nombre); almacen.setItem('vektra.x', 'a'); assert.equal(N.leer('vektra.x'), 'a'); almacen.removeItem('vektra.x'); assert.equal(almacen.getItem('vektra.x'), null); delete globalThis.localStorage;
});
test('El resumen lleva dos semanas y lo mismo que enseña la app', () => {
  nuevo(); const r = N.resumen; assert.equal(r.estado, 'listo'); assert.deepEqual(Object.keys(r.dias), Array.from({length:W.DIAS}, (_, i) => addDays(hoy, i)));
  for (const [d, x] of Object.entries(r.dias)){ const m = E.menuDia(d).platos; assert.equal(x.comidas.length, E.requisitos().m.length); for (const c of x.comidas) assert.equal(c.n, m[c.h].name, `${d} ${c.h}`); assert.equal(x.entreno.t, E.sesion(E.plannedFor(d), d).name); assert.ok(r.compras[x.compra], 'falta la compra de ' + d); }
  const c = E.compra(dia().compra).grupos.flatMap(g => g.items).map(i => i.id); assert.deepEqual(r.compras[dia().compra].grupos.flatMap(g => g.items).map(i => i.id), c); assert.ok(JSON.stringify(r).length < 60000);
  for (const id of Object.keys(ALIMENTOS)) assert.match(id, /^[a-zA-Z0-9_-]{1,40}$/);
});
test('Cada toque llega a la app: agua, comida, hábito, entreno, sueño y compra', () => {
  nuevo(); const r = N.resumen, c = dia().comidas[0].h, h = dia().habitos[0].id, i = r.compras[dia().compra].grupos[0].items[0].id;
  N.toca({k:'agua', d:hoy, ml:250}, {k:'agua', d:hoy, ml:250}, {k:'comida', d:hoy, id:c, v:true}, {k:'habito', d:hoy, id:h, v:true}, {k:'entreno', d:hoy, v:true}, {k:'sueno', d:hoy, bed:'23:30', wake:'07:15'}, {k:'calidad', d:hoy, q:4}, {k:'compra', mon:dia().compra, id:i, v:true});
  assert.equal(W.recoger(), 8); const x = guardado().days[hoy]; assert.equal(x.waterMl, 500); assert.equal(x.meals[c], true); assert.equal(x.habits[h], true); assert.equal(x.training.completed, true); assert.ok(x.training.duration > 0); assert.deepEqual(x.sleep, {bed:'23:30', wake:'07:15', hours:7.75, quality:4}); assert.equal(E.tachado(dia().compra, i), true);
  assert.equal(N.cola.length, 0, 'la cola queda vacía'); assert.equal(dia().agua.ml, 500); assert.equal(dia().comidas[0].on, true); assert.equal(dia().entreno.on, true); assert.equal(dia().sueno.q, 4);
  N.toca({k:'comida', d:hoy, id:c, v:false}, {k:'agua', d:hoy, ml:-250}); W.recoger(); assert.equal(E.getDay(hoy).meals[c], undefined); assert.equal(E.getDay(hoy).waterMl, 250);
});
test('Un toque nunca se cuenta dos veces, aunque la app se cierre justo al guardar', () => {
  nuevo(); N.toca({k:'agua', d:hoy, ml:250}); const publica = N.publicar; N.publicar = () => { throw new Error('se cierra la app'); }; W.recoger(); assert.equal(N.cola.length, 1); assert.equal(E.getDay(hoy).waterMl, 250);
  E.recargar(); assert.equal(E.getDay(hoy).waterMl, 250); N.publicar = publica; assert.equal(W.recoger(), 0); assert.equal(E.getDay(hoy).waterMl, 250); W.publicar(); assert.equal(N.cola.length, 0);
});
test('Recuperar una copia antigua o de otro móvil no pierde ni repite toques', () => {
  nuevo(); N.toca({k:'agua', d:hoy, ml:250}); W.recoger(); const copia = JSON.parse(JSON.stringify(E.state)); copia.toques = {origen:'otro-movil', n:9999}; E.ponerEstado(copia); E.save(); N.toca({k:'agua', d:hoy, ml:250}); assert.equal(W.recoger(), 1); assert.equal(E.getDay(hoy).waterMl, 500); assert.equal(E.state.toques.origen, N.origen);
  E.ponerEstado({...copia, toques:{origen:'<b>', n:'x'}}); assert.equal(E.state.toques, null);
});
test('Lo apuntado de noche en el widget cuenta para su día, aunque la app se abra al día siguiente', () => {
  nuevo(); const ayer = addDays(hoy, -1); N.toca({k:'agua', d:ayer, ml:500}, {k:'comida', d:ayer, id:'cena', v:true}, {k:'sueno', d:addDays(hoy, 1), bed:'23:50'}); assert.equal(W.recoger(), 3); assert.equal(E.getDay(ayer).waterMl, 500); assert.equal(E.getDay(ayer).meals.cena, true); assert.equal(E.getDay(hoy), null); assert.equal(E.getDay(addDays(hoy, 1)).sleep.bed, '23:50');
});
test('Lo que no toca se descarta sin romper nada', () => {
  nuevo(); N.toca({k:'agua', d:hoy, ml:99999}, {k:'agua', d:hoy, ml:'x'}, {k:'comida', d:hoy, id:'resopon', v:true}, {k:'habito', d:hoy, id:'__proto__', v:true}, {k:'constructor', d:hoy}, {k:'agua', d:'mañana', ml:250}, {k:'agua', d:addDays(hoy, 9), ml:250}, {k:'sueno', d:hoy, bed:'25:99'}, {k:'calidad', d:hoy, q:9}, {k:'compra', mon:'2026-01-01', id:'x', v:true}, {k:'compra', mon:mondayOf(hoy), id:'<img>', v:true}, {k:'extra', t:'nada', v:true}, null, {k:'agua', d:hoy, ml:250});
  assert.equal(W.recoger(), 1); assert.equal(E.getDay(hoy).waterMl, 250); assert.equal(N.cola.length, 0); assert.equal(W.aplicarToques(null), 0); assert.equal(W.aplicarToques({origen:'x', lista:'y'}), 0);
  N.toca(...Array.from({length:40}, () => ({k:'agua', d:hoy, ml:250}))); W.recoger(); assert.equal(E.getDay(hoy).waterMl, 6000); N.toca(...Array.from({length:40}, () => ({k:'agua', d:hoy, ml:-250}))); W.recoger(); assert.equal(E.getDay(hoy).waterMl, 0);
});
test('Plan suave: los widgets no enseñan calorías, menú ni lista generada', () => {
  nuevo({cuidado:true}); const t = JSON.stringify(N.resumen); assert.equal(N.resumen.cuidado, true); assert.doesNotMatch(t, /kcal|peso|weight/i); for (const x of Object.values(N.resumen.dias)) for (const c of x.comidas) assert.equal(c.n, ''); assert.deepEqual(Object.values(N.resumen.compras).flatMap(c => c.grupos), []);
  E.state.extras.push({t:'Café', on:false}); E.save(); N.toca({k:'extra', t:'Café', v:true}); assert.equal(W.recoger(), 1); assert.equal(E.state.extras[0].on, true); assert.deepEqual(N.resumen.extras, [{t:'Café', on:true}]);
});
test('El resumen no lleva datos de salud que no hacen falta', () => {
  nuevo({lesiones:['rodilla'], alergias:['gluten']}); E.state.contacts.push({id:'c1', name:'Marta', tel:'+34612345678'}); E.ensureDay(hoy).weight = 71.3; E.ensureDay(hoy).notes = 'secreto'; E.save(); const t = JSON.stringify(N.resumen);
  for (const x of ['71.3','71,3','secreto','Marta','612345678','rodilla','kcal','alergias','lesiones',BASE.nombre]) assert.ok(!t.includes(x), 'no debería llevar ' + x); E.state.settings.wdiscreto = true; E.save(); for (const x of Object.values(N.resumen.dias)){ assert.equal(x.entreno.s, ''); for (const c of x.comidas) assert.equal(c.n, ''); }
});
test('Sin permiso, sin plan o en el ejemplo, los widgets no llevan datos ni apuntan', () => {
  nuevo(); E.state.legal = {version:'0.1', fecha:hoy}; E.save(); assert.deepEqual(Object.keys(N.resumen).sort(), ['estado','hasta','legal','v']); assert.equal(N.resumen.estado, 'permiso'); assert.equal(N.resumen.legal, LEGAL.version); N.toca({k:'agua', d:hoy, ml:250}); assert.equal(W.recoger(), 0); assert.equal(E.getDay(hoy), null);
  E.guardarAcuerdo(); assert.equal(W.recoger(), 1); const antes = JSON.stringify(N.resumen); E.G.demo = true; E.ensureDay(hoy).waterMl = 3000; E.save(); N.toca({k:'agua', d:hoy, ml:250}); assert.equal(W.recoger(), 0); assert.equal(JSON.stringify(N.resumen), antes, 'el ejemplo no toca los widgets'); E.G.demo = false;
});
test('Borrar todo vacía también los widgets', () => { nuevo(); N.toca({k:'agua', d:hoy, ml:250}); E.borrarTodo(); assert.equal(N.mapa.size, 0); assert.equal(N.resumen, null); assert.equal(N.cola.length, 0); W.publicar(); assert.equal(N.resumen.estado, 'vacio'); });
test('La lista de la compra pasa a la semana siguiente el mismo día que en la app', () => { const mon = '2026-12-21'; for (let i = 0; i < 7; i++){ const d = addDays(mon, i); assert.equal(E.semanaCompra(d), weekday(d) === 0 || weekday(d) >= 5 ? '2026-12-28' : mon, d); } });
