import type { RewardPlacement } from '../mobile/config';

/** WebView-native confirm() can be suppressed. An in-document dialog requires an explicit tap. */
export function confirmLineReward(placement: RewardPlacement): Promise<boolean> {
  return new Promise(resolve => {
    const dialog = document.createElement('dialog');
    dialog.className = 'game-dialog line-ad-consent';
    // Use device fonts for platform notices, independent of the game font's glyph subset.
    dialog.style.fontFamily = 'system-ui, sans-serif';
    const title = document.createElement('h2'); title.id = 'line-ad-consent-title';
    title.textContent = '広告を見て報酬を獲得';
    dialog.setAttribute('aria-labelledby', title.id);
    const description = document.createElement('p');
    description.textContent = placement === 'trap_preview'
      ? '広告を見ると、このステージの隠れた罠を確認できます。動画広告が再生される場合があります。'
      : '広告を見ると、このステージをスキップできます。動画広告が再生される場合があります。';
    const actions = document.createElement('div'); actions.className = 'product-actions';
    const watch = document.createElement('button'); watch.textContent = '広告を見る';
    watch.dataset.action = 'line-watch-ad';
    const back = document.createElement('button'); back.textContent = '戻る';
    back.dataset.action = 'line-cancel-ad';
    let done = false;
    const finish = (accepted: boolean) => {
      if (done) return; done = true;
      window.removeEventListener('pagehide', leave);
      dialog.close(); dialog.remove(); resolve(accepted);
    };
    const leave = () => finish(false);
    watch.onclick = () => finish(true); back.onclick = leave;
    dialog.oncancel = event => { event.preventDefault(); finish(false); };
    dialog.onclose = () => finish(false);
    window.addEventListener('pagehide', leave);
    actions.append(watch, back); dialog.append(title, description, actions);
    document.body.append(dialog); dialog.showModal();
    watch.focus();
  });
}
