/* Pantalla de carga: mínimo 1,3 s en arranque en frío, máximo 3 s, tocar = saltar. */
window.Splash = (() => {
  const el = document.getElementById('splash');
  const t0 = performance.now();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let quick = false;
  try {
    if (sessionStorage.getItem('vektra.splash')) quick = true; else sessionStorage.setItem('vektra.splash', '1');
    const s = JSON.parse((window.VektraNativo ? window.VektraNativo.leer('vektra.v1') : localStorage.getItem('vektra.v1')) || 'null');
    if (s && s.settings && s.settings.splash === false) quick = true;
  } catch (e) {}
  if (quick && el) el.classList.add('quick');
  const MIN = (reduce || quick) ? 0 : 1300, MAX = 3000;
  let done = false; const waiters = [];
  const hide = () => {
    if (done || !el) return; done = true; el.classList.add('out');
    setTimeout(() => { el.remove(); waiters.splice(0).forEach(f => { try { f(); } catch (e) {} }); }, quick ? 160 : 340);
  };
  if (el) el.addEventListener('click', hide);
  setTimeout(hide, MAX);
  return {
    fill({ greet, next }) {
      if (greet) document.getElementById('sp-greet').textContent = greet;
      if (next) document.getElementById('sp-next').textContent = next;
    },
    ready() { setTimeout(hide, Math.max(0, MIN - (performance.now() - t0))); },
    onDone(fn) { if (done && !document.getElementById('splash')) fn(); else waiters.push(fn); },
    get visible() { return !done; }
  };
})();
