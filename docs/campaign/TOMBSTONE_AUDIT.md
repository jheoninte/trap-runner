# 묘비 기능 집중 감사 · 2026-12-05

현재 출시 100개와 미리보기 50개를 확인했다. **150개 모두 묘비가 활성화되어 있으며,
검사한 범위에서 기능 오류나 묘비로 인한 진행 불가를 확인하지 못했다.**
게임 코드·스테이지·저장 형식은 변경하지 않았다.

## 실제 동작

- 유지 한도: 1개인 맵 10개, 2개인 맵 126개, 3개인 맵 14개.
- 모든 사망에 생성하지 않는다. 낙사, 허공, 고체 타일, 기존 묘비, 상호작용/제작자 보호 셀은 제외한다.
- 바닥 지지 또는 해당 셀의 고정/숨김 가시 조건이 필요하다. 천장·공중 사망은 이 조건을
  만족하지 않으면 생략한다. 사망 지점 대신 가까운 다른 칸으로 옮겨 생성하지 않는다.
- 열쇠·포탈·문 정착점·시작점 주변과 작성된 보호 구간을 침범하지 않는다.
- 같은 맵의 사망/빠른 재도전에는 유지한다. 메뉴로 나갔다 재입장하거나
  일시정지 메뉴의 처음부터 다시 시작을 선택하면 지운다. 앱 영구 저장 대상이 아니다.
- 한도 초과 시 가장 오래된 묘비를 제거한다.

근거: `src/sim.ts`의 `Level` 보호 마스크와 `World.tombCell/solid/reset`,
`src/scenes/GameScene.ts`의 `onDeath/leaveTombstone/restart/quickRestart/replay/create`,
[CORE_CONTRACT.md](CORE_CONTRACT.md)의 상태 수명·묘비 안전 계약.

## 검사 결과

| 의무 | 확인 방법 | 결과 |
| --- | --- | --- |
| OBL-content-1: 맵별 활성/한도와 공유 충돌 메모리 | 전체 150개 실제 씬 | 통과 |
| OBL-placement-1: 합법 사망에서만 배치 | 해법의 매 4개 매크로 입력마다 9가지 방향/점프 실수, 최대 180틱 분기 | 24,507개 분기·5,188회 사망에서 합법 위치 124개 확보 |
| OBL-placement-2: 씬과 sim의 배치 결과 및 보호 구간 일치 | 124개 실제 사망 재현, 전체 맵 상호작용/보호 셀 거부 | 통과 |
| OBL-retry-1: 묘비가 남은 상태에서 클리어 | 기본/기존 대체 입력 재생 및 새 솔버 해법 재생 | 단일 묘비 124개 모두 통과 |
| OBL-capacity-1: 누적·퇴출 후에도 재도전 | 실제 도달 가능한 사망의 58개 연쇄 표본, 131개 상태 전이와 70회 퇴출 | 131개 모두 클리어 해법 확인 |
| OBL-lifecycle-1: 충돌·표시·유지·완전 삭제 | 전체 씬의 생성·중복 방지·한도·FIFO·빠른 재시작·전체 재시작 | 브라우저 5,356개 검사 통과 |
| OBL-timing-1: 자동 재도전과 종료 경계 | 가시/압사 자동 재시도, 6번째 사망 안내창, 사망 직후 메뉴 이동/재입장, 보호 레이저, 낙사 | 6개 시나리오 통과, 브라우저 오류 없음 |

누적 표본 중 9번의 `[460,461,429]` 조합은 12,000노드 탐색에서 해법을 못 찾았으나
확장 탐색의 12,711번째 노드에서 찾았고 실제 시뮬레이션으로 재생 확인했다.
탐색 예산 소진을 진행 불가 버그로 판정하지 않았다.
전체 씬의 FIFO 검사는 개별 배치 가능 셀을 주입하는 제어 검사이며,
실제 사망 연쇄의 진행 가능성 증거와 구분했다.
자동 재도전 후 묘비의 표시 위치는 캡처로도 확인했다.

## 감사 기록

```yaml
subject:
  build: launch-100.9-encore.1 작업 트리
  authority_order: [사용자 요청과 저장소 지침, CORE_CONTRACT의 현재 구현 범위, 코드와 재현 결과]
  snapshot: artifacts/tomb-audit/method.json 및 final-snapshot.json의 SHA-256
  known_exclusions: [기존 검사는 단일 묘비를 맵당 최대 두 위치만 표집했다는 알려진 제한]
method:
  frozen_axes: [150개 설정/보호, 사망 원인/중력, 단일 묘비 해법, 재도전/완전 재시작, FIFO/씬 일치, 표시/충돌]
  pruning_rules: [묘비 관련 경로만 확인, 도달 가능한 사망과 제어 주입을 구분, 탐색 실패는 불가능 증명으로 취급하지 않음]
  verification_harness: artifacts/tomb-audit/의 audit.ts·solve.ts·chains.ts·investigate.ts·browser.mjs·timing.mjs
summary:
  confirmed_novel_defects: 0
  implementation_gaps: 0
  presentation_gaps: 0
  probe_gaps: 0
  spec_conflicts: 0
  intent_questions: 0
findings: []
unexamined_scope:
  - 모든 사망 위치·입력·위상·복수 묘비 조합 전수
  - 단일 묘비 표본이 확보되지 않은 121개 맵의 모든 실패 경로
  - 모든 역중력 사망 경로 및 고유한 조합
  - iPhone 네이티브 광고/백그라운드 경계와 실기기 장시간 플레이
effect_evidence:
  novel_confirmed_findings: []
  adjudicated_false_positives: [9번 누적 묘비의 제한된 탐색 실패]
  recall: unknown-on-live-build
```

진단 중 게임에서 접근할 수 없는 사망 도중의 직접 `replay()` 호출과 부정확한 씬 전환을
사용한 초기 하네스 결과는 기능 오류 근거에서 제외했다. 최종 타이밍 검사는 실제 제공되는
메뉴 이동/재입장 경로로 다시 실행했다. 표본 통과는 모든 가능한 버그가 없다는 보증이 아니다.

감사 도중 외부 작업으로 `GameScene.ts` 파일 해시가 바뀌어 최종 작업 트리에서 전체 씬과
타이밍 검사를 다시 실행했다. 순수 시뮬레이션·레벨 로더·예약 런타임·기본 해법의 해시는 유지됐다.
