import Phaser from 'phaser';
import { W, H } from './sim';

/** Expand scenery beyond the fixed UI composition; keep all UI inside the safe area. */
export function fullBleed(scene: Phaser.Scene): (image: Phaser.GameObjects.Image) => void {
  const parent = document.getElementById('game')!;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;pointer-events:none;padding:var(--safe-top,env(safe-area-inset-top,0px)) var(--safe-right,env(safe-area-inset-right,0px)) var(--safe-bottom,env(safe-area-inset-bottom,0px)) var(--safe-left,env(safe-area-inset-left,0px))';
  document.body.append(probe);
  parent.classList.add('full-bleed');
  const images: Phaser.GameObjects.Image[] = [];
  const layout = () => {
    const css = getComputedStyle(probe);
    const [top, right, bottom, left] = [css.paddingTop, css.paddingRight, css.paddingBottom, css.paddingLeft].map(parseFloat);
    const { width, height } = parent.getBoundingClientRect();
    const fit = Math.max(0.01, Math.min((width - left - right) / W, (height - top - bottom) / H));
    const vw = width / fit, vh = height / fit;
    const x = -(left + (width - left - right - W * fit) / 2) / fit;
    const y = -(top + (height - top - bottom - H * fit) / 2) / fit;
    scene.scale.setGameSize(vw, vh);
    scene.cameras.main.setRoundPixels(false).setViewport(0, 0, vw, vh).setScroll(x, y);
    for (const image of images) {
      image.setPosition(x + vw / 2, y + vh / 2);
      image.setScale(Math.max(vw / image.width, vh / image.height));
    }
  };
  layout();
  window.addEventListener('resize', layout);
  window.visualViewport?.addEventListener('resize', layout);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
    window.removeEventListener('resize', layout);
    window.visualViewport?.removeEventListener('resize', layout);
    probe.remove();
    parent.classList.remove('full-bleed');
    scene.scale.setGameSize(W, H);
    scene.scale.refresh();
  });
  return image => { images.push(image); layout(); };
}
