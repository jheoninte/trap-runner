# Input, audio recovery and stage transitions — 2026-12-04

Windows source changes following TestFlight build 4 feedback. Not uploaded to TestFlight.

- HUD icon actions require a press/release by the same pointer, with no slide outside or long drag. Movement-deck slides cannot activate pause.
- Native automatic pause uses visibility and Capacitor app-state events. WKWebView focus loss alone no longer pauses; browser focus loss still does.
- Audio background suspension and ad/purchase suspension are independent. Ending an ad in the background must not leave the foreground permanently muted or resume background sound.
- Foreground gestures retry suspended/interrupted Web Audio contexts. Scheduler gaps discard missed notes rather than scheduling a backlog.
- Stage changes retain the gameplay canvas dimensions and music clock, using a 420ms fade out, 100ms covered arrival and 620ms fade in (shortened for reduced motion). Returning to the menu restores its dimensions.
- Synth percussion uses the music bus and survives gameplay effect cleanup.
- Visible reward offers block incidental screen taps, keyboard and R retry. Pressing a movement/jump deck button dismisses these optional offers and starts play immediately. X dismisses them and clears held input without starting play. The start hint stays hidden until the offers close.

Validation: build/typecheck; 17 mobile/ad tests; existing two-width campaign UI regression; audio mix review; load/idle/input smoke using installed Edge; `tools/review-lifecycle.mjs` covers two-finger cycles, HUD slide/tap, native blur vs background, interrupted context recovery, stale scheduling, suspension overlap and stage/music continuity. Artifacts are local under `artifacts/lifecycle`.

Mac follow-up: build new native resources and verify on iPhone with repeated two-thumb controls, app switching/lock/unlock, audio interruptions, ads closing while inactive and clear-to-next transitions. Chromium/Edge checks cannot verify WKWebView audio-session behavior or the intermittent physical-device report.
