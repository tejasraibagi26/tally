import ExpoModulesCore
import UserNotifications

/// A build signed with a free Apple ID carries a provisioning profile that
/// lapses after 7 days. After that iOS won't open the app until it's
/// re-installed. The profile ships inside the bundle as
/// embedded.mobileprovision: a CMS envelope around a plain XML plist, so
/// the plist is cut out by its markers and parsed for ExpirationDate.
/// Local notifications need no APNs entitlement, so they work on a free team.
public class InstallExpiryModule: Module {
  public func definition() -> ModuleDefinition {
    Name("InstallExpiry")

    /// Milliseconds since epoch, or nil (simulator, App Store/TestFlight
    /// builds, or a profile that can't be read).
    Function("getExpirationDate") { () -> Double? in
      guard let date = Self.profileExpiration() else { return nil }
      return date.timeIntervalSince1970 * 1000
    }

    /// Replaces every reminder this module scheduled with the given ones.
    /// Each is { id, at (ms), title, body }; ones already in the past are skipped.
    AsyncFunction("scheduleReminders") { (reminders: [[String: Any]], promise: Promise) in
      let center = UNUserNotificationCenter.current()
      center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
        center.getPendingNotificationRequests { pending in
          let ours = pending.map(\.identifier).filter { $0.hasPrefix(Self.idPrefix) }
          center.removePendingNotificationRequests(withIdentifiers: ours)
          guard granted else {
            promise.resolve(false)
            return
          }
          let now = Date()
          for reminder in reminders {
            guard
              let id = reminder["id"] as? String,
              let at = reminder["at"] as? Double,
              let title = reminder["title"] as? String,
              let body = reminder["body"] as? String
            else { continue }
            let fireDate = Date(timeIntervalSince1970: at / 1000)
            let interval = fireDate.timeIntervalSince(now)
            guard interval > 1 else { continue }
            let content = UNMutableNotificationContent()
            content.title = title
            content.body = body
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: interval, repeats: false)
            center.add(UNNotificationRequest(identifier: Self.idPrefix + id, content: content, trigger: trigger))
          }
          promise.resolve(true)
        }
      }
    }
  }

  private static let idPrefix = "install-expiry."

  private static func profileExpiration() -> Date? {
    guard
      let url = Bundle.main.url(forResource: "embedded", withExtension: "mobileprovision"),
      let data = try? Data(contentsOf: url),
      let start = data.range(of: Data("<?xml".utf8)),
      let end = data.range(of: Data("</plist>".utf8), in: start.lowerBound..<data.endIndex)
    else { return nil }
    let plistData = data.subdata(in: start.lowerBound..<end.upperBound)
    guard
      let plist = try? PropertyListSerialization.propertyList(from: plistData, format: nil) as? [String: Any]
    else { return nil }
    return plist["ExpirationDate"] as? Date
  }
}
