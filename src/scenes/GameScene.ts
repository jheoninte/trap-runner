import Phaser from 'phaser';
import { LEVELS, LevelMeta } from '../levels';
import {
  World, Level, TILE, W, H, PW, PH, COLS, EV, KIND, DT, moverX, DISAP_PERIOD, DISAP_VISIBLE, Input, Zone,
} from '../sim';
import { COL } from '../art';
import { audio } from '../audio';
import { poki } from '../poki';
import { save, persist } from '../save';
import { t, lang, FONT } from '../i18n';
import { text, button, iconButton, drawPauseIcon, drawSoundIcon } from '../ui';

type State = 'ready' | 'play' | 'dead' | 'paused' | 'win' | 'break' | 'panel';

const SKIP_AFTER_DEATHS = 6;

export class GameScene extends Phaser.Scene {
  private idx = 0;
  private meta!: LevelMeta;
  private lv!: Level;
  private world!: World;
  private reveal!: Uint8Array;
  private state: State = 'ready';
  private alive = true;
  private acc = 0;
  private deaths = 0;
  private frames = 0;
  private resumeMode = false;

  private cellSprites = new Map<number, Phaser.GameObjects.Image>();
  private hsSprites: Phaser.GameObjects.Image[] = [];
  private moverSprites: Phaser.GameObjects.Image[] = [];
  private fallerSprites: Phaser.GameObjects.Image[] = [];
  private zoneIcons: { img: Phaser.GameObjects.Image; zone: Zone; baseY: number; baseX: number }[] = [];
  private grid!: Phaser.GameObjects.TileSprite;

  private player!: Phaser.GameObjects.Container;
  private eyes: Phaser.GameObjects.Image[] = [];
  private aura!: Phaser.GameObjects.Image;
  private trail!: Phaser.GameObjects.Particles.ParticleEmitter;
  private sx = 1;
  private sy = 1;
  private lastRev = false;

  private keys!: Record<string, Phaser.Input.Keyboard.Key>;
  private touch = { left: false, right: false, jump: false };
  private jumpPrev = false;
  private jumpQueued = false;

  private deathText!: Phaser.GameObjects.Text;
  private hintText!: Phaser.GameObjects.Text;
  private panel?: Phaser.GameObjects.Container;
  private muteIcon!: Phaser.GameObjects.Graphics;
  private revText!: Phaser.GameObjects.Text;

  constructor() { super('Game'); }

  init(data: { index: number }): void {
    this.idx = data.index ?? 0;
  }

  create(): void {
    this.alive = true;
    this.state = 'ready';
    this.acc = 0; this.deaths = 0; this.frames = 0;
    this.jumpPrev = false; this.jumpQueued = false;
    this.touch = { left: false, right: false, jump: false };
    this.cellSprites.clear(); this.hsSprites = []; this.moverSprites = []; this.fallerSprites = []; this.zoneIcons = [];
    this.panel = undefined;
    this.sx = 1; this.sy = 1; this.lastRev = false;

    this.meta = LEVELS[this.idx];
    this.lv = new Level(this.meta.def);
    this.reveal = new Uint8Array(COLS * 18);
    this.world = new World(this.lv, this.reveal);

    this.buildBackdrop();
    this.buildZones();
    this.buildTiles();
    this.buildHazards();
    this.buildActors();
    this.buildHud();
    this.buildInput();

    this.add.image(W / 2, H / 2, 'vignette').setDepth(20);
    this.setHint(t('startHint'), true);

    const onHide = () => { if (document.hidden) this.pause(); };
    const onBlur = () => this.pause();
    const onResize = () => { if (window.innerHeight > window.innerWidth * 1.1) this.pause(); };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('blur', onBlur);
    window.addEventListener('resize', onResize);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.alive = false;
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('blur', onBlur);
      window.removeEventListener('resize', onResize);
      poki.gameplayStop();
    });
  }

  // ------------------------------------------------------------------ building
  private buildBackdrop(): void {
    this.add.image(W / 2, H / 2, 'bg').setDepth(0);
    this.grid = this.add.tileSprite(W / 2, H / 2, W, H, 'grid').setDepth(1).setAlpha(0.9);
    for (let i = 0; i < 16; i++) {
      const col = [COL.cyan, COL.magenta, COL.yellow, COL.purple][i % 4];
      const s = this.add.image(Phaser.Math.Between(60, W - 60), Phaser.Math.Between(60, H - 60), i % 3 ? 'spark' : 'square')
        .setTint(col).setAlpha(0.25).setScale(Phaser.Math.FloatBetween(0.8, 2.6)).setDepth(1);
      this.tweens.add({ targets: s, y: s.y - 120, angle: 160, alpha: 0.04, duration: Phaser.Math.Between(4000, 8000), yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    }
  }

  private buildZones(): void {
    for (const z of this.lv.zones) {
      const x = z.c0 * TILE, y = z.r0 * TILE, w = (z.c1 - z.c0 + 1) * TILE, h = (z.r1 - z.r0 + 1) * TILE;
      const color = z.type === 'g' ? COL.purple : COL.orange;
      const g = this.add.graphics().setDepth(2);
      g.fillStyle(color, 0.13).fillRect(x, y, w, h);
      g.lineStyle(2, color, 0.7);
      for (let yy = y; yy < y + h; yy += 16) g.lineBetween(x, yy, x, Math.min(yy + 8, y + h));
      for (let yy = y; yy < y + h; yy += 16) g.lineBetween(x + w, yy, x + w, Math.min(yy + 8, y + h));
      for (let xx = x; xx < x + w; xx += 16) g.lineBetween(xx, y, Math.min(xx + 8, x + w), y);
      const key = z.type === 'g' ? 'chev' : 'swap';
      const stepX = z.type === 'g' ? 60 : 110, stepY = z.type === 'g' ? 70 : 110;
      for (let xx = x + stepX / 2; xx < x + w; xx += stepX) {
        for (let yy = y + stepY / 2; yy < y + h; yy += stepY) {
          const img = this.add.image(xx, yy, key).setTint(color).setAlpha(0.35).setDepth(2);
          this.zoneIcons.push({ img, zone: z, baseX: xx, baseY: yy });
        }
      }
    }
  }

  private buildTiles(): void {
    const lv = this.lv;
    for (let i = 0; i < lv.kind.length; i++) {
      const k = lv.kind[i];
      if (k === KIND.NONE) continue;
      const x = (i % COLS) * TILE + TILE / 2, y = Math.floor(i / COLS) * TILE + TILE / 2;
      if (k === KIND.SOLID || k === KIND.GHOST) { this.add.image(x, y, 'tile').setDepth(5); continue; }
      const key = k === KIND.CRUMBLE ? 'tile_crumble' : k === KIND.HIDDEN ? 'tile_hidden' : k === KIND.DISAP ? 'tile_disap' : 'tile_faller';
      const img = this.add.image(x, y, key).setDepth(k === KIND.FALLER ? 8 : 5);
      if (k === KIND.HIDDEN) img.setAlpha(0);
      this.cellSprites.set(i, img);
    }
    lv.fallers.forEach((f) => {
      const img = this.cellSprites.get(f.row * COLS + f.col);
      if (img) this.fallerSprites.push(img);
    });
  }

  private buildHazards(): void {
    const lv = this.lv;
    lv.spikes.forEach((s, i) => {
      const col = Math.floor(s.x / TILE), row = Math.floor(s.y / TILE);
      this.add.image(col * TILE + TILE / 2, row * TILE + TILE / 2, lv.spikeFlip[i] ? 'spike_flip' : 'spike').setDepth(6);
    });
    lv.hspikes.forEach((hs) => {
      const img = this.add.image(hs.col * TILE + TILE / 2, hs.row * TILE + TILE / 2, hs.flip ? 'spike_flip' : 'spike').setDepth(6).setAlpha(0);
      this.hsSprites.push(img);
    });
    lv.movers.forEach((m) => {
      const img = this.add.image(0, m.row * TILE + 26, 'saw').setDepth(6);
      const glow = this.add.image(0, img.y, 'glow').setTint(COL.red).setAlpha(0.45).setBlendMode(Phaser.BlendModes.ADD).setScale(0.8).setDepth(6);
      this.tweens.add({ targets: img, angle: 360, duration: 500, repeat: -1 });
      img.setData('glow', glow);
      this.moverSprites.push(img);
    });
    // exit
    const e = lv.exit;
    const eg = this.add.image(e.x + TILE / 2, e.y + TILE / 2, 'glow').setTint(COL.green).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    this.tweens.add({ targets: eg, alpha: 0.4, scale: 1.7, duration: 900, yoyo: true, repeat: -1 });
    this.add.image(e.x + TILE / 2, e.y + TILE / 2, 'door').setDepth(7);
    // portals
    lv.portals.forEach((p) => {
      const key = p.pair === 0 ? (p.id === 0 ? 'portal_a' : 'portal_b') : (p.id === 0 ? 'portal_c' : 'portal_d');
      const col = p.pair === 0 ? (p.id === 0 ? COL.cyan : COL.magenta) : (p.id === 0 ? COL.yellow : COL.green);
      const cx = p.col * TILE + TILE / 2, cy = p.row * TILE + TILE / 2;
      this.add.image(cx, cy, 'glow').setTint(col).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(0.9).setDepth(6);
      const img = this.add.image(cx, cy, key).setDepth(7);
      this.tweens.add({ targets: img, angle: p.id ? -360 : 360, duration: 2200, repeat: -1 });
    });
  }

  private buildActors(): void {
    this.aura = this.add.image(0, 0, 'glow').setTint(COL.mint).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setDepth(9);
    const body = this.add.image(0, 0, 'player').setOrigin(0.5, 27 / 48);
    const eyeL = this.add.image(-6, -1, 'eye');
    const eyeR = this.add.image(6, -1, 'eye');
    this.eyes = [eyeL, eyeR];
    this.player = this.add.container(0, 0, [body, eyeL, eyeR]).setDepth(10);
    this.trail = this.add.particles(0, 0, 'spark', {
      lifespan: 320, speed: 0, scale: { start: 0.7, end: 0 }, alpha: { start: 0.5, end: 0 },
      tint: COL.mint, blendMode: 'ADD', emitting: false,
    }).setDepth(9);
    this.syncPlayer(0);
  }

  private buildHud(): void {
    const name = `${this.idx + 1}  ${this.meta.name[lang]}`;
    text(this, 24, 28, name, 26, '#ffffff', '#36e6ff').setOrigin(0, 0.5).setDepth(30);
    this.deathText = text(this, 24, 62, `${t('deaths')}: 0`, 20, '#ff9ad1', undefined, false).setOrigin(0, 0.5).setDepth(30);
    this.revText = text(this, W / 2, 56, '', 28, '#ffa347', '#ffa347').setDepth(30).setAlpha(0);

    iconButton(this, W - 50, 44, drawPauseIcon, () => this.togglePause()).setDepth(30);
    const snd = iconButton(this, W - 126, 44, (g) => { this.muteIcon = g; drawSoundIcon(g, audio.muted); }, () => {
      audio.setMuted(!audio.muted);
      drawSoundIcon(this.muteIcon, audio.muted);
    });
    snd.setDepth(30);

    this.hintText = this.add.text(W / 2, H - 34, '', {
      fontFamily: FONT, fontSize: '24px', color: '#ffffff', fontStyle: 'bold', align: 'center',
    }).setOrigin(0.5).setDepth(30).setShadow(0, 0, '#36e6ff', 12, true, true);
  }

  private buildInput(): void {
    const kb = this.input.keyboard!;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = kb.addKeys({
      left: K.LEFT, right: K.RIGHT, up: K.UP, a: K.A, d: K.D, w: K.W, space: K.SPACE, esc: K.ESC, p: K.P,
    }) as Record<string, Phaser.Input.Keyboard.Key>;
    kb.addCapture('LEFT,RIGHT,UP,DOWN,SPACE');
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown', () => { audio.unlock(); if (this.state === 'ready') this.beginPlay(); });

    this.input.addPointer(2);
    this.input.on('pointerdown', () => {
      audio.unlock();
      if (this.state === 'ready') this.beginPlay();
    });

    if (this.sys.game.device.input.touch) {
      const mk = (key: string, x: number, y: number, flag: 'left' | 'right' | 'jump') => {
        const b = this.add.image(x, y, key).setDepth(32).setAlpha(0.75).setInteractive();
        b.on('pointerdown', () => { this.touch[flag] = true; b.setScale(0.92); });
        const up = () => { this.touch[flag] = false; b.setScale(1); };
        b.on('pointerup', up); b.on('pointerout', up); b.on('pointerupoutside', up);
      };
      mk('btn_left', 120, 600, 'left');
      mk('btn_right', 280, 600, 'right');
      mk('btn_jump', W - 120, 600, 'jump');
    }
  }

  private setHint(msg: string, flash = false): void {
    this.hintText.setText(msg).setAlpha(1);
    this.tweens.killTweensOf(this.hintText);
    if (flash) this.tweens.add({ targets: this.hintText, alpha: 0.35, duration: 700, yoyo: true, repeat: -1 });
  }

  // ------------------------------------------------------------------ flow
  private readInput(): { inp: Input; any: boolean } {
    const k = this.keys;
    const left = k.left.isDown || k.a.isDown || this.touch.left;
    const right = k.right.isDown || k.d.isDown || this.touch.right;
    const jump = k.up.isDown || k.w.isDown || k.space.isDown || this.touch.jump;
    if (jump && !this.jumpPrev) this.jumpQueued = true;
    this.jumpPrev = jump;
    return { inp: { left, right, jumpDown: this.jumpQueued, jumpHeld: jump }, any: left || right || jump };
  }

  private beginPlay(): void {
    if (this.state !== 'ready') return;
    this.state = 'play';
    this.resumeMode = false;
    this.tweens.killTweensOf(this.hintText);
    this.tweens.add({ targets: this.hintText, alpha: 0, duration: 400 });
    poki.gameplayStart();
  }

  update(_time: number, delta: number): void {
    this.grid.tilePositionX += delta * 0.012;
    this.grid.tilePositionY += delta * 0.006;
    const { inp, any } = this.readInput();

    if (this.state === 'ready' && any) this.beginPlay();

    if (this.state === 'play') {
      this.acc += Math.min(delta, 50) / 1000;
      let first = true;
      while (this.acc >= DT) {
        this.acc -= DT;
        this.world.step({ ...inp, jumpDown: first ? inp.jumpDown : false });
        if (first) { this.jumpQueued = false; first = false; }
        this.frames++;
        this.processEvents();
        if (this.world.dead || this.world.won) break;
      }
      if (this.world.dead) this.onDeath();
      else if (this.world.won) this.onWin();
    } else if (this.state !== 'paused') {
      this.jumpQueued = false;
    }

    this.syncWorld(delta);
  }

  private processEvents(): void {
    const w = this.world;
    const ev = w.ev;
    for (let i = 0; i < ev.length; i += 2) {
      const code = ev[i], d = ev[i + 1];
      const cellX = (c: number) => (c % COLS) * TILE + TILE / 2;
      const cellY = (c: number) => Math.floor(c / COLS) * TILE + TILE / 2;
      switch (code) {
        case EV.JUMP:
          audio.sfx('jump'); this.sx = 0.72; this.sy = 1.32;
          this.puff(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, 5, 0x9fb4ff);
          break;
        case EV.LAND:
          audio.sfx('land'); this.sx = 1 + 0.35 * d + 0.1; this.sy = 1 - 0.3 * d - 0.05;
          this.puff(w.x + PW / 2, w.gdir === 1 ? w.y + PH : w.y, 7, 0x9fb4ff);
          break;
        case EV.CRUMBLE_START: audio.sfx('crumble'); break;
        case EV.CRUMBLE_GONE:
          audio.sfx('crumble');
          this.burst(cellX(d), cellY(d), COL.orange, 14, 160);
          break;
        case EV.POP: audio.sfx('pop'); this.cameras.main.shake(90, 0.004); break;
        case EV.REVEAL: audio.sfx('reveal'); this.burst(cellX(d), cellY(d), COL.purple, 12, 120); break;
        case EV.TELEPORT:
          audio.sfx('teleport');
          this.cameras.main.flash(160, 120, 200, 255);
          this.burst(cellX(d), cellY(d), COL.cyan, 22, 220);
          this.sx = 0.4; this.sy = 1.6;
          break;
        case EV.FLIP:
          audio.sfx('flip'); this.cameras.main.flash(140, 150, 80, 255);
          this.burst(w.x + PW / 2, w.y + PH / 2, COL.purple, 16, 200);
          break;
        case EV.REVERSE:
          audio.sfx('flip');
          this.cameras.main.flash(120, 255, 160, 70);
          break;
        case EV.FALL_START: audio.sfx('fall'); break;
        case EV.FALL_LAND:
          audio.sfx('thud'); this.cameras.main.shake(160, 0.008);
          this.burst(this.lv.fallers[d].col * TILE + TILE / 2, (this.lv.fallers[d].row + 1) * TILE + this.world.fy[d], COL.cyan, 16, 200);
          break;
        default: break;
      }
    }
    ev.length = 0;
  }

  private puff(x: number, y: number, n: number, tint: number): void {
    const e = this.add.particles(x, y, 'spark', {
      lifespan: 360, speed: { min: 30, max: 110 }, angle: { min: 200, max: 340 }, scale: { start: 0.7, end: 0 },
      alpha: { start: 0.7, end: 0 }, tint, emitting: false,
    }).setDepth(9);
    e.explode(n);
    this.time.delayedCall(500, () => e.destroy());
  }

  private burst(x: number, y: number, tint: number, n: number, speed: number): void {
    const e = this.add.particles(x, y, 'spark', {
      lifespan: { min: 350, max: 800 }, speed: { min: speed * 0.3, max: speed }, scale: { start: 1, end: 0 },
      alpha: { start: 1, end: 0 }, tint, blendMode: 'ADD', gravityY: 200, emitting: false,
    }).setDepth(11);
    e.explode(n);
    this.time.delayedCall(900, () => e.destroy());
  }

  // ------------------------------------------------------------------ rendering
  private syncWorld(delta: number): void {
    const w = this.world, lv = this.lv;

    // dynamic cells
    this.cellSprites.forEach((img, i) => {
      const k = lv.kind[i];
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      if (k === KIND.CRUMBLE) {
        const c = w.crumble[i];
        if (c >= 9999) img.setVisible(false);
        else {
          img.setVisible(true);
          if (c >= 0) img.setPosition(bx + Math.sin(c * 2.2) * 2.5, by + (c / 20) * 3).setAlpha(1 - (c / 20) * 0.5);
          else img.setPosition(bx, by).setAlpha(1);
        }
      } else if (k === KIND.HIDDEN) {
        const target = this.reveal[i] ? 1 : 0;
        img.setAlpha(img.alpha + (target - img.alpha) * Math.min(1, delta / 90));
      } else if (k === KIND.DISAP) {
        const phase = (w.t + lv.disapPhase[i]) % DISAP_PERIOD;
        const vis = phase < DISAP_VISIBLE;
        let a = vis ? 1 : 0.08;
        if (vis && phase > DISAP_VISIBLE - 28) a = Math.floor(phase / 4) % 2 ? 0.35 : 1;
        if (!vis && phase > DISAP_PERIOD - 14) a = 0.3;
        img.setAlpha(a);
      }
    });

    // falling blocks
    lv.fallers.forEach((f, k) => {
      const img = this.fallerSprites[k];
      if (!img) return;
      const st = w.fstate[k];
      img.setVisible(st !== 2);
      img.setY(f.row * TILE + TILE / 2 + w.fy[k]);
      if (st === 1) img.setTint(0xff9aa5); else img.clearTint();
    });

    // popping spikes
    lv.hspikes.forEach((hs, k) => {
      const s = w.hspike[k];
      const img = this.hsSprites[k];
      if (s < 0) { img.setAlpha(0); return; }
      const p = Math.min(1, s / 6);
      img.setAlpha(1).setScale(1, 0.2 + 0.8 * p);
      img.setY(hs.row * TILE + TILE / 2 + (hs.flip ? -1 : 1) * (1 - p) * 14);
    });

    // saws
    lv.movers.forEach((m, k) => {
      const x = moverX(m.col, w.t) + 14;
      const img = this.moverSprites[k];
      img.setX(x);
      (img.getData('glow') as Phaser.GameObjects.Image).setX(x);
    });

    // zone icons
    const tt = this.time.now / 1000;
    for (const zi of this.zoneIcons) {
      if (zi.zone.type === 'g') {
        const span = 70, off = (tt * 36) % span;
        const y = zi.baseY - off;
        const top = zi.zone.r0 * TILE;
        zi.img.setY(y < top + 4 ? y + (zi.zone.r1 - zi.zone.r0 + 1) * TILE : y);
        zi.img.setAlpha(0.18 + 0.2 * Math.abs(Math.sin(tt * 2 + zi.baseX)));
      } else {
        zi.img.setAlpha(0.15 + 0.2 * Math.abs(Math.sin(tt * 2.4 + zi.baseX * 0.02)));
      }
    }

    // reverse-controls banner
    if (w.rev !== this.lastRev) {
      this.lastRev = w.rev;
      this.revText.setText(w.rev ? '⇄  CONTROLS REVERSED' : '');
      this.tweens.killTweensOf(this.revText);
      this.revText.setAlpha(w.rev ? 1 : 0);
    }

    this.syncPlayer(delta);
  }

  private syncPlayer(delta: number): void {
    const w = this.world;
    const cx = w.x + PW / 2, cy = w.y + PH / 2;
    this.sx += (1 - this.sx) * Math.min(1, delta / 90);
    this.sy += (1 - this.sy) * Math.min(1, delta / 90);
    this.player.setPosition(cx, cy);
    this.player.setScale(this.sx, this.sy * w.gdir);
    this.player.setVisible(!w.dead);
    this.aura.setPosition(cx, cy).setVisible(!w.dead);
    const look = w.face * 1.6;
    this.eyes[0].setX(-6 + look); this.eyes[1].setX(6 + look);
    this.eyes[0].setY(-1 + (w.vy * w.gdir < -50 ? -1.5 : w.vy * w.gdir > 200 ? 1.5 : 0));
    this.eyes[1].setY(this.eyes[0].y);
    if (this.state === 'play' && Math.abs(w.vx) > 150 && w.onGround && this.frames % 3 === 0) {
      this.trail.emitParticleAt(cx - w.face * 8, w.gdir === 1 ? w.y + PH - 4 : w.y + 4, 1);
    }
  }

  // ------------------------------------------------------------------ death / win
  private onDeath(): void {
    if (this.state !== 'play') return;
    this.state = 'dead';
    poki.gameplayStop();
    this.deaths++;
    this.deathText.setText(`${t('deaths')}: ${this.deaths}`);
    audio.sfx('die');
    const w = this.world;
    this.cameras.main.shake(220, 0.012);
    this.cameras.main.flash(120, 255, 70, 90);
    this.burst(w.x + PW / 2, w.y + PH / 2, COL.mint, 30, 340);
    this.burst(w.x + PW / 2, w.y + PH / 2, COL.red, 14, 260);
    this.syncWorld(16);
    this.time.delayedCall(620, () => {
      if (!this.alive) return;
      if (this.deaths >= SKIP_AFTER_DEATHS && this.deaths % SKIP_AFTER_DEATHS === 0) this.showTroublePanel();
      else void this.restart();
    });
  }

  private async restart(): Promise<void> {
    if (!this.alive) return;
    this.hidePanel();
    this.state = 'break';
    await poki.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    if (!this.alive) return;
    this.world.reset();
    this.acc = 0; this.frames = 0; this.jumpQueued = false;
    this.syncWorld(16);
    this.state = 'ready';
    this.setHint(this.resumeMode ? t('resumeHint') : t('startHint'), true);
  }

  private onWin(): void {
    if (this.state !== 'play') return;
    this.state = 'win';
    poki.gameplayStop();
    audio.sfx('win');
    const w = this.world;
    this.cameras.main.flash(200, 120, 255, 190);
    for (let i = 0; i < 4; i++) {
      this.time.delayedCall(i * 140, () => {
        if (!this.alive) return;
        this.burst(w.x + PW / 2 + Phaser.Math.Between(-90, 90), w.y + Phaser.Math.Between(-90, 0), [COL.cyan, COL.magenta, COL.yellow, COL.green][i], 24, 320);
      });
    }
    const secs = this.frames / 60;
    const best = save.bestDeaths[this.idx];
    if (best === undefined || this.deaths < best) save.bestDeaths[this.idx] = this.deaths;
    const bt = save.bestTime[this.idx];
    if (bt === undefined || secs < bt) save.bestTime[this.idx] = secs;
    save.unlocked = Math.max(save.unlocked, Math.min(this.idx + 1, LEVELS.length - 1));
    persist();

    const last = this.idx >= LEVELS.length - 1;
    this.time.delayedCall(650, () => {
      if (!this.alive) return;
      this.showPanel(t('complete'), [`${t('time')}: ${secs.toFixed(1)}s     ${t('deaths')}: ${this.deaths}`, last ? t('more') : ''], [
        last
          ? { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }
          : { label: t('next'), color: COL.green, fn: () => void this.goNext(this.idx + 1) },
        { label: t('replay'), color: COL.yellow, fn: () => void this.replay() },
        ...(last ? [] : [{ label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }]),
      ]);
    });
  }

  private showTroublePanel(): void {
    this.state = 'panel';
    this.showPanel(t('tough'), [`${t('deaths')}: ${this.deaths}`], [
      { label: t('retry'), color: COL.green, fn: () => void this.restart() },
      { label: t('skipAd'), color: COL.magenta, fn: () => void this.skipWithAd() },
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  private async skipWithAd(): Promise<void> {
    this.hidePanel();
    this.state = 'break';
    const ok = await poki.rewardedBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    if (!this.alive) return;
    if (ok) {
      save.unlocked = Math.max(save.unlocked, Math.min(this.idx + 1, LEVELS.length - 1));
      persist();
      if (this.idx + 1 < LEVELS.length) this.scene.restart({ index: this.idx + 1 });
      else this.scene.start('Menu');
    } else {
      this.showTroublePanel();
    }
  }

  private async goNext(i: number): Promise<void> {
    this.hidePanel();
    this.state = 'break';
    await poki.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    if (!this.alive) return;
    this.scene.restart({ index: i });
  }

  private async replay(): Promise<void> {
    this.deaths = 0;
    this.deathText.setText(`${t('deaths')}: 0`);
    this.world.won = false;
    await this.restart();
  }

  private toMenu(): void {
    this.hidePanel();
    this.state = 'break';
    this.scene.start('Menu');
  }

  // ------------------------------------------------------------------ pause + panels
  private pause(): void {
    if (this.state !== 'play') return;
    this.state = 'paused';
    poki.gameplayStop();
    this.showPanel(t('paused'), [], [
      { label: t('resume'), color: COL.green, fn: () => this.resume() },
      { label: t('restart'), color: COL.yellow, fn: () => { this.resumeMode = false; void this.restart(); } },
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  private togglePause(): void {
    if (this.state === 'play') this.pause();
    else if (this.state === 'paused') this.resume();
  }

  private resume(): void {
    if (this.state !== 'paused') return;
    this.hidePanel();
    this.state = 'ready';
    this.resumeMode = true;
    this.acc = 0;
    this.setHint(t('resumeHint'), true);
  }

  private showPanel(title: string, lines: string[], buttons: { label: string; color: number; fn: () => void }[]): void {
    this.hidePanel();
    const c = this.add.container(0, 0).setDepth(40);
    const dim = this.add.rectangle(W / 2, H / 2, W, H, 0x050720, 0.62).setInteractive();
    const h = 190 + buttons.length * 68 + lines.filter(Boolean).length * 34;
    const bg = this.add.graphics();
    bg.fillStyle(0x10153f, 0.97).fillRoundedRect(W / 2 - 280, H / 2 - h / 2, 560, h, 22);
    bg.lineStyle(3, COL.cyan, 0.9).strokeRoundedRect(W / 2 - 280, H / 2 - h / 2, 560, h, 22);
    c.add([dim, bg]);
    let y = H / 2 - h / 2 + 56;
    c.add(text(this, W / 2, y, title, 44, '#ffffff', '#36e6ff'));
    y += 36;
    for (const ln of lines.filter(Boolean)) { y += 34; c.add(text(this, W / 2, y, ln, 22, '#cfd8ff', undefined, false)); }
    y += 48;
    for (const b of buttons) {
      c.add(button(this, W / 2, y + 22, 420, 56, b.label, b.fn, b.color, 24));
      y += 68;
    }
    c.setAlpha(0);
    this.tweens.add({ targets: c, alpha: 1, duration: 160 });
    this.panel = c;
  }

  private hidePanel(): void {
    this.panel?.destroy();
    this.panel = undefined;
  }
}
