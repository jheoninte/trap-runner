# Bundled MP3 responses in WebKit

Update · 2026-12-06: the startup follow-up removes the synthesized fallback entirely.
Invalid/failed music now stays silent and retries on a gesture. The status-0 fix below
is retained. See [MUSIC_STARTUP_FIX.md](MUSIC_STARTUP_FIX.md) for the current behavior;
the remaining text records the original build-10 repair.

Root cause confirmed on 2026-12-06: Capacitor's WebViewAssetHandler sends bundled media with Foundation URLResponse, rather than HTTPURLResponse. A WKWebView fetch on capacitor://localhost therefore yields status 0 and ok false while still delivering the complete MP3 body. The former !response.ok guard rejected every song before decoding. The unchanged synthesized fallback then sounded identical across stages.

The audio loader now accepts status 0, while still rejecting HTTP errors. Network failures reject fetch; missing/invalid media still fails decodeAudioData and uses the existing fallback. Stage shuffle and same-stage retry continuity are unchanged.

Validation:

- A real WKWebView with a custom capacitor scheme and URLResponse reproduced ok false / status 0 with a valid body.
- The same WebKit handler decoded the actual four MP3s after applying the corrected condition: durations 172.6, 157.32, 116.03 and 101.14 seconds.
- tools/review-ios-audio-response.mjs reproduces the native response metadata while retaining real MP3 bytes and the actual audio engine. It failed before the fix (synthActive true and no playing track), then passed with all four shuffled songs.
- npm run check:release passed.

Run the regression with Playwright installed, e.g. PLAYWRIGHT_MODULE pointing to its installed package, and a Vite development server:

    node tools/review-ios-audio-response.mjs http://127.0.0.1:5181/

Earlier HTTP/Chromium production-bundle tests received status 200, so they did not cover Capacitor's native media response semantics. A current bundled source fingerprint alone cannot detect this runtime issue. Physical iPhone speakers and interruptions still need device validation. TestFlight build 10 includes this fix; build 9 predates it. See TESTFLIGHT_BUILD_10.md.
