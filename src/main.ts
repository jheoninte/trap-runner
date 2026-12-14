import Phaser from 'phaser';
import './styles.css';
import { BootScene } from './scenes/BootScene';
import { TitleScene } from './scenes/TitleScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { W, H } from './sim';
import { audio } from './audio';
import { platform } from './platform';
import { distribution } from './distribution/profile';

window.addEventListener('neon:app-state', (event: Event) => {
  const { isActive } = (event as CustomEvent<{ isActive: boolean }>).detail;
  platform.appActive = isActive;
  audio.setBackground(!isActive || document.hidden);
});

document.addEventListener('visibilitychange', () => audio.setBackground(document.hidden || !platform.appActive));
window.addEventListener('pageshow', () => audio.setBackground(document.hidden || !platform.appActive));
// Capture gestures even when a UI control stops propagation inside Phaser.
window.addEventListener('pointerdown', () => audio.unlock(), { capture: true });
window.addEventListener('touchstart', () => audio.unlock(), { capture: true, passive: true });

// `?thumb=1` renders store thumbnails frame by frame (see submission/): keep the WebGL buffer readable and expose the game.
const THUMB = new URLSearchParams(window.location.search).has('thumb');

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#0b0e2e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  // Text needs linear sampling. Pixel textures opt into NEAREST in their art factories.
  render: { antialias: true, antialiasGL: false, roundPixels: true, powerPreference: 'high-performance', pixelArt: false, preserveDrawingBuffer: THUMB },
  input: { activePointers: 3, touch: { capture: true }, keyboard: { capture: [37, 38, 39, 40, 32] } },
  fps: { target: 60 },
  audio: { noAudio: true },
  banner: false,
  scene: [BootScene, TitleScene, MenuScene, GameScene],
});

if (THUMB || import.meta.env.DEV || (distribution.packageVersion && new URLSearchParams(location.search).has('packageReview'))) (window as unknown as { __game: Phaser.Game }).__game = game;
