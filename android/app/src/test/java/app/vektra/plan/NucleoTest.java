package app.vektra.plan;

import static org.junit.Assert.*;

import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.time.LocalTime;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Test;

public class NucleoTest {
  private static final LocalDate HOY = LocalDate.of(2026, 12, 23);
  private static JSONArray casos() throws Exception { try(InputStream i = NucleoTest.class.getResourceAsStream("/casos.json")){ return new JSONArray(new String(i.readAllBytes(), StandardCharsets.UTF_8)); } }
  private static JSONObject dia(String comidas) throws Exception{ return new JSONObject("{agua:{ml:0,meta:2000},comidas:" + comidas + ",habitos:[],entreno:{tipo:'fuerza',on:false},sueno:{bed:'',wake:'',h:null,q:null,meta:7},compra:'2026-12-21'}"); }
  private static JSONObject resumen(JSONObject a, JSONObject b) throws Exception{ return new JSONObject().put("v", 1).put("legal", "1.0").put("estado", "listo").put("dias", new JSONObject().put("2026-12-23", a).put("2026-12-24", b)); }
  private static final String TRES = "[{h:'desayuno',t:'Desayuno',m:480,on:false},{h:'comida',t:'Comida',m:840,on:false},{h:'cena',t:'Cena',m:1260,on:false}]";

  @Test public void losWidgetsCuentanIgualQueLaApp() throws Exception {
    JSONArray a = casos(); assertTrue(a.length() >= 20); int toques = 0;
    for (int i = 0; i < a.length(); i++){
      JSONObject c = a.getJSONObject(i), mio = Nucleo.conCola(c.getJSONObject("antes"), c.getJSONArray("cola")), app = c.getJSONObject("despues"); toques += c.getJSONArray("cola").length();
      for (String k : new String[]{"dias", "compras"}) for (String x : claves(app.getJSONObject(k))){ JSONObject m = mio.getJSONObject(k).getJSONObject(x), s = app.getJSONObject(k).getJSONObject(x); for (String z : claves(s)) assertTrue("caso " + i + " " + x + " " + z + "\n" + m.get(z) + "\n" + s.get(z), igual(m.get(z), s.get(z))); }
      assertTrue(igual(mio.get("extras"), app.get("extras")));
      for (String d : claves(c.getJSONObject("pct"))){ Nucleo.Progreso p = Nucleo.progreso(mio.getJSONObject("dias").getJSONObject(d)); assertEquals(c.getJSONObject("pct").getJSONArray(d).getInt(0), p.hechas()); assertEquals(c.getJSONObject("pct").getJSONArray(d).getInt(1), p.total()); }
    }
    assertTrue(toques >= 240);
  }
  private static java.util.Set<String> claves(JSONObject o) throws Exception{ java.util.Set<String> r = new java.util.TreeSet<>(); for (java.util.Iterator<String> i = o.keys(); i.hasNext();) r.add(i.next()); return r; }
  private static boolean igual(Object a, Object b) throws Exception{
    if (a instanceof JSONObject && b instanceof JSONObject){ JSONObject x = (JSONObject)a, y = (JSONObject)b; if (!claves(x).equals(claves(y))) return false; for (String k : claves(x)) if (!igual(x.get(k), y.get(k))) return false; return true; }
    if (a instanceof JSONArray && b instanceof JSONArray){ JSONArray x = (JSONArray)a, y = (JSONArray)b; if (x.length() != y.length()) return false; for (int i = 0; i < x.length(); i++) if (!igual(x.get(i), y.get(i))) return false; return true; }
    if (a instanceof Number && b instanceof Number) return Math.abs(((Number)a).doubleValue() - ((Number)b).doubleValue()) < 1e-6; return a.equals(b);
  }
  @Test public void noEnsenaNadaSinPlanSinPermisoOCaducado() throws Exception{
    JSONObject r = resumen(dia(TRES), dia(TRES)); assertEquals(Nucleo.Estado.LISTO, Nucleo.estado(r, "1.0", HOY)); assertEquals(Nucleo.Estado.SIN_PERMISO, Nucleo.estado(r, "2.0", HOY)); assertEquals(Nucleo.Estado.CADUCADO, Nucleo.estado(r, "1.0", HOY.plusDays(20)));
    assertEquals(Nucleo.Estado.SIN_PLAN, Nucleo.estado(null, "1.0", HOY)); assertEquals(Nucleo.Estado.SIN_PLAN, Nucleo.estado(new JSONObject("{v:1,estado:'vacio',legal:'1.0'}"), "1.0", HOY)); assertEquals(Nucleo.Estado.SIN_PERMISO, Nucleo.estado(new JSONObject("{v:1,estado:'permiso',legal:'1.0'}"), "1.0", HOY));
  }
  @Test public void siguienteComida() throws Exception{
    JSONObject r = resumen(dia(TRES), dia(TRES)); assertEquals("desayuno", Nucleo.siguiente(r, HOY, 400).c.getString("h")); assertEquals("desayuno", Nucleo.siguiente(r, HOY, 540).c.getString("h")); assertEquals("comida", Nucleo.siguiente(r, HOY, 541).c.getString("h"));
    r.getJSONObject("dias").getJSONObject("2026-12-23").getJSONArray("comidas").getJSONObject(2).put("on", true); Nucleo.Comida m = Nucleo.siguiente(r, HOY, 1000); assertTrue(m.manana); assertEquals("desayuno", m.c.getString("h")); assertNull(Nucleo.siguiente(new JSONObject("{}"), HOY, 0));
  }
  @Test public void suenoSegunLaHora() throws Exception {
    JSONObject r = resumen(dia(TRES), dia(TRES)); assertEquals(Nucleo.Sueno.LEVANTARSE, Nucleo.sueno(r, HOY, 450)); assertEquals(Nucleo.Sueno.ACOSTARSE, Nucleo.sueno(r, HOY, 1350));
    JSONObject noche = Toque.lee("{\"k\":\"acuesto\"}", HOY, LocalTime.of(23, 40)); assertEquals("2026-12-24", noche.getString("d")); r = Nucleo.conCola(r, new JSONArray().put(noche)); assertEquals(Nucleo.Sueno.DURMIENDO, Nucleo.sueno(r, HOY, 1421)); assertEquals(Nucleo.Sueno.DURMIENDO, Nucleo.sueno(r, HOY.plusDays(1), 30));
    JSONObject pie = Toque.lee("{\"k\":\"levanto\"}", HOY.plusDays(1), LocalTime.of(7, 10)); assertEquals("07:10", pie.getString("wake")); r = Nucleo.conCola(r, new JSONArray().put(pie)); assertEquals(Nucleo.Sueno.HECHO, Nucleo.sueno(r, HOY.plusDays(1), 431)); assertEquals(7.5, r.getJSONObject("dias").getJSONObject("2026-12-24").getJSONObject("sueno").getDouble("h"), 1e-9);
    assertEquals("2026-12-23", Toque.lee("{\"k\":\"acuesto\"}", HOY, LocalTime.of(0, 30)).getString("d")); // pasada la medianoche ya es el día en que te levantas
  }
  @Test public void elDiaSePoneAlTocar() throws Exception{ assertEquals("2026-12-23", Toque.lee("{\"k\":\"agua\",\"ml\":250,\"d\":\"2026-12-20\"}", HOY, LocalTime.NOON).getString("d")); assertFalse(Toque.lee("{\"k\":\"compra\",\"id\":\"x\"}", HOY, LocalTime.NOON).has("d")); assertNull(Toque.lee("nada", HOY, LocalTime.NOON)); assertNull(Toque.lee(null, HOY, LocalTime.NOON)); }
  @Test public void cuandoRepintar() throws Exception{ JSONObject d = dia(TRES); assertEquals(480, Nucleo.proximoCambio(d, 100)); assertEquals(541, Nucleo.proximoCambio(d, 480)); assertEquals(1080, Nucleo.proximoCambio(d, 901)); assertEquals(1440, Nucleo.proximoCambio(d, 1400)); assertEquals(1440, Nucleo.proximoCambio(null, 1100)); }
  @Test public void aguantaDatosRotos() throws Exception{ JSONObject r = resumen(dia("[]"), dia("[]")); JSONArray q = new JSONArray().put(JSONObject.NULL).put(new JSONObject("{k:'agua',d:'x',ml:1}")).put(new JSONObject("{k:'nada',d:'2026-12-23'}")).put(new JSONObject("{k:'agua',d:'2026-12-23',ml:99999}")); assertEquals(6000, Nucleo.conCola(r, q).getJSONObject("dias").getJSONObject("2026-12-23").getJSONObject("agua").getInt("ml")); assertNull(Nucleo.conCola(null, q)); assertEquals(0, Nucleo.progreso(new JSONObject()).hechas()); }
  @Test public void textos() throws Exception{ assertEquals("0:05", Pintor.hm(1445)); assertEquals("1,25 L", Pintor.litros(1250)); assertEquals("2 L", Pintor.litros(2000)); assertEquals("7 h 45 min", Pintor.duracion(7.75)); assertEquals("8 h", Pintor.duracion(8)); }
}
