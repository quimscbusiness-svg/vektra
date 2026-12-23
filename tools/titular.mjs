/* Pasa los datos de titular.json a legal.html. Uso: node tools/titular.mjs
   Se puede repetir las veces que haga falta: solo cambia lo que hay entre las marcas. */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const FALTA = 'Pendiente de completar: aquí van los datos de la persona responsable de la app.';
export const faltan = t => ['nombre','nif','domicilio','email'].filter(k => !String(t[k] || '').trim());
export const nifValido = v => { const s = String(v || '').toUpperCase().replace(/[\s.-]/g, ''), m = s.match(/^([XYZ]?)(\d{7,8})([A-Z])$/); return m ? 'TRWAGMYFPDXBNJZSQVHLCKE'[((m[1] ? 'XYZ'.indexOf(m[1]) : '') + m[2]) % 23] === m[3] : /^[A-HJNP-SUVW]\d{7}[0-9A-J]$/.test(s); };

export function rellena(html, t){
  const pon = (marca, texto) => { const re = new RegExp(`(<!--${marca}-->)[\\s\\S]*?(<!--/${marca}-->)`, 'g'); if (!re.test(html)) throw new Error(`Falta la marca ${marca} en legal.html`); html = html.replace(re, (_, a, b) => a + texto + b); };
  const correo = t.email ? `<a href="mailto:${esc(t.email)}">${esc(t.email)}</a>` : 'la dirección del aviso legal', ok = !faltan(t).length;
  pon('TITULAR', ok ? `<ul><li><b>Titular:</b> ${esc(t.nombre)}</li><li><b>NIF:</b> ${esc(t.nif)}</li><li><b>Domicilio:</b> ${esc(t.domicilio)}</li><li><b>Correo de contacto:</b> ${correo}</li></ul>` : `<p class="banner bad" data-pendiente>${FALTA}</p>`);
  pon('EMAIL', correo);
  const h = t.alojamiento; if (h && h.nombre) pon('ALOJAMIENTO', `<li><b>${esc(h.nombre)}</b> (${esc([h.servicio, h.pais].filter(Boolean).join(', '))}) aloja los archivos de la app. Como cualquier web, al descargarla recibe tu dirección IP y la guarda por seguridad. No recibe tus respuestas ni tu plan. ${esc(h.garantias || '')}${/^https:\/\//.test(h.privacidad || '') ? ` <a href="${esc(h.privacidad)}" rel="noopener noreferrer" target="_blank">Su política de privacidad</a>.` : ''}</li>`);
  return html;
}
if (process.argv[1] === fileURLToPath(import.meta.url)){
  const t = JSON.parse(readFileSync(new URL('titular.json', raiz), 'utf8')), f = new URL('legal.html', raiz);
  writeFileSync(f, rellena(readFileSync(f, 'utf8'), t));
  const q = faltan(t); console.log(q.length ? `Aún faltan en titular.json: ${q.join(', ')}` : 'Aviso legal completo.');
}
