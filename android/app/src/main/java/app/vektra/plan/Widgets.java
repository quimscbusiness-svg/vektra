package app.vektra.plan;

import android.app.AlarmManager;
import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.os.Bundle;
import java.time.ZoneId;

/** Los siete widgets, cuándo se repintan y cómo se piden desde la app. */
final class Widgets {
  private Widgets() {}
  enum Tipo {
    DIA("dia", Dia.class, true), AGUA("agua", Agua.class, false), COMIDAS("comidas", Comidas.class, false), HABITOS("habitos", Habitos.class, true), ENTRENO("entreno", Entreno.class, false), SUENO("sueno", Sueno.class, false), COMPRA("compra", Compra.class, true);
    final String id; final Class<? extends Base> clase; final boolean lista;
    Tipo(String id, Class<? extends Base> clase, boolean lista){ this.id = id; this.clase = clase; this.lista = lista; }
  }
  abstract static class Base extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids){ repinta(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o){ repinta(c); }
    @Override public void onRestored(Context c, int[] antes, int[] ahora){ repinta(c); }
  }
  public static final class Dia extends Base {}
  public static final class Agua extends Base {}
  public static final class Comidas extends Base {}
  public static final class Habitos extends Base {}
  public static final class Entreno extends Base {}
  public static final class Sueno extends Base {}
  public static final class Compra extends Base {}

  static void repinta(Context contexto){
    Context c = contexto.getApplicationContext(); AppWidgetManager m = AppWidgetManager.getInstance(c); if (m == null) return; Pintor p = null;
    for (Tipo t : Tipo.values()) for (int id : m.getAppWidgetIds(new ComponentName(c, t.clase))){
      if (p == null) p = new Pintor(c); m.updateAppWidget(id, p.pinta(t, id, m.getAppWidgetOptions(id))); if (t.lista) m.notifyAppWidgetViewDataChanged(id, R.id.lista);
    }
    programa(c, p);
  }
  /** Despertador suave para el próximo cambio: no despierta el móvil, se aplica en cuanto lo miras. Sin widgets puestos, no hay ninguno. */
  private static void programa(Context c, Pintor p){
    AlarmManager a = c.getSystemService(AlarmManager.class); PendingIntent i = PendingIntent.getBroadcast(c, 0, new Intent(c, Toque.class).setAction(Toque.REPINTA), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    if (p == null){ a.cancel(i); return; }
    a.set(AlarmManager.RTC, p.hoy.atStartOfDay(ZoneId.systemDefault()).plusMinutes(Nucleo.proximoCambio(p.dia, p.minuto)).toInstant().toEpochMilli() + 1500, i);
  }

  /** Pide al móvil que ponga un widget en la pantalla de inicio. Devuelve false si ese móvil no lo permite. */
  static boolean pide(Context c, String id){
    AppWidgetManager m = c.getSystemService(AppWidgetManager.class); if (m == null || !m.isRequestPinAppWidgetSupported()) return false;
    for (Tipo t : Tipo.values()) if (t.id.equals(id)) return m.requestPinAppWidget(new ComponentName(c, t.clase), null, null);
    return false;
  }
}
