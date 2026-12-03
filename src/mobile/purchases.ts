import { registerPlugin, type PluginListenerHandle } from '@capacitor/core';
import { isIOS } from './config';

export type PurchaseStatus = 'purchased' | 'cancelled' | 'pending' | 'restored' | 'not_owned' | 'unavailable' | 'failed';
interface Entitlement { owned: boolean }
interface NativePurchases {
  product(): Promise<{ displayPrice: string; displayName: string }>;
  entitlement(): Promise<Entitlement>;
  purchase(): Promise<Entitlement & { status: 'purchased' | 'cancelled' | 'pending' }>;
  restore(): Promise<Entitlement>;
  addListener(name: 'entitlementChanged', fn: (value: Entitlement) => void): Promise<PluginListenerHandle>;
}
const Store = registerPlugin<NativePurchases>('NeonPurchases');

class Purchases {
  owned = false;
  ready = false;
  busy = false;
  displayPrice = '';
  private initialized?: Promise<void>;
  init(): Promise<void> { return this.initialized ??= this.initialize(); }
  private async initialize(): Promise<void> {
    if (!isIOS) return;
    try {
      await Store.addListener('entitlementChanged', value => this.apply(value));
      await this.refresh();
    } catch { /* Keep forced ads disabled while entitlement cannot be verified. */ }
    await this.loadProduct();
  }
  async loadProduct(): Promise<boolean> {
    if (!isIOS) return false;
    try { this.displayPrice = (await Store.product()).displayPrice; return true; }
    catch { return false; }
  }
  private apply(value: Entitlement): void { this.owned = value.owned; this.ready = true; }
  async refresh(): Promise<void> {
    if (!isIOS) return;
    try { this.apply(await Store.entitlement()); } catch { /* Preserve the last StoreKit-verified value. */ }
  }
  async buy(): Promise<PurchaseStatus> {
    if (!isIOS || this.busy) return 'unavailable';
    this.busy = true;
    try {
      const result = await Store.purchase();
      // Cancelled and pending transactions never grant an entitlement.
      if (result.status === 'purchased') this.apply(result);
      return result.status;
    } catch { return 'failed'; }
    finally { this.busy = false; }
  }
  async restore(): Promise<PurchaseStatus> {
    if (!isIOS || this.busy) return 'unavailable';
    this.busy = true;
    try {
      this.apply(await Store.restore());
      return this.owned ? 'restored' : 'not_owned';
    } catch { return 'failed'; }
    finally { this.busy = false; }
  }
}
export const purchases = new Purchases();
