import { Capacitor } from '@capacitor/core';

export const isIOS = Capacitor.isNativePlatform() && Capacitor.getPlatform() === 'ios';
// Production ad requests require an explicit release build switch. TestFlight uses demo ads by default.
export const liveAds = import.meta.env.VITE_ADMOB_LIVE === 'true';
export const mobileConfig = {
  bundleId: 'com.interest.neontrickster',
  productId: 'com.interest.neontrickster.removeads',
  appId: 'ca-app-pub-6762072012517736~6973380996',
  interstitial: liveAds ? 'ca-app-pub-6762072012517736/1145717123' : 'ca-app-pub-3940256099942544/4411468910',
  appOpen: liveAds ? 'ca-app-pub-6762072012517736/2728149690' : 'ca-app-pub-3940256099942544/5575463023',
  rewarded: {
    trap_preview: liveAds ? 'ca-app-pub-6762072012517736/1089876803' : 'ca-app-pub-3940256099942544/1712485313',
    skip_level: liveAds ? 'ca-app-pub-6762072012517736/3964074274' : 'ca-app-pub-3940256099942544/1712485313',
  },
};
export type RewardPlacement = keyof typeof mobileConfig.rewarded;
