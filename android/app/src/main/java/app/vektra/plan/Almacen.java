package app.vektra.plan;

import android.content.Context;
import android.util.AtomicFile;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;
import java.util.regex.Pattern;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Todo lo que guarda la app, en su carpeta privada: el estado de la página, el resumen para los widgets y la cola de toques.
 * Ninguna otra app puede leerla y no entra en las copias de Google (ver el manifiesto). Cada archivo se escribe entero o no se escribe.
 */
final class Almacen {
  private static final Pattern CLAVE = Pattern.compile("vektra\\.[\\p{L}0-9.]{1,40}");
  private static final Object LLAVE = new Object();
  private Almacen() {}

  private static File carpeta(Context c){ File f = new File(c.getFilesDir(), "vektra"); if (!f.isDirectory() && !f.mkdirs() && !f.isDirectory()) throw new IllegalStateException("sin carpeta"); return f; }
  private static File fichero(Context c, String clave){ StringBuilder s = new StringBuilder(); for (byte b : clave.getBytes(StandardCharsets.UTF_8)) s.append(b >= 'a' && b <= 'z' || b >= '0' && b <= '9' || b == '.' ? String.valueOf((char)b) : String.format("_%02x", b)); return new File(carpeta(c), s + ".json"); }
  private static String lee(File f){ if (!f.exists() && !new File(f.getPath() + ".bak").exists()) return ""; try{ return new String(new AtomicFile(f).readFully(), StandardCharsets.UTF_8); }catch(IOException e){ return ""; } }
  private static boolean escribe(File f, String t){ AtomicFile a = new AtomicFile(f); FileOutputStream o = null; try{ o = a.startWrite(); o.write(t.getBytes(StandardCharsets.UTF_8)); a.finishWrite(o); return true; }catch(IOException e){ if (o != null) a.failWrite(o); return false; } }

  /* ---------- Estado de la página ---------- */
  static String leer(Context c, String k){ if (!valida(k)) return ""; synchronized (LLAVE){ return lee(fichero(c, k)); } }
  static boolean poner(Context c, String k, String v){ if (!valida(k) || v == null) return false; synchronized (LLAVE){ return escribe(fichero(c, k), v); } }
  static void quitar(Context c, String k){ if (valida(k)) synchronized (LLAVE){ new AtomicFile(fichero(c, k)).delete(); } }
  private static boolean valida(String k){ return k != null && CLAVE.matcher(k).matches(); }
  static void vaciar(Context c){ synchronized (LLAVE){ File[] l = carpeta(c).listFiles(); if (l != null) for (File f : l) if (!f.delete()) f.deleteOnExit(); } }

  /* ---------- Resumen y cola de toques ---------- */
  private static File resumen(Context c){ return new File(carpeta(c), "resumen.json"); }
  private static File cola(Context c){ return new File(carpeta(c), "cola.json"); }
  private static JSONObject leeCola(Context c){
    try{ JSONObject q = new JSONObject(lee(cola(c))); if (q.has("origen") && q.optJSONArray("lista") != null) return q; }catch(JSONException e){ /* vacía o dañada: se empieza otra */ }
    try{ return new JSONObject().put("origen", UUID.randomUUID().toString()).put("n", 0).put("lista", new JSONArray()); }catch(JSONException e){ throw new IllegalStateException(e); }
  }
  static String toques(Context c){ synchronized (LLAVE){ JSONObject q = leeCola(c); if (!cola(c).exists()) escribe(cola(c), q.toString()); return q.toString(); } }

  /** Guarda el resumen y quita de la cola justo los toques que la app ya ha apuntado. */
  static boolean publicar(Context c, String json){
    synchronized (LLAVE){
      JSONObject r; try{ r = new JSONObject(json); }catch(JSONException e){ return false; }
      if (!escribe(resumen(c), json)) return false;
      JSONObject h = r.optJSONObject("hasta"), q = leeCola(c);
      if (h != null && h.optString("origen").equals(q.optString("origen"))){ JSONArray a = q.optJSONArray("lista"), b = new JSONArray(); for (int i = 0; i < a.length(); i++){ JSONObject x = a.optJSONObject(i); if (x != null && x.optLong("n") > h.optLong("n")) b.put(x); } if (b.length() != a.length()) guardaCola(c, q, b); }
      return true;
    }
  }
  /** Añade un toque. Solo si el resumen está listo y el permiso sigue vigente. */
  static boolean apunta(Context c, JSONObject toque){
    synchronized (LLAVE){
      JSONObject r = leeResumen(c); if (r == null || Nucleo.estado(r, BuildConfig.LEGAL, java.time.LocalDate.now()) != Nucleo.Estado.LISTO) return false;
      JSONObject q = leeCola(c); JSONArray a = q.optJSONArray("lista"); if (a.length() >= 5000) return false; long n = q.optLong("n") + 1;
      try{ a.put(toque.put("n", n)); q.put("n", n); }catch(JSONException e){ return false; }
      return guardaCola(c, q, a);
    }
  }
  private static boolean guardaCola(Context c, JSONObject q, JSONArray a){ try{ q.put("lista", a); }catch(JSONException e){ return false; } return escribe(cola(c), q.toString()); }
  private static JSONObject leeResumen(Context c){ try{ return new JSONObject(lee(resumen(c))); }catch(JSONException e){ return null; } }

  /** Lo que tienen que pintar los widgets ahora mismo. */
  static JSONObject vista(Context c){ synchronized (LLAVE){ return Nucleo.conCola(leeResumen(c), leeCola(c).optJSONArray("lista")); } }
}
