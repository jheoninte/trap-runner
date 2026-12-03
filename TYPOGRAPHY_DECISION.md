# Typography · 2026-12-03

Adopted Space Grotesk 600 for the geometric, mechanical Latin UI and numbers;
Noto Sans KR / JP / SC / TC 600 for Korean, Japanese, Simplified Chinese and
Traditional Chinese. A locale-specific CJK family precedes the other CJK
fallbacks so shared Han characters follow the selected language's forms.
Russian falls through to Noto Sans. No remote font service is used at runtime.

Roles are centralized in `src/typography.ts`, `src/i18n.ts`, `src/ui.ts` and
`src/styles.css`: Heading (scene title / panel title), Info (body and notices),
Numeric (Space Grotesk figures), Emphasis (primary action and event text).
Phaser sizes remain in logical canvas units; HTML dialogs use CSS text and
48px minimum language choices. Current game orientation remains landscape.

Only weight 600 is bundled. WOFF2 subsets include shipped TS/JSON copy, Latin
and Cyrillic, language names and punctuation. Total font payload is about 433 KB.
The settings Terms of use labels were added in all 12 locales on 2026-12-03 and the subsets regenerated.
New text requires `python tools/prepare-fonts.py` with fonttools and brotli
installed; recheck glyph coverage afterwards. Runtime loading is bounded, so a
failed font request falls back to system sans-serif and does not block home.

The exact Google Fonts revision, source URLs and output SHA-256 hashes are in
`public/fonts/SOURCES.json`. Full OFL 1.1 texts are shipped beside the fonts and
copied into the web export. Noto's reserved name is “Source”; these subsets do
not use it. See `THIRD_PARTY_LICENSES.md`.

Verification uses browser checks for loaded fonts, five selected language scripts,
language draft/apply/cancel and persistence, desktop and mobile dialog bounds;
screenshots in `artifacts/title-review/`. Native Dynamic Type and iPhone glyph
rendering require the next Mac/device build.
