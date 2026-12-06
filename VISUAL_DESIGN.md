# Visual Design: Neon Trickster — Crystal Cavern

## Place materials, fixtures and progression beats · 2026-12-06

Apply each place's color to dark tile-body pixels while preserving original texture
bounds, alpha, the top eight contact rows and warm/purple mechanic tells. Keep source
textures intact; eight replaceable derived tile textures are shared across places.
Ghost/trap variants receive the same body treatment as solid tiles so scenery does
not disclose hidden rules. Falling-block warning tint remains authoritative.

Replace non-crystal ceiling/wall crystals and lanterns at the existing safe decoration
anchors with brass service fixtures, cistern pipe ends, suspended lab weights, greenhouse
vines or observatory instruments. Seeded lengths/details vary per room, with at most 24
fixtures and soft local glows. No prop is a collision object or a new warning signal.

At a place boundary, reveal the baked background above the foreground within the
existing entry fade. The extra layer finishes in 560ms; the existing 720ms input gate
is unchanged. Reduced motion or background-animation off skips this extra layer.
Only an actual win at each twentieth stage lights a distant landmark. The 650ms fade
finishes before the existing results panel; replay clears it and duplicate wins cannot
stack it. Reduced motion/background-animation off uses the static final illumination.

`PLACE_POLISH` controls each addition. The localized Background animation preference
is persisted in the existing save and pauses menu/game background drift and soft prop
glows immediately; system reduced motion takes precedence. This DOM-only label uses
system font fallback and does not expand the game font atlas.

Same-room scenery caches reuse the actual CanvasTexture object. Cache stamps follow
the texture lifetime in a WeakMap and invalidate for a different room/crystal asset.
See [ATMOSPHERE_PLACES.md](docs/ATMOSPHERE_PLACES.md) for validation and device limits.

## Campaign places and atmosphere rhythm · 2026-12-06

Approved direction: five recognizably different places across the 100 active stages,
twenty stages per place and four five-stage depths (entrance / interior / depths / core).
Concept-derived tags: subterranean expedition, monumental machinery, quiet negative space.
The visual phrase is “a small luminous robot travelling deeper through forgotten worlds”.

Places: crystal cavern (midnight/icy blue, faceted verticals), brass foundry (umber/amber,
massive circles and pipes), flooded reservoir (petrol/slate teal, pillars and horizontal
reflections), gravity laboratory (aubergine/lavender grey, suspended rings), sealed garden
(grey olive/dull gold, glass ribs and roots). Preview 101–120 uses a silver observatory;
later stages revisit places with stable per-room crops and alternate landmark placement.
This scenery schedule does not rename or reorder the existing gameplay chapters.

Each tenth room is quieter: fewer peripheral motes, reduced circuit texture and more
negative space. Deeper rooms change the static framing, broad light direction and distant
landmark. Backgrounds never flash or change while a player makes a precision jump.
The same stage always reproduces its scenery on retry, scene recreation and app relaunch.

The role colors in `src/visuals.ts` remain authoritative: pale player, cyan contact edges,
magenta danger, green goal. Background colors are desaturated; background structures have
no glowing walkable edge. Keep center detail and contrast low, with a separate dark veil
behind the HUD. No background-only shadow may cover a hazard or alter the simulation.
Reduced motion removes ambient motes and background drift. One replaceable 1280×720 bake,
at most 13 motes, no per-frame canvas repaint, and no full-screen GPU filters.

Art contract: original wide landscape environments, no text/UI/characters/doors/
spikes/floating platforms, low-contrast central 65%, atmospheric depth with large perimeter
landmarks. Existing collision textures, robot and local glow assets are retained.
Art source: `code` (original Canvas scenery) + `existing` (the supplied cavern crystal).
The local image route timed out; an elevated retry reported AUTH_REQUIRED and the API
route reported no-route (no configured provider keys). No new image-model output was used.
Extend the established cut-stone/metal renderer rather than ship missing external plates.
Keep the environment-plate brief above available for a future image-generation handoff.
Only static palette/crop/framing/fog is procedural. Validate representative phases on
desktop and phone, Canvas fallback, retry pixel identity, texture bounds, and unchanged
simulation traces. Real iPhone GPU/thermal behavior remains a device check.

## Elastic motion and contact light · 2026-12-05

Add restrained overshoot to the grounded body and spring glyphs. Keep the antenna as
a separate delayed spring; eyes respond to velocity and actual trap activation events.
Reuse event particle counts for terrain-colliding streaks with a fixed 32-slot pool.
A 33ms body-only white silhouette has a 334ms cooldown and is disabled by reduced motion.
WebGL adds one 320×180 additive lightmap, refreshed at 30Hz with at most eight stamps.
Keep the player, goal and nearby active/warning lasers as its only light sources.
See [CRAFTED_FEEL.md](docs/CRAFTED_FEEL.md) for flags, fallback, evidence and device limits.

## Machined HUD and local VFX · 2026-12-05

The current captured game is the visual target. Extend the collision tiles' cut corners,
recessed metal and cyan contacts into HUD plates, icons, touch pads and dialogs. Keep
localized text, hit areas and the single-canvas capture path. Use mint-filled primary
resume/retry actions and dark secondary actions; optional ad offers remain secondary.
The runtime role palette in `src/visuals.ts` is authoritative.

Portal accents use one eight-frame circuit atlas and the global Animation Manager with
guarded keys. Spring glyphs compress into their cell while the collider and tile stay still.
An unlocking goal keeps its original silhouette above a short, small native preFX underlay.
Do not apply camera-wide bloom or distortion. Reduced motion holds portal art still and
skips new spring/glow motion. Canvas retains the existing sprite-light fallback.
See [STUDIO_VISUAL_POLISH.md](docs/STUDIO_VISUAL_POLISH.md) for version boundaries,
before/after evidence, budgets, test results and unmeasured device GPU cost.

## Locked stages and first-play clarity · 2026-12-03

Locked cards use a muted plum face and pale mauve padlock; unlocked cards use a
blue face and chapter accents. Keep the stage number in both states. Locked cards
omit the translated “Locked” label and level name, and remain non-interactive.
Unlocking restores the level name, records and playable styling.

Gameplay's menu, sound and pause controls keep 48 CSS-pixel hit areas with at
least 8px between them, including after resize. On a fresh first level, only the
three control-deck rims pulse softly; the first movement/jump dismisses the guide
and saves that acknowledgement. Reduced motion uses static rims.

Rewarded-ad requests show a loading panel. Incomplete ads show recovery actions
without applying rewards. Native players can retry or return to their previous
screen; browser previews explain that ads require the iOS app. UI button taps
do not also become gameplay-start taps.

## Shop and touch deck · 2026-12-03

The remove-ads entry is a silver/cyan rimmed magenta badge with a warm diagonal
strike and outlined ADS lettering. The purchase dialog repeats that badge with
crystal shards, a magenta title ribbon, an ice-blue information ticket and an
emerald purchase action. Artwork is original SVG; product copy and the live price
remain separate text. A compact two-column composition keeps purchase restoration
visible on short landscape screens. The reference's coin rewards and banner-ad
claims are not part of this product.

A 132px dark-blue control deck below the unchanged map keeps fingers off the
ground. Cyan vector arrows sit in broad recessed panels. Clip icons and their
translated labels form one centered group with a 16px gap. The language apply
control is a wide centered check button.

## Full-bleed home and varied scenery · 2026-12-03

Title and home expand their camera and scenery to the entire viewport. The 1280×720
UI composition stays inside the device safe rectangle; background art uses cover
scaling. Gameplay retains its complete fitted collision field. `fullBleed.ts` owns
the resize listeners and restores gameplay sizing when the scene shuts down.
The green remove-forced-ads action occupies the home header, opposite language and
settings. It opens readable product details, a StoreKit price and explicit purchase
action, restore, and transaction status. Optional rewarded ads are explained.

Every gameplay scene visit bakes a new local-RNG cavern composition: shelves,
recessed arches, broken columns, conduits and peripheral mineral clusters vary.
Retrying an attempt keeps the composition. One replaceable texture bounds memory;
blue, dim silhouettes never acquire the cyan collision-surface edge.

## Loading, controls and typography · 2026-12-03

This section supersedes the older title-button and cycling-language directions below.
The title cover has no buttons: localized logo, robot, a cyan loading bar and the exact
copyright line lead automatically to home once startup is ready. Home omits keyboard
instructions and exposes language / settings controls. Language selection lists all
12 native names, previews a green selection with a check, and applies only through the
check icon. Settings use icon-only sound and vibration toggles with visible off slashes.
The next-level action has a solid emerald face and dark text; secondary actions retain
dark faces. Clip save/share carries the same video-camera glyph as other video actions.
Space Grotesk and locale-specific Noto Sans provide geometric Latin, Korean, Japanese,
Simplified and Traditional Chinese. Font provenance is in `TYPOGRAPHY_DECISION.md`.

현재 플레이 방향 · 2026-12-03. 이 절이 아래의 이전 디지털 회로/궤도 시설 방향을 대체한다. 실제 플레이와 레벨 선택의 환경·재질을 크리스털 동굴 이미지에 맞춘다. 타이틀은 다음 절의 최신 소재 구성을 따른다.

## Localized title screen · 2026-12-03

사용자가 제공한 네온 로고와 소재집을 독립 레이어로 구성한다. 이 절은 아래 과거 타이틀 커버 기록을 대체한다.
`concept-derived` tags: `neon-signage`, `midair-panic`, `circuit-chamber`.

- 구도: 상단 중앙의 대형 로고 → 하단 왼쪽의 뛰는 로봇 → 오른쪽의 시작 버튼. 회로 공간·분홍 가시·녹색 문은 주변 프레임으로 배치한다. 중앙 메뉴 뒤를 어둡게 하여 로고와 버튼이 경쟁하지 않게 한다.
- 팔레트: 남청 #05081B는 배경/대비, 청록 #62EFFF는 보조 동작, 분홍 #FF42EC는 시작 버튼 테두리/함정, 노랑 #FFE75C는 시작 아이콘/문자, 녹색 #52FF97은 출구다. 게임 플레이의 역할색은 위 동굴 방향을 따른다.
- `lang`의 ko/ja/zh는 각각 한국어/일본어/간체 중국어 로고를 선택한다. 그 외 8개 언어는 영어 로고를 쓴다. 언어 변경 시 화면을 재구성하므로 로고·버튼·태그라인이 함께 갱신된다. 해당 텍스처가 없으면 영어 이미지, 영어 이미지도 없으면 영어 텍스트를 쓴다.
- 언어별 로고는 가로 960px·세로 306px 범위에 원본 비율로 맞춘다. 투명 여백의 미세 알파 잡티는 추출 시 제거하여 언어마다 실제 로고 크기가 흔들리지 않게 한다.
- 소재집 오른쪽 아래의 글자 없는 회로 배경과 왼쪽 로봇을 추출한다. 영어/한국어는 독립 PNG, 일본어는 소재집 오른쪽 중앙, 간체 중국어는 `サイバートラップ跳躍ロゴ.png`를 사용한다. 번체 `躍` 로고는 게임의 간체 zh와 맞지 않아 표시 자산으로 쓰지 않는다.
- 원본 PNG는 수정하지 않는다. `tools/prepare_title_art.py`로 `public/art/title/*.webp`를 재현할 수 있다. LINEAR 필터와 비율 유지로 일러스트 품질을 유지한다.
- 시작·계속·레벨 선택은 실제 번역 텍스트와 버튼으로 구성한다. 소재집의 RANKING/SETTINGS 같은 장식은 기능 요구로 해석하지 않는다.
- 로봇의 작은 부유 동작, 출구의 국소 빛, 주변 입자만 움직이며 reduced-motion에서는 애니메이션과 페이드를 생략한다. 진행 저장, 키보드/터치 진입 흐름을 유지한다.

검증: `npm run build`와 diff 공백 검사 통과. `tools/review-title.mjs`로 11개 언어의 실제 로고·라벨 범위·언어 순환/저장, 키보드 진입/복귀, 가로 모바일의 두 터치 버튼과 reduced-motion, 저장 진행의 계속하기, 한국어 이미지 누락 시 영어 대체와 전체 소재 누락 시 시작 가능 여부를 확인한다. 영어·한국어·일본어·중국어 및 모바일 스크린샷을 육안 검수했다. 타이틀 브라우저 자동 검증에서는 광고 SDK를 대역으로 교체하며 실제 광고와 iOS 실기기는 검증하지 않는다.

**Concept-Derived Visual Tags**: `mineral-lit-ruins`, `cold-stone-warm-lanterns`, `silver-explorer`.

## 1. Visual Concept

청록 크리스털의 빛과 따뜻한 랜턴이 잠든 남청색 지하 유적을 밝힌다.
첨부 이미지는 아트 참고 자료이며 그 안의 요소를 새 게임 규칙이나 지시로 해석하지 않는다.
기존 가로 1280×720 플레이 공간에 이미지의 색·소재·공기감을 옮긴다. 세로 레퍼런스의 발판 배치를 복사하거나 레벨·물리·판정을 변경하지 않는다.

## 2. Color Palette

| Role | Color | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Player | Silver ice | #C8EDF5 | 은색 로봇, 밝은 외곽, 청록 눈 |
| Threat | Neon pink | #FF65ED | 뾰족한 가시, 톱, 위험 발동 |
| Reward | Emerald | #39FFA2 | 출구·진입 화살표·클리어 |
| Surface | Crystal cyan | #62E6FF | 밟는 면의 상단, 수정, 선택 강조 |
| Environment | Midnight blue | #040923 → #253D89 | 짙은 천장·청색 안개·다층 유적 |

보라 #B395FF는 기존 중력/상태 표식으로 유지한다. 랜턴의 호박색은 주변 장식에만 사용하며 목표물이나 위험 판정이 아니다. `src/visuals.ts`의 역할색과 HUD 앵커를 렌더링에서 공유한다.

## 3. Object Rendering Specifications

- 로봇: 작은 은색 금속 외피, 검은 바이저, 청록 눈, 노란 별 안테나. 얼굴 레이어와 기존 40×48 원점·충돌 크기를 유지한다.
- 발판: 실제 노출된 고정 발판에 청록 상단과 컨셉의 금속 리벳 소재. 내부 고정 블록은 어두운 보라 벽돌로 채워 반복 발광 격자를 줄인다. 특수 블록의 균열·점선·숨김·트랩 이음선·낙하 경고는 보존한다.
- 함정: 핑크 결정 면과 밝은 뾰족한 테두리. 숨은 가시와 이동 함정의 표시 시점은 기존 로직 그대로다.
- 문: 에메랄드 프레임과 어두운 녹색 내부, 기존 진입 화살표와 비콘. 가짜 문을 색으로 구분하는 새 단서는 추가하지 않는다.
- 수정: 첨부 이미지의 하단 수정 군집을 청록색 기반 알파로 추출. 외곽 벽·천장 프레이밍에만 배치한다.
- 랜턴: 첨부 이미지의 랜턴을 실루엣 마스크로 추출. 고정 발판 아래 빈 공간에만 배치하고 호박색 국소 광원을 붙인다.

## 4. Background & Environment

저대비 사각 유적 부조 → 세 겹의 단절된 암반 실루엣 → 천장/주변 암석과 수정 → 실제 발판 → 캐릭터/위험 순으로 깊이를 만든다.
중앙은 넓은 어두운 여백으로 유지한다. 장식용 원경 발판은 낮은 대비와 불규칙한 파손 실루엣으로 실제 청록 발판과 구분한다.
반사광은 화면 바닥의 짧은 청색 선만 사용한다. 챕터마다 같은 남청색 계열 안에서 청록·보라·중성 청색으로 변주한다.
배경과 텍스처는 한 번 베이크하며 실시간 노이즈나 전체 화면 블룸을 사용하지 않는다. 기존 광원/입자 예산을 유지한다.

## 5. Feedback Effects

| Event | Visual Response | Tag Reference |
| :--- | :--- | :--- |
| Clear | 녹색 출구의 국소 광원·기존 파동·입자 | mineral-lit-ruins |
| Damage | 분홍 충돌 광원·기존 화면 반응·묘비 | silver-explorer |
| Jump / land | 은청색 짧은 잔광·기존 스쿼시/먼지 | silver-explorer |
| Hidden hazard | 기존 공개 시점에만 가시와 광원 표시 | mineral-lit-ruins |
| State change | 기존 보라색 구역과 방향 표식 | mineral-lit-ruins |

## 6. Relationship with Visual Tags

광물 빛은 청록 발판과 수정의 소재를 통일한다. 차가운 암반과 따뜻한 랜턴은 색온도로 깊이를 만든다. 은색 탐험 로봇은 배경보다 명확한 외곽과 표정으로 시선을 모은다.

## 7. AI-Generated Look Suppression Rules

### 7.1 Visual Hierarchy Rules

- Protagonist: 은색 작은 로봇과 청록 눈.
- Threat: 분홍색의 뾰족한 가시와 회전 톱.
- Reward: 녹색 수직 출구.
- 2-second recognition check: HUD 없이 로봇·날카로운 위험·녹색 문이 형태와 역할색으로 구분되어야 한다.

### 7.2 Limits on Familiar Template Symbols

- Adopted familiar elements (max 2): 가시와 톱.
- Replaced unique element: 일반 회로 기판 배경을 크리스털이 자란 지하 유적과 랜턴으로 교체.

### 7.3 UI-Independent Feedback

| Event | Non-UI visual response | Intensity (Low/Med/High) |
| :---- | :--------------------- | :----------------------- |
| Score | 점수 없음. 클리어 때 녹색 파동과 광원 | High |
| Damage | 분홍 충격·묘비·기존 사망 연출 | Med |
| Near miss | 실제 판정이 없어 새 효과 없음 | Low |

### 7.4 Composition and Gaze Guidance

- Initial focal point: 밝은 은색 로봇.
- Visual flow: 청록 발판 상단 → 녹색 출구.
- Anti-center-clutter implementation: 어두운 중앙 여백, 주변 수정, 고정 발판 아래 랜턴, 저대비 원경.

## Asset handoff / provenance

`public/art/cavern/crystal-cluster.png`, `lantern.png`, `platform-face.png`는 사용자가 이번에 첨부한 컨셉 이미지에서 파생했다. 이미지 생성 모델로 만든 새 아트가 아니다. 파생 소재는 Boot에서 로드하며 불러오지 못하면 기존 Canvas 텍스처가 대체한다.
`src/cavernArt.ts`는 배경·암석·로봇·가시와 대체 장식을 생성한다. 향후 독립 제작 스프라이트로 교체할 경우 청록 광물, 은색 외피, 분홍 위험, 녹색 문을 유지하고 배경에 실제 출구처럼 보이는 녹색 장식을 넣지 않는다.

## Verification · 2026-12-03

타입 검사와 프로덕션 빌드 통과. diff 공백 검사 통과. 실제 브라우저에서 1·6·12·20레벨의 챕터 색, 장식, 발판·로봇·출구 대비와 20레벨의 분홍 가시 표시를 확인했다. 이동 확인 중 기존 광고 흐름이 실행되어 이동·완주 검증으로 계산하지 않는다. iOS 실기기와 전체 레벨 완주는 검증 범위에 포함하지 않는다. 레벨·시뮬레이션 파일은 이번 작업에서 수정하지 않았다.

---

# 이전 방향 기록 (아래는 현재 방향보다 우선하지 않음)

# Visual Design: Neon Trickster — Digital Circuit

## Title cover · 2026-12-03

시작 흐름은 Boot → Title → Game, 보조 동작은 Title → Menu(레벨 선택)로 한다.
`concept-derived` tags: `neon-comic-cover`, `midair-panic`, `electric-circuit`.
첨부된 사용자 이미지 자체를 `public/art/title-key-art.png`로 보관하여 사용한다. 새로 생성한 일러스트가 아니다.
이미지 생성 도구가 이 세션에 없어 생성/API 호출은 하지 않았다. 향후 독립 제작 아트로 교체할 수 있도록 별도 텍스처로 분리했다.

- 주인공: 중앙에서 함정을 피하는 로봇. 위험: 날카로운 가시·레이저. 보상: 오른쪽의 녹색 출구. 글자 없이도 이 세 가지가 읽힌다.
- 팔레트: cyan #69F4F5는 시작 동작/전기, magenta #FF81D5는 함정의 에너지, green #52FF97은 출구, navy #05081B는 조작 영역의 대비에 사용한다.
- 상단 브랜드와 중앙 캐릭터는 원본 전체 구도를 유지한다. 하단 240px에만 어두운 그라데이션을 얹어 시작·레벨 선택의 위계를 만든다.
- 출구·레이저의 국소 빛과 작은 상승 입자 20개만 움직인다. 아트 자체의 확대·흔들림은 없으며 reduced-motion에서는 효과와 페이드를 생략한다.
- UI는 런타임 텍스트: 11개 언어의 시작/계속/레벨 선택, 저장한 진행도에서 계속, 음소거와 언어 변경. 이미지에 포함된 영문 로고/장식 문구는 원본대로다.
- 아트는 LINEAR 필터, 플레이용 텍스처는 기존 픽셀 필터를 유지한다. 다운로드 실패 시 기존 배경과 브랜드명으로 시작 동작을 제공한다.
- 실제 브라우저에서 초기 타이틀, 레벨 선택, Esc 복귀, Enter로 첫 레벨 시작을 확인했다. `npm run build` 통과.

이 절은 타이틀에만 적용한다. 아래의 디지털 회로 규칙은 실제 플레이 화면에 계속 적용한다.

## Current direction · 2026-12-03

사용자가 스카이라인 익스프레스의 색과 공간감을 선택하고, 세계관을 **디지털 회로 속 픽셀 세상**으로 변경했다.
캐릭터는 초기의 단순하고 귀여운 형태, 출구는 알기 쉽고 강한 형광색으로 한다.
아래의 과거 궤도 시설/금속 네온 규칙보다 이 절을 우선한다.

**Concept-Derived Visual Tags**: `layered-silicon`, `friendly-pixel-bot`, `fluorescent-gateway`.

### Users, action and baseline

글로벌 캐주얼 유저가 1280×720 가로 화면에서 작은 로봇을 이동·점프시켜 출구로 간다.
죽으면 남는 묘비는 다음 시도의 발판이다. 기존 물리·레벨·판정·입력·광고 흐름과 다국어 문자열은 유지한다.
도시·철도·창문·간판 대신 큰 칩과 직각 회로 배선으로 공간의 깊이를 만든다. 화면의 주인공은 크림 로봇과 라임 출구다.
기능 글자는 기존 다국어 FONT, 굵은 숫자와 어두운 판을 사용한다. 설명을 위한 가짜 코드 문구는 넣지 않는다.

### Current palette and assets

| Role | Hex | Usage |
| :--- | :--- | :--- |
| Player | #FFF1C7 | 크림 외피, 점프·착지 입자 |
| Threat | #FF596F | 가시·톱·충돌·발사 예고 |
| Reward | #BAFF45 | 출구 프레임·비콘·클리어 |
| State | #B395FF | 중력·숨은 블록·상태 전이 |
| Surface | #A59ADA | 어두운 발판 상단·UI 선택 |

역할표는 `src/visuals.ts`, 디지털 텍스처는 `src/digitalArt.ts`가 구현한다.
기본 배경 #2D2058 → #63358E → #AA4E9B. 챕터별 청보라·자홍·따뜻한 보라로 변주한다.
발판 #1B203E/#252943, 묘비 #B3A6D5. 포탈 쌍과 기존 함정 식별 단서는 유지한다.

- 로봇: 40×48 텍스처 안에 크림 외피·어두운 바이저·별도 눈 두 개·작은 미소·단일 안테나. 기존 PW/PH와 원점 유지.
- 발판: 기존 40px 충돌 면, 2px 밝은 상단, 네모난 외곽과 작은 내부 배선. 8px 투명 패딩 유지. 균열/고스트/트랩 이음선/낙하 경고를 유지한다.
- 출구: 라임 프레임·짙은 내부·진입 화살표·위의 아래 방향 비콘. 셀 내부의 문은 원래 40×40 위치를 유지한다. 비콘만 투명 패딩에 그린다.
- 가짜/즉사/도망 문: 모두 같은 형광 계열을 사용해 색만으로 답을 알려주지 않는다. 기존 미세한 가짜 문 흔적은 유지한다.
- 묘비: 밝은 네모·X 눈·흰 상단. 밟는 블록으로 읽히도록 어두운 타일과 분리한다.
- UI: 계단형 모서리·색면·얇은 상단 립. 기능 글자는 발광 번짐 대신 작은 단색 그림자. 메뉴 하단 조작 안내는 어두운 바탕 위 밝은 글자.
- 에셋은 부트 시 Canvas로 생성하며 nearest 필터를 사용한다. 외부 이미지 다운로드·새 라이브러리 없음. 새로운 스프라이트 이미지 패키지는 필요하지 않다.

### Current environment and motion

원경 다이 → 중경 회로·비아 → 모서리의 어두운 칩 → 실제 발판 순으로 깊이를 만든다.
중앙 칩 선은 두 겹으로 제한하고 밝은 면/배선 알파를 낮춰 희뿌연 중첩을 줄인다. 주변부의 작은 단자만 밝힌다.
데이터 신호는 수평으로 천천히 흐르는 작은 네모다. 큰 사선 무대 광선은 제거한다.
배경은 챕터마다 한 번 생성한다. 기존 수 제한 내의 국소 ADD 발광·파동·입자와 표정·스쿼시는 유지한다.
클리어는 기존 금색 대신 라임 역할색을 따른다. 함정 발동 시간과 숨은 가시 광원 공개 시점은 변경하지 않는다.

### Current AI-Generated Look Suppression Rules

- Protagonist: 작은 크림 로봇. Threat: 날카로운 코랄. Reward: 라임 수직 게이트와 진입 화살표.
- 2-second recognition check: 글자가 없어도 로봇·가시/톱·게이트가 형태와 색으로 분리되어야 한다.
- Adopted familiar elements (max 2): 가시, 톱. Replaced unique element: 금속 건축/도시를 큰 실리콘 회로로 교체.
- Score: 점수 없음, 클리어 때 라임 파동(High). Damage: 코랄 충돌 파동과 묘비(Med). Near miss: 실제 판정 없어 생략.
- Initial focal point: 하단 로봇과 출구. Visual flow: 발판 상단과 묘비를 따라 이동. Anti-center-clutter: 중앙선 알파·장식·VFX 수 제한.

### Current verification

실제 브라우저에서 챕터 1/2/3 배경, 로봇 이동·시작, 가짜 문 충돌·사망 카운트, 레벨 선택을 확인했다.
타입 검사와 diff 공백 검사 통과. 물리·레벨 변경이 없어 솔버는 재실행하지 않았다.
독립 스크린샷 검토는 수정 전 7/10으로 메뉴 하단 안내 대비와 희뿌연 배경을 지적했다.
안내 바탕·글자 대비와 잠금 글자를 개선하고 밝은 배경 면·중앙선의 중첩을 줄였다. 수정 후 화면은 주 에이전트가 재확인한다.
실제 증거는 `.oil-ui/digital-circuit/shots/`. iOS 실기기·전체 언어·모든 레벨과 클리어 상태는 이번 검수 범위에 포함하지 않는다.

---

## Archived direction · superseded by Current direction above

**Concept-Derived Visual Tags**: `machined-neon`, `split-energy-hatch`, `localized-impact`.

## 1. Visual Concept

조용한 궤도 시설에서 장난스러운 민트 로봇이 배신하는 기계 장치를 통과한다.
Phaser와 기존 절차적 Canvas 텍스처를 유지한다. 추가 이미지나 실시간 블룸은 쓰지 않는다.

## 2. Color Palette

`src/visuals.ts`의 VISUAL이 렌더러와 검수에서 공유하는 역할표다.

| Role | Color | Hex | Usage |
| :--- | :--- | :--- | :--- |
| Player | Mint | #73FFE0 | 주인공, 점프·착지 |
| Threat | Coral | #FF596F | 가시, 톱, 충돌, 발사 경고 |
| Reward | Gold | #FFD879 | 출구, 클리어 |
| State | Violet | #B395FF | 중력, 숨은 블록, 상태 전이 |
| Environment | Electric blue | #489FCA | 금속 발광 립, HUD 경계; 배경은 더 어둡게 |

포탈 쌍과 기존 함정 종류의 보조색은 식별 기능 때문에 유지한다.
가짜 출구는 진짜와 가까운 색과 형상을 유지한다. 색상만으로 속임수를 제거하지 않는다.

## 3. Object Rendering Specifications

- 로봇: 밝은 윗면, 어두운 바이저, 민트 LED 눈. 최대 5도 기울기와 제한된 스쿼시.
- 발판: 둔한 금속 경계, 밝은 상단 립, 어두운 홈. 함정별 기존 균열·이음새 유지.
- 위험물: 뾰족한 코랄 실루엣과 금속 반사면. 활성 중에는 축소 연출을 추가하지 않는다.
- 출구: 금속 아치 속 금색 에너지 이음선과 서로 마주 보는 화살표. 추가 표지판 없음.
- 묘비: 기존 단단한 블록과 X 눈 유지. 새 물성이나 충돌 변화 없음.

## 4. Background & Environment

배경 0 → 희미한 장식 1 → 구역 2 → 경고 경로 4 → 발판 5 → 함정 6–8 →
플레이어 10 → 국소 효과 11 → 비네트 20 → HUD 29–31 → 패널 35 이상.
반응로 곡선, 주변부 발광 배관과 작은 정비 패널은 배경 텍스처에 한 번 굽는다.
중앙 장식의 대비를 낮추고 떠다니는 장식은 작은 청색 점 16개로 제한한다.
상단 청색·보라 광원에서 느린 빛줄기 2개가 내려온다. 금속 타일은 40px 면을 유지하고
주변 8px 여백에 빛 번짐을 굽는다. 캐릭터는 민트 광륜·발밑 플레어·이동 빛 입자로 강조한다.
출구와 위험물은 각자의 색으로 국소 발광한다. 숨은 가시의 광원은 완전히 전개된 뒤에만 켠다.
국소 발광과 빛줄기는 ADD 합성 스프라이트이며 실제 동적 그림자나 물리 기반 조명은 아니다.
챕터의 배경 색온도만 바꾸고 주인공·위험·보상 색은 바꾸지 않는다.

## 5. Feedback Effects

| Event | Visual Response | Tag Reference |
| :--- | :--- | :--- |
| Jump / land | 민트색 납작한 파동, 먼지, 제한된 변형, 짧은 플레어·별 입자 | localized-impact |
| Crumble / trap | 기존 발동 순간 주황 국소 파동 | machined-neon |
| Flying spike warning | 기존 경고 시간에만 붉은 경로와 점선 표시 | localized-impact |
| Teleport | 보라 파동 + 기존 청색 입자 | split-energy-hatch |
| Collision death | 붉은 파동, 짧은 섬광, 제한된 흔들림 | localized-impact |
| Void death | 보라 파동; 충돌 섬광 없음 | localized-impact |
| Clear | 금색 큰 파동, 방사광, 수평 플레어, 민트·금색 폭발 | split-energy-hatch |
| Near miss | 없음: 실제 회피를 판별하는 이벤트 없음 | — |

## 6. Relationship with Visual Tags

기계 가공된 홈은 발판 재질에, 에너지 이음선은 출구 정체성에 사용한다.
파동은 발생 위치를 설명하며 화면 전체를 채우는 상시 효과를 대체한다.

## 7. AI-Generated Look Suppression Rules

### 7.1 Visual Hierarchy Rules

- Protagonist: 바이저와 민트 눈을 가진 유일한 작은 로봇.
- Threat: 날카로운 코랄 형상. 배경에는 이 색을 쓰지 않는다.
- Reward: 금색 수직 에너지 해치.
- 2-second recognition check: HUD 없는 프레임에서 세 형상의 분리 여부를 검수한다.

### 7.2 Limits on Familiar Template Symbols

- Adopted familiar elements (max 2): 가시, 톱날. 기존 플레이 문법 유지.
- Replaced unique element: 단순 초록 문을 기계식 에너지 해치로 교체.

### 7.3 UI-Independent Feedback

| Event | Non-UI visual response | Intensity (Low/Med/High) |
| :---- | :--------------------- | :----------------------- |
| Score | 점수 없음; 클리어 때 금색 파동 | High |
| Damage | 충돌점의 붉은 파동; 추락은 보라 | Med |
| Near miss | 실제 판정이 없어 생략 | Low |

### 7.4 Composition and Gaze Guidance

- Initial focal point: 하단 왼쪽 민트 로봇.
- Visual flow: 발판 윗면을 따라 금색 출구로 이동.
- Anti-center-clutter implementation: 작은 저대비 배경 점, 국소 효과 수 제한, 어두운 HUD 판.

## Review

개발 서버에서 `?reviewLevel=8`처럼 1–20 레벨을 직접 열 수 있다. 프로덕션에는 적용되지 않는다.
검수 범위와 미확인 항목은 `FEEL_TUNING.md`에 기록한다.

## Rounded mobile typography · 2026-12-03

Typography now uses distinct display and info roles with rounded localized CJK
families, shared casual Latin headings and steady-width UI numerals. Use thin,
sharp dark edges only on large overlaid text; keep small CJK counters open.
Canvas text uses 2x–3x rasterization and extra vertical padding. Font provenance,
weight mapping and validation live in `TYPOGRAPHY_DECISION.md`.
