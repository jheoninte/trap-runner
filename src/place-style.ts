import { atmosphereFor } from './atmospheres';

/** Presentation switches only; no simulation constants belong here. */
export const PLACE_POLISH = Object.freeze({
  materials: true, props: true, arrivals: true, clearLandmarks: true, cache: true,
  tilePadding: 8, contactRows: 8, bodyMix: 0.82, maxBodyChannel: 126,
  maxProps: 24, propGlowAlpha: 0.16, propGlowLow: 0.10, propGlowMs: 2600,
  arrivalDelayMs: 60, arrivalMs: 500, landmarkMs: 650, landmarkAlpha: 0.24,
});
export type PlacePolishSettings = Readonly<{ [K in keyof typeof PLACE_POLISH]: typeof PLACE_POLISH[K] extends boolean ? boolean : number }>;
const MATERIALS = {
  crystal: { body: 0x24364a, light: 0x80bfd0 },
  foundry: { body: 0x554137, light: 0xd1a46b },
  reservoir: { body: 0x294c50, light: 0x8dbfc8 },
  gravity: { body: 0x42384f, light: 0xb5a4ce },
  garden: { body: 0x414b35, light: 0xc6bf8c },
  observatory: { body: 0x3d4959, light: 0xb8c8db },
} as const;
export function placeStyle(index: number) {
  const profile = atmosphereFor(index);
  return { ...profile, ...MATERIALS[profile.theme.id] };
}
export function isPlaceEntrance(index: number): boolean { return index > 0 && index % 20 === 0; }
export function isPlaceFinale(index: number): boolean { return index >= 0 && (index + 1) % 20 === 0; }

/** Recolor only dark blue body pixels. Contacts, tells, alpha and texture bounds survive. */
export function colorTileBody(pixels: Uint8ClampedArray, width: number, height: number, body: number): void {
  const target = [body >> 16, (body >> 8) & 255, body & 255];
  const targetLuma = target[0] * 0.2126 + target[1] * 0.7152 + target[2] * 0.0722;
  for (let y = PLACE_POLISH.tilePadding + PLACE_POLISH.contactRows; y < height - PLACE_POLISH.tilePadding; y++) {
    for (let x = PLACE_POLISH.tilePadding; x < width - PLACE_POLISH.tilePadding; x++) {
      const i = (y * width + x) * 4, r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
      // Purple ghost tells, warm cracks, light edges and transparent padding are semantic art.
      if (!pixels[i + 3] || Math.max(r, g, b) > PLACE_POLISH.maxBodyChannel || b < g || r > g * 1.14) continue;
      const luma = r * 0.2126 + g * 0.7152 + b * 0.0722;
      for (let channel = 0; channel < 3; channel++) pixels[i + channel] = pixels[i + channel] * (1 - PLACE_POLISH.bodyMix) + target[channel] * luma / targetLuma * PLACE_POLISH.bodyMix;
    }
  }
}
