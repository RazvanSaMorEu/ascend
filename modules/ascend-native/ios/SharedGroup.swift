import Foundation
import Security

/// Shared storage between the app and the widget extension.
///
/// Sideloading tools re-sign the app with a new provisioning profile and often
/// rename the App Group, or give the app and the extension different ones. So
/// nothing here trusts a fixed id: every App Group in the signed profile that
/// the system actually grants (it returns a container for it) is used, and a
/// shared keychain item is written too, as a second channel. The reader takes
/// the newest copy it can find.
enum SharedGroup {
  static let fallback = "group.app.ascend.gym"
  static let key = "ascend.widget"
  static let file = "ascend-widget.json"
  static let keychainService = "app.ascend.widget"

  /// Entitlements of the provisioning profile this bundle was signed with.
  static let profile: [String: Any] = {
    guard let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
          let data = try? Data(contentsOf: url),
          let raw = String(data: data, encoding: .isoLatin1),
          let start = raw.range(of: "<?xml"),
          let end = raw.range(of: "</plist>"),
          let plistData = String(raw[start.lowerBound..<end.upperBound]).data(using: .isoLatin1),
          let plist = try? PropertyListSerialization.propertyList(from: plistData, format: nil) as? [String: Any]
    else { return [:] }
    return plist
  }()

  /// Every App Group id we might share through, best guess first.
  static let candidates: [String] = {
    let ents = profile["Entitlements"] as? [String: Any]
    var groups = (ents?["com.apple.security.application-groups"] as? [String]) ?? []
    groups = groups.filter { $0.lowercased().contains("ascend") }
    if !groups.contains(fallback) { groups.append(fallback) }
    return groups
  }()

  /// The groups the system really granted this process.
  static var granted: [String] {
    candidates.filter { FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: $0) != nil }
  }

  /// Kept for older callers: the first granted group, else the best guess.
  static var id: String { granted.first ?? candidates.first ?? fallback }

  static var defaults: UserDefaults? { UserDefaults(suiteName: id) }

  /// Team prefix, for a keychain access group both targets share.
  static let teamPrefix: String? = {
    if let p = (profile["ApplicationIdentifierPrefix"] as? [String])?.first { return p }
    if let t = (profile["TeamIdentifier"] as? [String])?.first { return t }
    return nil
  }()

  static var keychainGroup: String? { teamPrefix.map { "\($0).app.ascend.shared" } }

  // MARK: - Write

  /// Writes the JSON everywhere it can. Returns how many channels took it.
  @discardableResult
  static func write(_ json: String, receipt: Bool = false) -> Int {
    var ok = 0
    let data = Data(json.utf8)
    for g in granted {
      if let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: g) {
        if (try? data.write(to: dir.appendingPathComponent(receipt ? "ascend-receipt" : file), options: .atomic)) != nil { ok += 1 }
      }
      UserDefaults(suiteName: g)?.set(json, forKey: receipt ? "ascend.receipt" : key)
    }
    if writeKeychain(data, receipt: receipt) { ok += 1 }
    return ok
  }

  private static func keychainQuery(_ receipt: Bool = false) -> [String: Any]? {
    guard let group = keychainGroup else { return nil }
    return [
      kSecClass as String: kSecClassGenericPassword,
      kSecAttrService as String: keychainService,
      kSecAttrAccount as String: receipt ? "ascend.receipt" : key,
      kSecAttrAccessGroup as String: group,
    ]
  }

  private static func writeKeychain(_ data: Data, receipt: Bool) -> Bool {
    guard var q = keychainQuery(receipt) else { return false }
    let update: [String: Any] = [kSecValueData as String: data]
    var status = SecItemUpdate(q as CFDictionary, update as CFDictionary)
    if status == errSecItemNotFound {
      q[kSecValueData as String] = data
      q[kSecAttrAccessible as String] = kSecAttrAccessibleAfterFirstUnlock
      status = SecItemAdd(q as CFDictionary, nil)
    }
    return status == errSecSuccess
  }

  // MARK: - Read

  /// Every copy we can see, from any channel.
  static func readAll(receipt: Bool = false) -> [Data] {
    var out: [Data] = []
    for g in granted {
      if let dir = FileManager.default.containerURL(forSecurityApplicationGroupIdentifier: g),
         let d = try? Data(contentsOf: dir.appendingPathComponent(receipt ? "ascend-receipt" : file)) { out.append(d) }
      if let s = UserDefaults(suiteName: g)?.string(forKey: receipt ? "ascend.receipt" : key) { out.append(Data(s.utf8)) }
    }
    if var q = keychainQuery(receipt) {
      q[kSecReturnData as String] = true
      q[kSecMatchLimit as String] = kSecMatchLimitOne
      var item: CFTypeRef?
      if SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess, let d = item as? Data { out.append(d) }
    }
    return out
  }

  /// A short, human description of what this process can reach.
  static func status() -> [String: Any] {
    var kc = false
    if var q = keychainQuery() {
      q[kSecReturnData as String] = true
      var item: CFTypeRef?
      kc = SecItemCopyMatching(q as CFDictionary, &item) == errSecSuccess
    }
    return [
      "receivedAt": readAll(receipt: true).compactMap { Double(String(decoding: $0, as: UTF8.self)) }.max() ?? 0,
      "profileGroups": candidates,
      "grantedGroups": granted,
      "keychainGroup": keychainGroup ?? "",
      "keychainReadable": kc,
      "hasProfile": !profile.isEmpty,
    ]
  }
}
