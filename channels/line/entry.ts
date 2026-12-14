import { loadScript, startupFailure } from '../../src/distribution/host';
import { bounded } from '../../src/distribution/bounded';
import { LineAds } from '../../src/distribution/line-ads';
import { installDistributionAds } from '../../src/distribution/ads';
import { confirmLineReward } from '../../src/distribution/line-ad-consent';

async function boot() {
  // Browser preview remains playable without pretending to be a registered MINI App.
  if (import.meta.env.VITE_LINE_LIFF_ID) {
    await loadScript('https://static.line-scdn.net/liff/edge/2/sdk.js');
    const liff = (window as any).liff;
    await bounded(liff.init({ liffId: import.meta.env.VITE_LINE_LIFF_ID, withLoginOnExternalBrowser: false }));
    // Production DS are restricted to the approved production host and production LIFF.
    if (location.hostname === 'neon-trickster-line-published.pages.dev'
      && import.meta.env.VITE_LINE_LIFF_ID === '2013068099-c8HZItvJ' && liff.isInClient()) {
      const { save, persist } = await import('../../src/save');
      let sdk: Promise<void> | undefined;
      installDistributionAds(new LineAds({
        ids: { interstitial: '35267_1284704', trap_preview: '57121_1284705', skip_level: '60165_1284724' },
        foreground: () => !document.hidden && navigator.onLine,
        consent: confirmLineReward,
        load: () => sdk ??= loadScript('https://yads.c.yimg.jp/js/yads-async.js').catch(error => { sdk = undefined; throw error; }),
        createSlot: id => {
          const element = document.createElement('div'); element.id = id;
          // Same document, nonzero viewport container; no iframe or SDK DOM inspection.
          Object.assign(element.style, { position: 'fixed', inset: '0', zIndex: '2147483647' });
          document.body.append(element);
          return { id, events: element, remove: () => element.remove() };
        },
        request: (ds, parent) => {
          const host = window as typeof window & { YJ_YADS?: { tasks: { push(task: { yads_ad_ds: string; yads_parent_element: string }): unknown } } };
          host.YJ_YADS = host.YJ_YADS || { tasks: [] };
          host.YJ_YADS.tasks.push({ yads_ad_ds: ds, yads_parent_element: parent });
        },
        lastExposure: () => save.lastAdExposureAt,
        recordExposure: now => { save.lastAdExposureAt = now; persist(); },
      }));
    }
  }
  await import('../../src/main');
}
void boot().catch(() => startupFailure('ゲームを読み込めませんでした。通信環境を確認して、もう一度お試しください。'));
