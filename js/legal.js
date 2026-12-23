/* Textos legales dentro de la app. El texto vive en un solo sitio, legal.html, que también se abre como página normal. */
import { $, toast } from './ui.js';
import { ICON } from './util.js';

let volver = null, texto = null;
const caja = () => $('lector');
export const lectorAbierto = () => !caja().classList.contains('hidden');
export const enlaceLegal = (id, t) => `<a href="./legal.html#${id}" data-legal="${id}">${t}</a>`;
const fondo = si => { for (const id of ['app','onb','modal']) $(id).inert = si; };

async function carga(){
  if (texto) return texto;
  const r = await fetch('./legal.html'); if (!r.ok) throw new Error('sin texto');
  const m = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main'); if (!m) throw new Error('sin texto');
  return texto = m.innerHTML;
}
const ir = id => { const s = id && caja().querySelector('#' + CSS.escape(id)), c = caja().querySelector('.lector-b'); if (s) c.scrollTop += s.getBoundingClientRect().top - c.getBoundingClientRect().top - 8; return s; };
export async function abrirLegal(id){
  let t; try{ t = await carga(); }catch(e){ if (navigator.onLine === false) toast('Sin conexión: ahora no se puede abrir'); else location.href = './legal.html#' + id; return; }
  if (!lectorAbierto()) volver = document.activeElement;
  caja().innerHTML = `<div class="lector-t"><b class="grow">Textos legales</b><button class="icon" data-lector="cerrar" aria-label="Cerrar">${ICON.x}</button></div><div class="lector-b legal" tabindex="-1">${t}</div>`;
  caja().classList.remove('hidden'); fondo(true); const s = ir(id), h = s && s.querySelector('h2'); (h || caja().querySelector('.lector-b')).focus({preventScroll:true});
}
export function cerrarLegal(){ if (!lectorAbierto()) return; caja().classList.add('hidden'); caja().innerHTML = ''; fondo(false); if (volver && volver.isConnected) volver.focus({preventScroll:true}); volver = null; }
export function initLegal(){
  document.addEventListener('click', e => {
    const a = e.target.closest('a[data-legal]'); if (a && !e.metaKey && !e.ctrlKey){ e.preventDefault(); abrirLegal(a.dataset.legal); return; }
    if (!lectorAbierto() || !caja().contains(e.target)) return;
    if (e.target.closest('[data-lector=cerrar]')) cerrarLegal();
    const i = e.target.closest('a[href^="#"]'); if (i){ e.preventDefault(); ir(i.getAttribute('href').slice(1)); }
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && lectorAbierto()){ e.stopImmediatePropagation(); cerrarLegal(); } }, true);
}
