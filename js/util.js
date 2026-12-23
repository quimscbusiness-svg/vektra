/* Fechas, formato e iconos. Sin estado. */
export const DAY_NAMES = ['Domingo','Lunes','Martes','Miércoles','Jueves','Viernes','Sábado'];
export const DAY_SHORT = ['D','L','M','X','J','V','S'];
export const MONTHS = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
export const WEEK_ORDER = [1,2,3,4,5,6,0];
export const pad = n => String(n).padStart(2,'0');
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
export const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
export const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
export const todayISO = () => iso(new Date());
export const weekday = s => parse(s).getDay();
export const mondayOf = s => addDays(s, -((weekday(s)+6)%7));
export const longDate = s => { const d = parse(s); return `${DAY_NAMES[d.getDay()]}, ${d.getDate()} de ${MONTHS[d.getMonth()]}`; };
export const shortDate = s => { const d = parse(s); return `${d.getDate()}/${d.getMonth()+1}`; };
export const monthStart = (y,m) => iso(new Date(y,m,1));
export const monthEnd = (y,m) => iso(new Date(y,m+1,0));
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);
const FORMATO = {};
export const fmt = (n, dec=1) => n==null || isNaN(n) ? '—' : (FORMATO[dec] ||= new Intl.NumberFormat('es-ES',{maximumFractionDigits:dec, minimumFractionDigits:0, useGrouping:'always'})).format(Number(n));
export const pct = (a,b) => b ? Math.round(a/b*100) : null;
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const num = v => { if (v===''||v==null) return null; const n = parseFloat(String(v).replace(',','.')); return isNaN(n) ? null : n; };
export const mins = t => { const [h,m] = String(t).split(':').map(Number); return h*60 + m; };
export const hm = m => { m = ((Math.round(m) % 1440) + 1440) % 1440; return `${Math.floor(m/60)}:${pad(m%60)}`; };
export const reloj = s => `${Math.floor(s/60)}:${pad(Math.floor(s%60))}`;
export const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
export const min1 = s => s ? s[0].toLowerCase() + s.slice(1) : s;
export const lista = a => a.length > 1 ? a.slice(0,-1).join(', ') + ' y ' + a[a.length-1] : a[0] || '';
export function weekRange(mon){
  const a = parse(mon), b = parse(addDays(mon,6));
  return a.getMonth() === b.getMonth() ? `${a.getDate()} al ${b.getDate()} de ${MONTHS[b.getMonth()]}` : `${a.getDate()} de ${MONTHS[a.getMonth()]} al ${b.getDate()} de ${MONTHS[b.getMonth()]}`;
}

export const svg = (body, extra='') => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${body}</svg>`;
export const ICON = {
  wdia: '<svg viewBox="0 0 221 170" fill="currentColor" aria-hidden="true"><path d="M0 170L74.5 21H53.5L64 0H109V54H94L36 170Z"/><path d="M56 170L130.5 21H109.500L120 0H165V54H150L92 170Z" opacity=".7"/><path d="M112 170L186.5 21H165.500L176 0H221V54H206L148 170Z" opacity=".45"/></svg>',
  wagua: svg('<path d="M12 3.500c3.500 4 6 7 6 10.300a6 6 0 0 1-12 0C6 10.500 8.500 7.500 12 3.500z"/><path d="M9 14.500a3 3 0 0 0 2.500 2.700"/>'), wcomidas: svg('<path d="M6 3.500v6a2.500 2.500 0 0 0 5 0v-6M8.500 3.500v17M17 20.500v-7h-2.500V8c0-2.500 1-4 2.500-4.500z"/>'),
  whabitos: svg('<rect x="3.500" y="3.500" width="17" height="17" rx="5"/><path d="M8 12.300l2.700 2.700 5.300-5.700"/>'), wentreno: svg('<path d="M6.5 7v10M3.5 9v6M17.5 7v10M20.5 9v6M6.5 12h11"/>'),
  wsueno: svg('<path d="M20 14.500A8 8 0 1 1 9.5 4a6.500 6.500 0 0 0 10.500 10.500z"/>'), wcompra: svg('<path d="M4 9h16l-1.500 9.500a1.800 1.800 0 0 1-1.800 1.500H7.300a1.800 1.800 0 0 1-1.800-1.500z"/><path d="M8.500 9l2-5M15.500 9l-2-5M10 13v3.500M14 13v3.500"/>'),
  l: svg('<path d="M15 5l-7 7 7 7"/>', 'stroke-width="2.4"'), r: svg('<path d="M9 5l7 7-7 7"/>', 'stroke-width="2.4"'), x: svg('<path d="M6 6l12 12M18 6L6 18"/>'),
  bolt: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M13.5 2L4 13.5h6.5L9.5 22 20 9.5h-6.5z"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.9l12-7.5a1 1 0 0 0 0-1.8l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>',
  pausa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1.2"/><rect x="14" y="4.5" width="4" height="15" rx="1.2"/></svg>',
  pot: svg('<path d="M4 10h16v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z"/><path d="M2 10h20M9 6c0-1 1-1.5 1-2.5M14 6c0-1 1-1.5 1-2.5"/>'),
  swap: svg('<path d="M7 4L3.5 7.5 7 11M3.5 7.5H17M17 13l3.5 3.5L17 20M20.5 16.5H7"/>'),
  copy: svg('<rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>'),
  share: svg('<path d="M12 15V3.5M8 7l4-3.5L16 7M6 11H5.5A1.5 1.5 0 0 0 4 12.500v6A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.500v-6a1.5 1.5 0 0 0-1.5-1.500H18"/>'),
  user: svg('<circle cx="12" cy="8" r="4"/><path d="M4.5 20c1-4 4-6 7.5-6s6.5 2 7.5 6"/>'), plus: svg('<path d="M12 5v14M5 12h14"/>', 'stroke-width="2.4"'), check: svg('<path d="M5 12.500l4.5 4.500L19 7.5"/>', 'stroke-width="2.8"'),
  edit: svg('<path d="M4 20l1-4.500L16.5 4 20 7.5 8.5 19z"/><path d="M14 6.500l3.5 3.5"/>'), down: svg('<path d="M6 9l6 6 6-6"/>', 'stroke-width="2.4"'),
  wa: svg('<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.700A7.5 7.5 0 1 1 20 11.500z"/><path d="M9 11.500h6M12.7 9l2.5 2.500-2.5 2.500"/>'), // icono propio: el logotipo de WhatsApp es una marca de otra empresa
  shield: svg('<path d="M12 3l7.5 2.800v5.700c0 4.500-3 7.900-7.5 9.500-4.5-1.600-7.5-5-7.5-9.500V5.800z"/><path d="M8.7 12l2.4 2.400 4.300-4.600"/>'), info: svg('<circle cx="12" cy="12" r="8.500"/><path d="M12 11v5.500M12 7.700v.1"/>'), stop: svg('<path d="M8.300 3.500h7.400l4.800 4.800v7.400l-4.800 4.800H8.300l-4.800-4.800V8.300z"/><path d="M12 7.800v5M12 16.200v.1"/>'), lock: svg('<rect x="5" y="10.500" width="14" height="9.500" rx="2.500"/><path d="M8 10.500V8a4 4 0 0 1 8 0v2.500"/>'),
  glass: '<svg viewBox="0 0 24 36" aria-hidden="true"><path class="fill" d="M5.6 12h12.8l-1.4 19.2a2 2 0 0 1-2 1.8H9a2 2 0 0 1-2-1.8z"/><path d="M3 3h18l-2.2 28.3A3 3 0 0 1 15.8 34H8.2a3 3 0 0 1-3-2.7z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg>'
};
/* Categoría de plato → [color, icono] */
export const CAT = {
  ave:['--amber', svg('<path d="M15.5 3.5a5 5 0 0 1 4.9 6c-.6 3-3.4 4.6-6.4 4.4l-3.3 3.3a1.9 1.9 0 1 1-2.5 2.6 1.9 1.9 0 1 1-1.9-3.3l3.3-3.3c-.3-2.9 1-5.9 3.6-7.300a5 5 0 0 1 2.3-.4z"/>')],
  ternera:['--coral', svg('<path d="M4.5 9.500C6.5 5 13 3.8 17.5 6.500s4 9.5-.5 11.5-7.5.5-9.5-1.5-4.8-3.4-3-7z"/><circle cx="14.5" cy="11" r="2.2"/>')],
  cerdo:['--coral', svg('<path d="M4 14c0-4 3.5-7 8-7s8 3 8 7-3.5 5-8 5-8-1-8-5z"/><path d="M8 11v6M12 10.500v7M16 11v6"/>')],
  pescado:['--blue', svg('<path d="M6 12c2.5-3.5 6-5.5 9-5.5 3 0 5 2 6.5 5.5-1.5 3.5-3.5 5.5-6.5 5.5-3 0-6.5-2-9-5.500z"/><path d="M6 12L2.5 8.500v7z"/><circle cx="17" cy="11" r=".9" fill="currentColor"/>')],
  legumbre:['--teal', svg('<ellipse cx="8.5" cy="9" rx="4" ry="5.5" transform="rotate(-25 8.5 9)"/><ellipse cx="15.5" cy="15" rx="4" ry="5.5" transform="rotate(-25 15.5 15)"/>')],
  huevo:['--amber', svg('<path d="M12 3c3.5 0 6.5 5.5 6.5 10a6.5 6.5 0 0 1-13 0C5.5 8.5 8.5 3 12 3z"/>')],
  desayuno:['--violet', svg('<path d="M3.5 11h17a8.5 8.5 0 0 1-17 0z"/><path d="M8.5 7.500c0-1.5 1-2 1-3.500M12.5 7.500c0-1.5 1-2 1-3.5"/>')],
  lacteo:['--violet', svg('<path d="M6 9h12l-1.4 11H7.400z"/><path d="M5 9h14M8.5 4.500h7L17 9H7z"/>')],
  fruta:['--teal', svg('<path d="M12 7.500c-3-2-8-1-8 5 0 5 3 8.5 6 8.5 1 0 1.5-.5 2-.5s1 .5 2 .5c3 0 6-3.5 6-8.5 0-6-5-7-8-5z"/><path d="M12 7.500c0-2 1-4 3-4.5"/>')],
  otro:['--muted', svg('<circle cx="12" cy="12" r="7"/>')]
};
export const catOf = p => CAT[p && p.cat] || CAT.otro;
/* Tipo de sesión → [color, icono] */
export const TIPO = {
  fuerza:['--blue', svg('<path d="M6.5 7v10M3.5 9v6M17.5 7v10M20.5 9v6M6.5 12h11"/>')], cardio:['--coral', svg('<path d="M3 12h4l2.5-6 4 12 2.5-6h5"/>')],
  movilidad:['--violet', svg('<circle cx="12" cy="5" r="2"/><path d="M5 10c4 1.5 10 1.5 14 0M12 11.500v4M12 15.500L8 20.500M12 15.500l4 5"/>')], paseo:['--teal', svg('<circle cx="13" cy="4.5" r="1.8"/><path d="M13 8l-3 5 3 2.500V21M10 13l-2 8M13 9.500l4 2.5"/>')],
  descanso:['--muted', svg('<path d="M20 14.500A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.500z"/>')], otro:['--muted', svg('<circle cx="12" cy="12" r="7"/>')]
};

/* La marca: una V cuyo brazo derecho es la flecha de un vector. */
export const LOGO = `<svg class="logo" viewBox="110 110 840 740" aria-hidden="true"><path class="sp-base" d="M130 250H330L520 630L420 830Z"/><path class="sp-flecha" d="M420 830L700 270H560L630 130H930V490H830L660 830Z"/></svg>`;
