import Phaser from 'phaser';
import { VISUAL } from './visuals';

type Fixture = {
  source: Phaser.GameObjects.Image; tint: number; phase: number;
  halo: Phaser.GameObjects.Image; flare: Phaser.GameObjects.Image;
  shaft?: Phaser.GameObjects.Image;
};
type Pulse = { halo: Phaser.GameObjects.Image; flare: Phaser.GameObjects.Image; rays: Phaser.GameObjects.Image;
  age: number; life: number; power: number };

/** Bounded presentation lights. Sources are read only; no physics or gameplay timers live here. */
export class Radiance {
  private fixtures: Fixture[] = [];
  private pulses: Pulse[] = [];
  private motes: Phaser.GameObjects.Particles.ParticleEmitter;

  constructor(private scene: Phaser.Scene) {
    this.motes = scene.add.particles(0, 0, 'glint', {
      lifespan: { min: 240, max: 580 }, speed: { min: 55, max: 240 },
      scale: { start: 0.38, end: 0 }, alpha: { start: 0.9, end: 0 },
      rotate: { min: 0, max: 90 }, gravityY: 90, blendMode: 'ADD', emitting: false, maxAliveParticles: 72,
    }).setDepth(12);
    this.motes.reserve(72);
    for (let i = 0; i < VISUAL.budget.lightPulses; i++) {
      this.pulses.push({ halo: this.light('light_halo', 8), flare: this.light('light_flare', 12),
        rays: this.light('light_rays', 8), age: 1, life: 1, power: 0 });
    }
  }

  private light(key: string, depth: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, key).setDepth(depth).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
  }

  attach(source: Phaser.GameObjects.Image, tint: number, gate = false): void {
    // Keep room for goals when a level has many static hazards.
    if (this.fixtures.length >= VISUAL.budget.lightFixtures - (gate ? 0 : 8)) return;
    const f: Fixture = { source, tint, phase: this.fixtures.length * 1.7,
      halo: this.light('light_halo', 4), flare: this.light('light_flare', 8) };
    if (gate) f.shaft = this.light('light_shaft', 3).setOrigin(0.5, 0).setFlipY(true);
    f.halo.setTint(tint).setScale(gate?1.15:0.48);
    f.flare.setTint(tint).setScale(gate?0.56:0.24,gate?0.48:0.28);
    f.shaft?.setTint(tint).setScale(0.65,0.37);
    this.fixtures.push(f);
  }

  flash(x: number, y: number, tint: number, power = 1, celebration = false): void {
    const p = this.pulses.find(p => p.age >= p.life);
    if (!p) return;
    p.age = 0; p.life = celebration ? 620 : 270; p.power = Phaser.Math.Clamp(power, 0.3, 2.5);
    for (const img of [p.halo, p.flare, p.rays]) img.setPosition(x, y).setTint(tint).setVisible(true);
    p.rays.setVisible(celebration);
    this.motes.setParticleTint(tint);
    this.motes.explode(celebration ? 28 : Math.round(5 * p.power), x, y);
  }

  reset():void {
    if(this.motes.scene)this.motes.killAll();
    for(const p of this.pulses){p.age=p.life;for(const img of [p.halo,p.flare,p.rays])if(img.scene)img.setVisible(false);}
  }

  update(delta: number): void {
    const time = this.scene.time.now / 1000;
    for (const f of this.fixtures) {
      const s = f.source;
      // Retracted spikes retain their subtle original tell until fully extended.
      const visible = s.visible && s.alpha > 0.15 && Math.abs(s.scaleY) >= 0.99;
      f.halo.setVisible(visible);f.flare.setVisible(visible);f.shaft?.setVisible(visible);
      if(!visible)continue;
      const breath = 0.86 + 0.14 * Math.sin(time * 2 + f.phase);
      const alpha = s.alpha * breath;
      f.halo.setPosition(s.x, s.y).setAlpha(alpha * (f.shaft ? 0.4 : 0.32));
      f.flare.setPosition(s.x, s.y + (f.shaft ? 15 : 0)).setAlpha(alpha * 0.7);
      f.shaft?.setPosition(s.x, s.y - 122).setAlpha(alpha * 0.7);
    }
    for (const p of this.pulses) {
      if (p.age >= p.life) continue;
      p.age = Math.min(p.life, p.age + delta);
      const t = p.age / p.life, fade = (1 - t) ** 2;
      p.halo.setScale((0.25 + t * 1.5) * p.power).setAlpha(fade * 0.7);
      p.flare.setScale((0.2 + Math.sin(t * Math.PI) * 0.95) * p.power, 0.7 * p.power).setAlpha(fade);
      p.rays.setScale((0.6 + t * 1.6) * p.power).setAngle(t * 35).setAlpha(fade * 0.65);
      if (t === 1) for (const img of [p.halo, p.flare, p.rays]) img.setVisible(false);
    }
  }
}
