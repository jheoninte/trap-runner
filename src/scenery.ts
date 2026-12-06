import Phaser from 'phaser';
import { W, H } from './sim';
import { atmosphereFor, sceneryRandom, type Atmosphere } from './atmospheres';
import { drawPlaceBackdrop } from './place-art';
import { PLACE_POLISH } from './place-style';

const cachedBakes = new WeakMap<Phaser.Textures.Texture, { seed: number; mineral?: CanvasImageSource }>();
let cacheHits = 0, cacheBakes = 0;
export function sceneryCacheStats() { return { hits: cacheHits, bakes: cacheBakes }; }

// Color temperature changes within each place; the gameplay palette stays fixed.
const DEPTH_WASHES = {
  crystal: ['#163d5318', '#15535b26', '#18113152', '#34527824'],
  foundry: ['#3242541c', '#8b501d2b', '#25132350', '#ae742b2d'],
  reservoir: ['#23535c1c', '#275d512c', '#0a203a54', '#65827b28'],
  gravity: ['#333d631c', '#623b632b', '#1a14384d', '#72659030'],
  garden: ['#2548591e', '#5a63332d', '#112b3157', '#9c824335'],
  observatory: ['#24456322', '#4b55772a', '#0c173955', '#68758e2a'],
} as const;

/** Bake art/lighting once per room; no shaders or per-frame background drawing. */
export function paintScenery(c: CanvasRenderingContext2D, profile: Atmosphere, mineral?: CanvasImageSource): void {
  const { theme, depth, quiet, seed, cycle } = profile;
  const random = sceneryRandom(seed);
  const wash = c.createLinearGradient(0, 0, 0, H);
  wash.addColorStop(0, theme.top); wash.addColorStop(0.55, theme.mid); wash.addColorStop(1, theme.bottom);
  c.fillStyle = wash; c.fillRect(0, 0, W, H);
  c.save();
  // A static crop progresses into the same space; retries reproduce every pixel.
  const zoom = 1.025 + depth * 0.035 + (cycle % 3) * 0.02;
  c.translate(-(W * (zoom - 1)) * (0.2 + random() * 0.6), -(H * (zoom - 1)) * (0.2 + random() * 0.6));
  c.scale(zoom, zoom);
  drawPlaceBackdrop(c, profile, mineral);
  c.restore();
  c.fillStyle = DEPTH_WASHES[theme.id][depth]; c.fillRect(0, 0, W, H);

  // Structural foreground framing stays behind collision art and away from center.
  c.save(); c.fillStyle = theme.ink; c.strokeStyle = theme.light;
  c.lineWidth = 2; c.globalAlpha = quiet ? 0.11 : 0.22 + depth * 0.025;
  if (depth === 0) {
    // Entrance: broad doorway/ceiling framing, an open center.
    for (const x of [-50, W - 55]) { c.fillRect(x, 0, 105, H); c.fillRect(x, 0, 200, 30); }
  } else if (depth === 1) {
    // Interior: paired recessed supports.
    for (const x of [72, W - 105]) { c.fillRect(x, 0, 33, H); c.fillRect(x - 18, 120, 69, 14); }
  } else if (depth === 2) {
    // Depths: leaning outer buttresses, no platform-like horizontal edge.
    for (const side of [0, 1]) {
      c.save(); if (side) { c.translate(W, 0); c.scale(-1, 1); }
      c.beginPath(); c.moveTo(0, 0); c.lineTo(140, 0); c.lineTo(58, H); c.lineTo(0, H); c.closePath(); c.fill(); c.restore();
    }
  } else {
    // Core: the place's landmark appears far behind the route, high on one side.
    const x = cycle % 2 ? W * 0.22 : W * 0.78, y = H * 0.24;
    c.save(); c.translate(x, y);
    if (theme.id === 'foundry' || theme.id === 'gravity' || theme.id === 'observatory') {
      for (const radius of [88, 104, 128]) { c.beginPath(); c.ellipse(0, 0, radius, theme.id === 'gravity' ? radius * 0.45 : radius, -0.35, 0, Math.PI * 2); c.stroke(); }
    } else if (theme.id === 'garden') {
      c.beginPath(); c.ellipse(0, 90, 145, 210, 0, Math.PI, 0); c.stroke();
      for (const dx of [-80, 0, 80]) { c.beginPath(); c.moveTo(dx, -70); c.lineTo(dx * 0.6, 190); c.stroke(); }
    } else if (theme.id === 'reservoir') {
      for (const dx of [-70, 0, 70]) { c.fillRect(dx, -120, 20, 300); c.beginPath(); c.ellipse(dx + 10, 180, 50, 9, 0, 0, Math.PI * 2); c.stroke(); }
    } else {
      c.beginPath(); c.moveTo(-60, 100); c.lineTo(-25, -130); c.lineTo(40, -70); c.lineTo(65, 95); c.closePath(); c.fill(); c.stroke();
    }
    c.restore();
  }
  c.restore();

  // Broad light direction changes by depth. No narrow beams that resemble lasers.
  const lightX = [W * 0.12, W * 0.88, W * 0.5, W * 0.76][depth];
  const light = c.createRadialGradient(lightX, 0, 0, lightX, 0, H * 0.95);
  light.addColorStop(0, theme.light + (quiet ? '12' : ['28', '24', '16', '38'][depth])); light.addColorStop(1, theme.light + '00');
  c.fillStyle = light; c.fillRect(0, 0, W, H);
  // Gameplay remains the highest-contrast layer, including the upper HUD.
  const veil = c.createLinearGradient(0, 0, 0, H);
  veil.addColorStop(0, '#050916a8'); veil.addColorStop(0.2, '#05091620');
  veil.addColorStop(0.55, quiet ? '#05091665' : '#0509163c'); veil.addColorStop(1, '#05091670');
  c.fillStyle = veil; c.fillRect(0, 0, W, H);
}

export function ensureScenery(scene: Phaser.Scene, key: string, levelIndex: number): Atmosphere {
  const profile = atmosphereFor(levelIndex);
  const mineral = scene.textures.exists('concept-crystal') ? scene.textures.get('concept-crystal').getSourceImage() as HTMLImageElement : undefined;
  if (PLACE_POLISH.cache && scene.textures.exists(key)) {
    const stamp = cachedBakes.get(scene.textures.get(key));
    if (stamp?.seed === profile.seed && stamp.mineral === mineral) { cacheHits++; return profile; }
  }
  // Only one replaceable gameplay bake, even after hundreds of scene restarts.
  if (scene.textures.exists(key)) scene.textures.remove(key);
  const texture = scene.textures.createCanvas(key, W, H);
  if (texture) {
    paintScenery(texture.getContext(), profile, mineral);
    texture.refresh(); texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
    cachedBakes.set(texture, { seed: profile.seed, mineral }); cacheBakes++;
  }
  return profile;
}
