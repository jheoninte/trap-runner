# 네온 표현 변경 · 2026-12-05

## 후속 HUD·VFX 스튜디오 패스

game-dev-studio의 Focused Review와 Phaser 공식 animation/filter 지침을 현재 3.90에 맞춰 적용했다.
공용 금속 패널·명확한 primary CTA, 포탈 회로 atlas, 스프링 glyph recoil, 출구 뒤의 작은 native Glow를 추가했다.
버전 경계·원복·전후 화면·검증은 [STUDIO_VISUAL_POLISH.md](docs/STUDIO_VISUAL_POLISH.md)에 기록했다.

## 후속 효과음 폴리싱 A-01~05

`src/sfx-kit.ts`에 게임 전용 17종 recipe·변주·중복 제한·우선순위 재생을 추가했다.
`AudioEngine`은 기존 음악/오디오 복귀 경계를 유지하며 중요 효과음에 짧은 음악 duck을 적용한다.
착지에는 기존 EV의 충격 강도를 전달하고, 붕괴 시작/완료와 레이저 경고/활성을 구분한다.
`SFX_TUNING.enabled/variation/musicDucking`으로 새 표현을 끌 수 있다.
튜닝 수치, 원복·baseline 위치, 출력 레벨과 검증은 [SFX_POLISH.md](docs/SFX_POLISH.md)에 있다.
새 외부 라이브러리·음원 자산·BGM 교체는 없다. 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 앞선 시각 표현 작업

S-01~04 구현. 자세한 발견·대안·선택 근거는 [juice-report.md](juice-report.md).
Phaser 3.90 내장 Image/Graphics만 사용하며 패키지·sim·레벨·오디오 변경은 없다.

- `src/neon-accents.ts`: 플레이어 잔상 5개, 문 잔상 3개, 열쇠 궤적 Graphics 4개를 씬 생성 시 예약한다.
  방출 간격 42ms, 잔상 210ms/alpha 0.3, 수직 속도 기준 600px/s, 궤적 460ms/곡률 최대 64px.
  delta×scene.time.timeScale로 나이를 누적하고 Clock pause 중에는 멈춘다.
- `GameScene`: 스프링/빠른 낙하·도망문에 잔상을 연결하고 열쇠 수집에 이동하는 출구를 향한 세 빛줄기를 보낸다.
  열쇠가 필요한 출구를 처음 해금했을 때만 국소 링/빛을 더한다. 숨겨진 출구의 위치는 궤적으로 누설하지 않는다.
- 레이저 경고는 실제 warning 구간을 6단계로 나눠 괄호가 수렴한다. 활성 광선 8px와 판정은 그대로다.
  비행 가시는 진행 방향 화살표를 추가하고 `!`를 world camera로 옮겨 폰 확대에서도 행이 일치하게 했다.
- 카메라 shake 5곳을 기존 reducedMotion 플래그를 읽는 helper로 통일했다.
  모션 감소에서는 새 잔상/궤적을 생략하며 경고는 형태로 읽을 수 있다.

모든 풀은 기존 `effectEpoch`를 올리는 `resetRunEffects()`에서 동기적으로 비운다.
재시도·씬 종료 후 실행될 새 callback이나 전역 listener는 만들지 않았다.

## 스위치와 되돌리기

`src/neon-accents.ts`의 `NEON_POLISH`에서 `motionEchoes`, `keyLinks`, `keyConfirmation`,
`progressiveWarnings`를 false로 바꾸면 해당 새 장식을 끌 수 있다. 모션 감소는 OS 설정을 따른다.
카메라 좌표 보정과 reducedMotion 누락 보정은 유지된다.

이전부터 미커밋 변경이 많아 HEAD로 되돌리면 다른 작업도 잃는다.
이번 변경 직전 GameScene/run-effects/visuals/art 사본은 로컬 `artifacts/neon-polish/baseline/`에 보관한다.
실행 중 기존 개발 서버를 재사용했고, 커밋·푸시·네이티브 복사·TestFlight 업로드는 하지 않았다.

## 검증 기록

- 전체 `npm run check:release` 통과: 타입, 스테이지/모바일/언어/클립/Game Center/이동/회귀,
  전체 해법·콘텐츠·재시도 검사와 프로덕션 빌드. 이후 숨김 출구 보호/스위치 보완에도 타입·빌드와 실제 씬 검사를 다시 통과했다.
- `tools/review-release.mjs`: 150개 실제 씬에서 매 고정 틱이 기존 Node trace와 일치한다.
- `tools/check-run-effects.mjs`: 기존 효과·시간·카메라·양방향 접지 검사 181개 통과.
- `tools/review-neon-polish.mjs`: 1,803개 확인 통과. 100회 효과 포화/초기화, 풀 상한, 객체·타이머·트윈 증가 없음,
  시뮬레이션 불변, 시간 배율/정지, 중력 반전 포즈, 이동 목표, 모션 감소, 실제 quick restart,
  숨김 출구, 레이저 240틱 경계, 양방향 폰 경고 좌표와 실제 100ms 키·터치 입력을 검사한다.
  load→idle 3초→키/터치 6초 이상 경로에서 콘솔 오류·예외·크래시를 감시한다.
- 최종 `dist/`도 기존 smoke-testing-web-games harness로 idle 3초/input 6초 통과했다.
  번들 Playwright/Edge를 쓰기 위해 실행 파일 경로만 주입한 로컬 harness를 사용했다.
- 동일 seed/시각/상태의 전후 캡처 각각 7장: 68 도약, 43 수집, 46 레이저, 71 도망문,
  폰 레이저/양방향 비행 경고. 눈으로 플레이어·위험·출구 수치와 조작 데크가 가려지지 않음을 확인했다.
- 기존 render CPU probe를 동일 68/91/130/150에 각각 9,000틱 실행했다.
  씬 syncWorld 중앙값은 전후 모두 0.002~0.007ms 범위였다. GPU·프레임 cadence·녹화·iPhone 측정이 아니다.
  원자료는 로컬 `artifacts/performance/neon-before`, `neon-after`에 있다.

구조/난이도는 기존 캠페인 검사를 사용하고 presentation/cleanup 범위만 변경했다.
새 문구·점수·조작·판정·스폰은 없으며 기존 레이저 활성 영역의 시각 폭과 타이밍을 유지한다.
독립 블라인드 화면 독자, 변경 후 음악/효과음 청취·섬광 분석기, iPhone 실측은 수행하지 않았다.
기존 오디오를 변경하지 않아 새 청취 결론은 내리지 않는다. 사람의 재미·손맛 평가는 uncalibrated다.

실기기 확인: 68 스프링 잔상이 착지점을 가리는지, 71 추격 중 출구 잔상과 진짜 문을 구별하는지,
43의 키 궤적이 출구를 찾는 데 도움이 되는지, 연속 사망/재시도·중력 반전/포탈·녹화 동시 실행 시
60fps·발열·메모리가 유지되는지 확인한다.
# 2026-12-05 · C-01~06 탄성·접촉·광원

사용자 제안의 1단계+2단계 핵심을 적용했다. `visual-spring.ts`, `bounce-sparks.ts`,
`juice-renderer.ts`를 추가하고 `GameScene.ts`, `cavernArt.ts`, `studio-effects.ts`에 연결했다.
기본 강성/감쇠 420/16, 안테나 380/14, 타일 480/18, 입자 풀 32,
임팩트 33ms/간격 334ms, 시선 260ms/260px, 조명 320×180/30Hz/알파 0.14다.
`CRAFTED_FEEL` 개별 플래그로 끄며 타일은 기존 스튜디오 설정을 따른다.
OS 모션 감소·Canvas·초기화 경로를 포함한다. 맵/물리/입력/재시도 시간은 이 작업에서 보존했다.
검증 중 변경된 113번 맵의 파생 해법 캐시를 읽기 전용 솔버 결과로 갱신했다.
테스트·예산·원복·미구현 제안·실기기 한계는 [CRAFTED_FEEL.md](docs/CRAFTED_FEEL.md)에 기록했다.
작업 전 소스는 로컬 `artifacts/crafted-feel/baseline/`에 있다. 커밋·푸시·업로드는 하지 않았다.

## 장소 통일·진입/완료·캐시 P-01~06 · 2026-12-06

기존 배경 작업 위에 장소별 타일 몸체, 기존 안전 장식 위치의 테마 소품,
새 장소의 background-first 진입, 20개 구간의 클리어 조명과 재진입 캐시를 추가했다.
`src/place-style.ts`, `src/place-dressing.ts`, `src/scenery.ts`, 두 Scene,
`src/scenery-motion.ts`, `src/settings.ts`, `src/save.ts`, `src/locales/scenery.json`이 구현 경계다.

- `PLACE_POLISH.materials/props/arrivals/clearLandmarks/cache`: 각각 true. false로 개별 원복.
- 타일: padding 8, contact rows 8, body mix 0.82, 대상 최대 채널 126. 원본 자산은 보존한다.
- 소품: 최대 24, glow alpha 0.16→0.10, 기본 주기 2600ms (변주별 +210ms).
- 진입: 60ms 뒤 500ms 페이드. 기존 100+620ms 입력 게이트와 플레이 시간은 그대로다.
- 완료: 650ms, alpha 0.24, 20개 구간의 실제 win만 단발 작동. 재도전 시 제거.
- 설정: 19개 언어의 Background animation, 기존 저장에 optional sceneryMotion으로 유지.
  끄면 grid/dust/prop glow를 즉시 정지한다. 시스템 모션 감소가 우선하며
  진입 레이어는 생략하고 완료 조명은 정적 상태로 제공한다. 흔들림·hit-stop·전체 화면 flash는 추가하지 않았다.

검증: 전체 release 통과, 150개 실제 씬 매 틱 Node 일치, 28개 배경/Canvas/모바일 재검증,
실제 타일 contact/alpha/bounds 보존, 캐시 texture identity/무재합성, 진입 입력 차단,
완료 중복·초기화·반대 사례, 설정 실제 클릭/저장/정지, 모든 새 옵션 off를 확인했다.
복사된 프로덕션 번들의 5개 스테이지/재도전/4개 실제 디코딩 음원과 런타임 smoke도 통과했다.
실제 iPhone GPU·발열·네이티브 입력은 미검증이다.

juice_scan 휴리스틱 before: 새 place-dressing moment 없음. after: 새 파일의 Tween/tween motion 채널 검출
(함수명은 destroy로 넓게 분류됨). 스캐너는 부정확한 분류가 있어 실제 브라우저 검사를 근거로 삼았다.
juice-apply의 정기 갱신일은 2026-11-25로 지났다. 설치된 Phaser 3.90 API로 실행 검증했으며,
이 호스트에 Evergreen refresh 플러그인/registry가 없어 전역 스킬 갱신은 수행하지 않았다.

체험: 20→21 진행 시 입장 페이드, 40 클리어 시 먼 구조물의 빛, 설정의 배경 움직임 off를 확인한다.
먼저 조절할 값은 propGlowAlpha와 landmarkAlpha다. 상세 증거·원복은 docs/ATMOSPHERE_PLACES.md.
