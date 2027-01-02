import AppKit
import WebKit

// RefReady for macOS — a lightweight wrapper around https://refready.starterdev.com
// Persistent WKWebView data store keeps the login session between launches.
// Links to other hosts open in the default browser.

let homeURL = URL(string: "https://refready.starterdev.com")!
let appHost = "refready.starterdev.com"

final class AppDelegate: NSObject, NSApplicationDelegate, WKNavigationDelegate, WKUIDelegate {
    var window: NSWindow!
    var webView: WKWebView!
    var progress: NSProgressIndicator!

    func applicationDidFinishLaunching(_ notification: Notification) {
        let config = WKWebViewConfiguration()
        config.websiteDataStore = .default() // persistent cookies / login
        config.defaultWebpagePreferences.allowsContentJavaScript = true
        webView = WKWebView(frame: .zero, configuration: config)
        webView.navigationDelegate = self
        webView.uiDelegate = self
        webView.allowsBackForwardNavigationGestures = true
        webView.customUserAgent = "RefReadyMac/1.0 (macOS) AppleWebKit"

        window = NSWindow(
            contentRect: NSRect(x: 0, y: 0, width: 1180, height: 800),
            styleMask: [.titled, .closable, .miniaturizable, .resizable, .fullSizeContentView],
            backing: .buffered, defer: false)
        window.title = "RefReady"
        window.titlebarAppearsTransparent = true
        window.minSize = NSSize(width: 720, height: 520)
        window.center()
        window.setFrameAutosaveName("RefReadyMainWindow")
        window.contentView = webView
        window.makeKeyAndOrderFront(nil)

        progress = NSProgressIndicator(frame: NSRect(x: 0, y: 0, width: 200, height: 14))
        progress.style = .bar
        progress.isIndeterminate = true
        progress.isDisplayedWhenStopped = false

        buildMenu()
        load(homeURL)
        NSApp.activate(ignoringOtherApps: true)
    }

    func applicationShouldTerminateAfterLastWindowClosed(_ sender: NSApplication) -> Bool { true }

    func load(_ url: URL) { webView.load(URLRequest(url: url)) }

    // MARK: Menu
    func buildMenu() {
        let main = NSMenu()
        let appItem = NSMenuItem(); main.addItem(appItem)
        let appMenu = NSMenu(title: "RefReady")
        appMenu.addItem(withTitle: "About RefReady", action: #selector(showAbout), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Open RefReady in Browser", action: #selector(openInBrowser), keyEquivalent: "")
        appMenu.addItem(.separator())
        appMenu.addItem(withTitle: "Hide RefReady", action: #selector(NSApplication.hide(_:)), keyEquivalent: "h")
        appMenu.addItem(withTitle: "Quit RefReady", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q")
        appItem.submenu = appMenu

        let fileItem = NSMenuItem(); main.addItem(fileItem)
        let file = NSMenu(title: "File")
        file.addItem(withTitle: "Home", action: #selector(goHome), keyEquivalent: "1")
        file.addItem(withTitle: "Dashboard", action: #selector(goDashboard), keyEquivalent: "2")
        file.addItem(withTitle: "Close Window", action: #selector(NSWindow.performClose(_:)), keyEquivalent: "w")
        fileItem.submenu = file

        let editItem = NSMenuItem(); main.addItem(editItem)
        let edit = NSMenu(title: "Edit")
        edit.addItem(withTitle: "Undo", action: Selector(("undo:")), keyEquivalent: "z")
        edit.addItem(withTitle: "Redo", action: Selector(("redo:")), keyEquivalent: "Z")
        edit.addItem(.separator())
        edit.addItem(withTitle: "Cut", action: #selector(NSText.cut(_:)), keyEquivalent: "x")
        edit.addItem(withTitle: "Copy", action: #selector(NSText.copy(_:)), keyEquivalent: "c")
        edit.addItem(withTitle: "Paste", action: #selector(NSText.paste(_:)), keyEquivalent: "v")
        edit.addItem(withTitle: "Select All", action: #selector(NSText.selectAll(_:)), keyEquivalent: "a")
        editItem.submenu = edit

        let viewItem = NSMenuItem(); main.addItem(viewItem)
        let view = NSMenu(title: "View")
        view.addItem(withTitle: "Reload", action: #selector(reloadPage), keyEquivalent: "r")
        view.addItem(withTitle: "Back", action: #selector(goBack), keyEquivalent: "[")
        view.addItem(withTitle: "Forward", action: #selector(goForward), keyEquivalent: "]")
        view.addItem(.separator())
        view.addItem(withTitle: "Actual Size", action: #selector(actualSize), keyEquivalent: "0")
        view.addItem(withTitle: "Zoom In", action: #selector(zoomIn), keyEquivalent: "+")
        view.addItem(withTitle: "Zoom Out", action: #selector(zoomOut), keyEquivalent: "-")
        viewItem.submenu = view

        let helpItem = NSMenuItem(); main.addItem(helpItem)
        let help = NSMenu(title: "Help")
        help.addItem(withTitle: "RefReady Help / FAQ", action: #selector(openFAQ), keyEquivalent: "")
        help.addItem(withTitle: "Contact", action: #selector(openContact), keyEquivalent: "")
        helpItem.submenu = help
        NSApp.helpMenu = help
        NSApp.mainMenu = main
    }

    @objc func goHome() { load(homeURL) }
    @objc func goDashboard() { load(URL(string: "https://refready.starterdev.com/dashboard")!) }
    @objc func reloadPage() { webView.reload() }
    @objc func goBack() { webView.goBack() }
    @objc func goForward() { webView.goForward() }
    @objc func actualSize() { webView.pageZoom = 1.0 }
    @objc func zoomIn() { webView.pageZoom = min(2.0, webView.pageZoom + 0.1) }
    @objc func zoomOut() { webView.pageZoom = max(0.5, webView.pageZoom - 0.1) }
    @objc func openInBrowser() { NSWorkspace.shared.open(webView.url ?? homeURL) }
    @objc func openFAQ() { load(URL(string: "https://refready.starterdev.com/faq")!) }
    @objc func openContact() { load(URL(string: "https://refready.starterdev.com/contact")!) }
    @objc func showAbout() {
        let a = NSAlert()
        a.messageText = "RefReady"
        a.informativeText = "References, ready before they ask.\n\nA lightweight Mac wrapper for refready.starterdev.com. Your account and packets live online — uninstalling the app does not delete them.\n\nFree while in beta · Not a background check\nBuilt by StarterDev"
        a.addButton(withTitle: "OK")
        a.runModal()
    }

    // MARK: Navigation — external hosts go to the default browser
    func webView(_ webView: WKWebView, decidePolicyFor navigationAction: WKNavigationAction,
                 decisionHandler: @escaping (WKNavigationActionPolicy) -> Void) {
        guard let url = navigationAction.request.url else { decisionHandler(.allow); return }
        if let scheme = url.scheme, !["http", "https", "about", "blob", "data"].contains(scheme) {
            NSWorkspace.shared.open(url); decisionHandler(.cancel); return
        }
        if navigationAction.navigationType == .linkActivated,
           let host = url.host, host != appHost,
           !host.hasSuffix(".starterdev.com") {
            NSWorkspace.shared.open(url); decisionHandler(.cancel); return
        }
        decisionHandler(.allow)
    }

    func webView(_ webView: WKWebView, createWebViewWith configuration: WKWebViewConfiguration,
                 for navigationAction: WKNavigationAction, windowFeatures: WKWindowFeatures) -> WKWebView? {
        if let url = navigationAction.request.url {
            if url.host == appHost { webView.load(URLRequest(url: url)) }
            else { NSWorkspace.shared.open(url) }
        }
        return nil
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        if let title = webView.title, !title.isEmpty { window.title = title }
    }

    func webView(_ webView: WKWebView, didFailProvisionalNavigation navigation: WKNavigation!, withError error: Error) {
        let html = """
        <html><body style="font-family:-apple-system,sans-serif;background:#E6F4F7;color:#0B3B4A;
        display:flex;align-items:center;justify-content:center;height:100vh;margin:0">
        <div style="text-align:center;max-width:420px;padding:32px">
        <div style="width:64px;height:64px;margin:0 auto 16px;background:#0E7490;border-radius:16px;
        color:#fff;font-size:36px;line-height:64px">&#10003;</div>
        <h2>Couldn&rsquo;t reach RefReady</h2>
        <p>Check your internet connection, then reload (&#8984;R).</p>
        <p style="color:#52707c;font-size:13px">refready.starterdev.com</p></div></body></html>
        """
        webView.loadHTMLString(html, baseURL: homeURL)
    }
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.regular)
app.run()
