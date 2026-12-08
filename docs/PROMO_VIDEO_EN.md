# English YouTube trailer — 2026-12-08

Deliverable: `artifacts/promo-en/Neon-Trickster-English-Trailer-3min-1080p.mp4`.
1920×1080, 30 fps H.264/AAC, approximately 180 seconds, 34.7 MB.
English graphic captions, actual game sound effects and four existing stage music tracks.
No narration, platform availability claims, external stock footage or external music.
YouTube upload was not performed.

The user subsequently provided the video URL `https://youtu.be/mclhdNKymp0` and asked to use it
in store video fields. The equivalent canonical URL `https://www.youtube.com/watch?v=mclhdNKymp0`
was saved in ONE store and GetApps and verified after reloading both forms. This records the
user-provided URL; it does not claim that this agent uploaded or independently verified its visibility.

Companions: `youtube-thumbnail.jpg` (1280×720), `youtube-upload.txt` (English title/description),
`timeline.json` (edit timing), `delivery-evidence.json`, `review-contact-sheet.jpg`, `audio-qa.log`.

The edit opens on an actual stage 1 floor-trap failure and stage 46 action, then shows successful
play across stages 1, 6, 11, 16, 21, 25, 29, 31, 36, 41, 46, 50, 56, 61, 64, 67, 71, 75,
81, 87, 91, 94, 97, 99 and 100. All 25 successful captures matched every gameplay-state
trace tick of their recorded inputs. The unused warmup and failed stage6 recording are excluded.
Inputs automate real GameScene play; no mechanics or level source was changed for the trailer.
The captured start prompt is dismissed, the touch-control deck is cropped, and the full
1280×720 playfield is preserved inside the 1080p promotional frame. Clip speed is adjusted
to the edit timing and cut/fade transitions are added. This is edited gameplay footage.

Assets: existing `public/art/title/chamber.webp`, `logo-en.webp`, and
`public/audio/bgm_stage_1.mp3` through `bgm_stage_4.mp3`. Text is rasterized using the local
Windows Bahnschrift font; no font file is redistributed.

Validation: complete final video/audio decode passed, H.264/AAC and 1920×1080 confirmed,
duration 180.099 seconds including container padding. No near-black intervals over 0.5 seconds.
Audio measured −13.9 LUFS integrated, −1.1 dBFS true peak after AAC encoding.
Opening, title, gameplay, chapter and closing frames visually inspected via 12-frame contact sheet.

Reproduction: run local Vite on port5188, then `node tools/capture-promo-en.mjs`.
`tools/edit-promo-en.py --render` builds graphics, edits clips and mixes music/SFX with ffmpeg.
`tools/verify-promo-en.py` decodes/probes/meters the final artifact and creates evidence.
Requires Playwright/Edge, Python/Pillow, ffmpeg and existing campaign replays.
