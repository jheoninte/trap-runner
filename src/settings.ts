import Phaser from 'phaser';
import { Browser } from '@capacitor/browser';
import { LANGS, LANG_NAME, type Lang } from './langs';
import { lang, setLang, t } from './i18n';
import { fontStack, loadFonts } from './typography';
import { audio } from './audio';
import { haptics } from './haptics';
import { purchases } from './mobile/purchases';
import { platform } from './platform';
import { gameCenter } from './mobile/gameCenter';
import { save, persist } from './save';
import { distribution } from './distribution/profile';
import sceneryLabels from './locales/scenery.json';

const paths = {
  check: '<path d="m5 12 4 4L19 6"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  sound: '<path d="M11 5 6 9H3v6h3l5 4zM15 8a6 6 0 0 1 0 8M18 5a10 10 0 0 1 0 14"/>',
  vibration: '<rect x="8" y="4" width="8" height="16" rx="2"/><path d="m4 6-2 3 2 3-2 3 2 3m16-12 2 3-2 3 2 3-2 3"/>',
};
function glyph(name: keyof typeof paths, off = false): string {
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${paths[name]}${off ? '<path class="off-slash" d="m3 3 18 18"/>' : ''}</svg>`;
}
function icon(name: keyof typeof paths, label: string, action: () => void): HTMLButtonElement {
  const b = document.createElement('button');
  b.className = 'ui-icon'; b.type = 'button'; b.ariaLabel = label; b.title = label;
  b.innerHTML = glyph(name); b.onclick = () => { audio.unlock(); audio.sfx('click'); action(); };
  return b;
}

/** Native HTML dialogs preserve keyboard focus, readable type and 48px hit areas over the canvas. */
function modal(scene: Phaser.Scene, title: string, build: (body: HTMLElement, close: () => void) => void,
  options: { closeButton?: boolean } = {}): void {
  if (document.querySelector('.game-dialog')) return;
  const previous = document.activeElement as HTMLElement | null;
  const inputEnabled = scene.input.enabled;
  const keyboardEnabled = scene.input.keyboard?.enabled;
  scene.input.enabled = false;
  if (scene.input.keyboard) { scene.input.keyboard.resetKeys(); scene.input.keyboard.enabled = false; }
  const dialog = document.createElement('dialog');
  dialog.className = 'game-dialog';
  if (options.closeButton === false) dialog.classList.add('centered-heading'); dialog.setAttribute('aria-labelledby', 'dialog-heading');
  const heading = document.createElement('h2'); heading.id = 'dialog-heading'; heading.textContent = title;
  const header = document.createElement('header'); header.append(heading);
  const close = () => {
    dialog.close(); dialog.remove();
    scene.input.enabled = inputEnabled;
    if (scene.input.keyboard) scene.input.keyboard.enabled = keyboardEnabled ?? true;
    scene.events.off(Phaser.Scenes.Events.SHUTDOWN, close);
    previous?.focus();
  };
  if (options.closeButton !== false) header.append(icon('close', t('close'), close));
  dialog.append(header);
  const body = document.createElement('div'); body.className = 'dialog-body'; dialog.append(body);
  build(body, close);
  // Phaser captures global gameplay keys; keep dialog navigation inside the modal.
  dialog.addEventListener('keydown', event => {
    event.stopPropagation();
    if (event.key === 'Escape') { event.preventDefault(); close(); }
  });
  dialog.addEventListener('keyup', event => event.stopPropagation());
  dialog.addEventListener('cancel', event => { event.preventDefault(); close(); });
  document.body.append(dialog); dialog.showModal();
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, close);
}

export function showLanguages(scene: Phaser.Scene, applied: () => void): void {
  let pending: Lang = lang;
  modal(scene, t('gameLanguage'), (body, close) => {
    body.closest('dialog')?.classList.add('language-dialog');
    const description = document.createElement('p'); description.className = 'language-description';
    description.textContent = t('languageDescription'); body.append(description);
    const list = document.createElement('div'); list.className = 'language-grid'; list.setAttribute('role', 'group'); list.ariaLabel = t('language');
    const choices: HTMLButtonElement[] = [];
    for (const code of LANGS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'language-choice'; b.lang = code; b.dataset.language = code;
      b.autofocus = code === lang;
      b.style.fontFamily = fontStack(code);
      const name = document.createElement('span'); name.textContent = LANG_NAME[code];
      const mark = document.createElement('span'); mark.className = 'selection-mark'; mark.innerHTML = glyph('check');
      b.append(name, mark);
      const paint = () => choices.forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.language === pending)));
      b.onclick = () => { pending = code; audio.unlock(); audio.sfx('click'); paint(); };
      b.setAttribute('aria-pressed', String(code === pending));
      choices.push(b); list.append(b);
    }
    body.append(list);
    const footer = document.createElement('footer');
    footer.className = 'language-footer';
    const apply = icon('check', t('apply'), () => {
      const selected = pending;
      apply.disabled = true; apply.setAttribute('aria-busy', 'true');
      choices.forEach(choice => { choice.disabled = true; });
      void Promise.race([loadFonts(selected), new Promise<void>(resolve => setTimeout(resolve, 4000))]).then(() => {
        if (!body.isConnected || !scene.sys.isActive()) return;
        setLang(selected); close(); applied();
      });
    });
    apply.classList.add('confirm'); apply.dataset.action = 'apply-language'; footer.append(apply); body.append(footer);
  }, { closeButton: false });
}

export function showSettings(scene: Phaser.Scene, changed: () => void = () => {}, languageApplied: () => void = () => { scene.scene.restart(); }): void {
  modal(scene, t('settings'), (body, close) => {
    const options = document.createElement('div'); options.className = 'setting-options';
    for (const setting of (distribution.packageVersion ? ['sound'] as const : ['sound', 'vibration'] as const)) {
      const group = document.createElement('div'); group.className = 'setting-option';
      const label = document.createElement('p'); label.textContent = t(setting);
      const enabled = () => setting === 'sound' ? !audio.muted : haptics.enabled;
      const b = icon(setting, t(setting), () => {
        if (setting === 'sound') audio.setMuted(!audio.muted); else haptics.setEnabled(!haptics.enabled);
        paint(); changed();
      });
      const paint = () => {
        b.setAttribute('aria-pressed', String(enabled())); b.innerHTML = glyph(setting, !enabled());
        b.title = `${t(setting)} · ${t(enabled() ? 'on' : 'off')}`;
      };
      b.dataset.setting = setting; paint(); group.append(label, b); options.append(group);
    }
    body.append(options);
    const scenery = document.createElement('button');
    scenery.type = 'button'; scenery.className = 'settings-language'; scenery.dataset.setting = 'scenery-motion';
    // Native system fallback covers this DOM-only label without expanding the game font atlas.
    scenery.style.fontFamily = 'system-ui, sans-serif';
    const paintScenery = () => {
      const enabled = save.sceneryMotion !== false;
      scenery.textContent = `${sceneryLabels[lang]} · ${t(enabled ? 'on' : 'off')}`;
      scenery.setAttribute('aria-pressed', String(enabled));
    };
    scenery.onclick = () => {
      save.sceneryMotion = save.sceneryMotion === false; persist(); paintScenery();
      scene.events.emit('scenery-motion-changed'); changed();
    };
    paintScenery(); body.append(scenery);
    const languageButton = document.createElement('button'); languageButton.type = 'button';
    languageButton.className = 'settings-language'; languageButton.dataset.action = 'change-language';
    const languageLabel = document.createElement('span'); languageLabel.textContent = t('gameLanguage');
    const languageValue = document.createElement('strong'); languageValue.textContent = LANG_NAME[lang] + ' ›';
    languageButton.append(languageLabel, languageValue);
    languageButton.onclick = () => { audio.sfx('click'); close(); showLanguages(scene, languageApplied); };
    body.append(languageButton);
    if (gameCenter.supported) {
      const achievements = document.createElement('button');
      achievements.type = 'button'; achievements.className = 'settings-language';
      achievements.dataset.action = 'game-center'; achievements.textContent = 'Game Center';
      const status = document.createElement('p'); status.setAttribute('role', 'status');
      achievements.onclick = () => {
        achievements.disabled = true; audio.sfx('click');
        void gameCenter.open().then(ok => {
          if (!achievements.isConnected) return;
          achievements.disabled = false; status.textContent = ok ? '' : t('storeUnavailable');
        });
      };
      body.append(achievements, status);
    }
    body.closest('dialog')?.classList.add('settings-dialog');
    if (!distribution.packageVersion) {
    const links = document.createElement('nav'); links.className = 'settings-links';
    for (const [key, url] of [
      ['terms', distribution.channel === 'line' ? 'https://www.comino.co.jp/terms' : 'https://www.comino.app/girl-service'],
      ['privacyPolicy', distribution.channel === 'line' ? 'https://www.comino.co.jp/privacy' : 'https://www.comino.app/girl-privacy'],
      ['support', distribution.channel === 'line' ? 'https://comino.co.jp/neon-trickster/' : 'https://www.comino.app/contactus'],
    ] as const) {
      const link = document.createElement('button'); link.type = 'button'; link.textContent = t(key);
      link.dataset.action = key;
      link.onclick = () => { audio.unlock(); audio.sfx('click'); void Browser.open({ url }).catch(() => { link.textContent = t('storeUnavailable'); }); };
      links.append(link);
    }
    body.append(links);
    if (distribution.channel === 'line') {
      const disclosure = document.createElement('section'); disclosure.className = 'line-ad-disclosure'; disclosure.lang = 'ja';
      const description = document.createElement('p');
      description.textContent = 'LINEヤフー広告の表示時には、LINEヤフーが利用者情報を取得し、同社のプライバシーポリシーに従って利用します。情報利用の停止はオプトアウトページで設定できます。';
      const adLinks = document.createElement('nav'); adLinks.className = 'settings-links'; adLinks.ariaLabel = t('adsPrivacy');
      for (const [action, label, url] of [
        ['ly-privacy', 'LINEヤフーのプライバシーポリシー', 'https://www.lycorp.co.jp/ja/company/privacypolicy/'],
        ['ly-optout', '広告の情報利用を停止する', 'https://btoptout.yahoo.co.jp/optout/index.html'],
      ] as const) {
        const link = document.createElement('button'); link.type = 'button'; link.textContent = label; link.dataset.action = action;
        link.onclick = () => { audio.unlock(); audio.sfx('click'); void Browser.open({ url }).catch(() => { link.textContent = t('storeUnavailable'); }); };
        adLinks.append(link);
      }
      disclosure.append(description, adLinks); body.append(disclosure);
    }
    }
    const footer = document.createElement('footer'); footer.className = 'language-footer';
    const confirm = icon('check', t('apply'), close); confirm.classList.add('confirm');
    confirm.dataset.action = 'confirm-settings'; footer.append(confirm); body.append(footer);
  }, { closeButton: false });
}

/** Product details first; only the explicit priced action opens the StoreKit sheet. */
export function showRemoveAds(scene: Phaser.Scene, changed: () => void = () => {}): void {
  if (distribution.packageVersion) return;
  modal(scene, t('removeAds'), body => {
    body.classList.add('product-details');
    body.closest('dialog')?.classList.add('remove-ads-dialog');
    const hero = document.createElement('div'); hero.className = 'product-hero';
    const badge = document.createElement('img'); badge.src = `${import.meta.env.BASE_URL}art/ui/remove-ads.svg`;
    badge.alt = ''; badge.width = 208; badge.height = 208; hero.append(badge);
    const description = document.createElement('p'); description.textContent = t('removeAdsDescription');
    description.className = 'product-benefit';
    const optional = document.createElement('p'); optional.textContent = t('optionalAdsRemain');
    optional.className = 'product-optional';
    const details = document.createElement('div'); details.className = 'product-ticket';
    const status = document.createElement('p'); status.className = 'product-status'; status.setAttribute('role', 'status');
    const actions = document.createElement('div'); actions.className = 'product-actions';
    const buy = document.createElement('button'); buy.type = 'button'; buy.dataset.action = 'buy-remove-ads';
    const restore = document.createElement('button'); restore.type = 'button'; restore.textContent = t('restorePurchases');
    restore.dataset.action = 'restore-purchases';
    const retry = document.createElement('button'); retry.type = 'button'; retry.textContent = t('retry');
    retry.dataset.action = 'retry-product';
    let loading = false;
    const paint = () => {
      body.closest('dialog')?.classList.toggle('product-owned', purchases.owned);
      const focused = document.activeElement as HTMLButtonElement | null;
      buy.hidden = purchases.owned || !purchases.displayPrice;
      buy.textContent = `${t('removeAds')} · ${purchases.displayPrice}`;
      retry.hidden = purchases.owned || !!purchases.displayPrice;
      restore.hidden = purchases.owned;
      for (const b of [buy, restore, retry]) b.disabled = loading || purchases.busy;
      // Hiding/disabling the focused action can send Escape to Phaser's global
      // capture instead of the dialog. Keep focus on a usable dialog control.
      if (focused && [buy, restore, retry].includes(focused) && (focused.hidden || focused.disabled)) {
        body.closest('dialog')?.querySelector<HTMLButtonElement>('header button')?.focus();
      }
      changed();
    };
    const load = async () => {
      loading = true; status.textContent = t('storeBusy'); paint();
      try { await purchases.init(); if (!purchases.displayPrice) await purchases.loadProduct(); }
      finally {
        loading = false;
        if (!body.isConnected) return;
        status.textContent = purchases.owned ? t('adsRemoved') : !purchases.displayPrice ? t('storeUnavailable') : '';
        paint();
      }
    };
    const transact = async (restoring: boolean) => {
      if (loading || purchases.busy) return;
      loading = true; status.textContent = t('storeBusy'); paint();
      audio.setSuspended(true);
      try {
        const result = restoring ? await purchases.restore() : await purchases.buy();
        if (!body.isConnected) return;
        status.textContent = t(purchases.owned ? 'adsRemoved' : result === 'cancelled' ? 'purchaseCancelled'
          : result === 'pending' ? 'purchasePending' : result === 'not_owned' ? 'noPurchase' : 'storeUnavailable');
      } finally {
        loading = false;
        audio.setSuspended(platform.adActive);
        if (body.isConnected) paint(); else changed();
      }
    };
    buy.onclick = () => void transact(false);
    restore.onclick = () => void transact(true);
    retry.onclick = () => void load();
    actions.append(buy, restore, retry); details.append(description, optional, status, actions); body.append(hero, details);
    paint(); void load();
  });
}
