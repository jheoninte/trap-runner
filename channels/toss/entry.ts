import * as sdk from '@apps-in-toss/web-framework';
import { distribution } from '../../src/distribution/profile';
import { createHostStorage, installDistributionStorage } from '../../src/distribution/storage';
import { setHostActive, startupFailure } from '../../src/distribution/host';
import { bounded } from '../../src/distribution/bounded';
import { createTossOrientation } from '../../src/distribution/toss-orientation';
import { TossAds } from '../../src/distribution/toss-ads';
import { installDistributionAds } from '../../src/distribution/ads';

const orientation = createTossOrientation(sdk.Screen);
window.addEventListener('pagehide', () => { void orientation.leave(); });
window.addEventListener('pageshow', event => {
  if (event.persisted) void orientation.enter().catch(() => startupFailure('가로 화면을 열지 못했습니다. 토스 앱을 업데이트한 뒤 다시 실행해 주세요.'));
});

async function boot() {
  await orientation.enter();
  const identity = await bounded(sdk.User.getAnonymousKey());
  if (identity?.type !== 'HASH' || !identity.hash) throw new Error('Identity unavailable');
  const storage = await bounded(createHostStorage(sdk.Storage, `${distribution.saveKey}:${identity.hash}`));
  // Present the game's fixed key while retaining the SDK account namespace.
  const hostKey = `${distribution.saveKey}:${identity.hash}`;
  installDistributionStorage({ getItem: () => storage.getItem(hostKey),
    setItem: (_key, value) => storage.setItem(hostKey, value), flush: () => storage.flush() });
  const updateInsets = (insets: { top: number; right: number; bottom: number; left: number }) => {
    for (const edge of ['top', 'right', 'bottom', 'left'] as const) document.documentElement.style.setProperty(`--safe-${edge}`, `${insets[edge]}px`);
  };
  updateInsets(sdk.SafeArea.get());
  sdk.SafeArea.subscribe({ onEvent: updateInsets });
  let asking = false;
  sdk.graniteEvent.addEventListener('backEvent', { onEvent: () => {
    if (asking) return;
    asking = true; setHostActive(false);
    const dialog = document.createElement('dialog');
    const label = document.createElement('p'); label.textContent = '네온 트릭스터를 종료할까요?';
    const stay = document.createElement('button'); stay.textContent = '계속하기';
    const leave = document.createElement('button'); leave.textContent = '종료하기';
    const dismiss = () => { dialog.close(); dialog.remove(); asking = false; setHostActive(!document.hidden); };
    stay.onclick = dismiss;
    dialog.oncancel = event => { event.preventDefault(); dismiss(); };
    leave.onclick = async () => {
      leave.disabled = true;
      try { await storage.flush(); await orientation.close(); }
      catch { label.textContent = '저장하거나 종료하지 못했습니다. 다시 시도해 주세요.'; leave.disabled = false; }
    };
    dialog.append(label, stay, leave); document.body.append(dialog); dialog.showModal();
  } });
  window.addEventListener('pagehide', () => { setHostActive(false); void storage.flush().catch(() => {}); });
  const { save, persist } = await import('../../src/save');
  const ads = new TossAds({ load: sdk.loadFullScreenAd, show: sdk.showFullScreenAd,
    ids: { interstitial: import.meta.env.VITE_TOSS_AD_INTERSTITIAL ?? '',
      trap_preview: import.meta.env.VITE_TOSS_AD_TRAP_PREVIEW ?? '', skip_level: import.meta.env.VITE_TOSS_AD_SKIP_LEVEL ?? '' },
    foreground: () => !document.hidden && !asking,
    lastExposure: () => save.lastAdExposureAt,
    recordExposure: now => { save.lastAdExposureAt = now; persist(); } });
  installDistributionAds(ads);
  await import('../../src/main');
  ads.preloadAll();
}
void boot().catch(error => startupFailure(error?.message === 'toss_orientation_unsupported'
  ? '가로 화면을 지원하는 토스 앱 버전이 필요합니다. 토스 앱을 업데이트한 뒤 다시 실행해 주세요.'
  : '게임을 불러오지 못했습니다. 토스 앱에서 다시 실행해 주세요.'));
