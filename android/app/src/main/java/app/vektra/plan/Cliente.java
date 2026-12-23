package app.vektra.plan;

import android.content.res.AssetManager;
import android.net.Uri;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;

/**
 * Sirve la página desde los archivos que van dentro de la app. No hay red: la app ni siquiera pide permiso de internet.
 * Los enlaces de fuera (WhatsApp, correo, teléfono) los abre el móvil con la app que toque.
 */
final class Cliente extends WebViewClient {
  static final String SITIO = "appassets.androidplatform.net"; // dirección que Google reserva para esto: no existe en internet
  static final String INICIO = "https://" + SITIO + "/index.html";
  private static final Map<String, String> TIPOS = Map.of("html", "text/html", "css", "text/css", "js", "text/javascript", "json", "application/json", "webmanifest", "application/manifest+json", "svg", "image/svg+xml", "png", "image/png", "woff2", "font/woff2", "txt", "text/plain");
  private final MainActivity a;
  Cliente(MainActivity a){ this.a = a; }

  static boolean dentro(Uri u){ return "https".equals(u.getScheme()) && SITIO.equals(u.getAuthority()); }
  private static WebResourceResponse nada(){ return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", Map.of(), new ByteArrayInputStream(new byte[0])); }

  @Override public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest q){
    Uri u = q.getUrl(); String ruta = u.getPath(); if (!dentro(u) || ruta == null || ruta.contains("..")) return nada();
    if (ruta.equals("/")) ruta = "/index.html"; String tipo = TIPOS.get(ruta.substring(ruta.lastIndexOf('.') + 1)); if (tipo == null) return nada();
    try{ return new WebResourceResponse(tipo, tipo.startsWith("image/png") || tipo.startsWith("font") ? null : "utf-8", 200, "OK", Map.of("Cache-Control", "no-store", "X-Content-Type-Options", "nosniff"), a.getAssets().open("web" + ruta, AssetManager.ACCESS_STREAMING)); }catch(IOException e){ return nada(); }
  }
  @Override public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest q){ if (dentro(q.getUrl())) return false; if (q.hasGesture()) a.fuera(q.getUrl()); return true; }
  @Override public void onPageFinished(WebView v, String u){ MainActivity.caidas = 0; }
  @Override public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d){ MainActivity.caidas++; a.recreate(); return true; } // si el móvil se queda sin memoria, vuelve a abrirse con todo guardado
}
