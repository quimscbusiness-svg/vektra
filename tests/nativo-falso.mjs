/* Un móvil de mentira: hace lo mismo que la app de Android por fuera (guardar, cola de toques, resumen de los widgets). */
export function nativoFalso(plataforma = 'android', mapa = new Map()){
  const pide = [], N = {
    mapa, pide, resumen:null, n:0, cola:[], origen:'prueba-1',
    plataforma:() => plataforma, leer:k => mapa.get(k) || '', poner:(k, v) => { mapa.set(k, v); return true; }, quitar:k => { mapa.delete(k); },
    vaciar(){ mapa.clear(); N.cola = []; N.resumen = null; pide.push(['vaciar']); },
    publicar(t){ N.resumen = JSON.parse(t); const h = N.resumen.hasta; if (h && h.origen === N.origen) N.cola = N.cola.filter(x => x.n > h.n); },
    toques:() => JSON.stringify({origen:N.origen, lista:N.cola}), destino:() => '',
    toca(...xs){ for (const x of xs) N.cola.push({n:++N.n, ...x}); },
    ...Object.fromEntries(['vibrar','encendida','tema','copiar','compartir','guardarArchivo','ponerWidget'].map(k => [k, (...a) => { pide.push([k, ...a]); return true; }]))
  };
  return N;
}
