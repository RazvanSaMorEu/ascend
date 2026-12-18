import ActivityKit
import Foundation

/// Shared with the widget extension (targets/widget/WorkoutAttributes.swift): keep both copies identical.
public struct WorkoutAttributes: ActivityAttributes {
  public struct ContentState: Codable, Hashable {
    public var exercise: String
    public var detail: String      // "Set 2 of 3 · 80 kg × 7"
    public var doneSets: Int
    public var totalSets: Int
    public var restEndsAt: Date?
    public var restStartedAt: Date?
    public var restLabel: String?
  }
  public var name: String
  public var startedAt: Date
}
