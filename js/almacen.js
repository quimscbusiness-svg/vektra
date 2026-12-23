/* Dónde se guardan los datos. En el navegador, en localStorage. En la app instalada (Android y iPhone), en la carpeta
   privada de la app, a través de window.VektraNativo: así no se pierden y los widgets pueden funcionar sin abrirla.
   En los dos casos se quedan en el móvil. */
const N = globalThis.VektraNativo;
export const nativo = N && typeof N.leer === 'function' && typeof N.publicar === 'function' ? N : null;
export const plataforma = nativo ? (nativo.plataforma() === 'ios' ? 'ios' : 'android') : 'web';
export const almacen = nativo ? {
  getItem:k => nativo.leer(k) || null,
  setItem:(k, v) => { if (nativo.poner(k, String(v)) === false) throw new Error('no se ha podido guardar'); },
  removeItem:k => { nativo.quitar(k); }
} : {
  getItem:k => localStorage.getItem(k), setItem:(k, v) => localStorage.setItem(k, v), removeItem:k => localStorage.removeItem(k)
};
