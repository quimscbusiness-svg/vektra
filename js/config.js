/* Nombre y versión de la app. Para cambiar el nombre: aquí, index.html, legal.html y manifest.webmanifest. */
export const APP = {nombre:'Vektra', version:'1.1.0'};
/* Versión de las condiciones y la privacidad (legal.html). Si cambian de verdad, súbela: la app vuelve a pedir el acuerdo. */
export const LEGAL = {version:'1.1', fecha:'2026-12-23'};
/* Dirección pública de la app y de su descarga. Vacías hasta que exista el sitio: con ellas aparecen «Compartir» en la app instalada y el enlace a los widgets en la web. */
export const WEB = '';
export const DESCARGA = '';
export const PREFIJO = 'vektra.';          // todo lo que guarda la app empieza así (sirve para borrarlo entero)
export const CLAVE = 'vektra.v1';          // datos de la persona
export const CLAVE_DEMO = 'vektra.demo';   // datos inventados del ejemplo
export const CLAVE_MODO = 'vektra.modo';   // 'demo' mientras se mira el ejemplo
export const CLAVE_BORRADOR = 'vektra.borrador'; // respuestas a medias del cuestionario
