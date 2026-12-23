import AppIntents
import WidgetKit

/// Lo que pasa al tocar un botón de un widget: se apunta y se repintan todos, sin abrir la app.
struct Apunta: AppIntent {
  static var title: LocalizedStringResource = "Apuntar en Vektra"
  static var isDiscoverable = false
  static var openAppWhenRun = false
  @Parameter(title: "Toque") var que: String
  init() { que = "" }
  init(_ t: Toque) { que = (try? JSONEncoder().encode(t)).flatMap { String(data: $0, encoding: .utf8) } ?? "" }
  func perform() async throws -> some IntentResult {
    if let t = try? JSONDecoder().decode(Toque.self, from: Data(que.utf8)) { Almacen.apunta(t) }
    WidgetCenter.shared.reloadAllTimelines(); return .result()
  }
}
