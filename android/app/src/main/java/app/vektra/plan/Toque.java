package app.vektra.plan;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import java.time.LocalDate;
import java.time.LocalTime;
import java.util.Locale;
import org.json.JSONException;
import org.json.JSONObject;

/** Recibe los toques de los widgets. Solo los de la propia app: el manifiesto no lo abre a otras. */
public final class Toque extends BroadcastReceiver {
  static final String ACCION = "app.vektra.plan.TOQUE", REPINTA = "app.vektra.plan.REPINTA", QUE = "que";

  @Override public void onReceive(Context c, Intent i){
    if (ACCION.equals(i.getAction())){ JSONObject x = lee(i.getStringExtra(QUE), LocalDate.now(), LocalTime.now()); if (x != null && Almacen.apunta(c, x)) MainActivity.avisa(); }
    Widgets.repinta(c); // también al pasar de día, tras una comida o si cambia la hora del móvil
  }
  /** El día y la hora se ponen al tocar, no al pintar: así un widget que se quedó atrasado no apunta en el día que no es. */
  static JSONObject lee(String t, LocalDate hoy, LocalTime ahora){
    if (t == null) return null;
    try{
      JSONObject x = new JSONObject(t); String k = x.getString("k"), hm = String.format(Locale.ROOT, "%02d:%02d", ahora.getHour(), ahora.getMinute()); int m = ahora.getHour()*60 + ahora.getMinute();
      switch (k){
        case "compra": case "extra": return x;
        case "acuesto": return new JSONObject().put("k", "sueno").put("d", Nucleo.diaCama(hoy, m).toString()).put("bed", hm);
        case "levanto": return new JSONObject().put("k", "sueno").put("d", hoy.toString()).put("wake", hm);
        default: return x.put("d", hoy.toString());
      }
    }catch(JSONException e){ return null; }
  }
}
