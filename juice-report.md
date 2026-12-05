# Neon Trickster · 네온 표현·효과음 검토 (2026-12-05)

최신 후속 적용: [탄성·접촉·조명 검증](docs/CRAFTED_FEEL.md).
플레이어/스프링 탄성, 지형 바운스, 안테나·상황 시선, 국소 임팩트와 저해상도 조명을 구현했다.
전후 소스 스캔은 각각 53개 파일, 함수 282→296개다. 이름 기반 스캐너는 새
`visual-spring`을 게임 점프 발사로 오인하고 절차음 피치 변주도 놓친다.
`no_pitch_variation`, `launch_without_timer_reset`, 설정 객체의 `hit_stop` 탐지를
그대로 구현 결함으로 간주하지 않았다. 실제 소스·122개 렌더러 검사와 150개 씬 trace로 확인했다.

후속 HUD·VFX 검토와 적용 결과는 [STUDIO_VISUAL_POLISH.md](docs/STUDIO_VISUAL_POLISH.md)에 있다.
판과 버튼의 위계, 포탈/스프링의 상태 표현, native preFX를 적용할 층을 실제 캡처로 비교했다.

후속 오디오 폴리싱 A-01~05를 적용했다. 실제 효과음 17종, 네 BGM 믹스, 이벤트/복귀 검증과
스캐너 오탐·실기기 청취 한계는 [SFX_POLISH.md](docs/SFX_POLISH.md)에 기록했다.
아래는 앞선 시각 표현 작업의 판단과 당시 범위다.

의도: 함정의 장난을 읽고, 정밀하게 도약하며, 실패 직후 다시 시도하는 100개 캠페인과 50개 분리 미리보기.
범위는 presentation 단계다. 기존 물리·맵·입력·BGM·재시도 시간을 유지한다.

`game-juice` MIT, 소스 `m4bwav/game-juice@0c81ecea84003fc3f100353c3974c8fe1f1499b8`의
juice-scan / juice-principles / juice-apply를 사용자 스킬 폴더에 설치했다.
다음 턴부터 자동 발견 가능하다. 다른 추천 스킬은 기존 로컬 스킬과 역할이 중복되므로 추가하지 않았다.
Phaser는 실제 설치 버전 3.90.0을 기준으로 엔진 API와 대조했다. 새 런타임 패키지는 없다.
scan/apply의 갱신 예정일은 2026-11-25로 지났다. 별도 evergreen 플러그인이 없어 자동 갱신은 실행하지 못했고,
현재 소스·타입 검사·실제 브라우저로 사용하는 API를 검증했다. freshness 확인을 완료했다고 간주하지 않는다.

## 조사와 근거

scanner v1.5.2 첫 전체 검색은 스크래치 사본·폰트 도구까지 오인했다.
두 번째 검색은 scanner의 `SKIP_DIRS`에 artifacts/ios/native/tools를 추가해 런타임 49파일만 읽었다.
51개 순간 후보를 찾았고, confidence/gap 상위 15개 함수와 직접 호출되는 렌더·효과·입력·판정 코드를 확인했다.
`die`, `StageRuntime.step`은 의도적으로 표시를 갖지 않는 sim 경계이며 `hit`은 묘비 사각형 교차 helper다.
버튼은 간접 sfx와 pointer scale을 이미 갖고 있다. 후보 수는 실제 미흡한 순간 수가 아니다.

- 입력: `GameScene.readInput/update`와 `World.step`; 60Hz, 속도 300px/s, 중력 2000px/s²,
  점프 720px/s, 스프링 1000px/s, 코요테/버퍼 각각 6틱 (`src/sim.ts` 상단).
  scanner의 `no_jump_buffer`는 오탐이다. 실제 키·터치 경로도 별도 실행한다.
- 점프·착지·붕괴·사망: `GameScene.processEvents/onDeath`는 이미 변형·풀링·사운드·진동을 가진다.
  사망은 0.35배속과 epoch 보호 복귀가 있다. 추가 정지 시간은 채택하지 않았다.
- 배경·목표·위험: 기존 색상 역할을 유지한다. 플레이어/위험/출구가 효과보다 앞서 읽혀야 한다 (J1/J6/J11).
- 오디오 scanner의 pitch variation 누락은 이번 시각 작업에서 해결했다고 주장하지 않는다.

## 선택한 변경

| ID | 순간 / 실제 함수 | 근거·수치 | 대안과 결정 |
|---|---|---|---|
| S-01 | 빠른 도약·도망문 / `GameScene.syncWorld`, `NeonAccents.sample` | P-03/P-07/P-15. 수직 속도 >600, 42ms 간격, 210ms 수명, alpha≤0.3. 플레이어 5개/문 3개 | 입자 증량은 이미 있는 표현과 겹친다. 전체 화면 shader는 모바일 비용이 크다. 풀링된 실루엣 잔상을 선택 (impact 2 / effort 2) |
| S-02 | 열쇠·출구 해금 / `GameScene.processEvents/syncWorld`, `NeonAccents.collect/update` | P-06/P-11/J6. 460ms, 세 빛줄기, 동시 4회. 목표가 이동하면 끝점을 함께 갱신 | HUD 문구는 새 번역·시선 이동을 요구한다. 단순 폭발 증량보다 원인→목표 연결과 국소 해금 링 선택 (impact 2 / effort 2) |
| S-03 | 레이저·비행 가시 예고 / `GameScene.buildHazards/syncWorld` | P-13/P-18. 기존 warning tick을 그대로 사용, 레이저 6단계 수렴 표시, 비행 진행 방향 화살표 | 더 빠른 점멸은 피로가 크다. 밝기 수렴과 형태로 강조한다. 가시 경고를 world camera 좌표로 맞추고 phone view 안에 둔다 (impact 3 / effort 1) |
| S-04 | 모션 감소 / `GameScene.shake`, `NeonAccents.sample/collect` | P-18/J12. 기존 shake 5경로 공통 차단, 새 잔상·이동 궤적 생략 | 기존 일부 이벤트만 차단하던 불일치를 공통 helper로 해결 (impact 2 / effort 1) |

구현 예: `neonAccents.sample(player, exitImg, fastLaunch, fleeing, reducedMotion)`;
`neonAccents.collect(keyX, keyY, reducedMotion)`; `shake(duration, intensity)`.
`src/neon-accents.ts`의 `NEON_POLISH`는 각 새 표현의 스위치와 튜닝 값을 모은다.
키 수치 갱신은 즉시 일어나고 효과 완료를 기다리지 않는다. 숨겨진 출구로는 궤적을 보내지 않는다.

## 과잉 표현·확인 범위

새 전체 화면 섬광·히트스톱·카메라 왜곡은 없다. 새 장식은 기존 위험/목표보다 낮은 depth다.
레이저는 활성 판정 폭 8px를 유지하고 바깥쪽에 낮은 alpha의 빛만 더한다.
비행 가시는 기존 Z_WARN 종료 틱에 동일하게 나타난다. 경고 모양·좌표만 바꾼다.

전후 프레임/스캐너 JSON/원본 사본은 로컬 `artifacts/neon-polish/`에 있다.
사후 scanner는 50파일에서 52개 후보를 보고했다. `no_hit_stop` 대신 새 상수표를
`hit_stop_ignores_hit_rate`로 오인한다. 실제 hit-stop은 추가하지 않았다. 스캐너 채널 점수는 판정 근거로 쓰지 않는다.

사람의 재미·손맛 평가는 uncalibrated다. iPhone GPU/발열/60fps, 새 영상의 섬광 분석기 검사,
독립적인 블라인드 화면 해석, 새 효과를 켠 상태의 음량·음악 청취 평가는 수행하지 않았다.
오디오는 이번 변경 범위에 없으며 기존 오디오 검증을 새 청취 결과로 주장하지 않는다.
실기기에서는 68의 스프링 궤적, 71의 도망문 잔상, 43의 열쇠→출구 표시가 다음 착지를 가리지 않는지 확인한다.
