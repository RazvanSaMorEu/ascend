import SwiftUI

/// Ascend's flame, the same outline as the app's drawn Flame (viewBox 100x115).
struct FlameShape: Shape {
  var layer: Int = 0
  func path(in r: CGRect) -> Path {
    let sx = r.width / 100, sy = r.height / 115
    func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.minX + x * sx, y: r.minY + y * sy) }
    var path = Path()
    switch layer {
    case 0:
      path.move(to: p(50, 3))
      path.addCurve(to: p(80, 50), control1: p(56, 22), control2: p(74, 30))
      path.addCurve(to: p(80, 24), control1: p(84, 38), control2: p(82, 30))
      path.addCurve(to: p(96, 76), control1: p(94, 38), control2: p(100, 58))
      path.addCurve(to: p(50, 112), control1: p(91, 98), control2: p(72, 112))
      path.addCurve(to: p(4, 76), control1: p(28, 112), control2: p(9, 98))
      path.addCurve(to: p(20, 32), control1: p(0, 58), control2: p(8, 42))
      path.addCurve(to: p(30, 54), control1: p(20, 42), control2: p(24, 50))
      path.addCurve(to: p(50, 3), control1: p(28, 34), control2: p(38, 16))
    case 1:
      path.move(to: p(52, 30))
      path.addCurve(to: p(72, 68), control1: p(56, 46), control2: p(70, 52))
      path.addCurve(to: p(71, 50), control1: p(74, 60), control2: p(73, 55))
      path.addCurve(to: p(78, 86), control1: p(80, 60), control2: p(82, 74))
      path.addCurve(to: p(50, 106), control1: p(73, 100), control2: p(62, 106))
      path.addCurve(to: p(22, 84), control1: p(36, 106), control2: p(25, 98))
      path.addCurve(to: p(34, 56), control1: p(20, 72), control2: p(26, 62))
      path.addCurve(to: p(43, 72), control1: p(35, 64), control2: p(38, 69))
      path.addCurve(to: p(52, 30), control1: p(41, 56), control2: p(46, 42))
    default:
      path.move(to: p(50, 62))
      path.addCurve(to: p(63, 86), control1: p(53, 72), control2: p(62, 76))
      path.addCurve(to: p(50, 102), control1: p(64, 96), control2: p(57, 102))
      path.addCurve(to: p(36, 89), control1: p(42, 102), control2: p(36, 97))
      path.addCurve(to: p(44, 74), control1: p(36, 82), control2: p(40, 77))
      path.addCurve(to: p(49, 82), control1: p(45, 79), control2: p(47, 81))
      path.addCurve(to: p(50, 62), control1: p(47, 74), control2: p(47, 68))
    }
    path.closeSubpath()
    return path
  }
}

struct Flame: View {
  var lit: Bool = true
  var body: some View {
    ZStack {
      FlameShape(layer: 0).fill(LinearGradient(colors: lit ? [Color(hex: "#FFB13B"), Color(hex: "#E8380D")] : [Color(hex: "#7A7A82"), Color(hex: "#3E3E46")], startPoint: .top, endPoint: .bottom))
      FlameShape(layer: 1).fill(LinearGradient(colors: lit ? [Color(hex: "#FFD35A"), Color(hex: "#FF7A1A")] : [Color(hex: "#9A9AA2"), Color(hex: "#5C5C64")], startPoint: .top, endPoint: .bottom))
      FlameShape(layer: 2).fill(lit ? Color(hex: "#FFF4C2") : Color(hex: "#C8C8CE"))
    }
    .aspectRatio(100 / 115, contentMode: .fit)
    .widgetAccentable()
  }
}
