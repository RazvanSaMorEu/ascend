import ActivityKit
import SwiftUI
import WidgetKit

private func resting(_ s: WorkoutAttributes.ContentState, stale: Bool) -> Bool {
  guard let end = s.restEndsAt else { return false }
  return !stale && end > Date()
}

struct RestTimer: View {
  let s: WorkoutAttributes.ContentState
  var body: some View {
    if let end = s.restEndsAt {
      Text(timerInterval: Date()...max(Date(), end), countsDown: true)
        .monospacedDigit()
    }
  }
}

struct LockScreenActivity: View {
  let context: ActivityViewContext<WorkoutAttributes>
  var body: some View {
    let s = context.state
    let isResting = resting(s, stale: context.isStale)
    VStack(alignment: .leading, spacing: 10) {
      HStack {
        Image(systemName: "chevron.up.2").font(.system(size: 13, weight: .black)).foregroundStyle(Palette.volt)
        Text(context.attributes.name).font(.system(size: 13, weight: .bold)).foregroundStyle(Palette.text2).lineLimit(1)
        Spacer()
        Text(context.attributes.startedAt, style: .timer)
          .font(.system(size: 13, weight: .bold)).monospacedDigit().foregroundStyle(Palette.text2)
          .multilineTextAlignment(.trailing).frame(width: 70, alignment: .trailing)
      }
      HStack(alignment: .center, spacing: 12) {
        VStack(alignment: .leading, spacing: 2) {
          Text(isResting ? "RESTING" : "NOW").font(.system(size: 10, weight: .bold)).tracking(1).foregroundStyle(isResting ? Palette.moon : Palette.volt)
          Text(s.exercise).font(.system(size: 18, weight: .bold)).lineLimit(1)
          Text(s.detail).font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.gold).lineLimit(1)
        }
        Spacer()
        if isResting {
          RestTimer(s: s)
            .font(.system(size: 34, weight: .heavy, design: .rounded))
            .foregroundStyle(Palette.moon)
            .frame(width: 100, alignment: .trailing)
            .multilineTextAlignment(.trailing)
        } else {
          Text("\(s.doneSets)/\(s.totalSets)")
            .font(.system(size: 30, weight: .heavy, design: .rounded)).monospacedDigit()
            .foregroundStyle(Palette.volt)
        }
      }
      if isResting, let start = s.restStartedAt, let end = s.restEndsAt {
        ProgressView(timerInterval: start...end, countsDown: true) { EmptyView() } currentValueLabel: { EmptyView() }
          .tint(Palette.moon)
      } else {
        ProgressView(value: Double(s.doneSets), total: Double(max(1, s.totalSets)))
          .tint(Palette.volt)
      }
    }
    .padding(16)
    .foregroundStyle(.white)
    .activityBackgroundTint(Color(hex: "#0B0B0D"))
    .activitySystemActionForegroundColor(Palette.volt)
  }
}

struct WorkoutLiveActivity: Widget {
  var body: some WidgetConfiguration {
    ActivityConfiguration(for: WorkoutAttributes.self) { context in
      LockScreenActivity(context: context)
    } dynamicIsland: { context in
      let s = context.state
      let isResting = resting(s, stale: context.isStale)
      return DynamicIsland {
        DynamicIslandExpandedRegion(.leading) {
          VStack(alignment: .leading, spacing: 2) {
            Text(isResting ? "REST" : "NOW").font(.system(size: 10, weight: .bold)).foregroundStyle(isResting ? Palette.moon : Palette.volt)
            Text(s.exercise).font(.system(size: 15, weight: .bold)).lineLimit(1)
          }
          .padding(.leading, 4)
        }
        DynamicIslandExpandedRegion(.trailing) {
          Group {
            if isResting {
              RestTimer(s: s).font(.system(size: 24, weight: .heavy, design: .rounded)).foregroundStyle(Palette.moon)
            } else {
              Text("\(s.doneSets)/\(s.totalSets)").font(.system(size: 24, weight: .heavy, design: .rounded)).foregroundStyle(Palette.volt)
            }
          }
          .frame(maxWidth: 90, alignment: .trailing)
          .multilineTextAlignment(.trailing)
          .padding(.trailing, 4)
        }
        DynamicIslandExpandedRegion(.bottom) {
          VStack(alignment: .leading, spacing: 6) {
            HStack {
              Text(s.detail).font(.system(size: 13, weight: .semibold)).foregroundStyle(Palette.gold).lineLimit(1)
              Spacer()
              Text(context.attributes.startedAt, style: .timer).font(.system(size: 13, weight: .semibold)).monospacedDigit().foregroundStyle(Palette.text2)
                .frame(width: 64, alignment: .trailing).multilineTextAlignment(.trailing)
            }
            ProgressView(value: Double(s.doneSets), total: Double(max(1, s.totalSets))).tint(Palette.volt)
          }
          .padding(.horizontal, 4)
        }
      } compactLeading: {
        Image(systemName: isResting ? "moon.fill" : "dumbbell.fill").foregroundStyle(isResting ? Palette.moon : Palette.volt)
      } compactTrailing: {
        if isResting {
          RestTimer(s: s).font(.system(size: 14, weight: .bold)).foregroundStyle(Palette.moon).frame(maxWidth: 46)
        } else {
          Text("\(s.doneSets)/\(s.totalSets)").font(.system(size: 14, weight: .bold)).foregroundStyle(Palette.volt)
        }
      } minimal: {
        if isResting {
          RestTimer(s: s).font(.system(size: 12, weight: .bold)).foregroundStyle(Palette.moon)
        } else {
          Image(systemName: "dumbbell.fill").foregroundStyle(Palette.volt)
        }
      }
      .widgetURL(URL(string: "ascend://workout"))
      .keylineTint(Palette.volt)
    }
  }
}
