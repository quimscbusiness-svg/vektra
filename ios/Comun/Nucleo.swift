import Foundation

/// Lo que saben los widgets de iPhone. Hace lo mismo que Nucleo.java y js/widgets.js: lo comprueban las mismas pruebas (casos.json).
struct Resumen: Codable {
  var v: Int; var legal: String; var estado: String; var hasta: Marca?
  var cuidado: Bool?; var vaso: Int?; var cama: Int?
  var dias: [String: Dia]?; var compras: [String: Compra]?; var extras: [Extra]?

  struct Marca: Codable { var origen: String; var n: Int }
  struct Dia: Codable { var agua: Agua; var baja: Bool; var comidas: [Comida]; var habitos: [Habito]; var entreno: Entreno; var sueno: Sueno; var compra: String }
  struct Agua: Codable, Equatable { var ml: Int; var meta: Int }
  struct Comida: Codable, Equatable { var h: String; var t: String; var m: Int; var n: String; var on: Bool }
  struct Habito: Codable, Equatable { var id: String; var t: String; var on: Bool }
  struct Entreno: Codable, Equatable { var tipo: String; var t: String; var s: String; var min: Int; var m: Int; var on: Bool }
  struct Sueno: Codable, Equatable { var bed: String; var wake: String; var h: Double?; var q: Int?; var meta: Double }
  struct Compra: Codable { var grupos: [Grupo] }
  struct Grupo: Codable { var t: String; var items: [Producto] }
  struct Producto: Codable, Equatable { var id: String; var t: String; var on: Bool }
  struct Extra: Codable, Equatable { var t: String; var on: Bool }
}

/// Un toque: los mismos campos que en Android.
struct Toque: Codable, Hashable {
  var n: Int?; var k: String; var d: String?; var id: String?; var ml: Int?; var v: Bool?; var bed: String?; var wake: String?; var q: Int?; var mon: String?; var t: String?
  init(_ k: String, id: String? = nil, ml: Int? = nil, v: Bool? = nil, q: Int? = nil, mon: String? = nil, t: String? = nil) { self.k = k; self.id = id; self.ml = ml; self.v = v; self.q = q; self.mon = mon; self.t = t }

  /// El día y la hora se ponen al tocar, no al pintar.
  func ahora(_ hoy: String, _ minuto: Int) -> Toque {
    var x = self; let hm = String(format: "%02d:%02d", minuto/60, minuto%60)
    switch k {
    case "compra", "extra": break
    case "acuesto": x = Toque("sueno"); x.d = Nucleo.diaCama(hoy, minuto); x.bed = hm
    case "levanto": x = Toque("sueno"); x.d = hoy; x.wake = hm
    default: x.d = hoy
    }
    return x
  }
}

enum Nucleo {
  static let noche = 18*60 // desde esta hora, acostarse cuenta para el día siguiente
  enum Estado { case listo, sinPlan, sinPermiso, caducado }

  static func estado(_ r: Resumen?, legal: String, hoy: String) -> Estado {
    guard let r, r.v == 1, r.estado != "vacio" else { return .sinPlan }
    guard r.estado == "listo", r.legal == legal else { return .sinPermiso }
    return r.dias?[hoy] == nil ? .caducado : .listo
  }

  // MARK: toques pendientes encima del resumen
  static func conCola(_ r: Resumen, _ cola: [Toque]) -> Resumen { var r = r; for x in cola { aplica(&r, x) }; return r }
  private static func aplica(_ r: inout Resumen, _ x: Toque) {
    let v = x.v ?? false
    if x.k == "extra" { if let i = r.extras?.firstIndex(where: { $0.t == x.t && $0.on != v }) { r.extras?[i].on = v }; return }
    if x.k == "compra" {
      guard let mon = x.mon, var c = r.compras?[mon] else { return }
      for g in c.grupos.indices { for i in c.grupos[g].items.indices where c.grupos[g].items[i].id == x.id { c.grupos[g].items[i].on = v } }
      r.compras?[mon] = c; return
    }
    guard let k = x.d, var d = r.dias?[k] else { return }
    switch x.k {
    case "agua": d.agua.ml = max(0, min(6000, d.agua.ml + (x.ml ?? 0)))
    case "comida": for i in d.comidas.indices where d.comidas[i].h == x.id { d.comidas[i].on = v }
    case "habito": for i in d.habitos.indices where d.habitos[i].id == x.id { d.habitos[i].on = v }
    case "entreno": d.entreno.on = v
    case "calidad": d.sueno.q = x.q
    case "sueno": if let b = x.bed { d.sueno.bed = b }; if let w = x.wake { d.sueno.wake = w }; d.sueno.h = horas(d.sueno.bed, d.sueno.wake)
    default: return
    }
    r.dias?[k] = d
  }

  // MARK: cuentas del día
  struct Progreso { var comidas = 0, comidasT = 0, habitos = 0, habitosT = 0, cuerpo = 0, cuerpoT = 0
    var hechas: Int { comidas + habitos + cuerpo }; var total: Int { comidasT + habitosT + cuerpoT }; var pct: Int { total == 0 ? 0 : Int((100*Double(hechas)/Double(total)).rounded()) } }
  static func progreso(_ d: Resumen.Dia) -> Progreso {
    var p = Progreso(); p.comidasT = d.comidas.count; p.comidas = d.comidas.filter(\.on).count
    p.habitosT = 1 + d.habitos.count; p.habitos = d.habitos.filter(\.on).count + (d.agua.ml >= d.agua.meta - 125 ? 1 : 0)
    p.cuerpoT = 1; if let h = d.sueno.h, h >= d.sueno.meta { p.cuerpo += 1 }
    if d.entreno.tipo != "descanso" { p.cuerpoT += 1; if d.entreno.on { p.cuerpo += 1 } }
    return p
  }

  // MARK: comidas, sueño y compra
  static func siguiente(_ r: Resumen, _ hoy: String, _ minuto: Int) -> (c: Resumen.Comida, manana: Bool)? {
    if let c = r.dias?[hoy]?.comidas.first(where: { !$0.on && minuto <= $0.m + 60 }) { return (c, false) }
    if let c = r.dias?[suma(hoy, 1)]?.comidas.first { return (c, true) }
    return nil
  }
  enum Sueno { case durmiendo, levantarse, hecho, acostarse }
  static func diaCama(_ hoy: String, _ minuto: Int) -> String { minuto >= noche ? suma(hoy, 1) : hoy }
  static func sueno(_ r: Resumen, _ hoy: String, _ minuto: Int) -> Sueno {
    let s = r.dias?[diaCama(hoy, minuto)]?.sueno, cama = !(s?.bed ?? "").isEmpty, pie = !(s?.wake ?? "").isEmpty
    if cama && !pie { return .durmiendo }
    if minuto >= noche { return .acostarse }
    return pie ? .hecho : .levantarse
  }
  static func horas(_ bed: String, _ wake: String) -> Double? { guard let a = minutos(bed), var b = minutos(wake) else { return nil }; if b <= a { b += 1440 }; return (Double(b - a)/60*100).rounded()/100 }
  static func minutos(_ s: String) -> Int? { let p = s.split(separator: ":").compactMap { Int($0) }; return p.count == 2 ? p[0]*60 + p[1] : nil }

  /// Minuto del próximo cambio de hoy; 1440 es medianoche.
  static func proximoCambio(_ d: Resumen.Dia?, _ minuto: Int) -> Int { ((d?.comidas ?? []).flatMap { [$0.m, $0.m + 61] } + [noche, 1440]).filter { $0 > minuto }.min() ?? 1440 }

  // MARK: fechas (calendario normal, hora del móvil)
  static let calendario: Calendar = { var c = Calendar(identifier: .gregorian); c.locale = Locale(identifier: "en_US_POSIX"); return c }()
  static func iso(_ f: Date) -> String { let c = calendario.dateComponents([.year, .month, .day], from: f); return String(format: "%04d-%02d-%02d", c.year!, c.month!, c.day!) }
  static func minuto(_ f: Date) -> Int { let c = calendario.dateComponents([.hour, .minute], from: f); return c.hour!*60 + c.minute! }
  static func suma(_ d: String, _ n: Int) -> String { let p = d.split(separator: "-").compactMap { Int($0) }; guard p.count == 3, let f = calendario.date(from: DateComponents(year: p[0], month: p[1], day: p[2], hour: 12)), let g = calendario.date(byAdding: .day, value: n, to: f) else { return d }; return iso(g) }

  // MARK: textos
  static func hm(_ m: Int) -> String { let x = ((m % 1440) + 1440) % 1440; return String(format: "%d:%02d", x/60, x%60) }
  static func litros(_ ml: Int) -> String { var s = String(format: "%.2f", Double(ml)/1000); while s.hasSuffix("0") { s.removeLast() }; if s.hasSuffix(".") { s.removeLast() }; return s.replacingOccurrences(of: ".", with: ",") + " L" }
  static func duracion(_ h: Double) -> String { let m = Int((h*60).rounded()); return m % 60 == 0 ? "\(m/60) h" : "\(m/60) h \(m%60) min" }
}
