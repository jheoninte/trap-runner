import Foundation
import Capacitor
import StoreKit

@objc(NeonPurchasesPlugin)
public class NeonPurchasesPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "NeonPurchasesPlugin"
    public let jsName = "NeonPurchases"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "product", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "entitlement", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "purchase", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private let productID = "com.interest.neontrickster.removeads"
    private var updates: Task<Void, Never>?
    private var purchaseInProgress = false

    public override func load() {
        updates = Task { [weak self] in
            for await result in Transaction.updates {
                guard let self = self else { return }
                guard case .verified(let transaction) = result,
                      transaction.productID == self.productID else { continue }
                let owned = await self.isOwned()
                self.notifyListeners("entitlementChanged", data: ["owned": owned])
                await transaction.finish()
            }
        }
    }
    deinit { updates?.cancel() }

    private func isOwned() async -> Bool {
        for await result in Transaction.currentEntitlements {
            if case .verified(let transaction) = result,
               transaction.productID == productID,
               transaction.revocationDate == nil, !transaction.isUpgraded {
                return true
            }
        }
        return false
    }

    @objc func product(_ call: CAPPluginCall) {
        Task {
            do {
                guard let item = try await Product.products(for: [productID]).first else {
                    call.reject("Product unavailable in this storefront", "UNAVAILABLE"); return
                }
                call.resolve(["displayPrice": item.displayPrice, "displayName": item.displayName])
            } catch { call.reject("Could not load product", "STORE_ERROR", error) }
        }
    }
    @objc func entitlement(_ call: CAPPluginCall) {
        Task { call.resolve(["owned": await isOwned()]) }
    }
    @objc func purchase(_ call: CAPPluginCall) {
        Task { @MainActor in
            guard !purchaseInProgress else { call.reject("Purchase already in progress", "BUSY"); return }
            purchaseInProgress = true
            defer { purchaseInProgress = false }
            do {
                guard let item = try await Product.products(for: [productID]).first else {
                    call.reject("Product unavailable in this storefront", "UNAVAILABLE"); return
                }
                switch try await item.purchase() {
                case .success(let verification):
                    guard case .verified(let transaction) = verification,
                          transaction.productID == productID else {
                        call.reject("Transaction could not be verified", "UNVERIFIED"); return
                    }
                    let owned = await isOwned()
                    notifyListeners("entitlementChanged", data: ["owned": owned])
                    await transaction.finish()
                    call.resolve(["status": "purchased", "owned": owned])
                case .userCancelled:
                    call.resolve(["status": "cancelled", "owned": await isOwned()])
                case .pending:
                    call.resolve(["status": "pending", "owned": await isOwned()])
                @unknown default:
                    call.reject("Unknown purchase result", "STORE_ERROR")
                }
            } catch { call.reject("Purchase failed", "STORE_ERROR", error) }
        }
    }
    @objc func restore(_ call: CAPPluginCall) {
        Task { @MainActor in
            do {
                // AppStore.sync may prompt for Apple ID. Only this user-initiated action calls it.
                try await AppStore.sync()
                let owned = await isOwned()
                notifyListeners("entitlementChanged", data: ["owned": owned])
                call.resolve(["owned": owned])
            } catch { call.reject("Restore failed", "STORE_ERROR", error) }
        }
    }
}
