package app.vektra.plan;

import android.app.Activity;
import android.app.Instrumentation;
import android.appwidget.AppWidgetHost;
import android.appwidget.AppWidgetHostView;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.os.Bundle;
import android.os.SystemClock;
import android.util.Log;
import android.view.LayoutInflater;
import android.view.View;
import android.view.ViewGroup;
import android.widget.FrameLayout;
import android.widget.ListView;
import android.widget.TextView;
import java.io.File;
import java.io.FileOutputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import org.json.JSONObject;

/**
 * Pruebas dentro de un móvil, sin bibliotecas: adb shell am instrument -w app.vektra.plan.pruebas.test/app.vektra.plan.Pruebas
 * Crea un plan en la app de verdad, pone los siete widgets en una pantalla de prueba, los toca y mira que la app lo tenga.
 * En un móvil virtual lento, añade -e lento 4. Antes: adb shell appwidget grantbind --package app.vektra.plan.pruebas --user 0
 */
public final class Pruebas extends Instrumentation {
  private Context c; private final StringBuilder mal = new StringBuilder(); private int bien, lento = 1; private String pide = "", poner = "agua";
  @Override public void onCreate(Bundle b){ super.onCreate(b); if (b != null) { pide = b.getString("que", ""); poner = b.getString("poner", "agua"); lento = Math.max(1, Integer.parseInt(b.getString("lento", "1"))); } start(); }
  @Override public void onStart(){
    super.onStart(); c = getTargetContext(); Bundle r = new Bundle();
    try{ if (pide.equals("previas")) previas(); else if (pide.equals("inicio")) inicio(); else todo(); }catch(Throwable t){ mal.append("\nEXCEPCION ").append(Log.getStackTraceString(t)); }
    r.putString(REPORT_KEY_STREAMRESULT, "\n" + bien + " comprobaciones bien" + (mal.length() == 0 ? "\nTODO BIEN\n" : "\nFALLOS:" + mal + "\n")); finish(mal.length() == 0 ? Activity.RESULT_OK : Activity.RESULT_CANCELED, r);
  }
  /** En un móvil virtual sin aceleración todo tarda más: con «-e lento 4» las esperas duran cuatro veces más. */
  private void duerme(long ms){ SystemClock.sleep(ms*lento); }
  private void ok(String que, boolean si){ if (si) bien++; else mal.append("\n- ").append(que); Log.i("VektraPruebas", (si ? "bien: " : "MAL: ") + que); }
  private void igual(String que, Object a, Object b){ ok(que + " (esperado " + a + ", hay " + b + ")", String.valueOf(a).equals(String.valueOf(b))); }

  private MainActivity app;
  private MainActivity abre(String sitio){ Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); if (sitio != null) i.putExtra(MainActivity.SITIO, sitio); app = (MainActivity)startActivitySync(i); espera("la página arranca", "!!(window.__tf && !document.getElementById('splash'))", "true", 180); return app; }
  private String js(String t){ AtomicReference<String> r = new AtomicReference<>("sin respuesta"); CountDownLatch l = new CountDownLatch(1); runOnMainSync(() -> { MainActivity a = MainActivity.viva.get(); if (a != null && a.web != null) app = a; if (app.web == null) l.countDown(); else app.web.evaluateJavascript(t, v -> { r.set(v); l.countDown(); }); }); try{ if (!l.await(60L*lento, TimeUnit.SECONDS)) return "tarde"; }catch(InterruptedException e){ return "cortado"; } return r.get(); }
  private void espera(String que, String t, String valor, int s){ long fin = SystemClock.elapsedRealtime() + s*1000L*lento; String r = ""; while (SystemClock.elapsedRealtime() < fin){ r = js(t); if (valor.equals(r)) break; duerme(400); } igual(que, valor, r); }
  private static final String PERFIL = "{nombre:'Ana',sexo:'m',edad:32,altura:168,peso:62,objetivo:'mantener',cuidado:false,lesiones:[],trabajo:'mixto',despertar:'07:00',dormir:'23:00',estilo:'fuerza',dias:[0,1,2,3,4,5,6],minutos:45,horaEntreno:'tarde',material:['casa'],nivel:2,cardio:'correr',dieta:'omnivora',alergias:[],noGusta:[],polvo:false,nComidas:4,taper:false,prepDia:0,maxMin:45,presupuesto:'normal',idiomaLista:'es',diaCompra:6}";
  private static final String DIA = "__tf.E.getDay(Object.keys(__tf.E.state.days).sort().pop())";

  /** Deja un plan hecho y pide poner en la pantalla de inicio los widgets de «-e poner agua,dia». Quien prueba acepta en el móvil. */
  private void inicio() throws Exception {
    abre(null); js("!__tf.state.perfil && (__tf.E.crearPerfil(" + PERFIL + ",{acuerdo:true}),__tf.E.save())"); espera("hay plan", "!!__tf.state.perfil", "true", 60);
    for (String w : poner.split(",")){ igual("el móvil deja pedir el widget " + w, "true", js("VektraNativo.ponerWidget('" + w + "')")); duerme(8000); }
  }
  private void todo() throws Exception {
    Almacen.vaciar(c); Widgets.repinta(c); abre(null);
    ok("la app se abre sin datos", js("!__tf.state.perfil").equals("true")); igual("guarda en la carpeta de la app", "true", js("__tf.E.crearPerfil(" + PERFIL + ",{acuerdo:true}),__tf.E.save(),!!__tf.state.perfil && VektraNativo.leer('vektra.v1').length > 100")); igual("nada en el navegador interno", "0", js("Object.keys(localStorage).filter(k=>k.startsWith('vektra.')).length"));
    igual("no hay red", "\"sin red\"", red()); js("location.reload()"); duerme(1500); espera("vuelve a abrir con el plan", "!!(window.__tf && !document.getElementById('splash') && __tf.state.perfil)", "true", 180);
    JSONObject v = Almacen.vista(c); ok("hay resumen para los widgets", v != null && Nucleo.estado(v, BuildConfig.LEGAL, LocalDate.now()) == Nucleo.Estado.LISTO);
    Mesa m = new Mesa(); m.pon(); duerme(2500);
    for (Widgets.Tipo t : Widgets.Tipo.values()) ok("el widget " + t.id + " se ve", m.vista(t) != null && m.vista(t).findViewById(R.id.icono) != null || t == Widgets.Tipo.DIA || t == Widgets.Tipo.COMIDAS);
    // con la app viva detrás, cada toque queda guardado al momento
    m.toca(Widgets.Tipo.AGUA, R.id.mas); m.toca(Widgets.Tipo.AGUA, R.id.mas); espera("dos vasos llegan a la app", DIA + ".waterMl", "500", 40); igual("y el widget lo enseña", "0,5 L", m.texto(Widgets.Tipo.AGUA, R.id.numero, "0,5 L")); m.toca(Widgets.Tipo.AGUA, R.id.menos); espera("quitar un vaso", DIA + ".waterMl", "250", 40);
    m.toca(Widgets.Tipo.DIA, R.id.vaso); espera("el vaso de «Mi día»", DIA + ".waterMl", "500", 40); m.toca(Widgets.Tipo.ENTRENO, R.id.solo); espera("entreno hecho", DIA + ".training.completed && " + DIA + ".training.duration > 0", "true", 40); igual("y el widget ofrece desmarcarlo", c.getString(R.string.desmarcar), m.texto(Widgets.Tipo.ENTRENO, R.id.hecho, c.getString(R.string.desmarcar)));
    m.toca(Widgets.Tipo.COMIDAS, R.id.ficha); espera("desayuno marcado", DIA + ".meals.desayuno===true", "true", 40);
    m.fila(Widgets.Tipo.HABITOS, 0); espera("primer hábito", "Object.keys(" + DIA + ".habits).length", "1", 40); m.fila(Widgets.Tipo.COMPRA, 1); espera("primer producto de la compra", "Object.values(__tf.state.shopChecks).reduce((n,x)=>n+Object.keys(x).length,0)", "1", 40);
    m.toca(Widgets.Tipo.SUENO, R.id.hecho); espera("sueño apuntado", "Object.values(__tf.state.days).some(d=>d.sleep.bed||d.sleep.wake)", "true", 40); ok("la cola queda vacía", new JSONObject(Almacen.toques(c)).getJSONArray("lista").length() == 0);
    igual("un cambio en la app llega al widget", "2 L", cambia(m));
    foto(m, "widgets"); m.quita();
    igual("los widgets se repintan bien encima de lo anterior", "", recicla(c, new String[]{"{\"k\":\"entreno\",\"v\":false}", "{\"k\":\"entreno\",\"v\":true}", "{\"k\":\"levanto\"}"}));
    js("__vektra.toques()"); igual("la app recoge lo que quedaba", "0", new JSONObject(Almacen.toques(c)).getJSONArray("lista").length()); // «recicla» escribe en la cola sin avisar a la app
    // con la app cerrada, los toques esperan y entran una sola vez
    runOnMainSync(() -> app.finish()); duerme(1500); for (int i = 0; i < 3; i++) toque("{\"k\":\"agua\",\"ml\":250}"); igual("tres toques en espera", "3", new JSONObject(Almacen.toques(c)).getJSONArray("lista").length()); igual("el widget ya los cuenta", "2750", Nucleo.dia(Almacen.vista(c), LocalDate.now()).getJSONObject("agua").getInt("ml"));
    abre(null); espera("al abrir la app están todos", DIA + ".waterMl", "2750", 60); js("location.reload()"); duerme(1500); espera("y no se repiten", "!!(window.__tf && !document.getElementById('splash')) && " + DIA + ".waterMl", "2750", 180);
    igual("atrás en la primera pantalla sale", "false", js("__vektra.atras()")); js("__vektra.abrir('compra')"); espera("abre la compra", "!!document.getElementById('shop-n')", "true", 20); igual("atrás vuelve a Hoy", "true", js("__vektra.atras()"));
    // plan suave y permiso
    js("(p=>{p.cuidado=true;__tf.E.crearPerfil(p)})(JSON.parse(JSON.stringify(__tf.state.perfil)))"); duerme(800); ok("plan suave sin platos en el widget", !Almacen.vista(c).toString().contains("\"grupos\":[{")); js("__tf.E.state.legal=null;__tf.E.save()"); duerme(800); ok("sin permiso no hay datos", Almacen.vista(c).optJSONObject("dias") == null); toque("{\"k\":\"agua\",\"ml\":250}"); igual("ni se puede apuntar", "0", new JSONObject(Almacen.toques(c)).getJSONArray("lista").length());
    js("__tf.E.borrarTodo()"); duerme(800); String[] q = new File(c.getFilesDir(), "vektra").list(); igual("borrar todo no deja archivos", "0", q == null ? 0 : q.length); runOnMainSync(() -> app.finish());
  }
  /** El móvil recicla las vistas: pintar B encima de A tiene que quedar igual que pintar B desde cero. Devuelve los que no. */
  static String recicla(Context c, String[] toques) throws Exception {
    int[][] z = {{110, 60}, {200, 60}, {250, 90}, {120, 140}, {165, 170}, {330, 250}}; StringBuilder mal = new StringBuilder(); List<Pintor> p = new ArrayList<>(); p.add(new Pintor(c)); for (String t : toques){ Almacen.apunta(c, Toque.lee(t, LocalDate.now(), java.time.LocalTime.now())); p.add(new Pintor(c)); }
    for (Widgets.Tipo t : Widgets.Tipo.values()) for (int a = 0; a < z.length; a++) for (int b = 0; b < z.length; b++) for (int i = 0; i < p.size(); i++){
      android.widget.RemoteViews x = p.get(i).pinta(t, 5, mide(z[a])), y = p.get((i + 1) % p.size()).pinta(t, 5, mide(z[b])); if (x.getLayoutId() != y.getLayoutId()) continue;
      FrameLayout f = new FrameLayout(c), g = new FrameLayout(c); View v = x.apply(c, f), w = y.apply(c, g); y.reapply(c, v); f.addView(v); g.addView(w); if (!pinta(c, f, z[b]).sameAs(pinta(c, g, z[b]))) mal.append(t.id).append(' ').append(z[a][0]).append('x').append(z[a][1]).append('>').append(z[b][0]).append('x').append(z[b][1]).append(" (").append(i).append(") ");
    }
    return mal.toString().trim();
  }
  private static Bundle mide(int[] z){ Bundle o = new Bundle(); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, z[0]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, z[1]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, z[1]); return o; }
  private static Bitmap pinta(Context c, View v, int[] z){ float d = c.getResources().getDisplayMetrics().density; int w = Math.round(z[0]*d), h = Math.round(z[1]*d); v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); return dibuja(v); }

  private String red(){ js("window.__r='';fetch('https://example.com/').then(()=>__r='hay red',()=>__r='sin red')"); for (int i = 0; i < 40 && js("__r").length() < 3; i++) duerme(300); return js("__r"); }
  private String cambia(Mesa m){ js(DIA + ".waterMl=2000;__tf.E.save()"); return m.texto(Widgets.Tipo.AGUA, R.id.numero, "2 L"); }
  private void toque(String t){ c.sendBroadcast(new Intent(c, Toque.class).setAction(Toque.ACCION).putExtra(Toque.QUE, t)); duerme(1200); }

  /** Una mesa con los siete widgets, como la pantalla de inicio. */
  private final class Mesa {
    final AppWidgetHost h = new AppWidgetHost(c, 77); final List<AppWidgetHostView> l = new ArrayList<>(); FrameLayout suelo;
    void pon(){
      h.deleteHost(); AppWidgetManager w = AppWidgetManager.getInstance(c); float d = c.getResources().getDisplayMetrics().density;
      runOnMainSync(() -> { h.startListening(); suelo = new FrameLayout(app); suelo.setBackgroundColor(0xFF6E8B8E); app.addContentView(suelo, new ViewGroup.LayoutParams(-1, -1)); });
      int[][] z = {{8, 8, 340, 250}, {8, 266, 165, 165}, {183, 266, 165, 165}, {8, 439, 340, 140}, {8, 587, 165, 165}, {183, 587, 165, 165}, {8, 760, 340, 190}}; Widgets.Tipo[] orden = {Widgets.Tipo.DIA, Widgets.Tipo.AGUA, Widgets.Tipo.ENTRENO, Widgets.Tipo.COMIDAS, Widgets.Tipo.HABITOS, Widgets.Tipo.SUENO, Widgets.Tipo.COMPRA};
      for (int i = 0; i < orden.length; i++){ int id = h.allocateAppWidgetId(); ComponentName n = new ComponentName(c, orden[i].clase); int[] r = z[i]; Bundle o = new Bundle(); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, r[2]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_WIDTH, r[2]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT, r[3]); o.putInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, r[3]);
        ok("se puede poner " + orden[i].id, w.bindAppWidgetIdIfAllowed(id, n, o)); Widgets.Tipo t = orden[i]; runOnMainSync(() -> { AppWidgetHostView v = h.createView(app, id, w.getAppWidgetInfo(id)); v.setTag(t); v.setPadding(0, 0, 0, 0); FrameLayout.LayoutParams p = new FrameLayout.LayoutParams(Math.round(r[2]*d), Math.round(r[3]*d)); p.leftMargin = Math.round(r[0]*d); p.topMargin = Math.round(r[1]*d); suelo.addView(v, p); l.add(v); }); }
      waitForIdleSync(); duerme(2500);
    }
    AppWidgetHostView vista(Widgets.Tipo t){ for (AppWidgetHostView v : l) if (v.getTag() == t) return v; return null; }
    void toca(Widgets.Tipo t, int id){ runOnMainSync(() -> { View v = vista(t).findViewById(id); ok("botón de " + t.id, v != null && v.getVisibility() == View.VISIBLE && v.performClick()); }); duerme(900); }
    void fila(Widgets.Tipo t, int n){ long fin = SystemClock.elapsedRealtime() + 20000L*lento; boolean[] si = {false}; while (!si[0] && SystemClock.elapsedRealtime() < fin){ runOnMainSync(() -> { ListView x = vista(t).findViewById(R.id.lista); if (x != null && x.getChildCount() > n && x.getChildAt(n).findViewById(R.id.fila) != null) si[0] = x.getChildAt(n).findViewById(R.id.fila).performClick() || x.performItemClick(x.getChildAt(n), n, x.getItemIdAtPosition(n)); }); if (!si[0]) duerme(500); } ok("fila de " + t.id, si[0]); duerme(900); }
    String texto(Widgets.Tipo t, int id, String valor){ String[] r = {""}; for (int i = 0; i < 40; i++){ runOnMainSync(() -> { TextView v = vista(t).findViewById(id); r[0] = v == null ? "" : v.getText().toString(); }); if (r[0].equals(valor)) break; duerme(400); } return r[0]; }
    void quita(){ runOnMainSync(() -> { h.stopListening(); ((ViewGroup)suelo.getParent()).removeView(suelo); }); h.deleteHost(); }
  }
  private void foto(Mesa m, String n) throws Exception { duerme(1200); AtomicReference<Bitmap> b = new AtomicReference<>(); runOnMainSync(() -> b.set(dibuja(m.suelo))); guarda(b.get(), n); }
  private static Bitmap dibuja(View v){ Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888); v.draw(new Canvas(b)); return b; }
  private void guarda(Bitmap b, String n) throws Exception { File f = new File(c.getExternalFilesDir(null), n + ".png"); try(FileOutputStream o = new FileOutputStream(f)){ b.compress(Bitmap.CompressFormat.PNG, 100, o); } Log.i("VektraPruebas", "foto " + f); }

  /** Dibuja las muestras que enseña el móvil al elegir widget (para Android 11 o anterior). */
  private void previas() throws Exception {
    int[][] z = {{R.layout.m_dia, 330, 270}, {R.layout.w_agua, 170, 170}, {R.layout.m_comidas, 330, 160}, {R.layout.m_habitos, 250, 190}, {R.layout.w_entreno, 180, 170}, {R.layout.w_sueno, 180, 170}, {R.layout.m_compra, 330, 200}}; float d = 2f; Context k = c.createConfigurationContext(densidad(320)); k.setTheme(R.style.Vektra);
    for (int i = 0; i < z.length; i++){ int[] q = z[i]; AtomicReference<Bitmap> b = new AtomicReference<>(); runOnMainSync(() -> { View v = LayoutInflater.from(k).inflate(q[0], new FrameLayout(k), false); v.measure(View.MeasureSpec.makeMeasureSpec(Math.round(q[1]*d), View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(Math.round(q[2]*d), View.MeasureSpec.EXACTLY)); v.layout(0, 0, v.getMeasuredWidth(), v.getMeasuredHeight()); b.set(dibuja(v)); }); guarda(b.get(), "previa_" + Widgets.Tipo.values()[i].id); ok("previa " + i, true); }
  }
  private android.content.res.Configuration densidad(int dpi){ android.content.res.Configuration f = new android.content.res.Configuration(c.getResources().getConfiguration()); f.densityDpi = dpi; f.uiMode = f.uiMode & ~android.content.res.Configuration.UI_MODE_NIGHT_MASK | android.content.res.Configuration.UI_MODE_NIGHT_NO; f.fontScale = 1; return f; }
}
