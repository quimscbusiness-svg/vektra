/* Piezas comunes de la interfaz: avisos, hojas, vibración, sonido, compartir y descargar. */
import { esc } from './util.js';
import { state } from './estado.js';
import { nativo } from './almacen.js';

export const $ = id => document.getElementById(id);
/* app.js rellena esto al arrancar; así las pantallas no dependen unas de otras. */
export const app = {render() {}, renderKeepScroll() {}, setTab() {}, tab:'hoy'};

export function toast(msg, accion){
  const t = $('toast'); t.innerHTML = `<span>${esc(msg)}</span>${accion ? `<button type="button">${esc(accion.t)}</button>` : ''}`; t.classList.toggle('con', !!accion);
  if (accion) t.querySelector('button').onclick = () => { t.classList.remove('show'); accion.f(); };
  t.classList.add('show'); clearTimeout(toast._t); toast._t = setTimeout(quitaToast, accion ? 5000 : 2200);
}
// al cerrarse se vacía: si no, un lector de pantalla lo seguiría encontrando
export const quitaToast = () => { const t = $('toast'); t.classList.remove('show'); clearTimeout(toast._t); toast._t = setTimeout(() => { t.innerHTML = ''; }, 400); };
export function haptic(p){ if (state.settings.haptics && nativo) nativo.vibrar(Array.isArray(p) ? Math.max(...p) : p); else if (state.settings.haptics && navigator.vibrate){ try{ navigator.vibrate(p); }catch(e){} } }

let volver = null;
export function openModal(html){ const sh = $('sheet'); if (!$('modal').classList.contains('open')) { volver = document.activeElement; quitaToast(); } sh.innerHTML = html; sh.style.transform = ''; sh.scrollTop = 0; $('modal').classList.add('open'); const h = sh.querySelector('h2'); if (h){ h.tabIndex = -1; h.focus({preventScroll:true}); } }
export function closeModal(){ $('modal').classList.remove('open'); if (volver && volver.isConnected) volver.focus({preventScroll:true}); volver = null; }
export function initModal(){
  $('modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('modal').classList.contains('open')) closeModal(); });
  const sh = $('sheet'); let y0 = null, dy = 0;
  sh.addEventListener('touchstart', e => { if (sh.scrollTop <= 0 && !/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)){ y0 = e.touches[0].clientY; dy = 0; sh.classList.add('dragging'); } }, {passive:true});
  sh.addEventListener('touchmove', e => { if (y0 == null) return; dy = Math.max(0, e.touches[0].clientY - y0); sh.style.transform = dy ? `translateY(${dy}px)` : ''; }, {passive:true});
  sh.addEventListener('touchend', () => { if (y0 == null) return; sh.classList.remove('dragging'); sh.style.transition = 'transform .2s'; if (dy > 110) closeModal(); sh.style.transform = ''; setTimeout(() => { sh.style.transition = ''; }, 220); y0 = null; });
}

/* ---------- Sonido y pantalla encendida ---------- */
let audio = null, lock = null, quiere = false;
export function prepararSonido(){ try{ audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume && audio.resume(); }catch(e){} }
export function beep(veces = 1, f = 880){
  if (!state.settings.sonido) return;
  try{ prepararSonido(); for (let i = 0; i < veces; i++){ const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i*.4; o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.35, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .28); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + .3); } }catch(e){}
}
async function pide(){ try{ if (quiere && 'wakeLock' in navigator && document.visibilityState === 'visible') lock = await navigator.wakeLock.request('screen'); }catch(e){} }
export function pantallaEncendida(si){ if (nativo){ nativo.encendida(!!si); return; } quiere = si; if (si) pide(); else { try{ lock && lock.release(); }catch(e){} lock = null; } }
document.addEventListener('visibilitychange', () => { if (quiere && document.visibilityState === 'visible') pide(); });

/* ---------- Compartir, copiar y descargar ---------- */
export const inFrame = (() => { try { return window.self !== window.top; } catch(e){ return true; } })();
export const esMovil = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
export const esIOS = /iPhone|iPad|iPod/i.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
/* ¿Se puede ofrecer «Otras apps»? */
export const puedeCompartir = () => !!nativo || (!!navigator.share && !inFrame);
export const instalada = () => !!nativo || matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
export function showText(titulo, text, ayuda = 'Aquí no se puede guardar directamente. Copia el texto y pégalo donde quieras (por ejemplo, en Notas).'){
  openModal(`<h2>${esc(titulo)}</h2><p class="small muted">${esc(ayuda)}</p><textarea id="copy-text" class="alto" readonly>${esc(text)}</textarea>
    <button class="primary list-btn center" data-action="copy-text">Copiar</button><button class="list-btn ghost center" data-action="close">Cerrar</button>`);
}
export function copyText(text, label = 'Copiado'){ if (nativo){ nativo.copiar(text); toast(label); return; } const mal = () => showText('Copiar texto', text); try{ navigator.clipboard.writeText(text).then(() => toast(label), mal); }catch(e){ mal(); } }
export function deliver(filename, text, mime){
  if (nativo){ nativo.guardarArchivo(filename, mime.split(';')[0], text); return; } // el móvil pregunta dónde guardarlo; al terminar avisa con __vektra.guardado
  if (inFrame){ showText(filename, text); return; }
  const blob = new Blob([text], {type:mime});
  const baja = () => { try{ const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast('Archivo guardado'); }catch(e){ showText(filename, text); } };
  try{ const file = new File([blob], filename, {type:mime}); if (esMovil && navigator.canShare && navigator.canShare({files:[file]})){ navigator.share({files:[file], title:filename}).catch(err => { if (err && err.name !== 'AbortError') baja(); }); return; } }catch(e){}
  baja();
}
export function compartir({title, text, url}, alternativa){ if (nativo) nativo.compartir(title || '', [text, url].filter(Boolean).join('\n')); else if (navigator.share && !inFrame){ navigator.share({title, text, url}).catch(err => { if (err && err.name !== 'AbortError') alternativa(); }); } else alternativa(); }

/* ---------- Confeti ---------- */
export function confeti(){
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const c = $('confetti'), g = c.getContext('2d'), dpr = window.devicePixelRatio || 1, W = innerWidth, H = innerHeight;
  c.width = W*dpr; c.height = H*dpr; g.setTransform(dpr,0,0,dpr,0,0); c.classList.add('on');
  const cols = ['#FF6A1F','#FFC04A','#6AD3D8','#86D27A','#74ABFF'], DUR = 1400, t0 = performance.now();
  const ps = Array.from({length:150}, () => ({x:W/2+(Math.random()-.5)*60, y:H*.34, vx:(Math.random()-.5)*13, vy:-Math.random()*13-4, r:Math.random()*7+4, c:cols[Math.random()*cols.length|0], a:Math.random()*6, va:(Math.random()-.5)*.45}));
  const frame = t => { const el = t - t0; g.clearRect(0,0,W,H);
    for (const p of ps){ p.vy += .38; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; g.save(); g.translate(p.x,p.y); g.rotate(p.a); g.globalAlpha = Math.max(0, 1 - el/DUR); g.fillStyle = p.c; g.fillRect(-p.r/2,-p.r/4,p.r,p.r/2); g.restore(); }
    if (el < DUR) requestAnimationFrame(frame); else { g.clearRect(0,0,W,H); c.classList.remove('on'); } };
  requestAnimationFrame(frame);
}
export const emptyState = (text, boton = '') => `<div class="empty"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 19.500h16"/><path d="M6.500 16v-3M11 16V9.500M15.500 16v-5M20 16V6" opacity=".55"/></svg><p>${esc(text)}</p>${boton}</div>`;
export const seg = (accion, ops, actual, extra = '') => `<div class="seg" ${extra}>${ops.map(([k, l]) => `<button type="button" data-action="${accion}" data-v="${esc(k)}" class="${String(actual) === String(k) ? 'on' : ''}" aria-pressed="${String(actual) === String(k)}">${esc(l)}</button>`).join('')}</div>`;
