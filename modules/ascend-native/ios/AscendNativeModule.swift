import ActivityKit
import ExpoModulesCore
import WidgetKit

public class AscendNativeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("AscendNative")

    Function("appGroup") { () -> String in SharedGroup.id }

    Function("setWidgetData") { (json: String) -> Int in
      let n = SharedGroup.write(json)
      WidgetCenter.shared.reloadAllTimelines()
      return n
    }

    Function("widgetStatus") { () -> [String: Any] in SharedGroup.status() }

    Function("activitiesEnabled") { () -> Bool in
      if #available(iOS 16.2, *) { return ActivityAuthorizationInfo().areActivitiesEnabled }
      return false
    }

    /// Starts (or updates) the one workout Live Activity.
    AsyncFunction("syncActivity") { (p: [String: Any]) in
      guard #available(iOS 16.2, *) else { return }
      let state = WorkoutAttributes.ContentState(
        exercise: p["exercise"] as? String ?? "Workout",
        detail: p["detail"] as? String ?? "",
        doneSets: p["doneSets"] as? Int ?? 0,
        totalSets: p["totalSets"] as? Int ?? 0,
        restEndsAt: (p["restEndsAt"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) },
        restStartedAt: (p["restStartedAt"] as? Double).map { Date(timeIntervalSince1970: $0 / 1000) },
        restLabel: p["restLabel"] as? String
      )
      let stale = state.restEndsAt.flatMap { $0 > Date() ? $0 : nil }
      let content = ActivityContent(state: state, staleDate: stale)
      let name = p["name"] as? String ?? "Workout"
      let started = Date(timeIntervalSince1970: (p["startedAt"] as? Double ?? Date().timeIntervalSince1970 * 1000) / 1000)

      if let current = Activity<WorkoutAttributes>.activities.first(where: { abs($0.attributes.startedAt.timeIntervalSince(started)) < 1 }) {
        await current.update(content)
        return
      }
      for old in Activity<WorkoutAttributes>.activities { await old.end(nil, dismissalPolicy: .immediate) }
      guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
      _ = try? Activity.request(attributes: WorkoutAttributes(name: name, startedAt: started), content: content, pushType: nil)
    }

    AsyncFunction("endActivity") { () in
      guard #available(iOS 16.2, *) else { return }
      for a in Activity<WorkoutAttributes>.activities { await a.end(nil, dismissalPolicy: .immediate) }
    }
  }
}
