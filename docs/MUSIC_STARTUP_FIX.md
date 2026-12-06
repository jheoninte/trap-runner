# Sampled music startup repair · 2026-12-06

## Cause and behavior

The reported startup switch was reproducible on source 9bdbae4. `AudioEngine.unlock`
started a 40ms scheduler with `synthActive=true` before the MP3 finished loading.
The generated Am–F–C–G arpeggio played first; decoding the real song then disabled it.
Sources already scheduled could overlap the MP3. Separately, menu music continued
while the first stage song was loading because the old source stopped only after decode.

The automatic synthesized music, its bus and timer are removed. Music now comes only
from the existing menu MP3 and four stage MP3s. First-load/failed music stays silent
while SFX remain available. No artificial delay or gameplay input gate is added.
Failed loads retry on the next user gesture without drawing another stage song.
The existing Capacitor status-0 acceptance and decode validation are preserved.

Menu/game mode changes end all opposite-mode sources, including fading ones, using
a 25ms anti-click fade. Stage-to-stage changes retain the previous stage song until
the next song is ready, then use the existing 0.9s crossfade. Same-stage retries and
track-loop boundaries preserve the actual source and playback position.

A related resume race surfaced during validation: a pending non-gesture resume
could keep `recovering=true` across another suspend and swallow a later user gesture.
Gesture-driven unlock now issues a fresh resume even when that old promise is pending.
Ad/background barriers and closed contexts still take precedence.

## Evidence

- Delayed first MP3: pre-patch 3 legacy music notes were scheduled in the initial
  500ms sample; post-patch 0. Total legacy scheduling in the completed post-patch
  scenario was 0. Actual SFX still created 3 oscillators while music was pending.
- Menu → delayed stage: pre-patch current source remained `menu` and was not stopped;
  post-patch it was stopped and current music stayed empty until stage decode.
- Nine browser cases passed: cold delay, SFX inverse, menu ownership, slow next stage,
  same-source retry/ad/background recovery, HTTP error + gesture retry, corrupt
  status-0 body + gesture retry, fading-source cleanup and rapid obsolete decodes.
- Resume unit repro failed before its correction (resume called once instead of
  twice); all three recovery tests now pass, including coalescing non-gesture calls
  and respecting ad/background/closed-context barriers.
- Existing nine-stage/four-song shuffle, adjacent-repeat prevention, real loop boundary,
  source-preserving retries, slow download race, mute/ad/background/menu checks passed.
- Native-response regression decoded all four real MP3s with status 0 / ok false.
- Offline rendering used the actual stage MP3, real production transport/bus graph
  and SFX. Representative mix peak was below 0.98 and jump energy exceeded the bed.
- Existing real touch/input/lifecycle review passed with MP3 clock/context continuity.
- Full `npm run check:release` passed after the final source correction.
- Latest production output was copied/prepared for iOS and fingerprints matched.
  The copied minified bundle passed a delayed first-MP3 probe with zero oscillator
  starts, five real stages/Next/retries, four distinct decoded songs, old-source
  cleanup and load/idle/input smoke without browser errors.

Commands (with Playwright available and Vite on port 5174):

```sh
npm run test:audio-recovery
npm run review:music-startup
npm run review:stage-music
npm run review:audio
node tools/review-ios-audio-response.mjs
node tools/review-lifecycle.mjs
npm run check:release
```

`review:music-startup -- --before` checks the original symptom before assertions that
depend on the repair's new source registry. Raw before/after results are local ignored
files in `artifacts/music-startup/`; production evidence is in `artifacts/stage-music/`.
The regression resumes with a trusted browser gesture before checking audio-time
source endings: suspended contexts cannot complete scheduled source stops.

## PatchEvidence

```yaml
patch_id: sampled-music-startup-after-9bdbae4
root_cause_hypothesis: automatic oscillator scheduling precedes requested MP3 decode;
  opposite-mode sources survive decode latency; pending resume guard swallows gestures
violated_invariant: no legacy music during sampled-music loading; only the requested
  mode may own playing music; effects and valid transport remain operational
fail_to_pass:
  cold_load: legacy notes 3 -> 0
  menu_boundary: playing menu / no stop -> no current music / menu stopped
  resume_guard: second gesture resume call suppressed -> second call issued
pass_to_pass:
  reach: actual Web Audio SFX/MP3 transport, shuffle, retries, loops, lifecycle and mix
  outcome: passed targeted browser reviews and full release suite
adversarial_cases:
  - native status-0 responses with valid and corrupt actual bodies
  - delayed/failed loads and retry on gesture
  - rapid menu/game changes and stale decode completions
  - fading-source cleanup and repeated same-stage entry
  - overlapping ad/background suspension followed by a real gesture
cross_configuration: desktop Chromium HTTP and injected Capacitor response metadata;
  copied production bundle; OfflineAudioContext PCM; Node recovery harness
performance_impact: removed 40ms music timer; source registry cleans up on ended;
  no device performance benchmark claimed
fix_shape:
  changes_first_divergent_write: true
  clamps_output_or_special_cases_level: false
  constant_only: false
  lifetime_state: active sampled sources tracked until ended; stale decodes still gated
inverse_test: SFX audible in offline PCM and created during pending BGM; normal stage
  transport/crossfades/retries preserved; resume cannot bypass ad/background barriers
untested_scope: physical iPhone speakers, actual WKWebView audio-session interruptions,
  native ad SDK interaction and TestFlight installation of this new build
confidence: medium
human_decisions_required: verify intended startup silence and physical-device audio
  after installing the next Mac-built TestFlight release
```

Included in the follow-up GitHub handoff on ios-casual. Windows did not create an
Xcode archive or upload TestFlight. Existing difficulty, scenery, languages and save
format are preserved. Native Firebase/signing files remain private on Mac.
