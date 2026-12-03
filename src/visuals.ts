import { W, H } from './sim';

/** Shared presentation contract: colors encode roles, never collision or timing. */
export const VISUAL = {
  player: 0xc8edf5,
  danger: 0xff65ed,
  goal: 0x39ffa2,
  state: 0xb395ff,
  surface: 0x62e6ff,
  hud: { title: { x: 28, y: 29 }, deaths: { x: 28, y: 61 }, hint: { x: W / 2, y: H - 43 } },
  budget: { bursts: 4, puffs: 3, rings: 6, ambient: 16, burstParticles: 24, lightPulses: 6, lightFixtures: 32 },
} as const;
