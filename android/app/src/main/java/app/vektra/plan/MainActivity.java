package app.vektra.plan;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Intent;
import android.content.res.Configuration;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.HapticFeedbackConstants;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.view.WindowManager;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.widget.FrameLayout;
import android.widget.Toast;
import android.window.OnBackInvokedDispatcher;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.util.Set;

/** La app: una ventana con la página de siempre dentro. */
public final class MainActivity extends Activity {
  static final String SITIO = "app.vektra.plan.SITIO";
  private static final Set<String> SITIOS = Set.of("hoy", "compra", "enviar", "entreno");
  private static final int ELIGE = 1, GUARDA = 2;
  static WeakReference<MainActivity> viva = new WeakReference<>(null);
  static int caidas; // veces seguidas que el navegador interno se ha cerrado sin llegar a enseñar la página
  WebView web; private FrameLayout raiz; private String sitio = "", texto; private ValueCallback<Uri[]> fichero; private boolean oscuro;

  @SuppressLint("SetJavaScriptEnabled")
  @Override protected void onCreate(Bundle b){
    super.onCreate(b); raiz = new FrameLayout(this); setContentView(raiz); margenes(); if (caidas > 2){ averia(); return; }
    try{ web = new WebView(this); }catch(RuntimeException e){ averia(); return; } // el móvil no lo tiene o lo está actualizando
    raiz.addView(web, new FrameLayout.LayoutParams(-1, -1));
    if (b == null) sitio = sitioDe(getIntent());
    WebSettings s = web.getSettings(); s.setJavaScriptEnabled(true); s.setDomStorageEnabled(true); s.setAllowFileAccess(false); s.setAllowContentAccess(false); s.setGeolocationEnabled(false); s.setMediaPlaybackRequiresUserGesture(false); s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW); s.setBlockNetworkLoads(true); s.setCacheMode(WebSettings.LOAD_NO_CACHE);
    WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG); web.setOverScrollMode(View.OVER_SCROLL_NEVER);
    web.setWebViewClient(new Cliente(this)); web.addJavascriptInterface(new Puente(this), "VektraNativo");
    web.setWebChromeClient(new WebChromeClient(){ @Override public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> f, FileChooserParams p){ return elige(f); } });
    tema("auto"); viva = new WeakReference<>(this);
    if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::atras);
    web.loadUrl(Cliente.INICIO);
  }
  @Override protected void onNewIntent(Intent i){ super.onNewIntent(i); setIntent(i); String s = sitioDe(i); if (!s.isEmpty()) js("window.__vektra && __vektra.abrir('" + s + "')", null); }
  @Override protected void onResume(){ super.onResume(); if (web != null){ web.onResume(); toques(); } }
  @Override protected void onDestroy(){ if (viva.get() == this) viva.clear(); raiz.removeAllViews(); if (web != null) web.destroy(); web = null; super.onDestroy(); }
  /** Sin navegador interno no hay app. Se explica cómo arreglarlo, en vez de abrirse y cerrarse sin parar. Los datos siguen guardados. */
  private void averia(){
    raiz.setBackgroundColor(getColor(R.color.fondo));
    View v = getLayoutInflater().inflate(R.layout.averia, raiz, true); v.findViewById(R.id.otra).setOnClickListener(x -> { caidas = 0; recreate(); });
    v.findViewById(R.id.arreglar).setOnClickListener(x -> lanza(new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=com.google.android.webview"))));
  }

  /* ---------- Página ---------- */
  private void js(String t, ValueCallback<String> f){ if (web != null) web.evaluateJavascript(t, f); }
  private void toques(){ js("window.__vektra && __vektra.toques()", null); }
  /** Si la app está abierta (aunque sea detrás), lo que se toca en un widget se guarda en ella en el mismo momento. */
  static void avisa(){ MainActivity a = viva.get(); if (a != null) a.runOnUiThread(a::toques); }
  static String sitioDe(Intent i){ String s = i == null ? null : i.getStringExtra(SITIO); return s != null && SITIOS.contains(s) ? s : ""; }
  synchronized String destino(){ String s = sitio; sitio = ""; return s; }

  /* ---------- Atrás ---------- */
  private void atras(){ if (web == null){ moveTaskToBack(true); return; } js("window.__vektra ? __vektra.atras() : false", r -> { if (!"true".equals(r)) moveTaskToBack(true); }); }
  @SuppressLint("GestureBackNavigation")
  @SuppressWarnings("deprecation") @Override public void onBackPressed(){ atras(); }

  /* ---------- Aspecto ---------- */
  private void margenes(){
    if (Build.VERSION.SDK_INT < 35) return; // antes de Android 15 el sistema ya deja libres las barras y el teclado
    raiz.setOnApplyWindowInsetsListener((v, w) -> { Insets i = w.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime()); v.setPadding(i.left, i.top, i.right, i.bottom); return WindowInsets.CONSUMED; });
  }
  @SuppressWarnings("deprecation")
  void tema(String t){
    boolean noche = (getResources().getConfiguration().uiMode & Configuration.UI_MODE_NIGHT_MASK) == Configuration.UI_MODE_NIGHT_YES; oscuro = "dark".equals(t) || !"light".equals(t) && noche;
    int fondo = getColor(oscuro ? R.color.pagina_oscura : R.color.pagina_clara); raiz.setBackgroundColor(fondo); web.setBackgroundColor(fondo);
    if (Build.VERSION.SDK_INT < 35){ getWindow().setStatusBarColor(fondo); getWindow().setNavigationBarColor(fondo); }
    if (Build.VERSION.SDK_INT >= 30){ int m = WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS; WindowInsetsController c = getWindow().getInsetsController(); if (c != null) c.setSystemBarsAppearance(oscuro ? 0 : m, m); }
    else raiz.setSystemUiVisibility(oscuro ? 0 : View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
  }
  void vibra(int ms){ if (web != null) web.performHapticFeedback(ms > 60 ? HapticFeedbackConstants.LONG_PRESS : HapticFeedbackConstants.KEYBOARD_TAP); }
  void encendida(boolean si){ if (si) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON); }

  /* ---------- Fuera de la app ---------- */
  private void lanza(Intent i){ try{ startActivity(i); }catch(ActivityNotFoundException | SecurityException e){ Toast.makeText(this, R.string.sin_app, Toast.LENGTH_LONG).show(); } }
  void fuera(Uri u){ String e = u.getScheme(); if ("https".equals(e) || "mailto".equals(e)) lanza(new Intent(Intent.ACTION_VIEW, u)); else if ("tel".equals(e)) lanza(new Intent(Intent.ACTION_DIAL, u)); }
  void copia(String t){ getSystemService(ClipboardManager.class).setPrimaryClip(ClipData.newPlainText("Vektra", t)); }
  void comparte(String titulo, String t){ Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, t); if (titulo != null && !titulo.isEmpty()) i.putExtra(Intent.EXTRA_SUBJECT, titulo); lanza(Intent.createChooser(i, null)); }

  /* ---------- Copias: el móvil pregunta dónde guardar y qué abrir; la app no pide permiso para ver tus archivos ---------- */
  @SuppressWarnings("deprecation")
  void guarda(String nombre, String mime, String t){ texto = t; try{ startActivityForResult(new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE, nombre), GUARDA); }catch(ActivityNotFoundException e){ texto = null; js("__vektra.guardado(false)", null); } }
  @SuppressWarnings("deprecation")
  private boolean elige(ValueCallback<Uri[]> f){ if (fichero != null) fichero.onReceiveValue(null); fichero = f; try{ startActivityForResult(new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream"}), ELIGE); return true; }catch(ActivityNotFoundException e){ fichero = null; return false; } }
  @Override protected void onActivityResult(int q, int r, Intent d){
    Uri u = r == RESULT_OK && d != null ? d.getData() : null;
    if (q == ELIGE && fichero != null){ fichero.onReceiveValue(u == null ? null : new Uri[]{u}); fichero = null; }
    if (q == GUARDA){ String t = texto; texto = null; if (u == null || t == null){ js("__vektra.guardado(false)", null); return; }
      new Thread(() -> { boolean ok; try(OutputStream o = getContentResolver().openOutputStream(u, "wt")){ o.write(t.getBytes(StandardCharsets.UTF_8)); ok = true; }catch(Exception e){ ok = false; } boolean bien = ok; runOnUiThread(() -> js("__vektra.guardado(" + bien + ")", null)); }).start(); }
  }
}
