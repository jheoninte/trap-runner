import Phaser from 'phaser';
import {VISUAL} from './visuals';

/** Presentation switches and starting values; independent of simulation ticks. */
export const NEON_POLISH = Object.freeze({
  motionEchoes: true, keyLinks: true, keyConfirmation: true, progressiveWarnings: true,
  playerEchoes: 5, doorEchoes: 3, keyLinksMax: 4,
  echoIntervalMs: 42, echoLifeMs: 210, echoAlpha: 0.3,
  launchSpeed: 600, linkLifeMs: 460, linkBend: 64,
  warningSteps: 6,
});
type Echo = {image: Phaser.GameObjects.Image; start: number};
type Link = {art: Phaser.GameObjects.Graphics; start: number; x: number; y: number};

/** Small scene-owned pools; snapshots never become collision or pickup targets. */
export class NeonAccents {
  private now = 0;
  private playerEchoes: Echo[] = [];
  private doorEchoes: Echo[] = [];
  private links: Link[] = [];
  private lastPlayer = -Infinity;
  private lastDoor = -Infinity;

  constructor(private scene: Phaser.Scene) {
    for (const [key, count, pool, tint] of [
      ['player', NEON_POLISH.playerEchoes, this.playerEchoes, VISUAL.surface],
      ['door', NEON_POLISH.doorEchoes, this.doorEchoes, VISUAL.goal],
    ] as const) {
      for (let i = 0; i < count; i++) {
        pool.push({image: scene.add.image(0, 0, key).setTintFill(tint)
          .setBlendMode(Phaser.BlendModes.ADD).setDepth(8).setVisible(false).setActive(false), start: -1});
      }
    }
    for (let i = 0; i < NEON_POLISH.keyLinksMax; i++) {
      this.links.push({art: scene.add.graphics().setDepth(8).setVisible(false).setActive(false), start: -1, x: 0, y: 0});
    }
  }

  private echo(pool: Echo[], source: Phaser.GameObjects.Image | Phaser.GameObjects.Container, player: boolean) {
    const previous = player ? this.lastPlayer : this.lastDoor;
    if (this.now - previous < NEON_POLISH.echoIntervalMs) return;
    const slot = pool.find(e => e.start < 0);
    if (!slot) return;
    if (player) this.lastPlayer = this.now; else this.lastDoor = this.now;
    slot.start = this.now;
    slot.image.setOrigin(0.5, player ? 27 / 48 : 0.5).setPosition(source.x, source.y)
      .setScale(source.scaleX, source.scaleY).setRotation(source.rotation)
      .setAlpha(NEON_POLISH.echoAlpha).setVisible(true).setActive(true);
  }

  sample(player: Phaser.GameObjects.Container, door: Phaser.GameObjects.Image, fastLaunch: boolean, fleeing: boolean, reduced: boolean) {
    if (reduced) { this.reset(); return; }
    if (!NEON_POLISH.motionEchoes) return;
    if (fastLaunch && player.visible) this.echo(this.playerEchoes, player, true);
    if (fleeing && door.visible) this.echo(this.doorEchoes, door, false);
  }

  collect(x: number, y: number, reduced: boolean) {
    if (reduced || !NEON_POLISH.keyLinks) return;
    const link = this.links.find(l => l.start < 0);
    if (!link) return;
    link.x = x; link.y = y; link.start = this.now;
    link.art.clear().setVisible(true).setActive(true);
  }

  update(delta: number, targetX: number, targetY: number) {
    if (this.scene.time.paused) return;
    this.now += Math.max(0, delta) * this.scene.time.timeScale;
    for (const pool of [this.playerEchoes, this.doorEchoes]) for (const echo of pool) {
      if (echo.start < 0) continue;
      const t = Math.min(1, (this.now - echo.start) / NEON_POLISH.echoLifeMs);
      echo.image.setAlpha(NEON_POLISH.echoAlpha * (1 - t) ** 2);
      if (t === 1) {echo.start = -1; echo.image.setVisible(false).setActive(false);}
    }
    for (const link of this.links) {
      if (link.start < 0) continue;
      const t = (this.now - link.start) / NEON_POLISH.linkLifeMs;
      if (t >= 1) {link.start = -1; link.art.clear().setVisible(false).setActive(false); continue;}
      // Three short comet strokes, rather than a line that resembles a beam or platform.
      // The endpoint follows the displayed goal, including its fleeing arc.
      const dx = targetX - link.x, dy = targetY - link.y;
      const bend = Math.min(NEON_POLISH.linkBend, Math.hypot(dx, dy) * 0.2);
      const art = link.art.clear();
      for (let i = 0; i < 3; i++) {
        const p = Math.max(0, Math.min(1, t * 1.25 - i * 0.12));
        if (p <= 0 || p >= 1) continue;
        const q = Math.max(0, p - 0.075), fade = Math.sin(p * Math.PI);
        const x = link.x + dx * p, y = link.y + dy * p - Math.sin(p * Math.PI) * bend;
        const tx = link.x + dx * q, ty = link.y + dy * q - Math.sin(q * Math.PI) * bend;
        art.lineStyle(7, 0xffdf66, fade * 0.12).lineBetween(tx, ty, x, y);
        art.lineStyle(2, 0xffdf66, fade * 0.85).lineBetween(tx, ty, x, y);
        art.fillStyle(0xfff4c4, fade).fillRect(x - 2, y - 2, 4, 4);
      }
    }
  }

  reset() {
    this.now = 0; this.lastPlayer = this.lastDoor = -Infinity;
    for (const pool of [this.playerEchoes, this.doorEchoes]) for (const echo of pool) {
      echo.start = -1;
      if (echo.image.scene) echo.image.setVisible(false).setActive(false);
    }
    for (const link of this.links) {
      link.start = -1;
      if (link.art.scene) link.art.clear().setVisible(false).setActive(false);
    }
  }
}
