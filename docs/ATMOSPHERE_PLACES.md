# Campaign scenery · 2026-12-06

## Follow-up: place integration and completion feedback

This section supersedes the initial pass's unchanged-tile-art and no-cache notes below.

- Place-specific dark tile bodies preserve actual texture alpha/bounds and contact
  rows. Warm cracks, purple ghost tells and bright mechanic colors retain source pixels.
  Original assets remain intact; eight fixed derived texture keys bound material memory.
- Non-crystal places use their own ceiling/wall fixtures at the existing safe anchors.
  Three seeded detail/length variants and a 24-fixture cap avoid identical rooms or
  unlimited decoration. No colliders, routes or physics values were changed.
- A new place appears background-first within the existing fade (extra layer 60ms
  delay + 500ms fade, under the existing 100ms + 620ms entry gate). No additional wait.
- Every twentieth stage's real win callback lights a distant landmark once. It fades
  over 650ms, does not delay the existing 950ms results panel, resets on replay and
  cannot stack. Reduced motion or animation-off holds the static final illumination.
- Settings has a 19-language Background animation button, persisted as optional
  `sceneryMotion` in the existing save. Off immediately freezes background grid/dust/
  prop glows. System reduced motion takes precedence and skips the new entry layer.
- Same-room scene recreation reuses the exact baked texture: observed cache hits
  0→1, bakes stayed 13, texture identity unchanged. Other rooms replace the same fixed
  canvas keys; no per-level texture collection is retained.

Follow-up validation passed:

- Full `npm run check:release`, including seven atmosphere/material/locale tests.
- 150 actual Phaser scene replays: every fixed tick matched Node, zero browser errors.
- `npm run review:place-polish`: eleven representative rooms, actual derived tile
  alpha/contact rows/bounds, prop themes/counts, cache identity, real boundary transition
  and input gate, one-shot/reset/inverse landmark triggers, actual persisted setting,
  static reduced-motion result, all new flags off, and load/idle/input runtime health.
  Landmark unit triggers use explicit fixture inputs; the separate 150-scene run uses
  real complete winning traces.
- Existing 28-state atmosphere review passed again, including Canvas fallback, five
  phone scenes, reduced motion, stable retry hashes, six unchanged-world background
  swaps and all five menu pages.
- The copied iOS production bundle passed five actual stages/Next transitions and
  same-stage retries, four distinct decoded MP3s, old-source cleanup and runtime smoke.
- Local production copy/prepare and source/build/copied-file fingerprints passed.
  Firebase config is intentionally supplied privately on Mac; native archive and
  physical iPhone GPU/thermal/input validation were not run on Windows.

Tuning/revert: `src/place-style.ts` holds PLACE_POLISH switches and timings; each can
be disabled independently. Background animation is also available in the game settings.
Captures and raw results: `artifacts/place-polish/` (generated, ignored).
This follow-up and the initial scenery pass are included together in the 2026-12-06
GitHub handoff on ios-casual. No TestFlight upload was performed for these passes.

## Initial scenery pass

The 100 active levels now travel through five visually distinct places. The schedule
is independent of the existing five-level mechanic chapters and does not reorder maps.

| Stages | Place | Shape / color |
| --- | --- | --- |
| 1–20 | Crystal cavern | midnight blue, faceted crystals and recessed ruins |
| 21–40 | Brass foundry | warm umber/amber, a monumental flywheel, pipes and boilers |
| 41–60 | Flooded reservoir | petrol teal, cistern arches, pillars and distant reflections |
| 61–80 | Gravity laboratory | aubergine, broken tilted orbits and suspended monoliths |
| 81–100 | Sealed garden | grey olive/gold, glasshouse ribs, roots and leaf fans |
| 101–120 (preview) | Observatory | slate silver, a vast recessed window and sparse stars |

Every place has four five-level depths: entrance, interior, depths, core. Static crop,
color temperature, broad light direction, framing and distant landmarks change as
the player advances. Reservoir water and suspended orbits are background art only.
Each tenth room reduces grain, grid and dust for a quieter composition. Future stages
cycle through places with different crops and landmark placement instead of clamping
all remaining levels to the final launch chapter. Active 100 + isolated preview 50
is unchanged; no preview pack was activated.

Same-stage deaths, scene restarts, language recreation and app relaunch reproduce
the same seeded scenery. Art uses a local RNG independent of simulation/random audio
selection. Gameplay tiles, collisions, hazard colors, doors, inputs, audio and level
data were not changed. The menu's existing 20-level pages share the place's scenery.

## Art source and limits

Original code-drawn Canvas art extends the established cut-stone/metal style. The
crystal place reuses the existing project crystal image. No new image-model asset is
included: the local generation attempt timed out, the elevated retry reported
AUTH_REQUIRED, and the API route reported no-route without configured provider keys.
The plate brief is retained in VISUAL_DESIGN.md for a later art-production pass.

One replaceable gameplay canvas and one menu canvas bound scenery memory. Existing
small light textures are reused. There are at most 13 new peripheral dust sprites;
quiet rooms have 3. Reduced motion removes gameplay dust and grid drift. All art is
baked at room/page entry, with no per-frame Canvas redraw or full-screen shader.
Six desktop bake samples measured 20.9–37.9 ms in this run; this is a scene-entry
sample under a shared headless workload, not an iPhone frame-time/GPU/thermal claim.

## Verification

- `npm run check:release` passed, including the new atmosphere tests, all existing
  stage/feel/mobile/language/solver/content/retry checks and production build.
- After the final background-only grading adjustment, `npm run build` and the runtime
  review passed again. No simulation or level data changed during that adjustment.
- `npm run review:atmospheres` captured 28 representative stage/depth/quiet/revisit
  states, and recreated each to check identical sampled baked-pixel hashes.
- Five places were checked at 844×390; reduced motion removed dust and froze grid
  coordinates. The actual Canvas fallback renderer loaded successfully.
- All five menu pages used their matching place. Six background swaps on the same
  complex map retained identical simulation traces before/after the swap.
- Sampled scene art stayed within the two fixed texture keys and 13 dust sprites.
  Load, 3-second idle and 6-second real keyboard/pointer input produced no browser errors.
- Central baked-background P95 luminance samples yielded minimum role/background
  contrast of player 6.60, danger 3.26, goal 6.26 and surface 5.59. This excludes zones,
  glow and other rendered layers; actual phone/desktop scenes were also inspected.
- `tools/review-ios-audio-response.mjs` passed with all four actual MP3s and native
  status-0 metadata, preserving the Mac BGM repair.
- Production assets were copied into the local iOS project; source/build/copied-file
  fingerprint verification passed. Firebase configuration is absent on this Windows
  machine and must remain supplied privately on Mac.

Review captures/logs are local generated artifacts under `artifacts/atmospheres/`.
Use `npm run review:atmospheres` against the dev server (default 127.0.0.1:5174) with
Playwright installed or PLAYWRIGHT_MODULE pointing at its package. Real iPhone
speaker/interruptions, performance and TestFlight installation are device checks.

At initial verification this pass was local. It is now included with the follow-up
in the GitHub handoff documented at the top of MAC_START.md. No Xcode archive,
TestFlight upload or public release was performed on Windows.
