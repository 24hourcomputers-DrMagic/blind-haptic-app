import ExpoModulesCore

public class NotificationReaderModule: Module {
  public func definition() -> ModuleDefinition {
    Name("NotificationReader")
    Events("onMessage")

    Function("isSupported") { () -> Bool in
      return false
    }

    AsyncFunction("hasListenerAccess") { () -> Bool in
      return false
    }

    AsyncFunction("openListenerSettings") {
      // iOS has no notification-listener permission for third-party SMS access.
    }

    AsyncFunction("setConsent") { (_ granted: Bool) in
    }

    AsyncFunction("getConsent") { () -> Bool in
      return false
    }
  }
}
