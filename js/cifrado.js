/* Copias con contraseña: AES-GCM de 256 bits con clave derivada por PBKDF2-SHA-256 (WebCrypto, del propio navegador).
   La contraseña no se guarda ni sale del móvil: si se olvida, la copia no se puede abrir. */
export const VUELTAS = 600000, CLAVE_MIN = 8; // vueltas: recomendación de OWASP para PBKDF2-HMAC-SHA256
export const hayCifrado = () => !!(globalThis.crypto && crypto.subtle);
export const esCifrada = o => !!o && typeof o === 'object' && o.app === 'vektra' && o.cifrada === 1;
const aTexto = u => { let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const aBytes = t => Uint8Array.from(atob(String(t)), c => c.charCodeAt(0));
async function llave(clave, sal, vueltas, uso){
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(clave).normalize('NFKC')), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2', hash:'SHA-256', salt:sal, iterations:vueltas}, base, {name:'AES-GCM', length:256}, false, [uso]);
}
export async function cifrar(texto, clave){
  const sal = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12)), k = await llave(clave, sal, VUELTAS, 'encrypt');
  const datos = new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM', iv}, k, new TextEncoder().encode(texto)));
  return JSON.stringify({app:'vektra', cifrada:1, metodo:'PBKDF2-SHA256 + AES-256-GCM', vueltas:VUELTAS, sal:aTexto(sal), iv:aTexto(iv), datos:aTexto(datos)});
}
/* Devuelve el texto original. Falla si la contraseña no es esa o si alguien ha tocado el archivo. */
export async function descifrar(o, clave){
  const v = Number(o.vueltas); if (!(v >= 100000 && v <= 2000000)) throw new Error('archivo no válido'); // un archivo raro no puede bloquear el móvil
  const k = await llave(clave, aBytes(o.sal), v, 'decrypt');
  return new TextDecoder().decode(await crypto.subtle.decrypt({name:'AES-GCM', iv:aBytes(o.iv)}, k, aBytes(o.datos)));
}
