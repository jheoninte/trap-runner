# Poki submission notes — Neon Trickster

## Form fields (draft)
- **Title:** Neon Trickster
- **Engine:** Phaser (3.90), TypeScript, Vite
- **Short description:** A neon trick-platformer where nothing plays fair. Dodge fake floors, runaway doors and sniper spikes across 20 levels — and every time you die, you leave a tombstone you can stand on next time.
- **Why Poki:** Short, replayable levels (4–6 s per attempt), instant play with no menus, keyboard + touch controls, 11 languages, share-worthy death moments.
- **Controls:** Arrows / WASD to move, Up / W / Space to jump, R to restart, Esc to pause. Touch: on-screen left / right / jump buttons.

## Gameplay screenshots (3, PNG, 1280x720, each < 1 MB)
1. `screenshots/01-level1-run.png` — level 1: the floor tile that drops out ("Into the void.")
2. `screenshots/02-level8-tombstone.png` — level 8: the tombstone left by an earlier death
3. `screenshots/03-level17-reversed-zone.png` — level 17: reversed-controls zone, pits, ghost bridge

## Thumbnails (made)
- `thumbnails/thumbnail-static-1080.png` — 1080x1080, square, no text, character mid-jump over a spike.
- `thumbnails/thumbnail-animated-1080.mp4` — 1080x1080, 60 fps, 4.27 s, H.264, no audio track; starts on the static frame, then: jump, sniper spike, run to the door.
- Both are rendered from the game itself (real-time frame capture of the running build) with the HUD hidden via the `?thumb=1` URL flag.

## Still to prepare
- Upload a test build to Poki Inspector (https://developers.poki.com/guide/inspector) and fix whatever it reports.
- Re-check thumbnail rules on https://developers.poki.com/guide/game-thumbnail before submitting (not stated there: file format / size for the static image).

## Poki Inspector run (https://inspector.poki.dev/, local build via http://localhost URL, no account needed)
- SDK Basics: 6/6 auto-checks passed. Warnings tab: no issues (no external resources / image / unexpected-behavior warnings).
- Load: Game loading finished about 1 s after start; initial download 339 KB.
- Event order observed: loading start -> SDK initialized -> Game loading finished -> (first input) Gameplay start;
  death: Gameplay stop -> Commercial break -> Gameplay start; pause: Gameplay stop; unpause: Commercial break -> Gameplay start;
  rewarded button: Rewarded break logged on click.
- Not verifiable in this run: audio muting during ads, mobile mode (QR to phone), scaling tests, adblock check, manual QA ticks.

## Public build link (GitHub Pages)
- Workflow: .github/workflows/pages.yml (builds dist/ and deploys to Pages on every push to main).
- Expected URL once Pages is enabled: https://jheoninte.github.io/trap-runner/

## AI-use record (Poki may ask for prompts / iterations)
- Code, level layouts and translations were developed with Claude Code (Anthropic) in this repository; the git history and the level solver (`npm run solve`) document the iterations.
- Music: menu loop generated with Suno (paid plan, commercial rights); only the menu track is shipped.
- No AI watermarks or prompt text are present in the build.
