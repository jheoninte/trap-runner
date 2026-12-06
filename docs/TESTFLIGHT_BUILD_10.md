# TestFlight build 10

Date: 2026-12-06 JST. Source: b401d7f plus local iOS BGM response fix.
Version: 1.0 (10). App: 6842249260.
Build ID: 5fcf87e5-c095-46b5-977a-a9a355289768.
Fix: accept bundled media status 0 responses from Capacitor URLResponse instead of incorrectly rejecting every MP3 and playing identical synthesized fallback.
Validation: regression failed before fix and passed afterwards with all four shuffled MP3 tracks; actual WKWebView custom scheme decoded all four real songs with status 0; check:release, ios:build, mac:check passed; Release archive, strict signature verification and all 54 archived web-file hashes passed.
Upload succeeded at 09:17 JST. Apple processing complete. Internal group build 10 Testing, 90 days remaining. Existing single tester retained, invitation accepted, build 9 installed; build 10 available.
Default test ads retained. Physical-device speaker confirmation remains with tester.
No App Store review submission or public release performed. Source and handoff records are tracked on ios-casual.
