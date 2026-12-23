/* =====================================================================
   Arranque, navegación y eventos. Módulos ES, sin dependencias ni compilación.
   ===================================================================== */
import { APP, LEGAL, CLAVE, CLAVE_DEMO, CLAVE_MODO } from './config.js';
import { $, app, toast, haptic, openModal, closeModal, initModal, copyText, inFrame } from './ui.js';
import { reduceMotion, todayISO, addDays, hm } from './util.js';
import * as E from './estado.js';
import { initModos, modoAbierto, cerrarModo, openEntreno } from './modos.js';
import { initOnb, bienvenida, pedirAcuerdo, instalarApp, onbAbierto, cerrarOnb } from './onboarding.js';
import { initLegal, lectorAbierto, cerrarLegal } from './legal.js';
import { crearDemo } from './demo.js';
import { almacen, nativo } from './almacen.js';
import { publicar, recoger } from './widgets.js';
import { abrirEnviar } from './pantallas/enviar.js';
import * as hoy from './pantallas/hoy.js';
import * as dieta from './pantallas/dieta.js';
import * as entreno from './pantallas/entreno.js';
import * as cal from './pantallas/calendario.js';
import * as progreso from './pantallas/progreso.js';
import * as ajustes from './pantallas/ajustes.js';
import * as enviar from './pantallas/enviar.js';

const { G } = E, view = $('view');
const TABS = {
  hoy:['Hoy', hoy.renderHoy, () => { const h = new Date().getHours(); return `${h >= 5 && h < 13 ? 'Buenos días' : h >= 13 && h < 21 ? 'Buenas tardes' : 'Buenas noches'}, ${E.state.perfil.nombre}`; }],
  dieta:['Dieta', dieta.renderDieta, dieta.subtitulo], entreno:['Entreno', entreno.renderEntreno, entreno.subtitulo], calendario:['Calendario', cal.renderCalendario, cal.subtitulo],
  progreso:['Progreso', progreso.renderProgreso, progreso.subtitulo], ajustes:['Ajustes', ajustes.renderAjustes, ajustes.subtitulo]
};
const ACC = {...hoy.acciones, ...dieta.acciones, ...entreno.acciones, ...cal.acciones, ...progreso.acciones, ...ajustes.acciones, ...enviar.acciones,
  close:closeModal, instalar:instalarApp, 'goto-settings':() => setTab('ajustes'), 'goto-day':el => { hoy.verDia(el.dataset.d); closeModal(); setTab('hoy'); },
  'copy-text':() => { const t = $('copy-text'); t.select(); (navigator.clipboard ? navigator.clipboard.writeText(t.value) : Promise.reject()).then(() => toast('Copiado'), () => { try{ document.execCommand('copy'); }catch(e){} toast('Texto seleccionado: cópialo'); }); },
  'salir-demo':() => app.salirDemo(true)
};

function pildora(){ const p = $('tab-pill'), b = document.querySelector(`#tabs button[data-tab="${app.tab}"]`); if (!b || !b.offsetWidth){ p.style.opacity = '0'; return; } p.style.opacity = '1'; p.style.width = b.offsetWidth + 'px'; p.style.transform = `translateX(${b.offsetLeft}px)`; }
function render(){ if (!E.state.perfil) return; TABS[app.tab][1](); $('subtitle').textContent = TABS[app.tab][2](); $('demo-bar').classList.toggle('hidden', !G.demo); $('storage-flag').classList.toggle('hidden', !G.soloMemoria && G.ok); }
function setTab(t, animar = true){
  const ir = () => { app.tab = t; $('title').textContent = TABS[t][0]; document.querySelectorAll('#tabs button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); }); render(); scrollTo(0, 0); pildora(); };
  if (animar && app.tab !== t && document.startViewTransition && !reduceMotion()) document.startViewTransition(ir); else ir();
}
app.render = render; app.setTab = setTab; app.renderKeepScroll = () => { const y = scrollY; render(); scrollTo(0, y); };
app.tema = () => { const t = E.state.settings.theme; if (t === 'light' || t === 'dark') document.documentElement.dataset.theme = t; else delete document.documentElement.dataset.theme; if (nativo) nativo.tema(t); };

/* ---------- Ejemplo ---------- */
const modoDemo = si => { G.demo = si; try{ if (si) almacen.setItem(CLAVE_MODO, 'demo'); else { almacen.removeItem(CLAVE_MODO); almacen.removeItem(CLAVE_DEMO); } }catch(e){} };
app.salirDemo = volver => { if (!G.demo) return; E.save(); modoDemo(false); E.recargar(); app.tema(); if (volver) app.empezar(); };
app.empezar = () => { if (E.state.perfil && !G.demo && !E.acuerdoHecho()){ app.tema(); pedirAcuerdo(app.empezar); } else if (E.state.perfil){ cerrarOnb(); hoy.verDia(todayISO()); app.tema(); setTab('hoy', false); } else bienvenida(); publicar(); };

/* ---------- Eventos ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('#tabs button'); if (t){ haptic(6); if (t.dataset.tab === 'dieta' && app.tab !== 'dieta') dieta.verDieta('menu'); if (t.dataset.tab === 'entreno' && app.tab !== 'entreno') entreno.verEntreno(todayISO()); if (t.dataset.tab === 'hoy' && app.tab === 'hoy') hoy.verDia(todayISO()); setTab(t.dataset.tab); return; }
  const el = e.target.closest('[data-action]'); if (el && ACC[el.dataset.action]) ACC[el.dataset.action](el);
});
view.addEventListener('input', e => { const el = e.target; if (app.tab === 'hoy' && el.dataset.f && el.type !== 'checkbox' && el.type !== 'time') hoy.campo(el); });
view.addEventListener('change', e => { const el = e.target;
  if (app.tab === 'hoy' && el.dataset.f) hoy.campo(el);
  if (el.dataset.hecho !== undefined){ if (el.checked) E.state.cookDone[el.dataset.hecho] = true; else delete E.state.cookDone[el.dataset.hecho]; el.closest('label').classList.toggle('done', el.checked); haptic(8); E.saveSoon(); }
  if (el.dataset.shop !== undefined || el.dataset.extra !== undefined) dieta.marcarCompra(el);
  if (app.tab === 'ajustes') ajustes.cambiar(el);
});
view.addEventListener('submit', e => { e.preventDefault(); if (e.target.id === 'extra-form') dieta.anadirExtra(); });
$('sheet').addEventListener('input', e => { const id = e.target.id; if (id === 'env-saludo') enviar.escribirSaludo(e.target.value); if (id === 'env-nombre' || id === 'env-tel') enviar.escribirPersona(); });
$('sheet').addEventListener('change', e => { if (e.target.id === 'env-alergias') enviar.avisarAlergias(e.target.checked); });
$('sheet').addEventListener('submit', e => { e.preventDefault(); if (/^copia-/.test(e.target.id)) ajustes.enviarHoja(e.target); });
$('import-file').addEventListener('change', e => { const f = e.target.files[0]; if (!f) return; if (f.size > ajustes.TOPE_COPIA*1.5){ toast('Ese archivo es demasiado grande para ser una copia'); e.target.value = ''; return; } const r = new FileReader(); r.onload = () => ajustes.importar(String(r.result)); r.readAsText(f); e.target.value = ''; });

/* ---------- Guardado y cambio de día ---------- */
G.alFallar = () => { $('storage-flag').classList.remove('hidden'); toast('No se ha podido guardar. Haz una copia de tus datos.'); };
let ultimoDia = todayISO();
function pulso(){ if (!E.state.perfil || onbAbierto() || lectorAbierto()) return; const h = todayISO(); if (h !== ultimoDia){ const antes = ultimoDia; ultimoDia = h; if (hoy.sel === antes) hoy.verDia(h); if (!modoAbierto()) app.renderKeepScroll(); } else if (app.tab === 'hoy' && !modoAbierto()) hoy.refrescar(); }
setInterval(pulso, 60000);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden'){ if (G.sucio) E.save(); } else { toques(); pulso(); publicar(); } });
addEventListener('pagehide', () => { if (G.sucio) E.save(); });
addEventListener('storage', e => { if (e.key === E.claveActiva() && !G.sucio && !onbAbierto() && !modoAbierto()){ E.recargar(); app.empezar(); } });
addEventListener('resize', pildora); document.fonts && document.fonts.ready.then(pildora);

/* ---------- App instalada: widgets y botón «atrás» ---------- */
G.trasGuardar = publicar;
/* Pasa al estado lo que se ha tocado en los widgets y repinta sin molestar a quien esté escribiendo. */
function toques(){
  if (!nativo || !recoger()) return;
  const a = document.activeElement, escribe = a && view.contains(a) && /^(INPUT|TEXTAREA)$/.test(a.tagName) && a.type !== 'checkbox';
  if (E.state.perfil && !onbAbierto() && !modoAbierto() && !lectorAbierto() && !escribe) app.renderKeepScroll();
}
const libre = () => E.state.perfil && !onbAbierto() && !modoAbierto() && !lectorAbierto();
/* Un widget puede abrir la app en su sitio. */
function abrir(sitio){
  if (!sitio || !libre()) return; closeModal(); hoy.verDia(todayISO());
  if (sitio === 'compra' || sitio === 'enviar'){ dieta.verDieta('compra'); setTab('dieta', false); if (sitio === 'enviar') abrirEnviar(E.cuidado() ? E.lunes(todayISO()) : E.semanaCompra()); }
  else if (sitio === 'entreno'){ setTab('entreno', false); if (E.isSession(E.plannedFor(todayISO())) || E.kindOf(E.plannedFor(todayISO())) !== 'descanso') openEntreno(todayISO(), E.plannedFor(todayISO())); }
  else setTab('hoy', false);
}
/* Botón «atrás» del móvil: cierra lo último que se abrió. Devuelve false cuando ya no queda nada y toca salir. */
function atras(){
  if (lectorAbierto()){ cerrarLegal(); return true; }
  if ($('modal').classList.contains('open')){ closeModal(); return true; }
  if (modoAbierto()){ cerrarModo(); return true; }
  if (onbAbierto()){ const b = $('onb').querySelector('[data-o=cancelar],[data-o=atras],[data-o=volver]'); if (b){ b.click(); return true; } return false; }
  if (app.tab !== 'hoy'){ setTab('hoy'); return true; }
  if (hoy.sel !== todayISO()){ hoy.verDia(todayISO()); app.render(); return true; }
  return false;
}
if (nativo) window.__vektra = {toques, abrir, atras, fallo:() => G.alFallar(), guardado:ok => toast(ok ? 'Archivo guardado' : 'No se ha guardado ningún archivo')};

/* ---------- Actualizaciones ---------- */
function actualizaciones(){
  if (inFrame || nativo || !('serviceWorker' in navigator) || !/^https?:$/.test(location.protocol)) return;
  const habia = !!navigator.serviceWorker.controller; let ya = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (habia && !ya){ ya = true; location.reload(); } });
  navigator.serviceWorker.register('./sw.js').then(reg => {
    const ofrece = w => { const b = $('update-btn'); b.onclick = () => { b.disabled = true; b.textContent = 'Actualizando…'; if (G.sucio) E.save(); w.postMessage('SKIP_WAITING'); }; $('update').classList.remove('hidden'); };
    if (reg.waiting && navigator.serviceWorker.controller) ofrece(reg.waiting);
    reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) ofrece(w); }); });
    const mira = () => reg.update().catch(() => {}); document.addEventListener('visibilitychange', () => { if (!document.hidden) mira(); }); window.__buscar = mira;
  }).catch(() => {});
}

/* Aviso de seguridad: aviso.json vive junto a la app y se mira al abrirla. Sirve para avisar a todo el mundo de un fallo
   importante y para pedir que se actualice quien tenga una versión anterior a `minima`. No envía nada. */
const numV = v => String(v).split('.').reduce((n, x) => n*1000 + (parseInt(x, 10) || 0), 0);
async function avisoSeguridad(){
  if (inFrame || nativo || navigator.onLine === false) return;
  let a; try{ const r = await fetch('./aviso.json', {cache:'no-store'}); if (!r.ok) return; a = await r.json(); }catch(e){ return; }
  if (!a || typeof a !== 'object') return;
  const vieja = /^\d+\.\d+\.\d+$/.test(a.minima || '') && numV(APP.version) < numV(a.minima), texto = typeof a.texto === 'string' ? a.texto.slice(0, 400) : '', c = $('aviso-seg');
  if (!vieja && !texto) return;
  c.textContent = ''; const p = document.createElement('p'); p.textContent = texto || 'Esta versión tiene un fallo importante. Actualiza antes de seguir usándola.'; c.append(p);
  if (vieja){ const b = document.createElement('button'); b.className = 'primary'; b.textContent = 'Actualizar ahora'; b.onclick = async () => { b.disabled = true; if (G.sucio) E.save(); try{ const reg = await navigator.serviceWorker.getRegistration(); if (reg){ await reg.update(); if (reg.waiting){ reg.waiting.postMessage('SKIP_WAITING'); return; } } }catch(e){} location.reload(); }; c.append(b); }
  c.classList.remove('hidden');
}

/* ---------- Arranque ---------- */
function boot(){
  if (nativo) recoger();
  app.tema(); initLegal(); initModal(); initModos();
  initOnb({demo:() => { modoDemo(true); crearDemo(); app.empezar(); toast('Datos inventados: toca lo que quieras'); }, fin:() => { hoy.verDia(todayISO()); app.tema(); setTab('hoy', false); }});
  const q = new URLSearchParams(location.search);
  if (q.has('ejemplo') && !E.state.perfil){ modoDemo(true); crearDemo(); }
  if (E.state.perfil && !G.demo && !E.acuerdoHecho()) pedirAcuerdo(app.empezar);
  else if (E.state.perfil){ if (q.get('vista') === 'compra') dieta.verDieta('compra'); const t = q.get('tab'); setTab(TABS[t] ? t : 'hoy', false); if (!reduceMotion()){ view.classList.add('enter'); setTimeout(() => view.classList.remove('enter'), 800); } }
  else bienvenida();
  const S = window.Splash; if (S){ if (E.state.perfil) try{ const s = E.sesion(E.plannedFor(todayISO()), todayISO()); S.fill({greet:TABS.hoy[2](), next:`Hoy · ${s.name}`}); }catch(e){} S.onDone(pildora); S.ready(); }
  actualizaciones(); setTimeout(avisoSeguridad, 1200);
  if (nativo){ publicar(); abrir(nativo.destino()); }
  // Con la app ya pintada, prepara la semana que viene para que cambiar de día sea inmediato.
  if (E.state.perfil && E.hayMenu()) setTimeout(() => { try{ E.semanaMenu(addDays(todayISO(), 7 - (new Date().getDay() + 6) % 7)); }catch(e){} }, 1500);
}
boot();
/* Para las pruebas automáticas */
window.__tf = {E, get state(){ return E.state; }, get plan(){ return E.plan; }, version:APP.version, legal:LEGAL.version, hm, copyText, openModal, CLAVE};
