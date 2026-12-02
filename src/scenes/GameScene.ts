import Phaser from 'phaser';
import { LEVELS, LevelMeta } from '../levels';
import {
  World, Level, TILE, W, H, PW, PH, COLS, EV, KIND, DT, moverX, DISAP_PERIOD, DISAP_VISIBLE, Input, Zone, HS_ARM, RUN_FRAMES, Z_WARN, zX, qDelay,
} from '../sim';
import { COL, ensureBackdrop } from '../art';
import { CHAPTERS, chapterOf } from '../chapters';
import { audio } from '../audio';
import { clip } from '../clip';
import { haptics } from '../haptics';
import { poki } from '../poki';
import { save, persist } from '../save';
import { t, lang, FONT } from '../i18n';
import { text, button, iconButton, drawPauseIcon, drawSoundIcon, drawMenuIcon, addVideoIcon } from '../ui';

type State = 'ready' | 'play' | 'dead' | 'paused' | 'win' | 'break' | 'panel';

/** The [Skip level (ad)] button appears in the pre-run screen after this many deaths on a level. */
const SKIP_AFTER_DEATHS = 3;
/** `?thumb=1` hides every HUD element: used only to record clean store thumbnails. */
const THUMB_MODE = new URLSearchParams(window.location.search).has('thumb');
/** A fuller "tough one?" panel (retry / peek / skip / save clip) interrupts the auto-respawn this often. */
const TROUBLE_PANEL_EVERY = 6;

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
  private exitImg!: Phaser.GameObjects.Image;
  private exitGlow!: Phaser.GameObjects.Image;
  private fakeSprites: Phaser.GameObjects.Image[] = [];
  private kSprites: Phaser.GameObjects.Image[] = [];
  private zSprites: { spike: Phaser.GameObjects.Image; warn: Phaser.GameObjects.Text }[] = [];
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
  private peekBtn!: Phaser.GameObjects.Container;
  private skipBtn!: Phaser.GameObjects.Container;
  private offerClose!: Phaser.GameObjects.Container;
  private offersDismissed = false;
  // tombstones: every non-fall death leaves a solid block on the spot (max meta.tombs per level)
  private tomb = new Uint8Array(COLS * 18);
  private tombOrder: number[] = [];
  private tombSprites = new Map<number, Phaser.GameObjects.Image>();
  private tombsMade = 0;
  private peeked = false;

  constructor() { super('Game'); }

  init(data: { index: number }): void {
    this.idx = data.index ?? 0;
  }

  create(): void {
    this.alive = true;
    audio.playSynth();
    this.time.timeScale = 1; this.tweens.timeScale = 1;
    this.state = 'ready';
    this.acc = 0; this.deaths = 0; this.frames = 0; this.tombsMade = 0;
    this.jumpPrev = false; this.jumpQueued = false;
    this.touch = { left: false, right: false, jump: false };
    this.cellSprites.clear(); this.hsSprites = []; this.fakeSprites = []; this.kSprites = []; this.zSprites = []; this.moverSprites = []; this.fallerSprites = []; this.zoneIcons = [];
    this.panel = undefined;
    this.peeked = false;
    this.offersDismissed = false;
    this.tomb = new Uint8Array(COLS * 18); this.tombOrder = []; this.tombSprites = new Map();
    this.sx = 1; this.sy = 1; this.lastRev = false;

    this.meta = LEVELS[this.idx];
    this.lv = new Level(this.meta.def);
    this.reveal = new Uint8Array(COLS * 18);
    this.world = new World(this.lv, this.reveal, this.tomb);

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
    const ch = chapterOf(this.idx);
    ensureBackdrop(this, `bg_c${ch}`, CHAPTERS[ch]);
    this.add.image(W / 2, H / 2, `bg_c${ch}`).setDepth(0);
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
      if (k === KIND.SOLID) { this.add.image(x, y, 'tile').setDepth(5); continue; }
      const key = k === KIND.CRUMBLE ? 'tile_crumble' : k === KIND.HIDDEN ? 'tile_hidden' : k === KIND.DISAP ? 'tile_disap'
        : k === KIND.GHOST ? 'tile_ghost' : (k === KIND.TRAP || k === KIND.QDROP) ? 'tile_trap' : 'tile_faller';
      const img = this.add.image(x, y, key).setDepth(k === KIND.FALLER ? 8 : 5);
      if (k === KIND.HIDDEN) img.setAlpha(0.05);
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
    this.exitGlow = eg;
    this.exitImg = this.add.image(e.x + TILE / 2, e.y + TILE / 2, 'door').setDepth(7);
    lv.fakes.forEach((f) => {
      this.fakeSprites.push(this.add.image(f.x + TILE / 2, f.y + TILE / 2, 'door_fake').setDepth(7));
      this.add.image(f.x + TILE / 2, f.y + TILE / 2, 'glow').setTint(0xb6ff3a).setAlpha(0.35).setBlendMode(Phaser.BlendModes.ADD).setScale(1.3).setDepth(6);
    });
    // 'k' doors: indistinguishable from the real exit on purpose (touching one springs the trap)
    lv.kdoors.forEach((d) => {
      this.kSprites.push(this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'door').setDepth(7));
      this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'glow').setTint(COL.green).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    });
    // 'd' doors: look exactly like the exit
    lv.backDoors.forEach((d) => {
      this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'door').setDepth(7);
      this.add.image(d.x + TILE / 2, d.y + TILE / 2, 'glow').setTint(COL.green).setAlpha(0.5).setBlendMode(Phaser.BlendModes.ADD).setScale(1.4).setDepth(6);
    });
    // flying spikes
    lv.zspikes.forEach((z) => {
      const spike = this.add.image(0, 0, 'spike').setAngle(z.dir < 0 ? -90 : 90).setDepth(6).setVisible(false);
      const warn = text(this, 0, 0, '!', 40, '#ff4d5e', '#ff4d5e').setDepth(29).setVisible(false);
      this.zSprites.push({ spike, warn });
    });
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

    text(this, W - 24, H - 22, t('title'), 18, '#9fb4ff', undefined, false).setOrigin(1, 0.5).setAlpha(0.55).setDepth(31); // watermark for shared clips

    this.peekBtn = button(this, W / 2, 112, 340, 46, t('peekAd'), () => {
      if (this.state !== 'ready') return;
      void this.peekWithAd(false);
    }, COL.yellow, 20).setDepth(30);
    addVideoIcon(this, this.peekBtn, 340);

    this.skipBtn = button(this, W / 2, 168, 340, 46, t('skipAd'), () => {
      if (this.state !== 'ready') return;
      void this.skipWithAd();
    }, COL.magenta, 20).setDepth(30);
    addVideoIcon(this, this.skipBtn, 340);

    // close button: hides both ad offers for the rest of this level
    this.offerClose = button(this, W / 2 + 214, 112, 48, 46, 'X', () => {
      this.offersDismissed = true;
    }, COL.red, 22).setDepth(30);

    iconButton(this, W - 50, 44, drawPauseIcon, () => this.togglePause()).setDepth(30);
    iconButton(this, W - 202, 44, drawMenuIcon, () => { if (this.state !== 'break') this.toMenu(); }).setDepth(30);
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
    kb.on('keydown-R', () => this.quickRestart());
    kb.on('keydown-ESC', () => this.togglePause());
    kb.on('keydown-P', () => this.togglePause());
    kb.on('keydown', () => { audio.unlock(); if (this.state === 'ready') this.beginPlay(); });

    this.input.addPointer(2);
    this.input.on('pointerdown', () => {
      audio.unlock();
      // while the ad offers are on screen, taps on empty space must not start the run (and hide them)
      if (this.state === 'ready' && !this.offersShown()) this.beginPlay();
    });

    if (this.sys.game.device.input.touch) {
      // Big invisible thumb zones (easy to hit, nothing drawn over the play area) + small glyphs sitting
      // in the floor strip at the bottom, which is solid decoration anyway.
      const mk = (x0: number, y0: number, w: number, h: number, key: string, gx: number, gscale: number, flag: 'left' | 'right' | 'jump') => {
        const glyph = this.add.image(gx, 680, key).setDepth(32).setAlpha(0.5).setScale(gscale);
        const zone = this.add.zone(x0, y0, w, h).setOrigin(0, 0).setDepth(32).setInteractive();
        const press = () => {
          if (!this.touch[flag]) { this.touch[flag] = true; if (flag === 'jump') haptics.tap(); }
          glyph.setAlpha(0.95).setScale(gscale * 0.9);
        };
        const release = () => { this.touch[flag] = false; glyph.setAlpha(0.5).setScale(gscale); };
        zone.on('pointerdown', press);
        zone.on('pointerover', (p: Phaser.Input.Pointer) => { if (p.isDown) press(); });   // sliding a thumb between zones keeps working
        zone.on('pointerup', release); zone.on('pointerout', release); zone.on('pointerupoutside', release);
      };
      mk(0, 300, 230, 420, 'btn_left', 110, 0.62, 'left');
      mk(230, 300, 230, 420, 'btn_right', 340, 0.62, 'right');
      mk(780, 240, 500, 480, 'btn_jump', W - 110, 0.7, 'jump');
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

  /** True while at least one ad-offer button is on screen. */
  private offersShown(): boolean {
    return this.state === 'ready' && !this.offersDismissed && (!this.peeked || this.deaths >= SKIP_AFTER_DEATHS);
  }

  /** R: instantly restart the attempt (no ad, no death counted) and start running right away. */
  private quickRestart(): void {
    if (this.state !== 'play' && this.state !== 'ready') return;
    if (this.state === 'play') poki.gameplayStop();
    void clip.stop();
    this.world.reset();
    this.acc = 0; this.frames = 0; this.jumpQueued = false; this.resumeMode = false;
    this.syncWorld(16);
    this.state = 'ready';
    this.beginPlay();
  }

  private beginPlay(): void {
    if (this.state !== 'ready') return;
    this.state = 'play';
    if (this.resumeMode) clip.resume(); else clip.start(this.game.canvas);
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
    const offers = this.state === 'ready' && !this.offersDismissed;
    this.peekBtn.setVisible(offers && !this.peeked);
    this.skipBtn.setVisible(offers && this.deaths >= SKIP_AFTER_DEATHS);
    this.offerClose.setVisible(this.offersShown());
    // after a few deaths the trap-vision button bounces to catch the eye
    this.peekBtn.setScale(this.deaths >= SKIP_AFTER_DEATHS ? 1 + 0.05 * Math.abs(Math.sin(this.time.now / 220)) : 1);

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
    if (THUMB_MODE) for (const o of this.children.list) { const d = (o as Phaser.GameObjects.Image).depth; if (d >= 30 && d <= 45) (o as Phaser.GameObjects.Image).setVisible(false); }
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
        case EV.POP: haptics.warn(); audio.sfx('pop'); this.cameras.main.shake(90, 0.004); break;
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
        case EV.RUN:
          haptics.bump(); audio.sfx('pop'); this.cameras.main.shake(120, 0.006);
          this.burst(this.lv.exit.x + TILE / 2, this.lv.exit.y + TILE / 2, COL.green, 18, 220);
          break;
        case EV.TRAP: haptics.warn(); audio.sfx('crumble'); break;
        case EV.ZFIRE: haptics.warn(); audio.sfx('pop'); break;
        case EV.TRIP: {
          haptics.bump();
          // the fake finish: announce it, then the floor goes
          if (this.lv.kdoors.length) {
            audio.sfx('win');
    haptics.win();
            const msg = text(this, W / 2, 230, t('theEnd'), 64, '#ffffff', '#ffd23f').setDepth(35).setScale(0.6);
            this.tweens.add({ targets: msg, scale: 1, duration: 240, ease: 'Back.easeOut' });
            this.tweens.add({ targets: msg, alpha: 0, delay: 1100, duration: 400, onComplete: () => msg.destroy() });
          } else {
            this.cameras.main.shake(220, 0.006);
            audio.sfx('thud');
          }
          break;
        }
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
    const pcx = w.x + PW / 2, pcy = w.y + PH / 2;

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
      } else if (k === KIND.GHOST) {
        // shimmer always; flicker + jitter harder as the player approaches
        const near = Math.abs(bx - pcx) < 150 && Math.abs(by - pcy) < 150;
        const ph = this.time.now / 1000 + i;
        let a = 0.88 + Math.sin(ph * 3) * 0.07;
        if (near && Math.floor(this.time.now / 70 + i) % 5 === 0) a = 0.45;
        img.setAlpha(a).setPosition(bx + (near ? Math.sin(this.time.now / 25 + i) * 1.2 : 0), by);
      } else if (k === KIND.HIDDEN) {
        const target = this.reveal[i] ? 1 : 0.05 + 0.03 * Math.sin(this.time.now / 400 + i);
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
      // tremble when the player walks near, before it actually drops
      const fx = f.col * TILE + TILE / 2;
      const near = st === 0 && Math.abs(pcx - fx) < 150 && pcy > (f.row + 1) * TILE;
      img.setX(fx + (near ? Math.sin(this.time.now / 22) * 1.6 : 0));
      if (st === 1) img.setTint(0xff9aa5); else img.clearTint();
    });

    // fleeing exit: hops from its start cell to the destination, arcing over the player's head
    if (lv.runDest.length) {
      const st = w.runStage;
      const from = st <= 1 ? lv.exit : lv.runDest[st - 2];
      const to = st === 0 ? lv.exit : lv.runDest[st - 1];
      const moving = st > 0 && w.runT < RUN_FRAMES;
      const p = st === 0 ? 0 : Math.min(1, w.runT / RUN_FRAMES);
      const ease = 1 - (1 - p) * (1 - p);
      const x = from.x + TILE / 2 + (to.x - from.x) * ease;
      const y = from.y + TILE / 2 + (to.y - from.y) * ease - Math.sin(p * Math.PI) * 90;
      const restX = to.x + TILE / 2;
      const wobble = !moving && st < lv.runDest.length && Math.abs(pcx - restX) < 220 ? Math.sin(this.time.now / 30) * 1.2 : 0;
      this.exitImg.setPosition(x + wobble, y).setAngle(moving ? p * 360 : 0);
      this.exitGlow.setPosition(x, y);
    }

    // trapdoors / tripwire floor: shake just before they go, then vanish
    lv.trapCells.forEach((i) => {
      const img = this.cellSprites.get(i);
      if (!img) return;
      const tt = w.trapT[i], d = lv.trapDelay[i];
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      img.setVisible(tt < d).setPosition(bx + (tt > 0 ? Math.sin(tt * 3.1) * 2.4 : 0), by + (tt > 0 ? tt * 0.6 : 0));
    });
    lv.qCells.forEach((i) => {
      const img = this.cellSprites.get(i);
      if (!img) return;
      const d = qDelay(lv.qMode[i], i % COLS);
      const bx = (i % COLS) * TILE + TILE / 2, by = Math.floor(i / COLS) * TILE + TILE / 2;
      const shaking = w.tripped >= 0 && w.tripped > d - 12;
      img.setVisible(w.tripped < d).setPosition(bx + (shaking ? Math.sin(w.t * 2.7) * 2.2 : 0), by);
    });

    // flying spikes: warning flash at the edge they come from, then the spike itself
    lv.zspikes.forEach((z, k) => {
      const zi = this.zSprites[k];
      const t0 = w.zt[k];
      const warn = t0 >= 0 && t0 < Z_WARN;
      const edgeX = z.dir < 0 ? W - 36 : 36;
      zi.warn.setPosition(edgeX, z.row * TILE + 26).setVisible(warn).setAlpha(Math.floor(t0 / 4) % 2 ? 1 : 0.4);
      zi.spike.setVisible(t0 >= Z_WARN).setPosition(zX(z.dir, Math.max(t0, 0)) + 18, z.row * TILE + 26);
      if (t0 < Z_WARN) zi.spike.setVisible(false);
    });

    // a level with a fake finish hides its real door until the floor goes (it appears as you fall)
    if (lv.kdoors.length) {
      const shown = w.tripped >= 0;
      this.exitImg.setVisible(shown); this.exitGlow.setVisible(shown);
    }

    // tripwire doors fade once tripped
    this.kSprites.forEach((s) => s.setAlpha(w.tripped >= 0 ? Math.max(0, 1 - w.tripped / 20) : 1));

    // fake exits: a nervous twitch when the player is near
    lv.fakes.forEach((f, k) => {
      const near = Math.abs(pcx - (f.x + TILE / 2)) < 130;
      this.fakeSprites[k].setX(f.x + TILE / 2 + (near ? Math.sin(this.time.now / 40) * 1.4 : 0))
        .setAlpha(near && Math.floor(this.time.now / 90) % 4 === 0 ? 0.6 : 1);
    });

    // popping spikes
    lv.hspikes.forEach((hs, k) => {
      const s = w.hspike[k];
      const img = this.hsSprites[k];
      if (s < 0) {
        // faint hairline tip + flicker as a tell when the player is close
        const near = Math.abs(pcx - (hs.col * TILE + TILE / 2)) < 170;
        img.setAlpha(near ? 0.1 + 0.1 * Math.abs(Math.sin(this.time.now / 90)) : 0.05).setScale(1, 0.12);
        img.setY(hs.row * TILE + TILE / 2 + (hs.flip ? -1 : 1) * 17);
        return;
      }
      const p = Math.min(1, s / HS_ARM);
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
    haptics.death();
    const w = this.world;
    this.cameras.main.shake(220, 0.012);
    this.cameras.main.flash(120, 255, 70, 90);
    this.burst(w.x + PW / 2, w.y + PH / 2, COL.mint, 30, 340);
    this.burst(w.x + PW / 2, w.y + PH / 2, COL.red, 14, 260);
    this.syncWorld(16);

    // short-form moment: slow-mo + a taunt that names what just killed you (this is what ends up in the clip)
    const taunt = text(this, W / 2, 190, this.tauntFor(w.deathCause), 52, '#ffb3dc', '#ff3da6').setDepth(35).setScale(0.5);
    this.tweens.add({ targets: taunt, scale: 1, duration: 260, ease: 'Back.easeOut' });
    this.time.timeScale = 0.35; this.tweens.timeScale = 0.35;
    this.time.delayedCall(190, () => {          // ~0.55s of real time at 0.35x: quick respawn, still a readable beat
      void (async () => {
        this.time.timeScale = 1; this.tweens.timeScale = 1;
        taunt.destroy();
        const stopped = clip.stop();  // end the clip here, before any ad break or restart screen
        if (!this.alive) return;
        this.leaveTombstone();
        const trouble = this.deaths >= TROUBLE_PANEL_EVERY && this.deaths % TROUBLE_PANEL_EVERY === 0;
        if (trouble) {
          await stopped;              // the clip must be ready before the panel offers it
          if (!this.alive) return;
          this.showTroublePanel();
        } else {
          void this.restart(true);
        }
      })();
    });
  }

  /** A death on solid ground leaves a tombstone you can stand on next time (cap: meta.tombs per level). */
  private leaveTombstone(): void {
    const w = this.world, lv = this.lv;
    if (w.deathCause === 'void' || this.meta.tombs <= 0) return;
    const c = Math.floor((w.x + PW / 2) / TILE), r = Math.floor((w.y + PH - 1) / TILE);
    if (r < 1 || r > 16 || c < 1 || c > COLS - 2) return;
    const i = r * COLS + c;
    if (this.tomb[i] || lv.kind[i] !== KIND.NONE) return;
    const hasSpike = lv.spikes.some((s) => Math.floor(s.x / TILE) === c && Math.floor(s.y / TILE) === r)
      || lv.hspikes.some((h) => h.col === c && h.row === r);
    if (!w.solid(c, r + 1) && !hasSpike) return;                  // no bridges out of thin air
    const cellRect = { x: c * TILE, y: r * TILE, w: TILE, h: TILE };
    const hit = (b: { x: number; y: number; w: number; h: number }) =>
      cellRect.x < b.x + b.w && cellRect.x + cellRect.w > b.x && cellRect.y < b.y + b.h && cellRect.y + cellRect.h > b.y;
    if (hit(lv.exit) || lv.runDest.some(hit) || lv.kdoors.some(hit) || lv.backDoors.some(hit)) return;
    const sx = Math.floor(lv.start.x / TILE), sy = Math.floor((lv.start.y + PH - 1) / TILE);
    if (Math.abs(c - sx) <= 1 && r === sy) return;                // never entomb the spawn point
    this.tomb[i] = 1;
    this.tombOrder.push(i);
    const img = this.add.image(c * TILE + TILE / 2, r * TILE + TILE / 2 - 24, 'tomb').setDepth(6).setAlpha(0);
    this.tweens.add({ targets: img, y: r * TILE + TILE / 2, alpha: 1, duration: 260, ease: 'Bounce.easeOut' });
    this.tombSprites.set(i, img);
    haptics.thud();
    this.burst(c * TILE + TILE / 2, r * TILE + TILE / 2, 0xaab4ff, 10, 140);
    this.tombsMade++;
    if (this.tombOrder.length > this.meta.tombs) {
      const old = this.tombOrder.shift()!;
      this.tomb[old] = 0;
      const o = this.tombSprites.get(old);
      if (o) { this.tweens.add({ targets: o, alpha: 0, duration: 300, onComplete: () => o.destroy() }); this.tombSprites.delete(old); }
    }
    const msg = text(this, W / 2, 300, t('tombLeft'), 24, '#cfd8ff', '#8f99d6').setDepth(35);
    this.tweens.add({ targets: msg, alpha: 0, delay: 900, duration: 300, onComplete: () => msg.destroy() });
  }

  private tauntFor(cause: string): string {
    switch (cause) {
      case 'spike': return t('tauntSpike');
      case 'saw': return t('tauntSaw');
      case 'crush': return t('tauntCrush');
      case 'fake': return t('tauntFake');
      default: return t('tauntVoid');
    }
  }

  private async saveClip(): Promise<void> {
    const msg = t(this.tombsMade > 0 ? 'shareTextTomb' : 'shareText')
      .replace('{n}', String(this.deaths)).replace('{k}', String(this.tombsMade)).replace('{lv}', this.meta.name[lang]);
    const r = await clip.save(`neon-trickster-level${this.idx + 1}`, msg);
    if (!this.alive) return;
    const toast = text(this, W / 2, H - 90, r === 'fail' ? t('clipFail') : t('clipDone'), 26, '#ffffff', r === 'fail' ? '#ff4d5e' : '#38ff9c').setDepth(50);
    this.tweens.add({ targets: toast, alpha: 0, delay: 1400, duration: 500, onComplete: () => toast.destroy() });
  }

  private clipButton(): { label: string; color: number; fn: () => void }[] {
    return clip.supported && clip.has ? [{ label: t('clipSave'), color: COL.mint, fn: () => void this.saveClip() }] : [];
  }

  private async restart(afterDeath = false, noAd = false): Promise<void> {
    if (!this.alive) return;
    this.hidePanel();
    this.state = 'break';
    if (noAd) {
      // the player just finished a rewarded ad: don't stack an interstitial on top
    } else {
      // death-restart, replay, pause-restart: always ask. Poki decides whether an ad actually runs.
      await poki.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    }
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
    this.time.delayedCall(650, async () => {
      await clip.stop();
      if (!this.alive) return;
      this.showPanel(t('complete'), [`${t('time')}: ${secs.toFixed(1)}s     ${t('deaths')}: ${this.deaths}`, this.tombsMade > 0 ? `${t('tombs')}: ${this.tombsMade}` : '', last ? t('more') : ''], [
        last
          ? { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }
          : { label: t('next'), color: COL.green, fn: () => void this.goNext(this.idx + 1) },
        { label: t('replay'), color: COL.yellow, fn: () => void this.replay() },
        ...this.clipButton(),
        ...(last ? [] : [{ label: t('menu'), color: COL.cyan, fn: () => this.toMenu() }]),
      ]);
    });
  }

  private showTroublePanel(): void {
    this.state = 'panel';
    this.showPanel(t('tough'), [`${t('deaths')}: ${this.deaths}`], [
      { label: t('retry'), color: COL.green, fn: () => void this.restart(true) },
      ...(this.peeked ? [] : [{ label: t('peekAd'), color: COL.yellow, ad: true, fn: () => void this.peekWithAd(true) }]),
      { label: t('skipAd'), color: COL.magenta, ad: true, fn: () => void this.skipWithAd() },
      ...this.clipButton(),
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  /** Rewarded ad: outlines every hidden trap on this level (until the level is left). */
  private async peekWithAd(fromPanel: boolean): Promise<void> {
    if (this.peeked) return;
    this.hidePanel();
    this.state = 'break';
    const ok = await poki.rewardedBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    if (!this.alive) return;
    if (ok) {
      this.peeked = true;
      this.buildPeek();
      if (fromPanel) { void this.restart(false, true); return; }
      this.state = 'ready';
    } else if (fromPanel) {
      this.showTroublePanel();
    } else {
      this.state = 'ready';
    }
  }

  private buildPeek(): void {
    const lv = this.lv;
    const g = this.add.graphics().setDepth(12);
    const dashRect = (x: number, y: number, w: number, h: number, col: number) => {
      g.lineStyle(2.5, col, 1);
      for (let xx = x; xx < x + w; xx += 10) { g.lineBetween(xx, y, Math.min(xx + 5, x + w), y); g.lineBetween(xx, y + h, Math.min(xx + 5, x + w), y + h); }
      for (let yy = y; yy < y + h; yy += 10) { g.lineBetween(x, yy, x, Math.min(yy + 5, y + h)); g.lineBetween(x + w, yy, x + w, Math.min(yy + 5, y + h)); }
    };
    const cross = (cx: number, cy: number, col: number) => {
      g.lineStyle(3, col, 1);
      g.lineBetween(cx - 8, cy - 8, cx + 8, cy + 8); g.lineBetween(cx + 8, cy - 8, cx - 8, cy + 8);
    };
    const arrowDown = (cx: number, y0: number, col: number) => {
      g.lineStyle(3, col, 1);
      g.lineBetween(cx, y0, cx, y0 + 40); g.lineBetween(cx - 8, y0 + 32, cx, y0 + 42); g.lineBetween(cx + 8, y0 + 32, cx, y0 + 42);
    };
    for (let i = 0; i < lv.kind.length; i++) {
      const k = lv.kind[i];
      const x = (i % COLS) * TILE, y = Math.floor(i / COLS) * TILE;
      if (k === KIND.GHOST) { dashRect(x + 2, y + 2, TILE - 4, TILE - 4, COL.red); cross(x + TILE / 2, y + TILE / 2, COL.red); }
      else if (k === KIND.HIDDEN) dashRect(x + 2, y + 2, TILE - 4, TILE - 4, COL.purple);
      else if (k === KIND.FALLER) { dashRect(x + 2, y + 2, TILE - 4, TILE - 4, COL.orange); arrowDown(x + TILE / 2, y + TILE + 6, COL.orange); }
    }
    for (const hs of lv.hspikes) {
      const x = hs.col * TILE, y = hs.row * TILE;
      g.lineStyle(3, COL.red, 1);
      g.strokeTriangle(x + 6, y + 40, x + 20, y + 17, x + 34, y + 40);
    }
    for (const f of lv.fakes) { dashRect(f.x + 2, f.y + 2, TILE - 4, TILE - 4, COL.red); cross(f.x + TILE / 2, f.y + TILE / 2, COL.red); }
    // fleeing exit: every hop of its path, ending at the real position
    const stops = [lv.exit, ...lv.runDest];
    for (let s = 0; s < stops.length - 1; s++) {
      const a = { x: stops[s].x + TILE / 2, y: stops[s].y + TILE / 2 }, b = { x: stops[s + 1].x + TILE / 2, y: stops[s + 1].y + TILE / 2 };
      dashRect(stops[s].x + 2, stops[s].y + 2, TILE - 4, TILE - 4, COL.yellow);
      dashRect(stops[s + 1].x + 2, stops[s + 1].y + 2, TILE - 4, TILE - 4, s === stops.length - 2 ? COL.green : COL.yellow);
      g.lineStyle(3, COL.yellow, 0.9);
      const n = 14;
      for (let q = 0; q < n; q += 2) {
        const p0 = q / n, p1 = (q + 1) / n;
        g.lineBetween(a.x + (b.x - a.x) * p0, a.y + (b.y - a.y) * p0 - Math.sin(p0 * Math.PI) * 70,
          a.x + (b.x - a.x) * p1, a.y + (b.y - a.y) * p1 - Math.sin(p1 * Math.PI) * 70);
      }
    }
    for (const i of lv.trapCells) dashRect((i % COLS) * TILE + 2, Math.floor(i / COLS) * TILE + 2, TILE - 4, TILE - 4, COL.red);
    for (const i of lv.qCells) dashRect((i % COLS) * TILE + 2, Math.floor(i / COLS) * TILE + 2, TILE - 4, TILE - 4, COL.orange);
    for (const d of lv.backDoors) { dashRect(d.x + 2, d.y + 2, TILE - 4, TILE - 4, COL.yellow); cross(d.x + TILE / 2, d.y + TILE / 2, COL.yellow); }
    for (const d of lv.kdoors) { dashRect(d.x + 2, d.y + 2, TILE - 4, TILE - 4, COL.red); cross(d.x + TILE / 2, d.y + TILE / 2, COL.red); }
    for (const z of lv.zspikes) {
      const ex = z.dir < 0 ? W - 60 : 60;
      g.lineStyle(3, COL.red, 1);
      g.lineBetween(ex, z.row * TILE + 26, ex + (z.dir < 0 ? -50 : 50), z.row * TILE + 26);
      g.lineBetween(ex + (z.dir < 0 ? -50 : 50), z.row * TILE + 26, ex + (z.dir < 0 ? -38 : 38), z.row * TILE + 16);
      g.lineBetween(ex + (z.dir < 0 ? -50 : 50), z.row * TILE + 26, ex + (z.dir < 0 ? -38 : 38), z.row * TILE + 36);
    }
    this.tweens.add({ targets: g, alpha: { from: 0.55, to: 1 }, duration: 650, yoyo: true, repeat: -1 });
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
    this.deaths = 0; this.tombsMade = 0;
    this.tomb.fill(0); this.tombOrder = [];
    this.tombSprites.forEach((s) => s.destroy()); this.tombSprites.clear();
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
    clip.pause();
    poki.gameplayStop();
    this.showPanel(t('paused'), [], [
      { label: t('resume'), color: COL.green, fn: () => void this.resume() },
      { label: t('restart'), color: COL.yellow, fn: () => { this.resumeMode = false; void this.restart(); } },
      { label: t('menu'), color: COL.cyan, fn: () => this.toMenu() },
    ]);
  }

  private togglePause(): void {
    if (this.state === 'play') this.pause();
    else if (this.state === 'paused') void this.resume();
  }

  private async resume(): Promise<void> {
    if (this.state !== 'paused') return;
    this.hidePanel();
    this.state = 'break';
    // pause -> unpause is a natural stop: offer Poki the chance to show an ad before gameplay resumes
    await poki.commercialBreak(() => audio.setSuspended(true), () => audio.setSuspended(false));
    if (!this.alive) return;
    this.state = 'ready';
    this.resumeMode = true;
    this.acc = 0;
    this.setHint(t('resumeHint'), true);
  }

  private showPanel(title: string, lines: string[], buttons: { label: string; color: number; fn: () => void; ad?: boolean }[]): void {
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
      const btn = button(this, W / 2, y + 22, 420, 56, b.label, b.fn, b.color, 24);
      if (b.ad) addVideoIcon(this, btn, 420);
      c.add(btn);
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
