import Phaser from 'phaser';
import { W, H } from './sim';
import { PLACE_POLISH, placeStyle, colorTileBody, isPlaceEntrance, isPlaceFinale, type PlacePolishSettings } from './place-style';
import { sceneryMotionEnabled } from './scenery-motion';

const TILE_KEYS = ['tile', 'tile_core', 'tile_crumble', 'tile_hidden', 'tile_disap', 'tile_faller', 'tile_ghost', 'tile_trap'];
const materialCache = new WeakMap<Phaser.Textures.Texture, { body: number; source: Phaser.Textures.Texture }>();

/** Scene-owned scenery. It deliberately has no World/Level reference. */
export class PlaceDressing {
  readonly style;
  private tiles = new Map<string, string>();
  private glows: Phaser.Tweens.Tween[] = [];
  private props = 0;
  private landmark?: Phaser.GameObjects.Graphics;
  private arrival?: Phaser.GameObjects.Image;
  private celebrated = false;

  constructor(private scene: Phaser.Scene, private index: number, private reduced: boolean,
    private settings: PlacePolishSettings = PLACE_POLISH) {
    this.style = placeStyle(index);
    if (settings.materials) this.prepareTiles();
  }

  private prepareTiles(): void {
    for (const key of TILE_KEYS) {
      const source = this.scene.textures.get(key), target = `place-${key}`;
      if (this.scene.textures.exists(target)) {
        const stamp = materialCache.get(this.scene.textures.get(target));
        if (stamp?.body === this.style.body && stamp.source === source) { this.tiles.set(key, target); continue; }
        this.scene.textures.remove(target);
      }
      const image = source.getSourceImage() as HTMLCanvasElement;
      const texture = this.scene.textures.createCanvas(target, image.width, image.height);
      if (!texture) continue;
      const c = texture.getContext(); c.drawImage(image, 0, 0);
      const pixels = c.getImageData(0, 0, image.width, image.height);
      colorTileBody(pixels.data, image.width, image.height, this.style.body);
      c.putImageData(pixels, 0, 0); texture.refresh(); texture.setFilter(Phaser.Textures.FilterMode.NEAREST);
      materialCache.set(texture, { body: this.style.body, source }); this.tiles.set(key, target);
    }
  }
  tile(key: string): string { return this.tiles.get(key) ?? key; }

  private art(x: number, y: number, depth: number): Phaser.GameObjects.Graphics | undefined {
    if (!this.settings.props || this.props >= this.settings.maxProps) return;
    this.props++;
    return this.scene.add.graphics().setPosition(x, y).setDepth(depth).setName('place-prop')
      .setData('theme', this.style.theme.id);
  }

  ceiling(x: number, y: number, column: number): boolean {
    if (!this.settings.props || this.style.theme.id === 'crystal') return false;
    const g = this.art(x, y, 3); if (!g) return true;
    const { theme, light } = this.style;
    const variant = ((this.style.seed ^ Math.imul(column + 1, 31)) >>> 0) % 3;
    const length = 38 + variant * 9;
    g.setData('variant', variant);
    g.lineStyle(2, 0x45505b, 0.7).lineBetween(0, 0, 0, length);
    if (theme.id === 'foundry') {
      g.fillStyle(0x332b2b).fillRect(-12, length - 7, 24, 24);
      g.lineStyle(2, 0x927149, 0.8).strokeRect(-12, length - 7, 24, 24);
      g.fillStyle(light, 0.55).fillRect(-7, length - 1, 14, 8);
      g.lineStyle(3, 0x655344).lineBetween(-16, 3, 16, 3);
      for (const dx of [-8, 8]) g.fillStyle(0xc29a63, 0.55).fillCircle(dx, length + 12, 1.5);
    } else if (theme.id === 'reservoir') {
      g.lineStyle(6, 0x37515a).lineBetween(0, 0, 0, length);
      g.lineStyle(2, 0x73959c, 0.7).lineBetween(-2, 0, -2, length - 4);
      g.fillStyle(0x20353f).fillRect(-8, length - 3, 16, 6);
      g.fillStyle(light, 0.5).fillEllipse(0, length + 18, 5, 9);
    } else if (theme.id === 'gravity') {
      g.fillStyle(0x342c42).fillPoints([{x:-12,y:length-7},{x:8,y:length-12},{x:15,y:length+9},{x:-7,y:length+15}],true);
      g.lineStyle(2, light, 0.5).lineBetween(-10, length - 5, 7, length - 9).lineBetween(7, length - 9, 12, length + 7);
      g.fillStyle(light, 0.45).fillRect(-4, length - 2, 5, 3);
    } else if (theme.id === 'garden') {
      g.clear().lineStyle(3, 0x5f6546, 0.85);
      g.beginPath().moveTo(0, 0).lineTo(-4, 18).lineTo(4, 36).lineTo(-2, length + 14).strokePath();
      for (const [dx,dy,dir] of [[-3,18,-1],[3,34,1],[-1,length+8,-1]]) {
        g.fillStyle(0x73815a, 0.8).fillPoints([{x:dx,y:dy},{x:dx+dir*18,y:dy-9},{x:dx+dir*22,y:dy+2},{x:dx+dir*8,y:dy+6}],true);
      }
    } else {
      g.lineStyle(2, 0x93a2b4, 0.65).strokeCircle(0, length, 14).strokeEllipse(0, length, 25, 8);
      g.fillStyle(0x8098b0, 0.6).fillRect(-2, length - 5, 4, 10);
    }
    const glow = this.scene.add.image(x, y + length + 4, 'light_halo').setDepth(3).setTint(light)
      .setScale(0.27).setAlpha(this.settings.propGlowAlpha).setBlendMode(Phaser.BlendModes.ADD).setName('place-prop-glow');
    this.glows.push(this.scene.tweens.add({ targets: glow, alpha: this.settings.propGlowLow,
      duration: this.settings.propGlowMs + variant * 210, yoyo: true, repeat: -1, paused: !sceneryMotionEnabled(this.reduced) }));
    return true;
  }

  wall(x: number, y: number, column: number): boolean {
    if (!this.settings.props || this.style.theme.id === 'crystal') return false;
    const g = this.art(x, y - 12, 4); if (!g) return true;
    const dir = column === 0 ? 1 : -1;
    if (this.style.theme.id === 'garden') {
      g.lineStyle(3, 0x626a48).lineBetween(0, 0, dir * 8, -22).lineBetween(dir * 8, -22, dir * 3, -38);
      for (const dy of [-12,-30]) g.fillStyle(0x7e8c5c,0.85).fillEllipse(dir*11,dy,18,7);
    } else {
      g.fillStyle(this.style.body).fillRoundedRect(-11,-27,22,32,3);
      g.lineStyle(2,this.style.light,0.5).strokeRoundedRect(-11,-27,22,32,3);
      g.fillStyle(this.style.light,0.55).fillCircle(0,-11,3);
      g.lineStyle(3,0x45505b).lineBetween(0,-27,dir*12,-37);
    }
    return true;
  }

  arrive(): boolean {
    if (this.arrival || !this.settings.arrivals || !isPlaceEntrance(this.index) || !sceneryMotionEnabled(this.reduced)) return false;
    // Same background over the foreground: scenery appears first within the existing fade.
    this.arrival = this.scene.add.image(W/2,H/2,'bg-visit').setDepth(28).setName('place-arrival');
    this.scene.tweens.add({ targets: this.arrival, alpha: 0, delay: this.settings.arrivalDelayMs,
      duration: this.settings.arrivalMs, ease: 'Sine.easeInOut', onComplete: () => { this.arrival?.destroy(); this.arrival=undefined; } });
    return true;
  }

  celebrate(won: boolean): boolean {
    if (!won || !this.settings.clearLandmarks || !isPlaceFinale(this.index) || this.celebrated) return false;
    this.celebrated = true;
    const { light, theme, cycle } = this.style;
    const x = cycle % 2 ? W*0.22 : W*0.78, y=H*0.24;
    const g = this.scene.add.graphics().setPosition(x,y).setDepth(1.8).setName('place-clear-landmark');
    this.landmark=g;
    if (theme.id === 'garden') {
      for(const dx of [-110,-45,35,95])g.fillStyle(light,0.4).fillPoints([{x:dx,y:-170},{x:dx+25,y:-170},{x:dx+100,y:240},{x:dx+35,y:240}],true);
    } else if (theme.id === 'reservoir') {
      for(const dy of [70,100,130])g.lineStyle(3,light,0.5).strokeEllipse(0,dy,240+dy,14);
    } else {
      for(let i=0;i<10;i++) {
        const a=i*Math.PI/5;
        g.lineStyle(5,light,0.65).lineBetween(Math.cos(a)*85,Math.sin(a)*85,Math.cos(a)*112,Math.sin(a)*112);
      }
      g.lineStyle(2,light,0.45).strokeCircle(0,0,126);
    }
    if(sceneryMotionEnabled(this.reduced)) {
      g.setAlpha(0);this.scene.tweens.add({targets:g,alpha:this.settings.landmarkAlpha,duration:this.settings.landmarkMs,ease:'Sine.easeOut'});
    } else g.setAlpha(this.settings.landmarkAlpha);
    return true;
  }

  refreshMotion(): void {
    const enabled=sceneryMotionEnabled(this.reduced);
    for(const tween of this.glows) { if(enabled)tween.resume();else tween.pause(); }
    if(!enabled&&this.arrival){this.scene.tweens.killTweensOf(this.arrival);this.arrival.destroy();this.arrival=undefined;}
    if(!enabled&&this.landmark){this.scene.tweens.killTweensOf(this.landmark);this.landmark.setAlpha(this.settings.landmarkAlpha);}
  }
  reset(): void {
    this.celebrated=false;
    if(this.landmark){this.scene.tweens.killTweensOf(this.landmark);this.landmark.destroy();this.landmark=undefined;}
  }
  destroy(): void {
    this.reset();
    if(this.arrival){this.scene.tweens.killTweensOf(this.arrival);this.arrival.destroy();this.arrival=undefined;}
    for(const tween of this.glows)tween.stop();this.glows=[];
  }
}
