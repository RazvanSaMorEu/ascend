import Foundation
import SwiftUI

struct WidgetData: Codable {
  struct Day: Codable { var label: String; var trained: Bool; var rest: Bool; var today: Bool }
  struct Lift: Codable { var name: String; var target: String; var change: String? }
  struct Next: Codable { var name: String; var focus: String; var week: Int; var minutes: Int; var lifts: [Lift]; var more: Int }
  var streak: Int
  var alive: Bool
  var trainedToday: Bool
  var restLeft: Int
  var weekDone: Int
  var weekTarget: Int
  var days: [Day]
  var next: Next?
  var rank: String
  var rankColor: String
  var active: String?
  var updatedAt: Double

  static let placeholder = WidgetData(
    streak: 12, alive: true, trainedToday: true, restLeft: 2, weekDone: 3, weekTarget: 4,
    days: ["TH", "FR", "SA", "SU", "MO", "TU", "WE"].enumerated().map { i, l in Day(label: l, trained: [0, 2, 3, 5, 6].contains(i), rest: [1, 4].contains(i), today: i == 6) },
    next: Next(name: "Upper A", focus: "Bench · Row", week: 3, minutes: 60, lifts: [
      Lift(name: "Bench Press", target: "82.5 kg × 6", change: "+2.5 kg"),
      Lift(name: "Barbell Row", target: "70 kg × 8", change: "+1 rep"),
      Lift(name: "Overhead Press", target: "45 kg × 8", change: nil),
    ], more: 2),
    rank: "Gold II", rankColor: "#F5C451", active: nil, updatedAt: Date().timeIntervalSince1970 * 1000)

  static func load() -> WidgetData? {
    // Newest copy from any channel the app could write to.
    SharedGroup.readAll()
      .compactMap { try? JSONDecoder().decode(WidgetData.self, from: $0) }
      .max { $0.updatedAt < $1.updatedAt }
  }
}

enum Palette {
  static let bg = Color(hex: "#0B0B0D")
  static let card = Color(hex: "#1B1B20")
  static let volt = Color(hex: "#C8F53C")
  static let fire = Color(hex: "#FF7A1A")
  static let fireHi = Color(hex: "#FFC24A")
  static let gold = Color(hex: "#F5C451")
  static let text2 = Color(hex: "#A1A19B")
  static let text3 = Color(hex: "#6E6E69")
  static let green = Color(hex: "#4ADE80")
  static let moon = Color(hex: "#6AA8FF")
}

extension Color {
  init(hex: String) {
    var v: UInt64 = 0
    Scanner(string: hex.replacingOccurrences(of: "#", with: "")).scanHexInt64(&v)
    self.init(red: Double((v >> 16) & 255) / 255, green: Double((v >> 8) & 255) / 255, blue: Double(v & 255) / 255)
  }
}
