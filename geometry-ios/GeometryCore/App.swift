import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ application: UIApplication, configurationForConnecting connectingSceneSession: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let configuration = UISceneConfiguration(name: "Geometry Core", sessionRole: connectingSceneSession.role)
        configuration.delegateClass = SceneDelegate.self
        return configuration
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    private weak var game: GameViewController?

    func scene(_ scene: UIScene, willConnectTo session: UISceneSession, options connectionOptions: UIScene.ConnectionOptions) {
        guard let windowScene = scene as? UIWindowScene else { return }
        let controller = GameViewController()
        let window = UIWindow(windowScene: windowScene)
        window.rootViewController = controller
        self.window = window
        game = controller
        window.makeKeyAndVisible()
    }
    func sceneWillResignActive(_ scene: UIScene) {
        game?.suspend()
    }
    func sceneDidEnterBackground(_ scene: UIScene) {
        game?.suspend()
    }
}

final class SaveStore {
    private let fm = FileManager.default
    private let directory: URL
    private var mainURL: URL { directory.appendingPathComponent("progress.json") }
    private var backupURL: URL { directory.appendingPathComponent("progress.backup.json") }
    init() {
        let base = fm.urls(for: .applicationSupportDirectory, in: .userDomainMask).first!
        directory = base.appendingPathComponent("GeometryCore", isDirectory: true)
    }
    private func validated(_ raw: String?) -> (raw: String, revision: Int)? {
        guard let raw, let data = raw.data(using: .utf8), data.count <= 2_000_000,
              let json = try? JSONSerialization.jsonObject(with: data) as? [String: Any],
              let coins = json["coins"] as? NSNumber, coins.doubleValue.isFinite, coins.doubleValue >= 0,
              let unlocked = json["unlocked"] as? Int, (0...4).contains(unlocked),
              let _ = json["up"] as? [String: Any] else { return nil }
        let revision = json["rev"] as? Int ?? 0
        return (raw, max(0, revision))
    }
    private func read(_ url: URL) -> (raw: String, revision: Int)? {
        validated(try? String(contentsOf: url, encoding: .utf8))
    }
    func best() -> String? {
        [read(mainURL), read(backupURL)].compactMap { $0 }.max { $0.revision < $1.revision }?.raw
    }
    // Never discard the prior valid state before the replacement is written.
    func write(_ raw: String) -> (Int, Bool) {
        guard let next = validated(raw) else { return (0, false) }
        if let previous = validated(best()), next.revision < previous.revision { return (next.revision, false) }
        do {
            try fm.createDirectory(at: directory, withIntermediateDirectories: true)
            if let previous = read(mainURL), let data = previous.raw.data(using: .utf8) {
                try data.write(to: backupURL, options: .atomic)
            }
            try Data(raw.utf8).write(to: mainURL, options: .atomic)
            return (next.revision, true)
        } catch {
            return (next.revision, false)
        }
    }
}
final class WeakHandler: NSObject, WKScriptMessageHandler {
    weak var delegate: WKScriptMessageHandler?
    init(_ delegate: WKScriptMessageHandler) { self.delegate = delegate }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        delegate?.userContentController(userContentController, didReceive: message)
    }
}
final class GameViewController: UIViewController, WKNavigationDelegate, WKScriptMessageHandler {
    private let saveStore = SaveStore()
    private var web: WKWebView!
    private var loadRoot: URL?
    private var didLoadGame = false
    private var recoveryView: UIView?
    #if DEBUG
    private var testDiagnostic: UILabel?
    private var diagnosticLines: [String] = []
    #endif
    override var prefersStatusBarHidden: Bool { true }
    override var preferredScreenEdgesDeferringSystemGestures: UIRectEdge { .bottom }

    override func viewDidLoad() {
        super.viewDidLoad()
        view.backgroundColor = UIColor(red: 0.23, green: 0.045, blue: 0.10, alpha: 1)
        let controller = WKUserContentController()
        for kind in ["saveSnapshot", "shareSave", "haptic"] { controller.add(WeakHandler(self), name: kind) }
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-geometry-ui-test") { controller.add(WeakHandler(self), name: "diagnostic") }
        #endif
        let config = WKWebViewConfiguration()
        config.userContentController = controller
        config.websiteDataStore = .default()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        web = WKWebView(frame: .zero, configuration: config)
        web.navigationDelegate = self
        web.translatesAutoresizingMaskIntoConstraints = false
        web.isOpaque = false
        web.backgroundColor = .clear
        web.scrollView.backgroundColor = .clear
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.scrollView.isScrollEnabled = true
        view.addSubview(web)
        NSLayoutConstraint.activate([
            web.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            web.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            web.topAnchor.constraint(equalTo: view.topAnchor),
            web.bottomAnchor.constraint(equalTo: view.bottomAnchor),
        ])
        #if DEBUG
        if ProcessInfo.processInfo.arguments.contains("-geometry-ui-test") {
            let label = UILabel()
            label.translatesAutoresizingMaskIntoConstraints = false
            label.font = UIFont.monospacedSystemFont(ofSize: 7, weight: .regular)
            label.textColor = UIColor.white.withAlphaComponent(0.6)
            label.numberOfLines = 2
            label.isUserInteractionEnabled = false
            label.isAccessibilityElement = true
            label.accessibilityIdentifier = "geometry-diagnostic"
            label.text = "native ready"
            label.accessibilityLabel = "native ready"
            view.addSubview(label)
            NSLayoutConstraint.activate([label.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor), label.leadingAnchor.constraint(equalTo: view.leadingAnchor, constant: 4), label.widthAnchor.constraint(equalToConstant: 310), label.heightAnchor.constraint(equalToConstant: 17)])
            testDiagnostic = label
        }
        #endif
        loadGame()
    }
    private func loadGame() {
        didLoadGame = false
        recoveryView?.removeFromSuperview()
        recoveryView = nil
        guard let file = Bundle.main.url(forResource: "index", withExtension: "html") else {
            showRecovery("ゲームデータを開けません。再インストールしてください。")
            return
        }
        let initial: String
        if let raw = saveStore.best(), let encoded = try? JSONEncoder().encode(raw),
           let string = String(data: encoded, encoding: .utf8) { initial = string }
        else { initial = "null" }
        web.configuration.userContentController.removeAllUserScripts()
        web.configuration.userContentController.addUserScript(WKUserScript(source: "window.__KUBOLAB_NATIVE_SAVE = \(initial);",
                                                                          injectionTime: .atDocumentStart, forMainFrameOnly: true))
        loadRoot = file.deletingLastPathComponent().standardizedFileURL
        web.loadFileURL(file, allowingReadAccessTo: file.deletingLastPathComponent())
    }
    func suspend() {
        web?.evaluateJavaScript("window.__kubolabSuspend && window.__kubolabSuspend()") { _, _ in }
    }
    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) { didLoadGame = true }
    func webView(_ webView: WKWebView, didFail navigation: WKNavigation!, withError error: Error) { showRecovery("ゲームを読み込めませんでした。") }
    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) { showRecovery("ゲームを読み込めませんでした。") }
    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) { loadGame() }

    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.cancel); return }
        if url.isFileURL, let root = loadRoot,
           url.standardizedFileURL.path.hasPrefix(root.path + "/") {
            decisionHandler(.allow)
        } else if url.absoluteString == "about:blank" {
            decisionHandler(.allow)
        } else {
            // The game is bundled and plays offline; it never opens remote content.
            decisionHandler(.cancel)
        }
    }
    private func showRecovery(_ message: String) {
        guard recoveryView == nil else { return }
        let container = UIView()
        container.backgroundColor = view.backgroundColor
        container.translatesAutoresizingMaskIntoConstraints = false
        let label = UILabel()
        label.text = message
        label.textColor = .white
        label.numberOfLines = 0
        label.textAlignment = .center
        let button = UIButton(type: .system)
        button.setTitle("再読み込み", for: .normal)
        button.tintColor = UIColor(red: 1, green: 0.86, blue: 0.62, alpha: 1)
        button.addTarget(self, action: #selector(retry), for: .touchUpInside)
        let stack = UIStackView(arrangedSubviews: [label, button])
        stack.axis = .vertical
        stack.spacing = 20
        stack.translatesAutoresizingMaskIntoConstraints = false
        container.addSubview(stack)
        view.addSubview(container)
        NSLayoutConstraint.activate([
            container.topAnchor.constraint(equalTo: view.topAnchor),
            container.bottomAnchor.constraint(equalTo: view.bottomAnchor),
            container.leadingAnchor.constraint(equalTo: view.leadingAnchor),
            container.trailingAnchor.constraint(equalTo: view.trailingAnchor),
            stack.centerYAnchor.constraint(equalTo: container.centerYAnchor),
            stack.leadingAnchor.constraint(equalTo: container.leadingAnchor, constant: 30),
            stack.trailingAnchor.constraint(equalTo: container.trailingAnchor, constant: -30)
        ])
        recoveryView = container
    }
    @objc private func retry() { loadGame() }
    func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let raw = message.body as? String else { return }
        switch message.name {
        case "diagnostic":
            #if DEBUG
            if let label = testDiagnostic {
                diagnosticLines.append(raw)
                diagnosticLines = Array(diagnosticLines.suffix(8))
                let message = diagnosticLines.joined(separator: " | ")
                label.text = diagnosticLines.suffix(2).joined(separator: " | ")
                label.accessibilityLabel = message
                NSLog("Geometry diagnostic: %@", raw)
            }
            #endif
        case "saveSnapshot":
            let result = saveStore.write(raw)
            #if DEBUG
            if let label = testDiagnostic {
                diagnosticLines.append("native save \(result.0) ok=\(result.1)")
                diagnosticLines = Array(diagnosticLines.suffix(8))
                label.accessibilityLabel = diagnosticLines.joined(separator: " | ")
            }
            #endif
            web.evaluateJavaScript("window.__kubolabSaveAck && window.__kubolabSaveAck(\(result.0), \(result.1))") { _, _ in }
        case "haptic":
            switch raw {
            case "selection": UISelectionFeedbackGenerator().selectionChanged()
            case "success": UINotificationFeedbackGenerator().notificationOccurred(.success)
            case "failure": UINotificationFeedbackGenerator().notificationOccurred(.error)
            default: break
            }
        case "shareSave":
            guard raw.utf8.count <= 2_000_000 else { return }
            let directory = FileManager.default.temporaryDirectory.appendingPathComponent(UUID().uuidString, isDirectory: true)
            let file = directory.appendingPathComponent("geometry-core-save.json")
            do {
                try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
                try Data(raw.utf8).write(to: file, options: .atomic)
                let sheet = UIActivityViewController(activityItems: [file], applicationActivities: nil)
                if let pop = sheet.popoverPresentationController { pop.sourceView = view; pop.sourceRect = CGRect(x: view.bounds.midX, y: view.bounds.midY, width: 1, height: 1) }
                sheet.completionWithItemsHandler = { _, _, _, _ in try? FileManager.default.removeItem(at: directory) }
                present(sheet, animated: true)
            } catch {
                web.evaluateJavaScript("toast('引継ぎファイルを作成できませんでした')") { _, _ in }
            }
        default: break
        }
    }
}
