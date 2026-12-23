package app.vektra.plan;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Lo que saben los widgets, sin nada de Android para poder probarlo en el ordenador.
 * Parte del resumen que deja la app y le pone encima los toques que aún no ha recogido.
 * Tiene que dar lo mismo que js/widgets.js: lo comprueba NucleoTest con casos hechos por la app.
 */
final class Nucleo {
  private Nucleo() {}
  static final int NOCHE = 18*60; // desde esta hora, acostarse cuenta para el día siguiente

  /* ---------- Estado ---------- */
  enum Estado { LISTO, SIN_PLAN, SIN_PERMISO, CADUCADO }
  static Estado estado(JSONObject r, String legal, LocalDate hoy){
    if (r == null || r.optInt("v") != 1 || "vacio".equals(r.optString("estado"))) return Estado.SIN_PLAN;
    if (!"listo".equals(r.optString("estado")) || !legal.equals(r.optString("legal"))) return Estado.SIN_PERMISO;
    return dia(r, hoy) == null ? Estado.CADUCADO : Estado.LISTO;
  }
  static JSONObject dia(JSONObject r, LocalDate d){ JSONObject dias = r.optJSONObject("dias"); return dias == null ? null : dias.optJSONObject(d.toString()); }

  /* ---------- Toques pendientes encima del resumen ---------- */
  static JSONObject conCola(JSONObject resumen, JSONArray cola){
    if (resumen == null) return null;
    try{
      JSONObject r = new JSONObject(resumen.toString());
      for (int i = 0; i < cola.length(); i++){ JSONObject x = cola.optJSONObject(i); if (x != null) aplica(r, x); }
      return r;
    }catch(JSONException e){ return resumen; }
  }
  private static void aplica(JSONObject r, JSONObject x) throws JSONException {
    String k = x.optString("k"); boolean v = x.optBoolean("v");
    if (k.equals("extra")){ JSONArray a = lista(r, "extras"); for (int i = 0; i < a.length(); i++){ JSONObject e = a.getJSONObject(i); if (e.optString("t").equals(x.optString("t")) && e.optBoolean("on") != v){ e.put("on", v); return; } } return; }
    if (k.equals("compra")){ JSONObject c = r.optJSONObject("compras"), l = c == null ? null : c.optJSONObject(x.optString("mon")); if (l != null) for (JSONObject g : objetos(l, "grupos")) marca(lista(g, "items"), "id", x.optString("id"), v); return; }
    JSONObject dias = r.optJSONObject("dias"), d = dias == null ? null : dias.optJSONObject(x.optString("d")); if (d == null) return;
    switch (k){
      case "agua": { JSONObject a = d.getJSONObject("agua"); a.put("ml", Math.max(0, Math.min(6000, a.optInt("ml") + x.optInt("ml")))); break; }
      case "comida": marca(lista(d, "comidas"), "h", x.optString("id"), v); break;
      case "habito": marca(lista(d, "habitos"), "id", x.optString("id"), v); break;
      case "entreno": d.getJSONObject("entreno").put("on", v); break;
      case "calidad": d.getJSONObject("sueno").put("q", x.optInt("q")); break;
      case "sueno": { JSONObject s = d.getJSONObject("sueno"); if (x.has("bed")) s.put("bed", x.getString("bed")); if (x.has("wake")) s.put("wake", x.getString("wake")); Double h = horas(s.optString("bed"), s.optString("wake")); s.put("h", h == null ? JSONObject.NULL : h); break; }
      default:
    }
  }
  private static void marca(JSONArray a, String clave, String id, boolean v) throws JSONException { for (int i = 0; i < a.length(); i++){ JSONObject o = a.getJSONObject(i); if (o.optString(clave).equals(id)) o.put("on", v); } }

  /* ---------- Cuentas del día (las mismas que la pantalla Hoy) ---------- */
  static final class Progreso { int comidas, comidasT, habitos, habitosT, cuerpo, cuerpoT; int hechas(){ return comidas + habitos + cuerpo; } int total(){ return comidasT + habitosT + cuerpoT; } int pct(){ return total() == 0 ? 0 : (int)Math.round(100.0*hechas()/total()); } }
  static Progreso progreso(JSONObject d){
    Progreso p = new Progreso(); JSONObject a = objeto(d, "agua"), s = objeto(d, "sueno"), e = objeto(d, "entreno");
    for (JSONObject c : objetos(d, "comidas")){ p.comidasT++; if (c.optBoolean("on")) p.comidas++; }
    p.habitosT = 1; if (a.optInt("ml") >= a.optInt("meta", 2000) - 125) p.habitos++;
    for (JSONObject h : objetos(d, "habitos")){ p.habitosT++; if (h.optBoolean("on")) p.habitos++; }
    p.cuerpoT = 1; if (!s.isNull("h") && s.optDouble("h", 0) >= s.optDouble("meta", 7)) p.cuerpo++;
    if (!"descanso".equals(e.optString("tipo"))){ p.cuerpoT++; if (e.optBoolean("on")) p.cuerpo++; }
    return p;
  }

  /* ---------- Comidas ---------- */
  static final class Comida { JSONObject c; boolean manana; }
  /** La primera sin marcar cuya hora no haya pasado hace más de 60 minutos; si no queda ninguna, la primera de mañana. */
  static Comida siguiente(JSONObject r, LocalDate hoy, int minuto){
    Comida out = new Comida(); JSONObject d = dia(r, hoy);
    if (d != null) for (JSONObject c : objetos(d, "comidas")) if (!c.optBoolean("on") && minuto <= c.optInt("m") + 60){ out.c = c; return out; }
    d = dia(r, hoy.plusDays(1)); if (d != null && lista(d, "comidas").length() > 0){ out.c = lista(d, "comidas").optJSONObject(0); out.manana = true; return out; }
    return null;
  }

  /* ---------- Sueño ---------- */
  enum Sueno { DURMIENDO, LEVANTARSE, HECHO, ACOSTARSE }
  /** Día al que se apunta la hora de acostarse: por la noche, el siguiente. */
  static LocalDate diaCama(LocalDate hoy, int minuto){ return minuto >= NOCHE ? hoy.plusDays(1) : hoy; }
  static Sueno sueno(JSONObject r, LocalDate hoy, int minuto){
    JSONObject d = dia(r, diaCama(hoy, minuto)), s = d == null ? new JSONObject() : objeto(d, "sueno"); boolean cama = !s.optString("bed").isEmpty(), pie = !s.optString("wake").isEmpty();
    if (cama && !pie) return Sueno.DURMIENDO;
    if (minuto >= NOCHE) return Sueno.ACOSTARSE;
    return pie ? Sueno.HECHO : Sueno.LEVANTARSE;
  }
  static Double horas(String bed, String wake){
    if (bed.isEmpty() || wake.isEmpty()) return null; int a = minutos(bed), b = minutos(wake); if (b <= a) b += 1440; return Math.round((b - a)/60.0*100)/100.0;
  }
  static int minutos(String hm){ String[] p = hm.split(":"); return Integer.parseInt(p[0])*60 + Integer.parseInt(p[1]); }

  /* ---------- Compra ---------- */
  static final class Compra { String mon = ""; final List<JSONObject> grupos = new ArrayList<>(), extras = new ArrayList<>(); int hechos, total; }
  static Compra compra(JSONObject r, LocalDate hoy){
    Compra c = new Compra(); JSONObject d = dia(r, hoy), t = r.optJSONObject("compras"); if (d != null) c.mon = d.optString("compra");
    JSONObject l = t == null ? null : t.optJSONObject(c.mon); if (l != null) c.grupos.addAll(objetos(l, "grupos")); c.extras.addAll(objetos(r, "extras"));
    for (JSONObject g : c.grupos) for (JSONObject i : objetos(g, "items")){ c.total++; if (i.optBoolean("on")) c.hechos++; }
    for (JSONObject i : c.extras){ c.total++; if (i.optBoolean("on")) c.hechos++; }
    return c;
  }

  /* ---------- Cuándo toca repintar ---------- */
  /** Minuto del próximo cambio de hoy (una comida que pasa o la hora de la noche); 1440 es medianoche. */
  static int proximoCambio(JSONObject d, int minuto){
    int n = 1440; if (minuto < NOCHE) n = NOCHE;
    if (d != null) for (JSONObject c : objetos(d, "comidas")) for (int m : new int[]{c.optInt("m"), c.optInt("m") + 61}) if (m > minuto && m < n) n = m;
    return n;
  }

  /* ---------- JSON sin sobresaltos ---------- */
  static JSONObject objeto(JSONObject o, String k){ JSONObject x = o.optJSONObject(k); return x == null ? new JSONObject() : x; }
  static JSONArray lista(JSONObject o, String k){ JSONArray a = o.optJSONArray(k); return a == null ? new JSONArray() : a; }
  static List<JSONObject> objetos(JSONObject o, String k){ JSONArray a = lista(o, k); List<JSONObject> l = new ArrayList<>(a.length()); for (int i = 0; i < a.length(); i++){ JSONObject x = a.optJSONObject(i); if (x != null) l.add(x); } return l; }
}
