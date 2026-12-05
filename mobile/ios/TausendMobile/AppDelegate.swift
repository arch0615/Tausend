import UIKit
import FirebaseCore
import React
import React_RCTAppDelegate
import ReactAppDependencyProvider

@main
class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?

  var reactNativeDelegate: ReactNativeDelegate?
  var reactNativeFactory: RCTReactNativeFactory?

  func application(
    _ application: UIApplication,
    didFinishLaunchingWithOptions launchOptions: [UIApplication.LaunchOptionsKey: Any]? = nil
  ) -> Bool {
    // Reads GoogleService-Info.plist and creates the default Firebase app before JS starts.
    // Without this, getMessaging() throws and push registration never runs. Skip when the
    // plist is absent or an app already exists: configure() raises an ObjC exception in
    // those cases, and that kills the process before the first screen.
    if FirebaseApp.app() == nil,
       Bundle.main.path(forResource: "GoogleService-Info", ofType: "plist") != nil {
      FirebaseApp.configure()
    }

    let delegate = ReactNativeDelegate()
    let factory = RCTReactNativeFactory(delegate: delegate)
    delegate.dependencyProvider = RCTAppDependencyProvider()

    reactNativeDelegate = delegate
    reactNativeFactory = factory

    window = UIWindow(frame: UIScreen.main.bounds)

    factory.startReactNative(
      withModuleName: "TausendMobile",
      in: window,
      launchOptions: launchOptions
    )

    return true
  }

  // A physical iPhone calls these as soon as push registration starts, which happens during
  // launch. The simulator never does. Without the selectors on this Swift delegate, that call
  // is an unrecognized-selector crash and the app closes immediately.
  func application(
    _ application: UIApplication,
    didRegisterForRemoteNotificationsWithDeviceToken _: Data
  ) {
    // The push library swizzles this method and reads the token. The method has to
    // exist on this delegate so that call has a real selector.
  }

  func application(
    _ application: UIApplication,
    didFailToRegisterForRemoteNotificationsWithError _: Error
  ) {}
}

class ReactNativeDelegate: RCTDefaultReactNativeFactoryDelegate {
  override func sourceURL(for bridge: RCTBridge) -> URL? {
    self.bundleURL()
  }

  override func bundleURL() -> URL? {
#if DEBUG
    RCTBundleURLProvider.sharedSettings().jsBundleURL(forBundleRoot: "index")
#else
    Bundle.main.url(forResource: "main", withExtension: "jsbundle")
#endif
  }
}
