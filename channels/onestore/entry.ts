import { setHostActive, startupFailure } from '../../src/distribution/host';
import { bounded } from '../../src/distribution/bounded';
import { OneStoreAds } from '../../src/distribution/onestore-ads';
import { installDistributionAds } from '../../src/distribution/ads';
import { save, persist } from '../../src/save';

async function boot() {
  if (import.meta.env.VITE_ONESTORE_APP_ID) {
    const sdkUrl = 'https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js';
    const { createSDK } = await bounded(import(/* @vite-ignore */ sdkUrl));
    const sdk = createSDK();
    sdk.on('pause', () => setHostActive(false));
    sdk.on('resume', () => setHostActive(true));
    const result = await bounded<any>(sdk.initializeAsync());
    if (result?.err || !result?.playerId) throw new Error('ONE store initialization failed');
    installDistributionAds(new OneStoreAds({
      sdk: sdk.ads,
      ids: { interstitial: import.meta.env.VITE_ONESTORE_AD_INTERSTITIAL ?? '',
        rewarded: import.meta.env.VITE_ONESTORE_AD_REWARDED ?? '' },
      foreground: () => !document.hidden,
      lastExposure: () => save.lastAdExposureAt,
      recordExposure: now => { save.lastAdExposureAt = now; persist(); },
      requestId: () => crypto.randomUUID(),
    }));
    sdk.setLoadingProgress(100);
    await bounded(sdk.startGameAsync());
  }
  await import('../../src/main');
}
void boot().catch(() => startupFailure('게임을 불러오지 못했습니다. 원스토어에서 다시 실행해 주세요.'));
