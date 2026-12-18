import SwiftUI
import WidgetKit

struct Entry: TimelineEntry {
  let date: Date
  let data: WidgetData
  let empty: Bool
}

struct Provider: TimelineProvider {
  func placeholder(in context: Context) -> Entry { Entry(date: .now, data: .placeholder, empty: true) }
  func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) {
    let d = WidgetData.load()
    completion(Entry(date: .now, data: d ?? .placeholder, empty: d == nil))
  }
  func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) {
    let d = WidgetData.load()
    if let d { SharedGroup.write(String(d.updatedAt), receipt: true) }
    let entry = Entry(date: .now, data: d ?? .placeholder, empty: d == nil)
    // Day state changes at midnight; the app reloads us after every workout.
    let midnight = Calendar.current.startOfDay(for: Date().addingTimeInterval(86_400)).addingTimeInterval(60)
    completion(Timeline(entries: [entry], policy: .after(midnight)))
  }
}

// MARK: - Pieces

struct StreakNumber: View {
  let d: WidgetData
  var size: CGFloat = 44
  var body: some View {
    VStack(alignment: .leading, spacing: 0) {
      Text("\(d.streak)")
        .font(.system(size: size, weight: .heavy, design: .rounded))
        .monospacedDigit()
        .foregroundStyle(d.alive ? Palette.fireHi : Palette.text3)
        .contentTransition(.numericText())
        .widgetAccentable()
      Text("DAY STREAK")
        .font(.system(size: 10, weight: .bold))
        .tracking(1)
        .foregroundStyle(Palette.text2)
    }
  }
}

func statusLine(_ d: WidgetData) -> (String, Color) {
  if !d.alive || d.streak == 0 { return ("Train to start a streak", Palette.text2) }
  if d.trainedToday { return ("Trained today", Palette.green) }
  if d.restLeft > 0 { return ("Rest day · \(d.restLeft) left", Palette.moon) }
  return ("Train today to keep it", Palette.fire)
}

struct WeekRow: View {
  let d: WidgetData
  var dot: CGFloat = 18
  var body: some View {
    HStack(spacing: 0) {
      ForEach(Array(d.days.enumerated()), id: \.offset) { i, day in
        VStack(spacing: 3) {
          ZStack {
            Circle().fill(day.trained ? Palette.fire : Palette.card)
            Circle().strokeBorder(day.today ? Color.white.opacity(0.8) : .clear, lineWidth: 1.5)
            if day.trained {
              Image(systemName: "checkmark").font(.system(size: dot * 0.45, weight: .black)).foregroundStyle(Color(hex: "#1A0A00"))
            } else if day.rest {
              Image(systemName: "moon.fill").font(.system(size: dot * 0.45)).foregroundStyle(Palette.moon)
            }
          }
          .frame(width: dot, height: dot)
          .widgetAccentable(day.trained)
          Text(day.label).font(.system(size: 8, weight: .bold)).foregroundStyle(day.today ? .white : Palette.text3)
        }
        .frame(maxWidth: .infinity)
      }
    }
  }
}

struct LiftRow: View {
  let i: Int
  let lift: WidgetData.Lift
  var body: some View {
    HStack(spacing: 8) {
      Text("\(i + 1)")
        .font(.system(size: 11, weight: .bold))
        .foregroundStyle(i == 0 ? Color.black : Palette.text2)
        .frame(width: 20, height: 20)
        .background(Circle().fill(i == 0 ? Palette.volt : Palette.card))
      VStack(alignment: .leading, spacing: 1) {
        Text(lift.name).font(.system(size: 13, weight: .semibold)).lineLimit(1)
        Text(lift.target).font(.system(size: 11, weight: .bold)).foregroundStyle(Palette.gold).monospacedDigit().lineLimit(1)
      }
      Spacer(minLength: 4)
      if let ch = lift.change {
        Text(ch)
          .font(.system(size: 10, weight: .bold))
          .foregroundStyle(Palette.green)
          .padding(.horizontal, 6).padding(.vertical, 2)
          .background(Capsule().fill(Palette.green.opacity(0.15)))
      }
    }
  }
}

// MARK: - Families

struct SmallView: View {
  let d: WidgetData
  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      HStack(alignment: .top) {
        Flame(lit: d.alive && d.streak > 0).frame(height: 40)
        Spacer()
        Text("\(d.weekDone)/\(d.weekTarget)")
          .font(.system(size: 12, weight: .bold)).monospacedDigit()
          .foregroundStyle(d.weekDone >= d.weekTarget ? Palette.green : Palette.text2)
      }
      StreakNumber(d: d, size: 38)
      Spacer(minLength: 0)
      let s = statusLine(d)
      Text(s.0).font(.system(size: 11, weight: .bold)).foregroundStyle(s.1).lineLimit(1).minimumScaleFactor(0.8)
    }
  }
}

struct MediumView: View {
  let d: WidgetData
  var body: some View {
    HStack(spacing: 14) {
      VStack(alignment: .leading, spacing: 6) {
        HStack(spacing: 8) {
          Flame(lit: d.alive && d.streak > 0).frame(height: 36)
          StreakNumber(d: d, size: 32)
        }
        Spacer(minLength: 0)
        WeekRow(d: d, dot: 14)
      }
      .frame(maxWidth: .infinity)
      Rectangle().fill(Color.white.opacity(0.08)).frame(width: 1)
      NextBlock(d: d, rows: 2)
        .frame(maxWidth: .infinity)
    }
  }
}

struct NextBlock: View {
  let d: WidgetData
  let rows: Int
  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      if let active = d.active {
        Text("IN PROGRESS").font(.system(size: 10, weight: .bold)).tracking(1).foregroundStyle(Palette.volt)
        Text(active).font(.system(size: 17, weight: .bold)).lineLimit(2)
        Spacer(minLength: 0)
        Link(destination: URL(string: "ascend://workout")!) {
          Text("Resume").font(.system(size: 13, weight: .bold)).foregroundStyle(.black)
            .frame(maxWidth: .infinity).frame(height: 30)
            .background(Capsule().fill(Palette.volt))
        }
      } else if let n = d.next {
        Text("TODAY · WEEK \(n.week)").font(.system(size: 10, weight: .bold)).tracking(1).foregroundStyle(Palette.volt)
        Text(n.name).font(.system(size: 17, weight: .bold)).lineLimit(1)
        ForEach(Array(n.lifts.prefix(rows).enumerated()), id: \.offset) { i, l in LiftRow(i: i, lift: l) }
        Spacer(minLength: 0)
      } else {
        Text("NO PROGRAM").font(.system(size: 10, weight: .bold)).tracking(1).foregroundStyle(Palette.text3)
        Text("Build one in Ascend").font(.system(size: 15, weight: .semibold))
        Spacer(minLength: 0)
      }
    }
  }
}

struct LargeView: View {
  let d: WidgetData
  var body: some View {
    VStack(alignment: .leading, spacing: 12) {
      HStack(alignment: .center, spacing: 10) {
        Flame(lit: d.alive && d.streak > 0).frame(height: 50)
        StreakNumber(d: d, size: 42)
        Spacer()
        VStack(alignment: .trailing, spacing: 2) {
          Text(d.rank).font(.system(size: 13, weight: .bold)).foregroundStyle(Color(hex: d.rankColor))
          Text("\(d.weekDone)/\(d.weekTarget) this week").font(.system(size: 11, weight: .semibold)).foregroundStyle(Palette.text2)
        }
      }
      WeekRow(d: d, dot: 22)
      Rectangle().fill(Color.white.opacity(0.08)).frame(height: 1)
      if let n = d.next, d.active == nil {
        HStack {
          VStack(alignment: .leading, spacing: 2) {
            Text("TODAY · WEEK \(n.week)").font(.system(size: 10, weight: .bold)).tracking(1).foregroundStyle(Palette.volt)
            Text(n.name).font(.system(size: 20, weight: .bold)).lineLimit(1)
          }
          Spacer()
          Text("~\(n.minutes) min").font(.system(size: 11, weight: .semibold)).foregroundStyle(Palette.text2)
        }
        ForEach(Array(n.lifts.prefix(4).enumerated()), id: \.offset) { i, l in LiftRow(i: i, lift: l) }
        if n.more > 0 { Text("+\(n.more) more").font(.system(size: 11)).foregroundStyle(Palette.text3).padding(.leading, 28) }
        Spacer(minLength: 0)
      } else {
        NextBlock(d: d, rows: 4)
      }
    }
  }
}

// Lock Screen
struct CircularView: View {
  let d: WidgetData
  var body: some View {
    Gauge(value: Double(min(d.weekDone, d.weekTarget)), in: 0...Double(max(1, d.weekTarget))) {
      Image(systemName: "flame.fill")
    } currentValueLabel: {
      VStack(spacing: -2) {
        Image(systemName: "flame.fill").font(.system(size: 10))
        Text("\(d.streak)").font(.system(size: 16, weight: .bold, design: .rounded))
      }
    }
    .gaugeStyle(.accessoryCircularCapacity)
  }
}

struct RectangularView: View {
  let d: WidgetData
  var body: some View {
    VStack(alignment: .leading, spacing: 1) {
      HStack(spacing: 4) {
        Image(systemName: "flame.fill")
        Text("\(d.streak)-day streak").font(.system(size: 15, weight: .bold))
      }
      .widgetAccentable()
      Text(d.active.map { "Now: \($0)" } ?? d.next.map { "Next: \($0.name)" } ?? "No program yet").font(.system(size: 13)).lineLimit(1)
      Text("\(d.weekDone)/\(d.weekTarget) this week · \(d.rank)").font(.system(size: 12)).foregroundStyle(.secondary).lineLimit(1)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

/// Shown when the widget cannot read anything the app wrote. Never fake numbers.
struct SyncView: View {
  @Environment(\.widgetFamily) var family
  var body: some View {
    let reach = SharedGroup.granted.isEmpty ? "No shared App Group" : "Waiting for the app"
    switch family {
    case .accessoryInline: Text("Open Ascend to sync")
    case .accessoryCircular:
      ZStack { AccessoryWidgetBackground(); Image(systemName: "arrow.triangle.2.circlepath").font(.title3) }
    case .accessoryRectangular:
      VStack(alignment: .leading) { Text("Ascend").font(.headline); Text("Open the app to sync").font(.caption) }
    default:
      VStack(alignment: .leading, spacing: 6) {
        Image(systemName: "arrow.triangle.2.circlepath").font(.system(size: 22, weight: .bold)).foregroundStyle(Palette.volt)
        Spacer(minLength: 0)
        Text("Open Ascend once").font(.system(size: 15, weight: .bold))
        Text("Your streak shows here after it syncs.").font(.system(size: 12)).foregroundStyle(Palette.text2)
        Text(reach).font(.system(size: 10, weight: .semibold)).foregroundStyle(Palette.text3)
      }
      .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .leading)
    }
  }
}

struct AscendWidgetView: View {
  @Environment(\.widgetFamily) var family
  let entry: Entry
  var body: some View {
    let d = entry.data
    Group {
      if entry.empty { SyncView() } else {
      switch family {
      case .systemSmall: SmallView(d: d)
      case .systemMedium: MediumView(d: d)
      case .systemLarge: LargeView(d: d)
      case .accessoryCircular: CircularView(d: d)
      case .accessoryRectangular: RectangularView(d: d)
      case .accessoryInline:
        Label("\(d.streak)-day streak · \(d.weekDone)/\(d.weekTarget)", systemImage: "flame.fill")
      default: SmallView(d: d)
      }
      }
    }
    .foregroundStyle(.white)
    .containerBackground(for: .widget) {
      ZStack {
        Palette.bg
        if !entry.empty && d.alive && d.streak > 0 {
          RadialGradient(colors: [Palette.fire.opacity(0.28), .clear], center: .topLeading, startRadius: 0, endRadius: 220)
        }
      }
    }
    .widgetURL(URL(string: d.active != nil ? "ascend://workout" : "ascend://"))
  }
}

struct AscendWidget: Widget {
  var body: some WidgetConfiguration {
    StaticConfiguration(kind: "AscendWidget", provider: Provider()) { entry in
      AscendWidgetView(entry: entry)
    }
    .configurationDisplayName("Streak & next workout")
    .description("Your day streak, this week, and what to lift next.")
    .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular, .accessoryRectangular, .accessoryInline])
  }
}

@main
struct AscendWidgets: WidgetBundle {
  var body: some Widget {
    AscendWidget()
    WorkoutLiveActivity()
  }
}
