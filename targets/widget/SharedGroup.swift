import Foundation

/// Finds the App Group this build was signed with. Sideloading tools often rename
/// App Groups, so the fixed id is only a fallback: the real one is read from the
/// embedded provisioning profile.
enum SharedGroup {
  static let fallback = "group.app.ascend.gym"
  static let key = "ascend.widget"

  static let id: String = {
    if let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
       let data = try? Data(contentsOf: url),
       let raw = String(data: data, encoding: .isoLatin1),
       let start = raw.range(of: "<?xml"),
       let end = raw.range(of: "</plist>"),
       let plistData = String(raw[start.lowerBound..<end.upperBound]).data(using: .isoLatin1),
       let plist = try? PropertyListSerialization.propertyList(from: plistData, format: nil) as? [String: Any],
       let ents = plist["Entitlements"] as? [String: Any],
       let groups = ents["com.apple.security.application-groups"] as? [String] {
      if let ours = groups.first(where: { $0.contains("ascend") }) { return ours }
      if let first = groups.first { return first }
    }
    return fallback
  }()

  static var defaults: UserDefaults? { UserDefaults(suiteName: id) }
}
