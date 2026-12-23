import XCTest
@testable import Vektra

/// Los mismos casos que Android y que la app: si algo cuenta distinto, aquí se ve.
final class NucleoTests: XCTestCase {
  struct Caso: Decodable { let hoy: String; let antes: Resumen; let cola: [Toque]; let despues: Resumen; let pct: [String: [Int]] }
  func testCuentaIgualQueLaApp() throws {
    let u = try XCTUnwrap(Bundle(for: Self.self).url(forResource: "casos", withExtension: "json")), l = try JSONDecoder().decode([Caso].self, from: Data(contentsOf: u)); XCTAssertGreaterThanOrEqual(l.count, 20)
    for (i, c) in l.enumerated() { let r = Nucleo.conCola(c.antes, c.cola); XCTAssertEqual(r.extras, c.despues.extras)
      for (k, d) in c.despues.dias ?? [:] { let m = try XCTUnwrap(r.dias?[k]); XCTAssertEqual(m.agua, d.agua, "\(i)"); XCTAssertEqual(m.comidas, d.comidas, "\(i)"); XCTAssertEqual(m.habitos, d.habitos, "\(i)"); XCTAssertEqual(m.entreno, d.entreno, "\(i)"); XCTAssertEqual(m.sueno, d.sueno, "\(i)") }
      for (k, x) in c.despues.compras ?? [:] { XCTAssertEqual(r.compras?[k]?.grupos.flatMap(\.items), x.grupos.flatMap(\.items)) }
      for (k, x) in c.pct { let p = Nucleo.progreso(try XCTUnwrap(r.dias?[k])); XCTAssertEqual([p.hechas, p.total], x, "\(i) \(k)") } }
  }
  func testSuenoSegunLaHora() { XCTAssertEqual(Toque("acuesto").ahora("2026-12-31", 1420).d, "2027-01-01"); XCTAssertEqual(Toque("acuesto").ahora("2026-12-31", 30).d, "2026-12-31"); XCTAssertEqual(Toque("levanto").ahora("2026-12-31", 430).wake, "07:10"); XCTAssertEqual(Nucleo.horas("23:40", "07:10"), 7.5) }
  func testTextos() { XCTAssertEqual(Nucleo.litros(1250), "1,25 L"); XCTAssertEqual(Nucleo.litros(2000), "2 L"); XCTAssertEqual(Nucleo.litros(0), "0 L"); XCTAssertEqual(Nucleo.hm(1445), "0:05"); XCTAssertEqual(Nucleo.duracion(7.75), "7 h 45 min") }
}
