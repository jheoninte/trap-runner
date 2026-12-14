# Platform branch and handoff guide

## Branches

- `main`: existing web/Poki release; pushes deploy GitHub Pages.
- `ios-casual`: existing iOS work, including the TestFlight workflow.
- `codex/multiplatform-release`: shared LINE, Toss, ONE store and Xiaomi work,
  based on `ios-casual` at `738d907`. Existing uncommitted campaign improvements
  are preserved in a separate first commit; shared adapters and each platform's
  setup are separate commits after that. No merge into `main` is implied.

The four channels share game code and platform interfaces. Keep that common
code together on this integration branch. For subsequent platform fixes,
branch from it as `codex/toss-<change>`, `codex/line-<change>`,
`codex/onestore-<change>` or `codex/xiaomi-<change>`, then review the diff against
`codex/multiplatform-release`. Merge shared fixes back before making new builds.

## Rebuild

Use Node 24 for the ONE SQLite tests. Run `npm ci` in the root,
`channels/toss` and `channels/xiaomi` to install the respective lockfiles.
Copy `channels/<platform>/env.example` to root `.env.<platform>.local` where
provided. Only public browser IDs belong in these files; server secrets stay
in a server secret store. Toss's example deliberately uses official test IDs.

- Shared: `npm run typecheck`, `npm run test:distribution`, `npm run test:mobile`.
- Campaign changes: `npm run solve` and the map diversity tests.
- LINE: `npm run build:line`; use separate development/review/published LIFF IDs.
- Browser preview: `npm run build:web`; deploy to `neon-trickster-web` Pages.
- Toss: `npm run build:toss`, then run `npx ait build` in `channels/toss`.
- ONE: `npm run build:onestore`, `npm run test:onestore-server`,
  `node tools/prepare-onestore-release.mjs`.
- Xiaomi: `tools/build-xiaomi.ps1`; release signing requires the existing private
  key and local credentials. Preserve that key securely outside GitHub.

Generated channel builds go to ignored `artifacts/channels/`. APK/AIT bundles,
private company/identity documents, local environment files, signing keys,
credentials and purchase databases are excluded from Git. Store IDs and public
ad-unit IDs in registration metadata are configuration, not secret credentials.

## Release state

Web play custom domain: `https://neon-trickster.storygames.dev/`, configured
on 2026-12-09 as a CNAME to `neon-trickster-web.pages.dev`. This separate browser
preview uses `build:web`, requires no store SDK, and has its own web save key.
Advertising and payments are disabled in this preview. Do not use a ONE/LINE/
Toss host build as the ordinary browser preview: their SDK boot requires the
matching host. Store submission URLs/builds are unchanged. Check
`channels/web/registration.json` for current domain verification state.

Source pushed to GitHub does not publish a store build. Latest observed state
on 2026-12-09: ONE and GetApps under review; LINE verification requested; Toss
test build `20261209-5` uploaded with official test ad IDs. Its skip-ad loading
recovery still requires a real-device retest. ONE purchase modules are local
preparation and are not a deployed payment backend. LINE/ONE monetization is
not ready for public operation. See [submission readiness](CHANNEL_SUBMISSION_READINESS.md),
[ONE runbook](ONESTORE_RELEASE_RUNBOOK.md) and each channel's registration JSON.

GitHub upload does not replace device advertising/payment acceptance, store
approvals, missing Toss licensing/rating documents or TestFlight distribution.

## 2026-12-14 source handoff

`codex/multiplatform-release` includes LINE production LY ads, legal/support UI, Japanese font additions, reward-completion loading-panel fix, web custom-domain metadata and Xiaomi category resubmission records. LINE ads and post-ad recovery were confirmed working by the user on a physical device. Historical blockers above describe their original dates.

`codex/package-version` builds on that integration state and separately adds the offline/no-ad package edition, native Android wrapper and delivery tools. It does not enable package rules on LINE or store builds. Private documents, credentials, signed binaries and delivery archives remain outside Git.
