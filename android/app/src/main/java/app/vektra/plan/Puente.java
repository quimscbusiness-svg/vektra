package app.vektra.plan;

import android.webkit.JavascriptInterface;

/** Lo único que la página puede pedirle al móvil. Se expone solo a los archivos que van dentro de la app (ver Cliente). */
final class Puente {
  private final MainActivity a;
  Puente(MainActivity a){ this.a = a; }

  @JavascriptInterface public String plataforma(){ return "android"; }
  @JavascriptInterface public String leer(String k){ return Almacen.leer(a, k); }
  @JavascriptInterface public boolean poner(String k, String v){ return Almacen.poner(a, k, v); }
  @JavascriptInterface public void quitar(String k){ Almacen.quitar(a, k); }
  @JavascriptInterface public void vaciar(){ Almacen.vaciar(a); Widgets.repinta(a); }
  @JavascriptInterface public String toques(){ return Almacen.toques(a); }
  @JavascriptInterface public void publicar(String t){ if (t != null && Almacen.publicar(a, t)) Widgets.repinta(a); }
  @JavascriptInterface public String destino(){ return a.destino(); }
  @JavascriptInterface public boolean ponerWidget(String id){ return Widgets.pide(a, id); }
  @JavascriptInterface public void vibrar(int ms){ a.runOnUiThread(() -> a.vibra(ms)); }
  @JavascriptInterface public void encendida(boolean si){ a.runOnUiThread(() -> a.encendida(si)); }
  @JavascriptInterface public void tema(String t){ a.runOnUiThread(() -> a.tema(t)); }
  @JavascriptInterface public void copiar(String t){ a.runOnUiThread(() -> a.copia(t)); }
  @JavascriptInterface public void compartir(String titulo, String t){ a.runOnUiThread(() -> a.comparte(titulo, t)); }
  @JavascriptInterface public void guardarArchivo(String nombre, String mime, String t){ a.runOnUiThread(() -> a.guarda(nombre, mime, t)); }
}
