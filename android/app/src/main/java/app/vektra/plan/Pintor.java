package app.vektra.plan;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.Path;
import android.graphics.RectF;
import android.net.Uri;
import android.os.Bundle;
import android.util.TypedValue;
import android.view.View;
import android.widget.RemoteViews;
import java.text.DecimalFormat;
import java.text.DecimalFormatSymbols;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.List;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Convierte lo que sabe Nucleo en lo que se ve en cada widget. */
final class Pintor {
  final Context c; final LocalDate hoy; final int minuto; final JSONObject r, dia; final Nucleo.Estado estado;
  Pintor(Context c){
    this.c = c; LocalTime t = LocalTime.now(); hoy = LocalDate.now(); minuto = t.getHour()*60 + t.getMinute(); r = Almacen.vista(c); estado = Nucleo.estado(r, BuildConfig.LEGAL, hoy); dia = estado == Nucleo.Estado.LISTO ? Nucleo.dia(r, hoy) : null;
  }

  RemoteViews pinta(Widgets.Tipo t, int id, Bundle o){
    if (dia == null) return vacio();
    int ancho = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH, 200), alto = o.getInt(AppWidgetManager.OPTION_APPWIDGET_MAX_HEIGHT, 200);
    switch (t){
      case DIA: return dia(id, ancho, alto); case AGUA: return agua(ancho, alto); case COMIDAS: return comidas(ancho, alto); case HABITOS: return habitos(id);
      case ENTRENO: return entreno(ancho); case SUENO: return sueno(); default: return compra(id);
    }
  }
  // El móvil recicla lo que ya estaba pintado: todo lo que cambia hay que decirlo siempre, también cuando vuelve a lo normal.
  private static void ve(RemoteViews v, int id, boolean si){ v.setViewVisibility(id, si ? View.VISIBLE : View.GONE); }
  private RemoteViews capa(int l){ return new RemoteViews(c.getPackageName(), l); }

  /* ---------- Sin nada que enseñar ---------- */
  RemoteViews vacio(){
    RemoteViews v = capa(R.layout.w_vacio); v.setTextViewText(R.id.texto, c.getString(estado == Nucleo.Estado.SIN_PERMISO ? R.string.v_permiso : estado == Nucleo.Estado.CADUCADO ? R.string.v_caducado : R.string.v_plan));
    v.setOnClickPendingIntent(android.R.id.background, abre("hoy")); return v;
  }

  /* ---------- Mi día ---------- */
  private RemoteViews dia(int id, int ancho, int alto){
    RemoteViews v = capa(R.layout.w_dia); Nucleo.Progreso p = Nucleo.progreso(dia); boolean baja = dia.optBoolean("baja");
    v.setImageViewBitmap(R.id.flechas, flechas(p)); v.setTextViewText(R.id.numero, baja ? c.getString(R.string.baja) : p.pct() + " %"); v.setTextViewText(R.id.detalle, baja ? c.getString(R.string.baja_s) : c.getString(R.string.de_corto, p.hechas(), p.total()));
    v.setTextViewText(R.id.litros, litros(ml())); v.setOnClickPendingIntent(R.id.vaso, toca(vasos(1))); v.setContentDescription(R.id.vaso, c.getString(R.string.mas_vaso_d, litros(ml())));
    v.setOnClickPendingIntent(R.id.cabecera, abre("hoy")); ve(v, R.id.flechas, ancho >= 250); ve(v, R.id.cuerpo, alto >= 130); lista(v, id, "dia"); return v;
  }
  /** Las tres flechas de la app: se llenan de abajo arriba. */
  private Bitmap flechas(Nucleo.Progreso p){
    float d = c.getResources().getDisplayMetrics().density, z = 84*d/221; int w = Math.round(221*z), h = Math.round(170*z); Bitmap b = Bitmap.createBitmap(w, h, Bitmap.Config.ARGB_8888); Canvas k = new Canvas(b); k.scale(z, z); Paint q = new Paint(Paint.ANTI_ALIAS_FLAG);
    int[][] n = {{p.comidas, p.comidasT, R.color.p_ambar}, {p.habitos, p.habitosT, R.color.p_verde}, {p.cuerpo, p.cuerpoT, R.color.p_azul}};
    for (int i = 0; i < 3; i++){
      Path f = new Path(); float[] x = {0, 74.5f, 53.5f, 64, 109, 109, 94, 36}, y = {170, 21, 21, 0, 0, 54, 54, 170}; f.moveTo(x[0], y[0]); for (int j = 1; j < 8; j++) f.lineTo(x[j], y[j]); f.close(); f.offset(i*56, 0);
      q.setColor(c.getColor(R.color.p_pista)); k.drawPath(f, q); float lleno = n[i][1] == 0 ? 0 : (float)n[i][0]/n[i][1]; Path nivel = new Path(); nivel.addRect(new RectF(i*56, 170*(1 - lleno), i*56 + 109, 170), Path.Direction.CW); f.op(nivel, Path.Op.INTERSECT); q.setColor(c.getColor(n[i][2])); k.drawPath(f, q);
    }
    return b;
  }

  /* ---------- Agua ---------- */
  private int ml(){ return Nucleo.objeto(dia, "agua").optInt("ml"); }
  private int meta(){ return Nucleo.objeto(dia, "agua").optInt("meta", 2000); }
  private RemoteViews agua(int ancho, int alto){
    boolean fila = alto < 105; RemoteViews v = capa(fila ? R.layout.w_agua_fila : R.layout.w_agua); int ml = ml(), meta = meta();
    // al encogerlo se queda lo importante: cuánto llevas y el botón de sumar
    boolean justo = fila ? alto < 80 : alto < 165; ve(v, R.id.detalle, !justo); ve(v, R.id.barra, !(fila && justo)); v.setTextViewTextSize(R.id.numero, TypedValue.COMPLEX_UNIT_SP, !justo ? 30 : !fila ? 26 : ancho < 160 ? 18 : 22);
    ve(v, R.id.menos, fila ? ancho >= 220 : ancho - 84 >= 47*c.getResources().getConfiguration().fontScale); // que quepa «+ Vaso» al lado, también con letra grande
    v.setTextViewText(R.id.mas, fila && ancho < 160 ? "+" : c.getString(R.string.mas_vaso));
    v.setTextViewText(R.id.numero, litros(ml)); v.setTextViewText(R.id.detalle, ml >= meta - 125 ? c.getString(R.string.agua_ok) : c.getString(R.string.agua_de, litros(meta))); v.setProgressBar(R.id.barra, meta, Math.min(meta, ml), false);
    v.setOnClickPendingIntent(R.id.mas, toca(vasos(1))); v.setOnClickPendingIntent(R.id.menos, toca(vasos(-1))); v.setContentDescription(R.id.mas, c.getString(R.string.mas_vaso_d, litros(ml))); v.setBoolean(R.id.menos, "setEnabled", ml > 0);
    v.setOnClickPendingIntent(android.R.id.background, abre("hoy")); return v;
  }
  JSONObject vasos(int n){ return toque("agua").con("ml", n*r.optInt("vaso", 250)).j; }

  /* ---------- Comidas ---------- */
  private RemoteViews comidas(int ancho, int alto){
    RemoteViews v = capa(R.layout.w_comidas); Nucleo.Comida s = Nucleo.siguiente(r, hoy, minuto); boolean bajo = alto < 120;
    if (s == null){ v.setTextViewText(R.id.cuando, c.getString(R.string.comidas)); v.setTextViewText(R.id.nombre, c.getString(R.string.comidas_ok)); v.setViewVisibility(R.id.hecho, View.GONE); }
    else {
      int m = s.c.optInt("m"), falta = m - minuto; String n = s.c.optString("n"), t = s.c.optString("t"), cuando = s.manana ? c.getString(R.string.manana, hm(m)) : falta <= 0 ? c.getString(R.string.ahora) : hm(m);
      v.setTextViewText(R.id.cuando, t + " · " + cuando); v.setTextViewText(R.id.nombre, n.isEmpty() ? c.getString(r.optBoolean("cuidado") ? R.string.come_tranquilo : R.string.toca, t.toLowerCase(Locale.ROOT)) : n);
      v.setViewVisibility(R.id.hecho, s.manana ? View.GONE : View.VISIBLE); if (!s.manana){ v.setOnClickPendingIntent(R.id.hecho, toca(casilla("comida", s.c.optString("h"), true))); v.setContentDescription(R.id.hecho, c.getString(R.string.marcar_d, t)); }
    }
    boolean justo = alto < 80; float d = c.getResources().getDisplayMetrics().density; int x1 = Math.round((justo ? 12 : 14)*d), y1 = Math.round((justo ? 6 : 14)*d); v.setViewPadding(android.R.id.background, x1, y1, x1, y1); v.setInt(R.id.nombre, "setMaxLines", justo ? 1 : 2);
    v.removeAllViews(R.id.fichas); v.setViewVisibility(R.id.fichas, bajo ? View.GONE : View.VISIBLE);
    if (!bajo) for (JSONObject x : Nucleo.objetos(dia, "comidas")){
      boolean on = x.optBoolean("on"); String t = x.optString("t"); RemoteViews f = capa(R.layout.w_ficha); f.setImageViewResource(R.id.marca, on ? R.drawable.marca_ambar : R.drawable.marca_no); f.setTextViewText(R.id.titulo, ancho < 220 ? t.substring(0, Math.min(3, t.length())) : t);
      f.setOnClickPendingIntent(R.id.ficha, toca(casilla("comida", x.optString("h"), !on))); f.setContentDescription(R.id.ficha, c.getString(on ? R.string.hecho_d : R.string.pendiente_d, t)); v.addView(R.id.fichas, f);
    }
    v.setOnClickPendingIntent(android.R.id.background, abre("hoy")); return v;
  }

  /* ---------- Hábitos y compra: listas ---------- */
  private RemoteViews habitos(int id){
    RemoteViews v = capa(R.layout.w_lista); List<JSONObject> h = Nucleo.objetos(dia, "habitos"); int n = 0; for (JSONObject x : h) if (x.optBoolean("on")) n++;
    v.setImageViewResource(R.id.icono, R.drawable.i_habitos); v.setTextViewText(R.id.titulo, c.getString(R.string.habitos)); v.setTextViewText(R.id.cuenta, c.getString(R.string.de_corto, n, h.size())); v.setTextViewText(R.id.nada, c.getString(R.string.sin_habitos)); v.setViewVisibility(R.id.enviar, View.GONE);
    v.setOnClickPendingIntent(R.id.cabecera, abre("hoy")); lista(v, id, "habitos"); return v;
  }
  private RemoteViews compra(int id){
    RemoteViews v = capa(R.layout.w_lista); Nucleo.Compra k = Nucleo.compra(r, hoy);
    v.setImageViewResource(R.id.icono, R.drawable.i_compra); v.setTextViewText(R.id.titulo, c.getString(R.string.compra)); v.setTextViewText(R.id.cuenta, k.total == 0 ? "" : c.getString(R.string.de_corto, k.hechos, k.total)); v.setTextViewText(R.id.nada, c.getString(R.string.sin_compra));
    v.setViewVisibility(R.id.enviar, k.total > k.hechos ? View.VISIBLE : View.GONE); v.setOnClickPendingIntent(R.id.enviar, abre("enviar")); v.setOnClickPendingIntent(R.id.cabecera, abre("compra")); lista(v, id, "compra"); return v;
  }
  @SuppressWarnings("deprecation") // el sustituto solo existe desde Android 12 y la app funciona desde Android 8
  private void lista(RemoteViews v, int id, String cual){
    v.setRemoteAdapter(R.id.lista, new Intent(c, Filas.class).putExtra(Filas.CUAL, cual).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID, id).setData(Uri.parse("vektra://lista/" + cual + "/" + id))); v.setEmptyView(R.id.lista, R.id.nada);
    // Cada fila rellena su toque, por eso este permiso es modificable; apunta siempre a Toque, que es privado de la app.
    v.setPendingIntentTemplate(R.id.lista, PendingIntent.getBroadcast(c, 0, new Intent(c, Toque.class).setAction(Toque.ACCION), PendingIntent.FLAG_UPDATE_CURRENT | (android.os.Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)));
  }

  /* ---------- Entreno ---------- */
  /** En el tamaño pequeño solo cabe un botón: «Hecho». Tocar lo demás abre la sesión. */
  private RemoteViews entreno(int ancho){
    RemoteViews v = capa(R.layout.w_entreno); JSONObject e = Nucleo.objeto(dia, "entreno"); String tipo = e.optString("tipo"); boolean descanso = tipo.equals("descanso"), on = e.optBoolean("on"); int min = e.optInt("min");
    v.setImageViewResource(R.id.icono, icono(tipo)); v.setTextViewText(R.id.cuando, descanso ? c.getString(R.string.hoy) : on ? c.getString(R.string.entreno_ok) : min > 0 ? c.getString(R.string.entreno_min, min, hm(e.optInt("m"))) : hm(e.optInt("m")));
    v.setTextViewText(R.id.nombre, e.optString("t")); String s = descanso ? c.getString(R.string.descanso_s) : e.optString("s"); v.setTextViewText(R.id.detalle, s); v.setViewVisibility(R.id.detalle, s.isEmpty() ? View.GONE : View.VISIBLE);
    v.setViewVisibility(R.id.botones, descanso ? View.GONE : View.VISIBLE); v.setOnClickPendingIntent(R.id.empezar, abre("entreno")); boolean solo = !on && ancho < 230; ve(v, R.id.empezar, !on && !solo); ve(v, R.id.hecho, !solo); ve(v, R.id.solo, solo); PendingIntent marca = toca(toque("entreno").con("v", !on).j);
    v.setTextViewText(R.id.hecho, c.getString(on ? R.string.desmarcar : R.string.hecho)); v.setOnClickPendingIntent(R.id.hecho, marca); v.setOnClickPendingIntent(R.id.solo, marca); v.setOnClickPendingIntent(android.R.id.background, abre(on || descanso ? "hoy" : "entreno")); return v;
  }
  static int icono(String tipo){ switch (tipo){ case "fuerza": return R.drawable.i_fuerza; case "cardio": return R.drawable.i_cardio; case "movilidad": return R.drawable.i_movilidad; case "paseo": return R.drawable.i_paseo; case "descanso": return R.drawable.i_sueno; default: return R.drawable.i_fuerza; } }

  /* ---------- Sueño ---------- */
  private static final int[] CARAS = {R.id.q1, R.id.q2, R.id.q3, R.id.q4, R.id.q5}, SI = {R.drawable.cara1_si, R.drawable.cara2_si, R.drawable.cara3_si, R.drawable.cara4_si, R.drawable.cara5_si}, NO = {R.drawable.cara1, R.drawable.cara2, R.drawable.cara3, R.drawable.cara4, R.drawable.cara5}, DICE = {R.string.q1, R.string.q2, R.string.q3, R.string.q4, R.string.q5};
  private RemoteViews sueno(){
    RemoteViews v = capa(R.layout.w_sueno); Nucleo.Sueno e = Nucleo.sueno(r, hoy, minuto); JSONObject d = Nucleo.dia(r, Nucleo.diaCama(hoy, minuto)), s = Nucleo.objeto(e == Nucleo.Sueno.HECHO || d == null ? dia : d, "sueno"); String bed = s.optString("bed"), wake = s.optString("wake"), t, x; JSONObject boton = null; int b = 0;
    switch (e){
      case DURMIENDO: t = c.getString(R.string.en_cama, bed); x = c.getString(R.string.en_cama_s); boton = toque("levanto").j; b = R.string.me_levanto; break;
      case ACOSTARSE: t = c.getString(R.string.buenas_noches); x = c.getString(R.string.tu_hora, hm(r.optInt("cama"))); boton = toque("acuesto").j; b = R.string.me_acuesto; break;
      case LEVANTARSE: t = c.getString(R.string.buenos_dias); x = c.getString(R.string.levantate_s); boton = toque("levanto").j; b = R.string.me_levanto; break;
      default: if (s.isNull("h")){ t = c.getString(R.string.en_pie, wake); x = c.getString(R.string.falta_cama); } else { t = duracion(s.optDouble("h")); x = bed + " – " + wake; }
    }
    v.setTextViewText(R.id.nombre, t); v.setTextViewText(R.id.detalle, x); v.setViewVisibility(R.id.hecho, boton == null ? View.GONE : View.VISIBLE); v.setViewVisibility(R.id.caras, boton == null ? View.VISIBLE : View.GONE);
    if (boton != null){ v.setTextViewText(R.id.hecho, c.getString(b)); v.setOnClickPendingIntent(R.id.hecho, toca(boton)); }
    else { int q = s.optInt("q"); for (int i = 0; i < 5; i++){ v.setImageViewResource(CARAS[i], q == i + 1 ? SI[i] : NO[i]); v.setOnClickPendingIntent(CARAS[i], toca(toque("calidad").con("q", i + 1).j)); v.setContentDescription(CARAS[i], c.getString(q == i + 1 ? R.string.dormido_si : R.string.dormido, c.getString(DICE[i]))); } }
    v.setOnClickPendingIntent(android.R.id.background, abre("hoy")); return v;
  }

  /* ---------- Toques y textos ---------- */
  static final class T { final JSONObject j = new JSONObject(); T con(String k, Object v){ try{ j.put(k, v); }catch(JSONException e){ throw new IllegalArgumentException(e); } return this; } }
  static T toque(String k){ return new T().con("k", k); }
  static JSONObject casilla(String k, String id, boolean v){ return toque(k).con("id", id).con("v", v).j; }
  private PendingIntent toca(JSONObject x){ String t = x.toString(); return PendingIntent.getBroadcast(c, 0, new Intent(c, Toque.class).setAction(Toque.ACCION).setData(Uri.parse("vektra://toque/" + Uri.encode(t))).putExtra(Toque.QUE, t), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
  private PendingIntent abre(String sitio){ return PendingIntent.getActivity(c, 0, new Intent(c, MainActivity.class).setAction(Intent.ACTION_VIEW).setData(Uri.parse("vektra://abre/" + sitio)).putExtra(MainActivity.SITIO, sitio).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE); }
  static String hm(int m){ m = Math.floorMod(m, 1440); return String.format(Locale.ROOT, "%d:%02d", m/60, m%60); }
  static String litros(int ml){ DecimalFormatSymbols s = new DecimalFormatSymbols(Locale.ROOT); s.setDecimalSeparator(','); return new DecimalFormat("0.##", s).format(ml/1000.0) + " L"; }
  static String duracion(double h){ int m = (int)Math.round(h*60); return m%60 == 0 ? m/60 + " h" : m/60 + " h " + m%60 + " min"; }
}
