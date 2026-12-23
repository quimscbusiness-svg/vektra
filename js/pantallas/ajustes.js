/* Pantalla AJUSTES: perfil, preferencias, copias, compartir e instalar. */
import { APP, CLAVE_BORRADOR, WEB, DESCARGA } from '../config.js';
import { almacen, nativo, plataforma } from '../almacen.js';
import { WIDGETS, ponerWidget } from '../widgets.js';
import { enlaceLegal } from '../legal.js';
import { cifrar, descifrar, esCifrada, hayCifrado, CLAVE_MIN } from '../cifrado.js';
import { $, app, toast, openModal, closeModal, deliver, copyText, compartir, seg, inFrame, instalada } from '../ui.js';
import { ICON, esc, fmt, hm, pad, todayISO, daysBetween, shortDate, addDays, DAY_NAMES, WEEK_ORDER, MONTHS, monthStart, monthEnd, weekday, lista } from '../util.js';
import { state, plan, cuidado, hayMenu, huecos, HUECOS, G, save, ponerEstado, migrate, borrarTodo, recalcular, getDay, dayStatus, dayPct, plannedFor, sesion, STATUS_LABEL, reqDe } from '../estado.js';
import { OBJETIVOS, TRABAJOS } from '../motor/nutricion.js';
import { ESTILOS, MATERIALES } from '../datos/ejercicios.js';
import { DIETAS, ALERGIAS } from '../datos/alimentos.js';
import { editarPaso, PERFIL_PASOS } from '../onboarding.js';

export const enlaceApp = () => nativo ? WEB : location.origin + location.pathname.replace(/index\.html$/, '');
const resumen = () => { const p = state.perfil, dias = WEEK_ORDER.filter(d => p.dias.includes(d)).map(d => 'DLMXJVS'[d]).join(' '); return {
  tu:['Datos personales', `${p.nombre} · ${p.edad} años`], cuerpo:['Altura y peso', p.altura ? `${fmt(p.altura, 0)} cm · ${fmt(p.peso, 1)} kg` : ''], objetivo:['Objetivo', OBJETIVOS[p.objetivo]?.t || ''], salud:['Salud y molestias', p.cuidado ? 'Plan suave' : p.lesiones.length ? `${p.lesiones.length} ${p.lesiones.length === 1 ? 'molestia' : 'molestias'}` : 'Todo bien'], dia:['Mi día', `${TRABAJOS[p.trabajo].t} · ${hm(plan.horas.despertar)}–${hm(plan.horas.dormir)}`],
  entreno:['Entreno', `${cuidado() ? 'Suave' : ESTILOS[p.estilo].t} · ${dias} · ${p.minutos} min`], material:['Material y nivel', `${p.material.length ? p.material.map(m => MATERIALES[m].split(' ')[0]).join(', ') : 'Mi cuerpo'} · ${['','Empiezo','Medio','Experto'][p.nivel]}`], dieta:['Dieta y alergias', `${DIETAS[p.dieta].t}${p.alergias.length ? ' · sin ' + lista(p.alergias.map(a => ALERGIAS[a].split(' (')[0].toLowerCase())) : ''}`], gustos:['No me gusta', p.noGusta.length ? `${p.noGusta.length} ${p.noGusta.length === 1 ? 'alimento' : 'alimentos'}` : 'Me gusta todo'],
  comidas:['Organización', `${p.nComidas} comidas${p.taper ? ' · con táper' : ''} · ${p.maxMin} min`], habitos:['Hábitos', `${p.habitos.length} al día`], compra:['Compra', `${DAY_NAMES[p.diaCompra]} · lista en ${p.idiomaLista === 'ca' ? 'catalán' : 'castellano'}`]}; };
/* Widgets: en la app instalada se ponen desde aquí; en la web se explica dónde están. */
export const listaWidgets = () => `<div class="wlista">${WIDGETS.map(w => `<div class="wfila"><span class="wmini" data-w="${w.id}" aria-hidden="true">${ICON['w' + w.id]}</span><span class="grow"><b>${w.t}</b><small>${w.s}</small></span>${plataforma === 'android' ? `<button class="small" data-action="widget-poner" data-id="${w.id}" aria-label="Poner el widget ${w.t}">Poner</button>` : ''}</div>`).join('')}</div>`;
function tarjetaWidgets(){
  if (!nativo) return DESCARGA ? `<div class="card"><h2>Widgets</h2><p class="small">Apunta el agua, las comidas o el entreno desde la pantalla de inicio, sin abrir la app. Los móviles no dejan ponerlos a una página web: están en la app para instalar.</p><a class="btn list-btn center" href="${esc(DESCARGA)}" target="_blank" rel="noopener noreferrer">Descargar la app con widgets</a><p class="small muted">Para llevarte lo que tienes aquí, haz una copia de seguridad y recupérala allí.</p></div>` : '';
  return `<div class="card" id="card-widgets"><h2>Widgets</h2><p class="small muted">Apunta sin abrir la app. Lo que tocas en un widget queda guardado aquí al momento.</p>${listaWidgets()}
    ${plataforma === 'ios' ? '<p class="small">Mantén pulsada la pantalla de inicio, toca <b>Editar</b> → <b>Añadir widget</b> y busca <b>Vektra</b>.</p>' : '<p class="small muted">También puedes mantener pulsada la pantalla de inicio, tocar «Widgets» y buscar Vektra.</p>'}
    <label class="check"><input type="checkbox" data-s="wdiscreto" ${state.settings.wdiscreto ? 'checked' : ''}><span><b>Ocultar detalles en los widgets</b><span class="sub">No enseñan el nombre de tus platos ni de tu sesión. Quien mire tu móvil verá solo las casillas.</span></span></label></div>`;
}
export const subtitulo = () => `${APP.nombre} ${APP.version}`;
export function renderAjustes(){
  const n = Object.keys(state.days).length, lb = state.settings.lastBackup, vieja = !G.demo && n > 6 && (!lb || daysBetween(lb, todayISO()) > 14), r = resumen(), s = state.settings;
  $('view').innerHTML = `<div class="card"><h2>Mi perfil</h2><p class="small muted">Si cambias algo, el plan se rehace desde hoy. Lo que ya has registrado no se toca.</p><div class="perfil">${PERFIL_PASOS().map(id => `<button data-action="editar-paso" data-paso="${id}"><span class="grow"><b>${r[id][0]}</b><small>${esc(r[id][1])}</small></span>${ICON.r}</button>`).join('')}</div></div>
  ${nativo ? tarjetaWidgets() : ''}
  <div class="card"><h2>Horarios</h2><p class="small muted">Se calculan solos con tu hora de levantarte. Aquí los cambias.</p><div class="grid2">${[...(hayMenu() ? huecos() : []), 'entreno'].map(h => { const m = plan.horas[h]; return `<label class="field"><span>${HUECOS[h] || 'Entreno'}</span><input type="time" data-hora="${h}" value="${pad(Math.floor((m % 1440)/60))}:${pad(m % 60)}"></label>`; }).join('')}</div>${Object.keys(state.perfil.horas).length ? '<button class="ghost list-btn center" data-action="horas-reset">Volver a los automáticos</button>' : ''}</div>
  <div class="card"><h2>Preferencias</h2><div class="field"><span>Tema</span>${seg('theme', [['auto','Automático'],['light','Claro'],['dark','Oscuro']], s.theme)}</div>
    ${[['reminders','Avisos en Hoy','Según la hora: sueño, preparar el día, dormir'],['sonido','Sonidos','En los temporizadores de cocina y entreno'],['haptics','Vibración al marcar','En los móviles que la permiten'],['splash','Pantalla de carga animada','Al abrir la app']].map(([k, t, x]) => `<label class="check"><input type="checkbox" data-s="${k}" ${s[k] ? 'checked' : ''}><span><b>${t}</b><span class="sub">${x}</span></span></label>`).join('')}</div>
  ${nativo ? '' : tarjetaWidgets()}
  ${enlaceApp() ? `<div class="card"><h2>Compartir la app</h2><p class="small muted">Cada persona crea su propio plan. Solo se comparte el enlace: tus datos no se envían.</p><button class="primary list-btn center" data-action="compartir-app">${ICON.share} Compartir con alguien</button></div>` : ''}
  <div class="card"><h2>Mis datos</h2>${vieja ? `<div class="banner">${lb ? `Tu última copia es del ${shortDate(lb)}.` : 'Aún no has hecho ninguna copia.'} Haz una y guárdala en Archivos o en la nube.</div>` : ''}<p class="small muted">${G.soloMemoria ? 'Este navegador no deja guardar: al cerrar se pierde todo. Haz una copia antes de salir.' : `Todo se guarda solo en este móvil. ${n} ${n === 1 ? 'día registrado' : 'días registrados'}.${lb ? ` Última copia: ${shortDate(lb)}.` : ''}`}</p>
    <button class="primary list-btn center" data-action="export-json">Hacer copia de seguridad</button><button class="list-btn center" data-action="import-json">Recuperar una copia</button><div class="row"><input type="month" id="csv-month" value="${todayISO().slice(0, 7)}" class="grow" aria-label="Mes"><button data-action="csv">Exportar tabla</button></div><button class="list-btn danger center" data-action="wipe">Borrar todo y empezar de cero</button></div>
  <div class="card"><h2>Privacidad y condiciones</h2><p class="small muted">${G.demo ? 'Estás viendo un ejemplo con datos inventados.' : state.legal ? `Diste tu permiso el ${shortDate(state.legal.fecha)}/${state.legal.fecha.slice(0, 4)}. Tus datos de salud se usan solo aquí, en tu móvil, para montar tu plan.` : 'Tus datos de salud se usan solo aquí, en tu móvil, para montar tu plan.'}</p><nav class="perfil" aria-label="Textos legales">${[['privacidad','Política de privacidad'],['condiciones','Condiciones de uso'],['salud','Salud y seguridad'],['aviso','Aviso legal y contacto'],['accesibilidad','Accesibilidad'],['licencias','Licencias']].map(([k, t]) => enlaceLegal(k, `<span class="grow"><b>${t}</b></span>${ICON.r}`)).join('')}</nav>${G.demo ? '' : '<button class="ghost list-btn center" data-action="retirar">Retirar mi permiso</button>'}</div>
  ${nativo ? '' : `<div class="card"><h2>Instalar</h2>${instalada() ? '<p>Ya la tienes instalada ✓</p>' : inFrame ? '<p class="small">Esto es una vista previa: desde aquí no se puede instalar.</p>' : '<p class="small"><b>iPhone:</b> en Safari, Compartir → «Añadir a pantalla de inicio». La app instalada empieza vacía: haz antes una copia aquí y recupérala allí.</p><p class="small"><b>Android:</b> en Chrome, menú ⋮ → «Instalar aplicación».</p>' + (G.instalar ? '<button class="primary list-btn center" data-action="instalar">Instalar en este móvil</button>' : '')}<button class="ghost list-btn center" data-action="check-update">Buscar actualización</button></div>`}
  <div class="card"><h2>Importante</h2><p class="small muted">Es una guía general para personas adultas sanas, calculada con fórmulas. No la ha revisado un profesional sanitario y no sustituye a un médico, dietista-nutricionista o entrenador. Si algo te sienta mal o te duele, para y consulta. Con alergias, lee siempre las etiquetas.</p><p class="small muted">Dolor en el pecho, desmayo o falta de aire que no se pasa: llama al 112.</p></div>`;
}
export function cambiar(el){
  if (el.dataset.s){ state.settings[el.dataset.s] = el.checked; save(); toast(el.dataset.s === 'wdiscreto' ? (el.checked ? 'Los widgets ya no enseñan detalles' : 'Los widgets enseñan los nombres') : 'Guardado'); }
  if (el.dataset.hora && el.value){ state.perfil.horas[el.dataset.hora] = el.value; recalcular(); save(); toast('Hora cambiada'); app.renderKeepScroll(); }
}
function csv(v){
  const [y, m0] = v.split('-').map(Number), m = m0 - 1, c = x => { if (x == null) return ''; if (typeof x === 'number') return String(Math.round(x*100)/100).replace('.', ','); let t = String(x); if (/^[=+\-@\t]/.test(t)) t = "'" + t; return /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; }, hab = state.perfil.habitos, hs = huecos(), si = b => b ? 'Sí' : 'No';
  const l = [['Fecha','Día','Estado','Cumplimiento (%)', ...hs.map(h => HUECOS[h]), 'Agua (ml)', ...hab.map(h => h.t), 'Entreno previsto','Hecho','Minutos','Horas de sueño','Calidad','Peso (kg)','Notas'].map(c).join(';')];
  for (let d = monthStart(y, m); d <= monthEnd(y, m) && d <= todayISO(); d = addDays(d, 1)){ const x = getDay(d), st = dayStatus(d); l.push([d, DAY_NAMES[weekday(d)], STATUS_LABEL[st], x && !x.sick ? Math.round(dayPct(d, x)*100) : '', ...hs.map(h => x ? si(x.meals[h]) : ''), x ? x.waterMl : '', ...hab.map(h => x && reqDe(d, x).h.includes(h.id) ? si(x.habits[h.id]) : ''), sesion(plannedFor(d), d).name, x ? si(x.training.completed) : '', x ? x.training.duration : '', x ? x.sleep.hours : '', x ? x.sleep.quality : '', x ? x.weight : '', x ? x.notes : ''].map(c).join(';')); }
  deliver(`vektra-${MONTHS[m]}-${y}.csv`, '\ufeff' + l.join('\r\n'), 'text/csv;charset=utf-8');
}
let pendiente = null, cerrada = null;
export const TOPE_COPIA = 8e6; // una copia de años ocupa mucho menos
export function importar(text){
  let o; try{ if (text.length > TOPE_COPIA) throw 0; o = JSON.parse(text); }catch(e){ toast('Ese archivo no es una copia de la app'); return; }
  if (esCifrada(o)){ if (!hayCifrado()){ toast('Este navegador no puede abrir copias con contraseña'); return; } cerrada = o; openModal(`<h2>Copia con contraseña</h2><form id="copia-abrir"><label class="field"><span>Contraseña de la copia</span><input type="password" id="copia-k" autocomplete="off" maxlength="200"></label><p class="small" id="copia-err" role="alert"></p><button class="primary list-btn center">Abrir</button></form><button class="ghost list-btn center" data-action="close">Cancelar</button>`); $('copia-k').focus(); return; }
  if (!o || typeof o !== 'object' || !o.perfil || !o.days){ toast('Ese archivo no es una copia de la app'); return; }
  const m = migrate(o); if (!m.perfil){ toast('A esa copia le faltan datos del perfil'); return; } pendiente = m;
  openModal(`<h2>Recuperar copia</h2><p>Es de <b>${esc(m.perfil.nombre)}</b> y tiene <b>${Object.keys(m.days).length}</b> días registrados.</p>${state.perfil && !G.demo ? '<div class="banner bad">Sustituye todo lo que hay ahora en este móvil.</div>' : ''}<button class="primary list-btn center" data-action="import-si">Recuperar</button><button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
/* ---------- Copia de seguridad ---------- */
function hojaCopia(){
  if (!hayCifrado()){ guardaCopia(JSON.stringify(state, null, 1)); return; }
  openModal(`<h2>Copia de seguridad</h2><p>La copia lleva datos de salud. Con contraseña, solo tú puedes abrirla.</p><form id="copia-form"><label class="field"><span>Contraseña (mínimo ${CLAVE_MIN} letras o números)</span><input type="password" id="copia-k" autocomplete="new-password" maxlength="200"></label><label class="field"><span>Repítela</span><input type="password" id="copia-k2" autocomplete="new-password" maxlength="200"></label><p class="small muted" id="copia-err" role="alert">Apúntala: si la olvidas, nadie puede recuperarla.</p><button class="primary list-btn center">${ICON.lock} Guardar con contraseña</button></form><button class="list-btn center" data-action="copia-abierta">Guardar sin contraseña</button><button class="ghost list-btn center" data-action="close">Cancelar</button>`);
}
function guardaCopia(texto){ closeModal(); state.settings.lastBackup = todayISO(); save(); deliver(`vektra-copia-${todayISO()}.json`, texto, 'application/json'); if (app.tab === 'ajustes' && state.perfil && !inFrame) app.renderKeepScroll(); }
/* Formularios de las hojas: crear una copia cerrada y abrirla. */
export async function enviarHoja(form){
  const err = t => { const e = $('copia-err'); if (e){ e.textContent = t; e.classList.remove('muted'); } }, b = form.querySelector('button'), k = $('copia-k').value, antes = b.innerHTML;
  if (form.id === 'copia-form'){
    if (k.trim().length < CLAVE_MIN){ err(`Usa al menos ${CLAVE_MIN} letras o números.`); $('copia-k').focus(); return; } if (k !== $('copia-k2').value){ err('Las dos contraseñas no son iguales.'); $('copia-k2').focus(); return; }
    b.disabled = true; b.textContent = 'Cerrando la copia…'; try{ const t = await cifrar(JSON.stringify({...state, settings:{...state.settings, lastBackup:todayISO()}}), k); if (form.isConnected) guardaCopia(t); }catch(e){ err('No se ha podido crear. Prueba sin contraseña.'); b.disabled = false; b.innerHTML = antes; }
  } else if (form.id === 'copia-abrir' && cerrada){
    b.disabled = true; b.textContent = 'Abriendo…'; let t = null; try{ t = await descifrar(cerrada, k); }catch(e){} if (!form.isConnected) return;
    if (t === null){ err('No se abre: la contraseña no es esa o el archivo está dañado.'); b.disabled = false; b.innerHTML = antes; $('copia-k').select(); return; }
    cerrada = null; closeModal(); importar(t);
  }
}
const borrado = () => { closeModal(); if (G.demo){ app.salirDemo(true); return; } borrarTodo(); app.tema(); app.empezar(); scrollTo(0, 0); toast('Todo borrado de este móvil'); };
export const acciones = {
  'widget-poner':el => { if (!ponerWidget(el.dataset.id)) openModal(`<h2>Ponlo desde la pantalla de inicio</h2><p>Tu móvil no deja ponerlo desde aquí. Mantén pulsada la pantalla de inicio, toca <b>Widgets</b> y busca <b>Vektra</b>.</p><button class="primary list-btn center" data-action="close">Entendido</button>`); },
  'editar-paso':el => { const y = scrollY; editarPaso(el.dataset.paso, () => { app.render(); scrollTo(0, y); }); },
  theme:el => { state.settings.theme = el.dataset.v; save(); app.tema(); app.renderKeepScroll(); }, 'horas-reset':() => { state.perfil.horas = {}; recalcular(); save(); app.renderKeepScroll(); },
  'compartir-app':() => { const url = enlaceApp(); compartir({title:APP.nombre, text:'Crea tu plan de comida y entreno a tu medida:', url}, () => copyText(url, 'Enlace copiado')); },
  'export-json':hojaCopia, 'copia-abierta':() => guardaCopia(JSON.stringify(state, null, 1)),
  retirar:() => openModal(`<h2>Retirar mi permiso</h2><p>Sin tus datos de salud la app no puede hacer tu plan. Si retiras el permiso, se borra todo de este móvil: perfil, días y personas guardadas.</p><p class="small muted">Las copias que hayas guardado fuera siguen donde las dejaste.</p><button class="list-btn center" data-action="export-json">Hacer antes una copia</button><button class="danger list-btn center" data-action="retirar-si">Retirar y borrar todo</button><button class="ghost list-btn center" data-action="close">Cancelar</button>`), 'retirar-si':borrado,
  'import-json':() => $('import-file').click(), 'import-si':() => { if (!pendiente) return; app.salirDemo(false); ponerEstado(pendiente); pendiente = null; try{ almacen.removeItem(CLAVE_BORRADOR); }catch(e){} save(); closeModal(); app.empezar(); toast('Copia recuperada'); },
  csv:() => { const v = $('csv-month').value; if (v) csv(v); else toast('Elige un mes'); },
  wipe:() => openModal(`<h2>¿Borrar todo?</h2><p>Se borran tu perfil, tus días y tus ajustes de este móvil. No se puede deshacer.</p><label class="field"><span>Escribe BORRAR para confirmar</span><input id="wipe-t" autocomplete="off" autocapitalize="characters"></label><button class="danger list-btn center" data-action="wipe-si">Borrar definitivamente</button><button class="ghost list-btn center" data-action="close">Cancelar</button>`),
  'wipe-si':() => { if ($('wipe-t').value.trim().toUpperCase() !== 'BORRAR'){ toast('Escribe BORRAR para confirmar'); return; } borrado(); },
  'check-update':() => { if (window.__buscar){ window.__buscar(); toast('Buscando…'); } else toast('Solo funciona en la app instalada'); }
};
