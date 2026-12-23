package app.vektra.plan;

import android.content.Context;
import android.content.Intent;
import android.view.View;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONObject;

/** Las filas que se deslizan en «Mi día», «Hábitos» y «Compra». Solo el sistema puede pedirlas (ver el manifiesto). */
public final class Filas extends RemoteViewsService {
  static final String CUAL = "cual";
  @Override public RemoteViewsFactory onGetViewFactory(Intent i){ return new Fabrica(getApplicationContext(), String.valueOf(i.getStringExtra(CUAL))); }

  static final class Fila { String titulo, detalle = "", id; boolean on, grupo; int marca; JSONObject toque; }
  static List<Fila> filas(Pintor p, String cual){
    List<Fila> l = new ArrayList<>(); if (p.dia == null) return l; Context c = p.c;
    if (cual.equals("compra")){
      Nucleo.Compra k = Nucleo.compra(p.r, p.hoy); for (JSONObject g : k.grupos){ grupo(l, g.optString("t")); for (JSONObject x : Nucleo.objetos(g, "items")) l.add(fila("c:" + x.optString("id"), x.optString("t"), "", x.optBoolean("on"), R.drawable.marca_verde, Pintor.toque("compra").con("mon", k.mon).con("id", x.optString("id")).con("v", !x.optBoolean("on")).j)); }
      if (!k.extras.isEmpty()) grupo(l, c.getString(R.string.mis_cosas)); for (JSONObject x : k.extras) l.add(fila("x:" + x.optString("t"), x.optString("t"), "", x.optBoolean("on"), R.drawable.marca_verde, Pintor.toque("extra").con("t", x.optString("t")).con("v", !x.optBoolean("on")).j)); return l;
    }
    List<Fila> habitos = new ArrayList<>(); for (JSONObject h : Nucleo.objetos(p.dia, "habitos")) habitos.add(fila("h:" + h.optString("id"), h.optString("t"), "", h.optBoolean("on"), R.drawable.marca_verde, Pintor.casilla("habito", h.optString("id"), !h.optBoolean("on"))));
    if (cual.equals("habitos")) return habitos;
    Nucleo.Sueno s = Nucleo.sueno(p.r, p.hoy, p.minuto); JSONObject n = Nucleo.objeto(p.dia, "sueno");
    if (s == Nucleo.Sueno.LEVANTARSE || s == Nucleo.Sueno.DURMIENDO && p.minuto < Nucleo.NOCHE) l.add(fila("s", c.getString(R.string.me_levanto), c.getString(R.string.apunta_hora), false, 0, Pintor.toque("levanto").j));
    for (JSONObject x : Nucleo.objetos(p.dia, "comidas")) l.add(fila("m:" + x.optString("h"), x.optString("t") + " · " + Pintor.hm(x.optInt("m")), x.optString("n"), x.optBoolean("on"), R.drawable.marca_ambar, Pintor.casilla("comida", x.optString("h"), !x.optBoolean("on"))));
    JSONObject e = Nucleo.objeto(p.dia, "entreno"); if (!e.optString("tipo").equals("descanso")) l.add(fila("e", e.optString("t") + (e.optInt("min") > 0 ? " · " + e.optInt("min") + " min" : ""), e.optString("s"), e.optBoolean("on"), R.drawable.marca_azul, Pintor.toque("entreno").con("v", !e.optBoolean("on")).j));
    l.addAll(habitos);
    if (s == Nucleo.Sueno.ACOSTARSE) l.add(fila("s", c.getString(R.string.me_acuesto), c.getString(R.string.tu_hora, Pintor.hm(p.r.optInt("cama"))), false, 0, Pintor.toque("acuesto").j));
    else if (s == Nucleo.Sueno.HECHO && !n.isNull("h")) l.add(fila("s", c.getString(R.string.sueno) + " · " + Pintor.duracion(n.optDouble("h")), n.optString("bed") + " – " + n.optString("wake"), true, R.drawable.marca_azul, null));
    return l;
  }
  private static void grupo(List<Fila> l, String t){ Fila f = new Fila(); f.grupo = true; f.id = "g:" + t; f.titulo = t; l.add(f); }
  private static Fila fila(String id, String titulo, String detalle, boolean on, int marca, JSONObject toque){ Fila f = new Fila(); f.id = id; f.titulo = titulo; f.detalle = detalle; f.on = on; f.marca = marca; f.toque = toque; return f; }

  static RemoteViews pinta(Context c, Fila f){
    if (f.grupo){ RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_grupo); v.setTextViewText(R.id.titulo, f.titulo); return v; }
    RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.w_fila); v.setTextViewText(R.id.titulo, f.titulo); v.setTextViewText(R.id.detalle, f.detalle); v.setViewVisibility(R.id.detalle, f.detalle.isEmpty() ? View.GONE : View.VISIBLE);
    v.setImageViewResource(R.id.marca, f.marca == 0 ? R.drawable.i_sueno : f.on ? f.marca : R.drawable.marca_no); v.setContentDescription(R.id.fila, f.marca == 0 ? f.titulo : c.getString(f.on ? R.string.hecho_d : R.string.pendiente_d, f.titulo + (f.detalle.isEmpty() ? "" : ", " + f.detalle)));
    v.setOnClickFillInIntent(R.id.fila, f.toque == null ? new Intent() : new Intent().putExtra(Toque.QUE, f.toque.toString())); return v;
  }

  private static final class Fabrica implements RemoteViewsFactory {
    private final Context c; private final String cual; private List<Fila> l = List.of();
    Fabrica(Context c, String cual){ this.c = c; this.cual = cual; }
    @Override public void onCreate(){}
    @Override public void onDestroy(){}
    @Override public void onDataSetChanged(){ l = filas(new Pintor(c), cual); }
    @Override public int getCount(){ return l.size(); }
    @Override public RemoteViews getViewAt(int i){ List<Fila> a = l; return i < a.size() ? pinta(c, a.get(i)) : getLoadingView(); }
    @Override public RemoteViews getLoadingView(){ return new RemoteViews(c.getPackageName(), R.layout.w_cargando); }
    @Override public int getViewTypeCount(){ return 3; }
    @Override public long getItemId(int i){ List<Fila> a = l; return i < a.size() ? a.get(i).id.hashCode() : i; }
    @Override public boolean hasStableIds(){ return true; }
  }
}
