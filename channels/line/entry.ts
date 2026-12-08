import { loadScript, startupFailure } from '../../src/distribution/host';
import { bounded } from '../../src/distribution/bounded';

async function boot() {
  // Browser preview remains playable without pretending to be a registered MINI App.
  if (import.meta.env.VITE_LINE_LIFF_ID) {
    await loadScript('https://static.line-scdn.net/liff/edge/2/sdk.js');
    const liff = (window as any).liff;
    await bounded(liff.init({ liffId: import.meta.env.VITE_LINE_LIFF_ID, withLoginOnExternalBrowser: false }));
  }
  await import('../../src/main');
}
void boot().catch(() => startupFailure('ゲームを読み込めませんでした。通信環境を確認して、もう一度お試しください。'));
