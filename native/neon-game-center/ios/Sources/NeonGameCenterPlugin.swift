import Foundation
import UIKit
import Capacitor
import GameKit

@objc(NeonGameCenterPlugin)
public class NeonGameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate {
    public let identifier = "NeonGameCenterPlugin"
    public let jsName = "NeonGameCenter"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "authenticate", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "report", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "showAchievements", returnType: CAPPluginReturnPromise)
    ]
    private let prefix = "com.interest.neontrickster.achievement."
    private let keys: Set<String> = ["first_clear", "clear_20", "clear_50", "clear_100", "spring_clear", "key_clear", "laser_clear", "gravity_clear", "portal_clear", "clean_10", "clean_25", "clean_100"]
    private var authenticationCall: CAPPluginCall?
    private var authenticationController: UIViewController?
    private var dashboardCall: CAPPluginCall?

    @objc public func authenticate(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let player = GKLocalPlayer.local
            if player.isAuthenticated { call.resolve(["authenticated": true]); return }
            guard self.authenticationCall == nil else { call.resolve(["authenticated": false]); return }
            let interactive = call.getBool("interactive") ?? false
            if interactive, let controller = self.authenticationController {
                guard let host = self.bridge?.viewController, host.presentedViewController == nil else {
                    call.resolve(["authenticated": false]); return
                }
                self.authenticationCall = call
                self.authenticationController = nil
                host.present(controller, animated: true)
            } else {
                self.authenticationCall = call
                player.authenticateHandler = { [weak self] controller, _ in
                    DispatchQueue.main.async {
                        guard let self = self else { return }
                        if let controller = controller {
                            if interactive, let host = self.bridge?.viewController, host.presentedViewController == nil {
                                host.present(controller, animated: true)
                            } else {
                                self.authenticationController = controller
                                self.finishAuthentication()
                            }
                        } else {
                            self.authenticationController = nil
                            self.finishAuthentication()
                        }
                    }
                }
            }
            // Authentication must never hold gameplay or a settings button indefinitely.
            DispatchQueue.main.asyncAfter(deadline: .now() + 60) { [weak self] in
                guard let self = self, self.authenticationCall === call else { return }
                self.finishAuthentication()
            }
        }
    }
    private func finishAuthentication() {
        authenticationCall?.resolve(["authenticated": GKLocalPlayer.local.isAuthenticated])
        authenticationCall = nil
    }

    @objc public func report(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let player = GKLocalPlayer.local
            guard player.isAuthenticated else { call.reject("Game Center is not authenticated"); return }
            let identity = player.gamePlayerID
            let input = call.getArray("achievements", JSObject.self) ?? []
            guard input.count <= self.keys.count else { call.reject("Too many achievements"); return }
            var requested: [String: Double] = [:]
            for row in input {
                guard let id = row["id"] as? String, id.hasPrefix(self.prefix),
                      self.keys.contains(String(id.dropFirst(self.prefix.count))),
                      let value = row["percent"] as? NSNumber,
                      value.doubleValue.isFinite, value.doubleValue >= 0, value.doubleValue <= 100 else {
                    call.reject("Invalid achievement"); return
                }
                requested[id] = max(requested[id] ?? 0, value.doubleValue)
            }
            GKAchievement.loadAchievements { achievements, error in
                DispatchQueue.main.async {
                    guard error == nil else { call.reject("Could not load achievements"); return }
                    guard player.isAuthenticated, player.gamePlayerID == identity else { call.reject("Game Center player changed"); return }
                    let previous = Dictionary((achievements ?? []).map { ($0.identifier, $0.percentComplete) }, uniquingKeysWith: max)
                    let updates: [GKAchievement] = requested.compactMap { id, percent in
                        guard percent > (previous[id] ?? 0) else { return nil }
                        let achievement = GKAchievement(identifier: id)
                        achievement.percentComplete = percent
                        achievement.showsCompletionBanner = percent >= 100
                        return achievement
                    }
                    if updates.isEmpty { call.resolve(); return }
                    GKAchievement.report(updates) { error in
                        if error != nil { call.reject("Could not sync achievements") }
                        else { call.resolve() }
                    }
                }
            }
        }
    }

    @objc public func showAchievements(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            guard GKLocalPlayer.local.isAuthenticated,
                  let host = self.bridge?.viewController,
                  host.presentedViewController == nil, self.dashboardCall == nil else {
                call.reject("Game Center is unavailable"); return
            }
            let controller = GKGameCenterViewController(state: .achievements)
            controller.gameCenterDelegate = self
            self.dashboardCall = call
            host.present(controller, animated: true)
        }
    }
    public func gameCenterViewControllerDidFinish(_ gameCenterViewController: GKGameCenterViewController) {
        gameCenterViewController.dismiss(animated: true) {
            self.dashboardCall?.resolve(); self.dashboardCall = nil
        }
    }
}
