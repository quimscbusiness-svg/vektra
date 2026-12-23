import SwiftUI
import UniformTypeIdentifiers
import WebKit
import WidgetKit

struct Pagina: UIViewRepresentable {
  let nave: Navegador
  func makeUIView(context: Context) -> WKWebView { nave.web }
  func updateUIView(_ v: WKWebView, context: Context) {}
}

/// La página de siempre dentro de la app, servida desde sus propios archivos. Las conexiones a internet están bloqueadas;
/// los enlaces de fuera (WhatsApp, correo, teléfono) los abre el iPhone con la app que toque.
@MainActor final class Navegador: NSObject, ObservableObject, WKNavigationDelegate, WKUIDelegate, WKScriptMessageHandler, UIDocumentPickerDelegate {
  static let esquema = "vektraweb", inicio = URL(string: "vektraweb://localhost/index.html")!
  static let sitios: Set<String> = ["hoy", "compra", "enviar", "entreno"]
  private(set) var web: WKWebView!
  private var sitio = "", copia: URL?

  override init() {
    super.init(); let c = WKWebViewConfiguration(); c.setURLSchemeHandler(Archivos(), forURLScheme: Self.esquema); c.websiteDataStore = .nonPersistent(); c.mediaTypesRequiringUserActionForPlayback = []; c.userContentController.add(self, name: "vektra")
    c.userContentController.addUserScript(WKUserScript(source: Self.puente, injectionTime: .atDocumentStart, forMainFrameOnly: true))
    web = WKWebView(frame: .zero, configuration: c); web.navigationDelegate = self; web.uiDelegate = self; web.scrollView.contentInsetAdjustmentBehavior = .never; web.isOpaque = false; web.backgroundColor = UIColor(named: "Petroleo"); web.allowsLinkPreview = false
    #if DEBUG
    web.isInspectable = true
    #endif
    let reglas = #"[{"trigger":{"url-filter":"^(https?|wss?|ftp)://"},"action":{"type":"block"}}]"#
    WKContentRuleListStore.default().compileContentRuleList(forIdentifier: "sin-red", encodedContentRuleList: reglas) { l, _ in
      guard let l else { return } // sin el bloqueo puesto, la página no se abre
      c.userContentController.add(l); self.web.load(URLRequest(url: Self.inicio))
    }
  }

  // MARK: puente
  /// Las lecturas van a una copia en memoria que se carga al abrir; las escrituras se mandan en orden.
  private static let puente = """
  (() => { const pide = f => prompt('vektra:' + f) || '', manda = (f, ...a) => { webkit.messageHandlers.vektra.postMessage([f, ...a.map(String)]); return true; };
    const caja = new Map(Object.entries(JSON.parse(pide('todo') || '{}')));
    window.VektraNativo = Object.freeze({ plataforma:() => 'ios', leer:k => caja.get(k) || '', poner:(k, v) => { caja.set(k, String(v)); return manda('poner', k, v); }, quitar:k => { caja.delete(k); manda('quitar', k); }, vaciar:() => { caja.clear(); manda('vaciar'); },
      toques:() => pide('toques'), destino:() => pide('destino'), publicar:t => manda('publicar', t), ponerWidget:() => false, ...Object.fromEntries(['vibrar','encendida','tema','copiar','compartir','guardarArchivo'].map(f => [f, (...a) => manda(f, ...a)])) }); })();
  """
  private func nuestra(_ f: WKFrameInfo) -> Bool { f.isMainFrame && f.securityOrigin.protocol == Self.esquema }
  func webView(_ v: WKWebView, runJavaScriptTextInputPanelWithPrompt p: String, defaultText: String?, initiatedByFrame f: WKFrameInfo, completionHandler fin: @escaping (String?) -> Void) {
    guard nuestra(f) || f.isMainFrame && f.request.url?.scheme == Self.esquema else { fin(nil); return }
    switch p {
    case "vektra:todo": fin((try? JSONEncoder().encode(Almacen.todo())).flatMap { String(data: $0, encoding: .utf8) })
    case "vektra:toques": fin(Almacen.toques())
    case "vektra:destino": fin(sitio); sitio = ""
    default: fin(nil)
    }
  }
  func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
    guard nuestra(m.frameInfo), let a = m.body as? [String], let f = a.first else { return }; let x = Array(a.dropFirst()) + ["", "", ""]
    switch f {
    case "poner": if !Almacen.poner(x[0], x[1]) { js("window.__vektra && __vektra.fallo()") }
    case "quitar": Almacen.quitar(x[0])
    case "vaciar": Almacen.vaciar(); WidgetCenter.shared.reloadAllTimelines()
    case "publicar": Almacen.publicar(x[0]); WidgetCenter.shared.reloadAllTimelines()
    case "vibrar": UIImpactFeedbackGenerator(style: (Int(x[0]) ?? 0) > 60 ? .heavy : .light).impactOccurred()
    case "encendida": UIApplication.shared.isIdleTimerDisabled = x[0] == "true"
    case "tema": web.window?.overrideUserInterfaceStyle = x[0] == "dark" ? .dark : x[0] == "light" ? .light : .unspecified
    case "copiar": UIPasteboard.general.string = x[0]
    case "compartir": presenta(UIActivityViewController(activityItems: [x[1]], applicationActivities: nil))
    case "guardarArchivo": guarda(x[0], x[2])
    default: break
    }
  }
  private func js(_ t: String) { web.evaluateJavaScript(t, completionHandler: nil) }
  func toques() { js("window.__vektra && __vektra.toques()") }
  func abre(_ u: URL) { guard u.scheme == "vektra", u.host == "abrir" else { return }; let s = u.lastPathComponent; guard Self.sitios.contains(s) else { return }; web.evaluateJavaScript("window.__vektra ? (__vektra.abrir('\(s)'), true) : false") { r, _ in if r as? Bool != true { self.sitio = s } } }

  // MARK: enlaces
  func webView(_ v: WKWebView, decidePolicyFor a: WKNavigationAction, decisionHandler d: @escaping (WKNavigationActionPolicy) -> Void) {
    guard let u = a.request.url else { d(.cancel); return }; if u.scheme == Self.esquema && u.host == "localhost" { d(.allow); return }
    d(.cancel); if a.navigationType == .linkActivated { fuera(u) }
  }
  func webView(_ v: WKWebView, createWebViewWith c: WKWebViewConfiguration, for a: WKNavigationAction, windowFeatures w: WKWindowFeatures) -> WKWebView? { if let u = a.request.url { fuera(u) }; return nil }
  private func fuera(_ u: URL) { if ["https", "mailto", "tel"].contains(u.scheme ?? "") { UIApplication.shared.open(u) } }
  func webViewWebContentProcessDidTerminate(_ v: WKWebView) { v.load(URLRequest(url: Self.inicio)) } // si el iPhone se queda sin memoria, vuelve con todo guardado

  // MARK: copias: el iPhone pregunta dónde guardarlas
  private func presenta(_ c: UIViewController) { guard let r = web.window?.rootViewController else { return }; c.popoverPresentationController?.sourceView = web; c.popoverPresentationController?.sourceRect = CGRect(x: web.bounds.midX, y: web.bounds.midY, width: 0, height: 0); r.present(c, animated: true) }
  private func guarda(_ nombre: String, _ texto: String) {
    let limpio = nombre.replacingOccurrences(of: "/", with: "-"), u = FileManager.default.temporaryDirectory.appendingPathComponent(limpio)
    do { try Data(texto.utf8).write(to: u, options: .completeFileProtection) } catch { js("__vektra.guardado(false)"); return }
    copia = u; let p = UIDocumentPickerViewController(forExporting: [u], asCopy: true); p.delegate = self; presenta(p)
  }
  private func fin(_ ok: Bool) { if let c = copia { try? FileManager.default.removeItem(at: c) }; copia = nil; js("__vektra.guardado(\(ok))") }
  nonisolated func documentPicker(_ c: UIDocumentPickerViewController, didPickDocumentsAt u: [URL]) { Task { @MainActor in self.fin(true) } }
  nonisolated func documentPickerWasCancelled(_ c: UIDocumentPickerViewController) { Task { @MainActor in self.fin(false) } }
}

/// Da a la página los archivos que van dentro de la app, y ninguno más.
final class Archivos: NSObject, WKURLSchemeHandler {
  private static let tipos = ["html": "text/html", "css": "text/css", "js": "text/javascript", "json": "application/json", "webmanifest": "application/manifest+json", "svg": "image/svg+xml", "png": "image/png", "woff2": "font/woff2", "txt": "text/plain"]
  func webView(_ v: WKWebView, start t: WKURLSchemeTask) {
    guard let u = t.request.url else { return }; let ruta = u.path == "/" ? "/index.html" : u.path, base = Bundle.main.resourceURL!.appendingPathComponent("web").standardizedFileURL, f = base.appendingPathComponent(ruta).standardizedFileURL
    guard u.host == "localhost", f.path.hasPrefix(base.path + "/"), let tipo = Self.tipos[f.pathExtension], let d = try? Data(contentsOf: f) else { t.didReceive(HTTPURLResponse(url: u, statusCode: 404, httpVersion: "HTTP/1.1", headerFields: nil)!); t.didFinish(); return }
    t.didReceive(HTTPURLResponse(url: u, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: ["Content-Type": tipo.hasPrefix("image/png") || tipo.hasPrefix("font") ? tipo : tipo + "; charset=utf-8", "Content-Length": String(d.count), "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff"])!); t.didReceive(d); t.didFinish()
  }
  func webView(_ v: WKWebView, stop t: WKURLSchemeTask) {}
}
