# Typography · 2026-12-03

The shipped game uses local rounded fonts, selected for open counters and legible
strokes on small landscape screens. Artwork logos remain unchanged.

| Locale / role | Info (CSS 600) | Heading / Emphasis (CSS 800) |
| --- | --- | --- |
| Latin languages / numerals | Nunito 600 | Lilita One (original Regular), Nunito 800 fallback |
| Russian | Nunito 600 | Nunito 800 (Cyrillic fallback) |
| Thai | Mitr Medium | Mitr Bold |
| Hindi | Baloo 2 600 | Baloo 2 800 |
| Korean | NanumSquareRound Bold | NanumSquareRound ExtraBold |
| Japanese | M PLUS Rounded 1c Medium | M PLUS Rounded 1c Bold |
| Simplified Chinese | Resource Han Rounded CN 600, ROND 100 | CN 800, ROND 100 |
| Traditional Chinese | GenSen Rounded 2 TW Medium | GenSen Rounded 2 TW Bold |

The CSS weights are role slots, mapped to these real static font instances; no
synthetic bold is required. Subsets are renamed `Neon UI`, `Neon Display` and
`Neon Round KR/JP/SC/TC`, including internal names, to respect reserved names.
Nunito supplies shared Latin glyphs and fixed-width digits. Large headings and
buttons use the display stack; small labels, records, notices and HTML body use
the info stack. Numeric HUD counters use the info stack's equal-advance digits.

`src/typography.ts` centralizes roles and outlines. Canvas text is rasterized at
2x–3x resolution with vertical padding. Only large text on busy backgrounds
receives a thin dark outline and a sharp, unblurred shadow. Dense small CJK text
has no thick stroke. Buttons fit by both width and height. HTML dialogs use
normal line spacing, padded headings, and tabular numerals.

Only the current language's two weights plus shared Latin faces preload at
startup. The language picker loads other regional faces as needed; Apply awaits
the selected font before Phaser redraws, bounded to four seconds with system
fallback. Escape during loading cancels the pending apply. Runtime requires no
font service or network. All shipped translations, level names and hints pass
primary-face glyph coverage in both weights; system fonts cover external strings
such as StoreKit prices that are not part of the shipped corpus.

Font payload is approximately 1.34 MB across all 19 languages and both roles.
This is larger than the previous single-weight Noto set (about 0.43 MB), in
exchange for actual separate display/body weights and localized rounded forms.
Latin-only startup preloads about 69 KB; regional startup adds only that locale's
pair. Unused Space Grotesk and Noto faces have been removed.

Rebuild after copy changes with Python 3 + `fonttools brotli py7zr`:

```sh
python tools/prepare-fonts.py
node tools/review-typography.mjs
python tools/check-font-coverage.py
```

The browser check requires a Vite dev server and Playwright (Edge by default;
`PLAYWRIGHT_MODULE` / `PLAYWRIGHT_CHANNEL` select the installed runtime).
It captures 19 locales at 667×375, including all 20 unlocked stages with records,
settings and gameplay. Coverage checks the resulting real localized corpus,
both weight cmaps, digit advances, asset hashes and exported license files.

Sources, original font SHA-256 and derivative hashes are in
`public/fonts/SOURCES.json`; full licenses are beside each font and ship in
`dist/fonts`. NAVER's official download and redistribution notice establish
NanumSquareRound provenance. Rounded M+ embeds its OFL declaration in the font;
its copyright plus the complete OFL body are bundled. Resource Han Rounded's
upstream CFF2 pair-positioning table is excluded for horizontal CJK compatibility;
Latin kerning comes from Nunito, and native CJK advance widths remain intact.
The source is subset before instancing and exported as static CFF for iOS.

Windows browser checks do not validate iPhone rendering, Dynamic Type or native
StoreKit price strings. Those remain part of the next Mac/device build.

Rendering follow-up: global pixelArt mode is disabled so text textures retain LINEAR sampling, including after setText updates. Art factories explicitly retain NEAREST sampling. The gameplay hint now uses the same high-resolution text helper. Browser WebGL sampler checks, production build and idle/input smoke test passed.

## 19 text languages · 2026-12-03

The language picker now follows the requested 19-language order in `src/langs.ts`.
Indonesian, Thai, Czech, Hindi, Vietnamese, Polish and Malay have complete UI copy
in `src/locales/*.json` and 20 localized stage names in `src/locales/levels.json`.
The picker is titled “In-game text language” and explains what the setting changes.
It opens from the home globe button or Settings; its choices scroll while the
confirmation footer stays visible on small screens. Draft cancellation and saved
language restoration are verified. Changing language through paused-game settings
refreshes UI without restarting or advancing the simulation.

Thai uses Mitr Medium/Bold; Hindi uses Baloo 2 600/800 with native Devanagari shaping.
Both are pinned Google Fonts OFL sources, renamed to Neon Thai / Neon Deva, and
bundled with complete licenses. Nunito covers the new Latin accents. The total
font payload is now 1,336,220 bytes (about 1.34 MB) for all 19 languages. Only the
selected language's regional pair preloads; Latin shared faces total about 69 KB.
Stage-name truncation uses grapheme clusters, preserving Hindi/Thai combining marks.

Verification: `npm run test:languages`, `npm run test:mobile`, `npm run build`,
`node tools/review-languages.mjs`, `node tools/review-typography.mjs` and
`python tools/check-font-coverage.py`. Browser checks cover 19 locales and 20
unlocked stage names/records, dialog bounds, persistence, pause-state preservation,
and loaded fonts. Native iPhone rendering and native speaker editorial review
remain outside this Windows/browser check.

### Encore preview · 2026-12-05

The localized corpus now includes 100 launch and 50 preview stages (through 150).
Encore reuses the existing localized title families with an ASCII `II` suffix.
All 19 locales passed the expanded glyph, font hash, license and fixed-width
numeral checks. The bundled font payloads were not changed.

### Campaign expansion · 2026-12-03

The corpus now includes 100 launch and 10 preview stage names/hints plus chapter
labels in all 19 languages. Rebuilt WOFF2 payload: **1,437,020 bytes**. Earlier
20-stage byte counts above are historical. Source hashes and bundled OFL licenses
remain checked. Use `python tools/prepare-fonts-portable.py --check` for coverage;
the portable packager uses Node Brotli when the local Python Brotli wheel cannot
load. Native rendering and translation editorial review remain separate.

2026-12-11 LINE advertising disclosure: regenerated only the two Neon Round JP
subsets with the existing packaging procedure and cached licensed upstream faces.
The new LY information-use/opt-out copy passes both-weight glyph coverage; updated
output hashes are recorded in SOURCES.json. Browser settings layout and links
were inspected at 844x390. This does not validate real LINE ad rendering.
