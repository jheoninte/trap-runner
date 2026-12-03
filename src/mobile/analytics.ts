import { FirebaseAnalytics, ConsentStatus, ConsentType } from '@capacitor-firebase/analytics';
import { isIOS } from './config';
import { save, persist } from '../save';

class GameAnalytics {
  private enabled = false;
  async init(): Promise<void> { await this.setEnabled(save.analyticsConsent === true); }
  async setEnabled(enabled: boolean): Promise<boolean> {
    if (!isIOS) return false;
    try {
      // Analytics consent is separate from UMP advertising consent. No IDFA, user ID or email is sent.
      await FirebaseAnalytics.setEnabled({ enabled: false });
      for (const type of [ConsentType.AdStorage, ConsentType.AdUserData, ConsentType.AdPersonalization]) {
        await FirebaseAnalytics.setConsent({ type, status: ConsentStatus.Denied });
      }
      await FirebaseAnalytics.setConsent({ type: ConsentType.AnalyticsStorage,
        status: enabled ? ConsentStatus.Granted : ConsentStatus.Denied });
      await FirebaseAnalytics.setEnabled({ enabled });
      this.enabled = enabled;
      save.analyticsConsent = enabled;
      persist();
      return true;
    } catch { this.enabled = false; return false; }
  }
  event(name: string, params: Record<string, string | number> = {}): void {
    if (!isIOS || !this.enabled) return;
    void FirebaseAnalytics.logEvent({ name, params }).catch(() => {});
  }
}
export const analytics = new GameAnalytics();
