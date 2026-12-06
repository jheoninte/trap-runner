/** Scenery is indexed by campaign position, independently of mechanics and save data. */
export const STAGES_PER_PLACE = 20;
export const STAGES_PER_DEPTH = 5;
export const SCENERY_THEMES = [
  { id: 'crystal', top: '#050e20', mid: '#102c46', bottom: '#234f65', light: '#80bbd0', ink: '#0b1b2c', dust: 0x9abccc },
  { id: 'foundry', top: '#190f13', mid: '#382327', bottom: '#654533', light: '#c39b68', ink: '#281b20', dust: 0xc5a17c },
  { id: 'reservoir', top: '#071b24', mid: '#153e47', bottom: '#245d64', light: '#79b9bd', ink: '#102c35', dust: 0x90b7be },
  { id: 'gravity', top: '#160e25', mid: '#332548', bottom: '#534364', light: '#b2a1cf', ink: '#221930', dust: 0xb9aec8 },
  { id: 'garden', top: '#121b1c', mid: '#293e38', bottom: '#525d46', light: '#b8b998', ink: '#202e2b', dust: 0xc1b997 },
  // Preview 101–120; later places revisit these rooms with a different composition.
  { id: 'observatory', top: '#0b1121', mid: '#212e49', bottom: '#46546a', light: '#b0bdce', ink: '#172034', dust: 0xafbfd0 },
] as const;
export type SceneryTheme = typeof SCENERY_THEMES[number];
export interface Atmosphere {
  theme: SceneryTheme;
  place: number;
  depth: number;
  cycle: number;
  quiet: boolean;
  seed: number;
  ambientCount: number;
  gridAlpha: number;
}

export function atmosphereFor(levelIndex: number): Atmosphere {
  const index = Number.isFinite(levelIndex) ? Math.max(0, Math.floor(levelIndex)) : 0;
  const place = Math.floor(index / STAGES_PER_PLACE);
  const depth = Math.floor((index % STAGES_PER_PLACE) / STAGES_PER_DEPTH);
  const quiet = index % 10 === 9;
  // Stable across scene recreation, language changes and app launches. Never uses sim RNG.
  let seed = Math.imul(index + 1, 0x9e3779b1) >>> 0;
  seed = (seed ^ (seed >>> 16)) >>> 0;
  return {
    theme: SCENERY_THEMES[place % SCENERY_THEMES.length], place, depth,
    cycle: Math.floor(place / SCENERY_THEMES.length), quiet, seed,
    ambientCount: quiet ? 3 : 7 + depth * 2,
    gridAlpha: quiet ? 0.07 : 0.12 + depth * 0.025,
  };
}

export function sceneryRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => { state = (Math.imul(state, 1664525) + 1013904223) >>> 0; return state / 4294967296; };
}
