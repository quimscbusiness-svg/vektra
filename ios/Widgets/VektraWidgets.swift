import AppIntents
import SwiftUI
import WidgetKit

// MARK: datos
struct Momento: TimelineEntry { let date: Date; let r: Resumen?
  var hoy: String { Nucleo.iso(date) }; var minuto: Int { Nucleo.minuto(date) }
  var estado: Nucleo.Estado { Nucleo.estado(r, legal: Version.legal, hoy: hoy) }
  var dia: Resumen.Dia? { estado == .listo ? r?.dias?[hoy] : nil } }

struct Proveedor: TimelineProvider {
  func placeholder(in c: Context) -> Momento { Momento(date: .now, r: Muestra.resumen(.now)) }
  func getSnapshot(in c: Context, completion f: @escaping (Momento) -> Void) { let r = Almacen.vista(); f(Momento(date: .now, r: c.isPreview && r?.estado != "listo" ? Muestra.resumen(.now) : r)) }
  /// Una imagen por cada cambio del día (cada comida, la noche) y otra al pasar de día.
  func getTimeline(in c: Context, completion f: @escaping (Timeline<Momento>) -> Void) {
    let r = Almacen.vista(), ya = Date(), alba = Nucleo.calendario.startOfDay(for: ya); var l = [Momento(date: ya, r: r)], m = Nucleo.minuto(ya)
    let manana = Nucleo.calendario.date(byAdding: .day, value: 1, to: alba) ?? ya.addingTimeInterval(86400)
    while true { m = Nucleo.proximoCambio(r?.dias?[Nucleo.iso(ya)], m); guard m < 1440, l.count < 20, let d = Nucleo.calendario.date(bySettingHour: m/60, minute: m%60, second: 1, of: ya) else { break }; l.append(Momento(date: d, r: r)) }
    l.append(Momento(date: manana, r: r)); f(Timeline(entries: l, policy: .after(manana.addingTimeInterval(60))))
  }
}
/// Datos inventados para la galería de widgets.
enum Muestra {
  static func resumen(_ f: Date) -> Resumen {
    let hoy = Nucleo.iso(f), d = Resumen.Dia(agua: .init(ml: 1250, meta: 2500), baja: false, comidas: [.init(h: "desayuno", t: "Desayuno", m: 480, n: "Avena con leche y plátano", on: true), .init(h: "comida", t: "Comida", m: 1439, n: "Pollo con arroz y verduras", on: false), .init(h: "cena", t: "Cena", m: 1439, n: "Tortilla con ensalada", on: false)], habitos: [.init(id: "a", t: "Luz natural", on: true), .init(id: "b", t: "Movilidad (5 min)", on: true), .init(id: "c", t: "Caminar 30 minutos", on: false)], entreno: .init(tipo: "fuerza", t: "Fuerza A", s: "Tren superior", min: 45, m: 1140, on: false), sueno: .init(bed: "23:30", wake: "07:15", h: 7.75, q: 4, meta: 7), compra: "x")
    return Resumen(v: 1, legal: Version.legal, estado: "listo", hasta: nil, cuidado: false, vaso: 250, cama: 1380, dias: [hoy: d, Nucleo.suma(hoy, 1): d], compras: ["x": .init(grupos: [.init(t: "Proteínas", items: [.init(id: "1", t: "Huevos: 1 docena", on: true), .init(id: "2", t: "Pollo: 600 g", on: false)]), .init(t: "Verdura", items: [.init(id: "3", t: "Tomates: 1 kg", on: false), .init(id: "4", t: "Calabacín: 2", on: false)])])], extras: [])
  }
}

// MARK: aspecto
extension Color {
  init(_ claro: UInt32, _ oscuro: UInt32) { self.init(UIColor { t in let h = t.userInterfaceStyle == .dark ? oscuro : claro; return UIColor(red: CGFloat(h >> 16 & 255)/255, green: CGFloat(h >> 8 & 255)/255, blue: CGFloat(h & 255)/255, alpha: 1) }) }
  static let fondo = Color(0xFFFFFF, 0x0D2226), fondo2 = Color(0xEFF4F3, 0x143035), texto = Color(0x0A2225, 0xEAF3F2), suave = Color(0x566C6E, 0x8FA9AA), acento = Color(0x0B6168, 0x6AD3D8), sobre = Color(0xFFFFFF, 0x04191B), mandarina = Color(0xB5400A, 0xFF8A4D), verde = Color(0x2F7D38, 0x86D27A), azul = Color(0x2D6CDF, 0x74ABFF), ambar = Color(0xE39A12, 0xFFC04A), pista = Color(0xDCE5E4, 0x1E3C41), linea = Color(0xC9D6D5, 0x355459)
  static let petroleo = Color(0x0C3C41, 0x0C3C41), pTexto = Color(0xF1F7F6, 0xF1F7F6), pSuave = Color(0xA5C0C1, 0xA5C0C1), pBoton = Color(0x8FE3E6, 0x8FE3E6), pSobre = Color(0x04191B, 0x04191B), pPista = Color(0x2C5358, 0x2C5358)
}
struct Boton: ButtonStyle { var dos = false
  func makeBody(configuration c: Configuration) -> some View { c.label.font(.subheadline.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.8).padding(.horizontal, 12).frame(minHeight: 36).frame(maxWidth: .infinity).foregroundStyle(dos ? Color.texto : Color.sobre).background(dos ? Color.fondo2 : Color.acento, in: Capsule()).opacity(c.isPressed ? 0.7 : 1) } }
struct Casilla: View { let on: Bool; let color: Color
  var body: some View { Image(systemName: on ? "checkmark.square.fill" : "square").font(.title3).foregroundStyle(on ? color : Color.linea).accessibilityHidden(true) } }
struct Fila: View { let t: String; var s = ""; let on: Bool; let color: Color; let toque: Toque
  var body: some View { Button(intent: Apunta(toque)) { HStack(spacing: 10) { Casilla(on: on, color: color); VStack(alignment: .leading, spacing: 1) { Text(t).font(.subheadline.weight(.medium)).foregroundStyle(Color.texto).lineLimit(1); if !s.isEmpty { Text(s).font(.caption).foregroundStyle(Color.suave).lineLimit(1) } }; Spacer(minLength: 0) }.contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityLabel("\(t). \(on ? "Hecho. Toca para desmarcar" : "Sin hacer. Toca para marcar")") } }
/// Las tres flechas de la app: se llenan de abajo arriba.
struct Flechas: View { let p: Nucleo.Progreso
  private func color(_ i: Int) -> Color { i == 0 ? Color(0xFFC04A, 0xFFC04A) : i == 1 ? Color(0x8FDB82, 0x8FDB82) : Color(0x84B5FF, 0x84B5FF) }
  private func parte(_ i: Int) -> CGFloat { let h = i == 0 ? p.comidas : i == 1 ? p.habitos : p.cuerpo, t = i == 0 ? p.comidasT : i == 1 ? p.habitosT : p.cuerpoT; return t == 0 ? 0 : CGFloat(h)/CGFloat(t) }
  private struct F: Shape { let i: Int; func path(in r: CGRect) -> Path { let z = min(r.width/221, r.height/170), x = CGFloat(i*56); var p = Path(); let xs: [CGFloat] = [0, 74.5, 53.5, 64, 109, 109, 94, 36], ys: [CGFloat] = [170, 21, 21, 0, 0, 54, 54, 170]
    for k in xs.indices { let q = CGPoint(x: (x + xs[k])*z, y: ys[k]*z); if k == 0 { p.move(to: q) } else { p.addLine(to: q) } }; p.closeSubpath(); return p } }
  var body: some View { GeometryReader { g in ZStack(alignment: .bottom) { ForEach(0..<3, id: \.self) { i in F(i: i).fill(Color.pPista); F(i: i).fill(color(i)).mask(alignment: .bottom) { Rectangle().frame(height: g.size.height*parte(i)) } } } }.aspectRatio(221/170, contentMode: .fit).accessibilityHidden(true) } }

/// Marco común: si no hay plan, permiso o días preparados, solo invita a abrir la app.
struct Marco<V: View>: View { let m: Momento; let sitio: String; @ViewBuilder let v: (Resumen, Resumen.Dia) -> V
  var body: some View { Group { if let r = m.r, let d = m.dia { v(r, d) } else { VStack(spacing: 8) { Image(systemName: "arrow.up.right").font(.title.weight(.black)).foregroundStyle(Color.mandarina); Text(m.estado == .sinPermiso ? "Abre Vektra y revisa las condiciones para seguir" : m.estado == .caducado ? "Abre Vektra un momento para preparar los próximos días" : "Abre Vektra y crea tu plan").font(.footnote.weight(.medium)).multilineTextAlignment(.center).foregroundStyle(Color.texto) }.frame(maxWidth: .infinity, maxHeight: .infinity) } }
    .widgetURL(URL(string: "vektra://abrir/\(sitio)")).containerBackground(Color.fondo, for: .widget) } }
struct Cabeza: View { let icono: String; let t: String; var color = Color.suave; var der = ""
  var body: some View { HStack(spacing: 6) { Image(systemName: icono).foregroundStyle(color); Text(t).foregroundStyle(Color.suave); Spacer(minLength: 0); Text(der).foregroundStyle(Color.suave) }.font(.caption.weight(.medium)).lineLimit(1) } }

// MARK: vistas
struct VDia: View { let m: Momento; @Environment(\.widgetFamily) var f
  var body: some View { Marco(m: m, sitio: "hoy") { r, d in let p = Nucleo.progreso(d); VStack(alignment: .leading, spacing: 8) {
    HStack(spacing: 12) { Flechas(p: p).frame(height: 46); VStack(alignment: .leading, spacing: 0) { Text(d.baja ? "Día de baja" : "\(p.pct) %").font(.title2.bold()).foregroundStyle(Color.pTexto); Text(d.baja ? "Hoy no cuenta" : "\(p.hechas) de \(p.total) hechas").font(.caption).foregroundStyle(Color.pSuave) }.lineLimit(1).minimumScaleFactor(0.7); Spacer(minLength: 0)
      Button(intent: Apunta(Toque("agua", ml: r.vaso ?? 250))) { VStack(spacing: 0) { Text("+ Vaso").font(.subheadline.weight(.semibold)); Text(Nucleo.litros(d.agua.ml)).font(.caption2) }.foregroundStyle(Color.pSobre).padding(.horizontal, 12).frame(minHeight: 44).background(Color.pBoton, in: Capsule()) }.buttonStyle(.plain).accessibilityLabel("Sumar un vaso de agua. Llevas \(Nucleo.litros(d.agua.ml))") }
      .padding(10).background(Color.petroleo, in: RoundedRectangle(cornerRadius: 14))
    ForEach(Array(filas(d).prefix(f == .systemLarge ? 6 : 1).enumerated()), id: \.offset) { $0.element }; Spacer(minLength: 0) } } }
  /// Primero lo que queda por hacer; no hay sitio para todo y en iPhone los widgets no se deslizan.
  private func filas(_ d: Resumen.Dia) -> [Fila] {
    var l = d.comidas.map { Fila(t: "\($0.t) · \(Nucleo.hm($0.m))", s: $0.n, on: $0.on, color: .ambar, toque: Toque("comida", id: $0.h, v: !$0.on)) }
    if d.entreno.tipo != "descanso" { l.append(Fila(t: d.entreno.t + (d.entreno.min > 0 ? " · \(d.entreno.min) min" : ""), s: d.entreno.s, on: d.entreno.on, color: .azul, toque: Toque("entreno", v: !d.entreno.on))) }
    l += d.habitos.map { Fila(t: $0.t, on: $0.on, color: .verde, toque: Toque("habito", id: $0.id, v: !$0.on)) }; return l.filter { !$0.on } + l.filter(\.on)
  } }
struct VAgua: View { let m: Momento
  var body: some View { Marco(m: m, sitio: "hoy") { r, d in let v = r.vaso ?? 250; VStack(alignment: .leading, spacing: 4) { Cabeza(icono: "drop.fill", t: "Agua", color: .verde); Spacer(minLength: 0); Text(Nucleo.litros(d.agua.ml)).font(.title.bold()).foregroundStyle(Color.texto).minimumScaleFactor(0.7).lineLimit(1); Text(d.agua.ml >= d.agua.meta - 125 ? "¡Hecho por hoy!" : "de \(Nucleo.litros(d.agua.meta))").font(.caption).foregroundStyle(Color.suave); ProgressView(value: Double(min(d.agua.ml, d.agua.meta)), total: Double(max(1, d.agua.meta))).tint(Color.verde)
    HStack(spacing: 6) { Button(intent: Apunta(Toque("agua", ml: -v))) { Image(systemName: "minus") }.buttonStyle(Boton(dos: true)).frame(width: 42).disabled(d.agua.ml == 0).accessibilityLabel("Quitar un vaso"); Button("+ Vaso", intent: Apunta(Toque("agua", ml: v))).buttonStyle(Boton()) } } } } }
struct VComidas: View { let m: Momento; @Environment(\.widgetFamily) var f
  var body: some View { Marco(m: m, sitio: "hoy") { r, d in let s = Nucleo.siguiente(r, m.hoy, m.minuto); VStack(alignment: .leading, spacing: 6) {
    if let s { Text("\(s.c.t) · \(s.manana ? "mañana, \(Nucleo.hm(s.c.m))" : s.c.m <= m.minuto ? "ahora" : Nucleo.hm(s.c.m))").font(.caption.weight(.semibold)).foregroundStyle(Color.mandarina); Text(s.c.n.isEmpty ? (r.cuidado == true ? "Come con calma" : "Toca: \(s.c.t.lowercased())") : s.c.n).font(.headline).foregroundStyle(Color.texto).lineLimit(f == .systemSmall ? 3 : 2) } else { Text("Todo listo por hoy").font(.headline).foregroundStyle(Color.texto) }
    Spacer(minLength: 0)
    if f == .systemSmall { if let s, !s.manana { Button("Hecho", intent: Apunta(Toque("comida", id: s.c.h, v: true))).buttonStyle(Boton()) } }
    else { HStack { ForEach(d.comidas, id: \.h) { c in Button(intent: Apunta(Toque("comida", id: c.h, v: !c.on))) { VStack(spacing: 3) { Casilla(on: c.on, color: .ambar); Text(c.t).font(.caption2).foregroundStyle(Color.suave).lineLimit(1).minimumScaleFactor(0.7) }.frame(maxWidth: .infinity, minHeight: 44).contentShape(Rectangle()) }.buttonStyle(.plain).accessibilityLabel("\(c.t). \(c.on ? "Hecho" : "Sin hacer")") } } } }.frame(maxWidth: .infinity, alignment: .leading) } } }
struct VHabitos: View { let m: Momento; @Environment(\.widgetFamily) var f
  var body: some View { Marco(m: m, sitio: "hoy") { _, d in VStack(alignment: .leading, spacing: 7) { Cabeza(icono: "checkmark.square", t: "Hábitos", color: .verde, der: "\(d.habitos.filter(\.on).count)/\(d.habitos.count)"); ForEach(d.habitos.prefix(f == .systemLarge ? 8 : 3), id: \.id) { h in Fila(t: h.t, on: h.on, color: .verde, toque: Toque("habito", id: h.id, v: !h.on)) }; if d.habitos.isEmpty { Text("Elige tus hábitos en la app").font(.footnote).foregroundStyle(Color.suave) }; Spacer(minLength: 0) } } } }
struct VEntreno: View { let m: Momento
  private func icono(_ t: String) -> String { ["cardio": "waveform.path.ecg", "movilidad": "figure.flexibility", "paseo": "figure.walk", "descanso": "moon.fill"][t] ?? "dumbbell.fill" }
  var body: some View { Marco(m: m, sitio: m.dia?.entreno.on == false && m.dia?.entreno.tipo != "descanso" ? "entreno" : "hoy") { _, d in let e = d.entreno, libre = e.tipo == "descanso"; VStack(alignment: .leading, spacing: 4) { Cabeza(icono: icono(e.tipo), t: libre ? "Hoy" : e.on ? "Entreno hecho" : e.min > 0 ? "\(e.min) min · \(Nucleo.hm(e.m))" : Nucleo.hm(e.m), color: .azul); Spacer(minLength: 0); Text(e.t).font(.title3.bold()).foregroundStyle(Color.texto).lineLimit(1).minimumScaleFactor(0.7); Text(libre ? "Hoy toca recuperar" : e.s).font(.caption).foregroundStyle(Color.suave).lineLimit(1); if !libre { Button(e.on ? "Desmarcar" : "Hecho", intent: Apunta(Toque("entreno", v: !e.on))).buttonStyle(Boton(dos: e.on)) } }.frame(maxWidth: .infinity, alignment: .leading) } } }
struct VSueno: View { let m: Momento
  private let caras = ["fatal", "mal", "normal", "bien", "genial"]
  var body: some View { Marco(m: m, sitio: "hoy") { r, d in let e = Nucleo.sueno(r, m.hoy, m.minuto), s = e == .hecho ? d.sueno : r.dias?[Nucleo.diaCama(m.hoy, m.minuto)]?.sueno ?? d.sueno; VStack(alignment: .leading, spacing: 4) { Cabeza(icono: "moon.fill", t: "Sueño", color: .azul); Spacer(minLength: 0)
    switch e {
    case .durmiendo: textos("En la cama desde las \(s.bed)", "Al despertar, un toque y listo"); Button("Me levanto", intent: Apunta(Toque("levanto"))).buttonStyle(Boton())
    case .acostarse: textos("Buenas noches", "Tu hora: \(Nucleo.hm(r.cama ?? 1380))"); Button("Me acuesto", intent: Apunta(Toque("acuesto"))).buttonStyle(Boton())
    case .levantarse: textos("Buenos días", "Apunta a qué hora te levantas"); Button("Me levanto", intent: Apunta(Toque("levanto"))).buttonStyle(Boton())
    case .hecho: if let h = s.h { textos(Nucleo.duracion(h), "\(s.bed) – \(s.wake)") } else { textos("En pie a las \(s.wake)", "Falta a qué hora te acostaste") }
      HStack(spacing: 2) { ForEach(1..<6) { q in Button(intent: Apunta(Toque("calidad", q: q))) { Text("\(q)").font(.footnote.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 34).foregroundStyle(s.q == q ? Color.sobre : Color.texto).background(s.q == q ? Color.azul : Color.fondo2, in: RoundedRectangle(cornerRadius: 9)) }.buttonStyle(.plain).accessibilityLabel("He dormido \(caras[q-1])") } }
    } }.frame(maxWidth: .infinity, alignment: .leading) } }
  private func textos(_ a: String, _ b: String) -> some View { VStack(alignment: .leading, spacing: 1) { Text(a).font(.headline).foregroundStyle(Color.texto).lineLimit(2).minimumScaleFactor(0.8); Text(b).font(.caption).foregroundStyle(Color.suave).lineLimit(2) } } }
struct VCompra: View { let m: Momento; @Environment(\.widgetFamily) var f
  var body: some View { Marco(m: m, sitio: "compra") { r, d in
    let a = (r.compras?[d.compra]?.grupos ?? []).flatMap(\.items), x = r.extras ?? [], total = a.count + x.count, hechos = a.filter(\.on).count + x.filter(\.on).count
    let filas = a.filter { !$0.on }.map { Fila(t: $0.t, on: false, color: .verde, toque: Toque("compra", id: $0.id, v: true, mon: d.compra)) } + x.filter { !$0.on }.map { Fila(t: $0.t, on: false, color: .verde, toque: Toque("extra", v: true, t: $0.t)) }
    VStack(alignment: .leading, spacing: 7) { Cabeza(icono: "basket.fill", t: "Compra", color: .verde, der: total == 0 ? "" : "\(hechos) de \(total)"); if filas.isEmpty { Text("No queda nada por comprar").font(.footnote).foregroundStyle(Color.suave) }; ForEach(Array(filas.prefix(f == .systemLarge ? 8 : 3).enumerated()), id: \.offset) { $0.element }; Spacer(minLength: 0) } } } }

// MARK: los siete
private func hace<V: View>(_ id: String, _ t: String, _ s: String, _ f: [WidgetFamily], @ViewBuilder _ v: @escaping (Momento) -> V) -> some WidgetConfiguration { StaticConfiguration(kind: "app.vektra.plan.\(id)", provider: Proveedor()) { v($0) }.configurationDisplayName(t).description(s).supportedFamilies(f) }
struct WDia: Widget { var body: some WidgetConfiguration { hace("dia", "Mi día", "Todo lo de hoy: tócalo y queda apuntado", [.systemMedium, .systemLarge]) { VDia(m: $0) } } }
struct WAgua: Widget { var body: some WidgetConfiguration { hace("agua", "Agua", "Un toque, un vaso", [.systemSmall]) { VAgua(m: $0) } } }
struct WComidas: Widget { var body: some WidgetConfiguration { hace("comidas", "Comidas", "Qué toca ahora y qué llevas comido", [.systemSmall, .systemMedium]) { VComidas(m: $0) } } }
struct WHabitos: Widget { var body: some WidgetConfiguration { hace("habitos", "Hábitos", "Tus casillas del día", [.systemSmall, .systemMedium, .systemLarge]) { VHabitos(m: $0) } } }
struct WEntreno: Widget { var body: some WidgetConfiguration { hace("entreno", "Entreno", "La sesión de hoy: empezar o darla por hecha", [.systemSmall]) { VEntreno(m: $0) } } }
struct WSueno: Widget { var body: some WidgetConfiguration { hace("sueno", "Sueño", "Me acuesto, me levanto y cómo has dormido", [.systemSmall, .systemMedium]) { VSueno(m: $0) } } }
struct WCompra: Widget { var body: some WidgetConfiguration { hace("compra", "Compra", "La lista, para tacharla en la tienda", [.systemMedium, .systemLarge]) { VCompra(m: $0) } } }
@main struct VektraWidgets: WidgetBundle { var body: some Widget { WDia(); WAgua(); WComidas(); WHabitos(); WEntreno(); WSueno(); WCompra() } }
