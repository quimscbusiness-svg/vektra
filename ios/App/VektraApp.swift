import SwiftUI

@main struct VektraApp: App {
  @StateObject private var nave = Navegador()
  @Environment(\.scenePhase) private var fase
  var body: some Scene {
    WindowGroup {
      Pagina(nave: nave).ignoresSafeArea().onOpenURL { nave.abre($0) }
    }.onChange(of: fase) { _, f in if f == .active { nave.toques() } }
  }
}
