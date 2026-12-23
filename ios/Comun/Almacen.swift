import Foundation

/// Archivos de la app. El estado completo está en la carpeta privada; los widgets solo ven el resumen y la cola, en la carpeta compartida entre la app y ellos.
/// Nada entra en las copias de iCloud y nada sale del iPhone.
enum Almacen {
  static let grupo = "group.app.vektra.plan"
  struct Cola: Codable { var origen = UUID().uuidString; var n = 0; var lista: [Toque] = [] }

  private static func carpeta(_ base: URL?) -> URL? {
    guard var u = base?.appendingPathComponent("vektra", isDirectory: true) else { return nil }
    if !FileManager.default.fileExists(atPath: u.path) { try? FileManager.default.createDirectory(at: u, withIntermediateDirectories: true); var r = URLResourceValues(); r.isExcludedFromBackup = true; try? u.setResourceValues(r) }
    return u
  }
  static var privada: URL? { carpeta(FileManager.default.urls(for: .applicationSupportDirectory, in: .userDomainMask).first) }
  static var comun: URL? { carpeta(FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: grupo)) }
  @discardableResult private static func escribe(_ d: Data, _ u: URL?) -> Bool { guard let u else { return false }; do { try d.write(to: u, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]); return true } catch { return false } }

  /// La app y los widgets son programas distintos: se turnan para tocar los archivos compartidos.
  private static func turno<T>(_ f: () -> T) -> T {
    guard let u = comun?.appendingPathComponent("turno") else { return f() }
    let h = open(u.path, O_CREAT | O_RDWR, 0o600); guard h >= 0 else { return f() }
    flock(h, LOCK_EX); defer { flock(h, LOCK_UN); close(h) }; return f()
  }

  // MARK: estado de la página
  private static func fichero(_ k: String) -> URL? { guard k.hasPrefix("vektra."), k.count <= 48, let n = k.addingPercentEncoding(withAllowedCharacters: .alphanumerics) else { return nil }; return privada?.appendingPathComponent(n + ".json") }
  static func todo() -> [String: String] {
    guard let p = privada, let l = try? FileManager.default.contentsOfDirectory(at: p, includingPropertiesForKeys: nil) else { return [:] }
    return l.reduce(into: [:]) { r, u in if let k = u.deletingPathExtension().lastPathComponent.removingPercentEncoding, let t = try? String(contentsOf: u, encoding: .utf8) { r[k] = t } }
  }
  static func poner(_ k: String, _ v: String) -> Bool { escribe(Data(v.utf8), fichero(k)) }
  static func quitar(_ k: String) { if let u = fichero(k) { try? FileManager.default.removeItem(at: u) } }
  static func vaciar() { turno { for c in [privada, comun] { guard let c, let l = try? FileManager.default.contentsOfDirectory(at: c, includingPropertiesForKeys: nil) else { continue }; for u in l where u.lastPathComponent != "turno" { try? FileManager.default.removeItem(at: u) } } } }

  // MARK: resumen y cola
  private static func leeCola() -> Cola { guard let u = comun?.appendingPathComponent("cola.json"), let d = try? Data(contentsOf: u), let c = try? JSONDecoder().decode(Cola.self, from: d) else { return Cola() }; return c }
  @discardableResult private static func guardaCola(_ c: Cola) -> Bool { guard let d = try? JSONEncoder().encode(c) else { return false }; return escribe(d, comun?.appendingPathComponent("cola.json")) }
  private static func leeResumen() -> Resumen? { guard let u = comun?.appendingPathComponent("resumen.json"), let d = try? Data(contentsOf: u) else { return nil }; return try? JSONDecoder().decode(Resumen.self, from: d) }

  static func toques() -> String { turno { let c = leeCola(); guardaCola(c); return (try? JSONEncoder().encode(c)).flatMap { String(data: $0, encoding: .utf8) } ?? "" } }
  /// Guarda el resumen y quita de la cola justo los toques que la app ya ha apuntado.
  static func publicar(_ json: String) {
    turno { guard let r = try? JSONDecoder().decode(Resumen.self, from: Data(json.utf8)), escribe(Data(json.utf8), comun?.appendingPathComponent("resumen.json")) else { return }
      var c = leeCola(); if let h = r.hasta, h.origen == c.origen { let l = c.lista.filter { ($0.n ?? 0) > h.n }; if l.count != c.lista.count { c.lista = l; guardaCola(c) } } }
  }
  /// Añade un toque. Solo si el resumen está listo y el permiso sigue vigente.
  @discardableResult static func apunta(_ t: Toque, _ f: Date = Date()) -> Bool {
    turno { let hoy = Nucleo.iso(f); guard Nucleo.estado(leeResumen(), legal: Version.legal, hoy: hoy) == .listo else { return false }
      var c = leeCola(); guard c.lista.count < 5000 else { return false }; c.n += 1; var x = t.ahora(hoy, Nucleo.minuto(f)); x.n = c.n; c.lista.append(x); return guardaCola(c) }
  }
  static func vista() -> Resumen? { turno { leeResumen().map { Nucleo.conCola($0, leeCola().lista) } } }
}

/// La misma que LEGAL.version en js/config.js (lo comprueba tools/listo.mjs).
enum Version { static let legal = "1.1" }
