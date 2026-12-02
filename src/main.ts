import Phaser from 'phaser';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { GameScene } from './scenes/GameScene';
import { W, H } from './sim';

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: W,
  height: H,
  backgroundColor: '#0b0e2e',
  scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
  render: { antialias: true, powerPreference: 'high-performance', pixelArt: false },
  input: { activePointers: 3, touch: { capture: true }, keyboard: { capture: [37, 38, 39, 40, 32] } },
  fps: { target: 60 },
  audio: { noAudio: true },
  banner: false,
  scene: [BootScene, MenuScene, GameScene],
});
