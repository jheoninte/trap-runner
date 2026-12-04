# Release refinement · 2026-12-03

Intent: short retries, discoverable tricks, readable warnings and later combinations in a finite 100-stage campaign. Controls remain left/right/jump; death is not a limited life currency. Existing 1-20 IDs, save key, UI/font work, consent and ad policy are preserved. No commit/push or iOS upload is part of Windows validation.

Baseline: `artifacts/campaign/baseline/` stores the pre-refinement sim, level definitions, input witnesses and legacy state fingerprints. Original new-level audit: 67/80 solved, 13 search-budget failures, 5 gravity stages cleared by right-only. This is known evidence, not a new discovery. No human play calibration exists.

## Entry checks

- Existing 1-20: all 20 fresh witnesses passed on entry. Input/state trace capture precedes shared-physics edits.
- Promised events: movement decisions and readable hazard/goal interactions. Count jump/land/key/teleport/flip/spring/hazard events along witnesses; long static travel is inspected against geometry, not an invented fun score.
- Score farming: no repeatable input score exists; unlock/record updates occur at terminal clear. Safe observation is intentional.
- References: no exact Celeste/Level Devil tuning or chip-emulation claim is adopted.
- Variants and bypass: existing right/hold/mash probes identify the known gravity bypass; new geometry must change the route/decision, not just its name.
- Mechanic ablation: planned per new-mechanic representative using the same witness; renderer/preview and physical state will be checked together.

## Work entries

### Shared mechanics and retry state

- Evidence: source confirms missing face reset, center-only spring/belt contact, coordinate-derived laser phases, and scene-owned tomb placement without key/portal protection.
- Options: keep per-stage exceptions; add shared sim contracts; replace physics engine.
- Decision: shared sim contracts, preserving existing 1-20 state traces and adding boundary probes. Existing deterministic physics already serves the game and solver.
- Status: implemented; final evidence below.

### Campaign path failures

- Evidence: the 13 earlier search failures cluster at wide rising gaps, missed key waypoints and a returning route. Search failure is not an impossibility proof.
- Options: increase all budgets; adjust causal geometry/waypoints; remove all return maps.
- Decision: repair the specific departure/landing and objective route while keeping return decisions. Recheck under the same policies and bounded search.
- Status: current 110 witnesses pass; final evidence below.

## Evidence boundaries

Human feel/fun and difficulty remain uncalibrated until a person plays. iPhone performance, touch ergonomics and native AdMob/StoreKit responses require Mac/device checks. Browser capture and automated policies are reported separately from human play. No check still deferred will be represented as passed.

## Final Windows evidence

- Shared contracts: retained old 1–20 JSON and matched their baseline at every 5-tick macro boundary. Boundary tests distinguish one-pixel support from underside contact, normal from inverted gravity, opposing belt support, key subsets, laser phase endpoints, pending reset and clone ownership. 13 stage tests pass. The baseline archive is a source/input subset, not a full old distributable.
- Routes: initial 67/80 result is superseded by 100 launch + 10 preview fresh witnesses; all 110 matched actual Phaser at every fixed tick. Right-only no longer clears the earlier gravity family. Fixed policy sweep over 21–110 finds only stage 45 cleared by rightMash; this single early key-stage case is held for human pacing judgment, not hidden as zero bypasses.
- Tombs: merely protecting special object cells still allowed a grave to block necessary departure/arrival clearance. Options were disabling tombs globally, rerouting each solver around arbitrary graves, or authoring required approach masks. Kept explicit noTomb approach cells and adjusted context waypoints. Final 56 reachable single-tomb samples have zero unresolved; 76 levels yielded none in this sample. No exhaustive multiple-tomb claim.
- Readability: independent screenshot reader initially could not confidently infer spring launch direction and found weak inactive beams/crumble edges. Chose up chevrons, dashed inactive beams, broken amber crumble edges, exit key icon and larger HUD over more text/novel visual themes. Reader recognized these after changes; smaller-screen text remains a device/play question. This was limited screen reading, not the formal blind intent gate.
- Menu: real swipe exposed stale swipe-start state after stopped button pointerdown propagation. Refreshing the start and requiring undragged pointerup fixed double paging and accidental stage entry. Real key/touch and 19-language menu construction pass at 667/844 widths; only 20 cards are created per page.
- Clip race: a failing test reproduced late previous onstop sharing mutable chunks/blob with the next recording. Chose per-recording buffers plus generation over disabling recording. Both old/new completion orders pass; capture tracks are released. Browser also confirms a delayed previous clip stop cannot open an old clear panel after scene restart. Shutdown resets camera only while available.
- Async/reset: attempt epoch guards and scoped timers/objects cancel pending run work while preserving long-lived background/portal/preview objects. Added guards after ad/clip waits. R retains tomb/reveal/preview; pause restart resets the level memory. Coverage gaps for other slow callback siblings remain in COVERAGE_AUDIT.
- Audio: actual offline BGM overlap measured jump RMS 0.01481 below BGM 0.02018. Options were cutting BGM globally, raising jump, or sidechain ducking. Kept the small jump gain increase .12→.2: RMS 0.02383, representative mixed peak 0.39828 and no remaining effect sources. No human listening verdict.
- Fonts: rebuilt both weights for all 19 locales and 110 names/hints/chapter labels, source hashes/licenses intact. Payload 1,437,020 bytes; coverage passes. FontTools dropped its unsupported FFTM metadata table during generation; glyph validation still passes.
- Final command gate: check:release passes (22 unit tests, typecheck, legacy, solve, content, retry and build). Fresh exported scene replays pass 1–55 and 56–110; production load/idle/input and preview isolation pass with zero browser errors. Browser UI gate repeated after the lifecycle fixes also passes.
- Mechanic relevance: the same winning inputs fail when spring (21) or belt (26) is removed. A successful key-route replay without keys does not finish at the exit. Removing lasers leaves stage 46's winning path unchanged, so a family timing sweep was run: 9 of 24 laser stages have changed win/death outcomes over 60 starting delays each. Zero change on another route does not prove an inert hazard or prove mandatory rhythm reading. Local quality-probes.json records the raw outcomes. Maximum jump/spring/key/portal/flip/reverse event gap across these winning traces is 141 ticks; it is not a human boredom threshold.
- Bounded coverage audit froze sources/method, then made no production repair. It found one implementation gap (budget exception lacks scene recovery UI) and three named probe gaps. Validated content does not hit the budget; new packs must include worst-case activation checks. Reported as remaining scope, not complete release hardening.

## Remaining judgment and scheduled-check limits

No person has calibrated retry times, discovery, later-stage fatigue or audio on this build. Formal blind intent protocol, all transient-screen overlap cases, complete swept collision family tests and parameter sensitivity sweeps were not run; the available work used focused boundary fixtures, winning traces, source inspection and representative frames instead. These broader gates remain unverified, not deferred as hidden passes. Native hardware and external service flows require Mac/iPhone access. Release status and concrete stage-specific play questions are in RELEASE_STATUS.md.

## Player-reported blocked uphill exits · 2026-12-04

The stage 32/34 report exposed a validation blind spot: edge spikes plus low return platforms obstructed the authored climb, despite older winning tapes. Removing spikes alone still yielded a zero-width successful running-jump window. Moved the obstructing return archetypes, reserved stable departure/landing pads, bounded uphill gaps and made near-apex three-cell ascents visibly spring-assisted. Compared with increasing global jump strength (rejected: changes the old campaign) and deleting only spikes (rejected: head obstruction remains), the retained change fixes authoring data with unchanged sim physics.

The old solver also refreshed jumpDown while held. New shared replay input requires real release/press edges; hold-only cannot silently create a pressed button. Historical legacy raw tapes remain separate so the pre-change physics baseline is not redefined. Rebuilt/verified all 110 current winning witnesses under the new input contract. This replaces earlier overly broad confidence in those old input tapes.

Stage 68's strict search then exposed a key placed on an automatic spring and outside the solver's approach waypoint. It now sits on the permanent approach before launch. A larger search alone was not treated as a fix. Source/template parity was checked before regeneration to preserve any hand edits; all 90 authored definitions matched. Changed 52 launch stages and 10 preview candidates, keeping all IDs and 1–20 JSON.

The focused geometry probe now checks six legitimate hold durations at 5px takeoff offsets with actual collision and armed hidden spikes. All 177 extracted ordinary uphill transitions have a contiguous successful window of at least 30px; 32/34's reported climbs improve from 0 to 85px. Keyboard and multitouch crossings pass in a live 844×390 browser. Flat-route hazards remain; the first laser lesson was relocated inside a stable observation ledge rather than silently removed. Crumble encounters retain a temporary middle between safe edges. Seven distinguishing regression tests and build-time content/geometry gates prevent recurrence. Details, inverse cases and limits are in TRAVERSAL_REPAIR.md; this is not human difficulty calibration or native iPhone certification.
