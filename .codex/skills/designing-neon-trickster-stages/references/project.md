# 프로젝트 연결

경로는 저장소 루트 기준이다. 아래 내용은 2026-12-05 작업 트리를 확인한 안내이며 실행 시 현재 코드를 우선한다.

## 제작 원본과 상태

- `src/sim.ts`: Phaser 비의존 `Level`, `World`, `Input`, 60Hz 고정 스텝. `src/scenes/GameScene.ts`가 표시와 실제 입력/재시도를 담당한다.
- `src/levels.ts`: `LEVELS` 활성 팩, `UPCOMING_LEVELS` 후보 팩, `CONTENT_SOURCES` 제작 원본. 현재 출시 1~100, 후보 101~150이며 활성 수량은 매니페스트에서 재확인한다.
- `tools/authored-layouts.ts`, `src/levels/authored*.json`, `src/levels/expansion.ts`, `src/updates/`, `tools/generate-campaign.ts`: 해당 맵의 생성/등록 경로를 추적한다. `levelNN.json`만 바꾸고 생성 원본을 방치하지 않는다. `docs/campaign/UPDATE_WORKFLOW.md`를 따른다.
- `src/stages/contracts.ts`, `src/stages/runtime.ts`: 명시 레이저 그룹·바인딩·트리거·예약 동작·묘비 보호 셀의 계약. 맵별 런타임 스크립트 대신 지원되는 overlay를 사용한다.
- 레벨 제목/힌트는 `src/locales/levels.json`, `src/zhTW.ts`, `src/langs.ts`와 현재 로더의 우선순위를 확인한다. 예전 문서의 언어 수를 그대로 사용하지 않는다.

## 기믹을 정확하게 구별

`B` 스프링, `<`/`>` 컨베이어, `L` 레이저, `K` 열쇠, `G` 게이트, `S`/`s` 숨김 바닥/천장 가시, `T`/`t` 근접 지연 트랩도어, `Q`/`q` 트립와이어 붕괴, `Z`/`z` 비행 가시, `R` 도망문과 `r` 목적지다. `r` 자체를 새 함정으로 세지 않는다. 지원 여부와 세부 의미는 `Level` 파서와 stage 계약으로 확인한다.

현재 기본값은 코요테 6틱, 점프 버퍼 6틱, `HS_ARM=14`, `LASER_WARN=30`, `Z_WARN=24`다. 개별 레이저는 `laserWarningAt` 등으로 override되므로 전역 상수만 읽고 공정성을 판단하지 않는다. Celeste의 코너 보정·정점 보정이 이 게임에도 구현되어 있다고 가정하지 않는다.

## 솔버와 입력

- `tools/solver.ts`의 `solveLevel`은 5틱 매크로와 경유점 기반 가중 탐색이다. `key()`는 양자화되어 있고 탐색 예산이 있다. 최단 경로·불가능성·전체 상태 공간 증명을 주장하지 않는다.
- `tools/solve.ts`는 캐시 해법을 현재 물리로 다시 재생한다. 기본은 활성 `LEVELS`만 검사한다. `npm run solve -- 46 50`은 활성 46~50만 대상으로 한다. 후보 포함 검사는 `test:content`/`content:replays`의 현재 구현을 확인한다.
- witness는 `tools/level-solutions.json`. `npm run solve -- 46 --write`는 이 파일을 수정하므로 새 입력이 필요할 때만 쓴다.
- `src/stages/replay-input.ts`가 실제 누름 edge를 정의한다. `f` 새 누름 후 유지, `h` 직전 유지, `n` 해제, `p` 첫 틱 누름 후 해제, `t` 2틱 누름이다. 누른 채로 또 `f`를 보내면 새 점프가 아니다.
- `solveLevel(..., execution:{minJumpTicks:6})`의 조건은 짧은 탭 의존을 줄이는 제작 프로필이지 6틱 입력 마진 증명이 아니다.
- 새 규칙/상태를 만들 때 `World.clone/reset`, `StageRuntime.key`, 솔버 `key()`와 `src/stages/trace.ts`를 검토한다. `World.clone()`의 `tomb`는 공유되므로 분기에서 묘비 배열을 수정한다면 별도로 복사한다.

## 재사용 가능한 검사

| 도구 | 실제 확인 범위·주의 |
| --- | --- |
| `npm run typecheck`, `npm run solve` | 레벨/물리 수정 시 필수. 현재 물리의 완주 증거 |
| `npm run test:stages`, `npm run test:traversal` | 기존 동작·기믹·출발/착지 보호 회귀 |
| `npm run test:content`, `npm run test:retry` | 후보 포함 콘텐츠와 표본 재시도. 현재 대상과 한도를 코드에서 확인 |
| `npm run check:release` | 출시/팩 변경 완료 시 전체 검사. 외부 배포를 수행하지 않음 |
| `npm run content:replays` | 전체 활성+후보 해법을 현재 정의로 재생해 `artifacts/campaign/replays.json` 갱신 |
| `npx tsx tools/balance-campaign.ts stage-skill-before artifacts/stage-skill-run` | 정밀 입력 통계와 단순 입력 9종, 1800틱 예산. 사람 난도 모델 아님. 출력 경로는 새 실행별로 선택 |
| `npx tsx tools/audit-traversal.ts stage-skill --check` | 일반 오르막의 5px 표본 출발 창, 기존 최소 30px. 역중력/스프링/포탈 등은 별도 확인 |
| 이 스킬의 `scripts/measure-jump-window.ts` | 한 witness의 각 점프 누름 구간을 1틱씩 이동하는 조건부 완주 창. 상세는 measurement.md |

실제 씬 비교는 `tools/review-release.mjs`, `tools/review-polish30-40.mjs`, `tools/review-fair-traps.mjs`를 확인한다. Playwright와 개발 서버가 필요하다. 범위 검사는 `encounters.json` 등 사전 산출물과 고정 포트/출력 경로가 있으므로 준비 없이 명령을 복사하지 않는다. 오래된 trace로 현재 씬을 판정하지 않는다.

묘비 계약·사례는 `docs/campaign/CORE_CONTRACT.md`, `TOMBSTONE_AUDIT.md`, `FAIR_TRAP_PASS.md`, 이동 보호는 `TRAVERSAL_REPAIR.md`, 추격 판단은 `BALANCE_CHASE.md`를 필요할 때 읽는다. 과거 표본 통과를 현재 수정 맵의 새 증거로 재사용하지 않는다.
