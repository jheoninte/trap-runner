# 확장·리셋 경계 감사 · 2026-12-03

감사 중 프로덕션 동작을 수정하지 않았다. 원칙은 사용자 요청/AGENTS → 실행 계약의 구현 범위 → 코드/구별되는 검사다. 전체 게임 완전성 비율을 산출하지 않는다.

```yaml
subject:
  build: launch-100.1 Windows candidate
  audited_artifacts: [src/stages/runtime.ts, src/sim.ts, src/scenes/GameScene.ts, src/clip.ts, src/levels.ts, src/progression.ts, src/content-manifest.json]
  snapshot: artifacts/campaign/coverage-method.json의 각 파일 SHA-256
  authority_order: [사용자 요청과 AGENTS, CORE_CONTRACT 구현 범위, 코드와 구별되는 테스트]
  known_exclusions:
    - 감사 이전에 고친 face/지지면/묘비/녹화 경쟁/늦은 콜백은 신규 발견으로 세지 않음
    - showCue와 labelKey는 명시적으로 보류한 예약 항목
    - 사람 난이도 및 iPhone 응답 미검증은 알려진 범위
method:
  frozen_axes:
    - 신규 4종의 생산 상태에서 sim/렌더/미리보기/소리 소비까지
    - retry/reset/shutdown의 큐·이펙트·비동기 경계
    - 활성/후보 팩과 추가 콘텐츠 저장 경계
  pruning_rules: [관련 공유 경로와 구조적 형제만 검사, 전체 프로젝트 전수 감사 제외, smoke를 기믹 증거로 사용하지 않음]
  verification_harness: [stages.test.ts, clip.test.ts, review-release.mjs, review-campaign-ui.mjs, review-production.mjs, quality-probes.ts]
summary:
  confirmed_novel_defects: 0
  implementation_gaps: 1
  presentation_gaps: 0
  probe_gaps: 3
  spec_conflicts: 0
  intent_questions: 0
  unverified: 0
findings:
  - id: GAP-budget-1
    status: implementation-gap
    novelty: novel
    obligation_id: OBL-budget-1
    obligation: 잘못된 팩의 예산 초과 시 맵 실행 중단과 사용자 복귀 제공
    derivation: explicit
    authority: CORE_CONTRACT 3의 최초 오류 복귀 요구
    implementation_evidence: StageRuntime.step은 perTick 초과를 throw하며 GameScene.update의 world.step에는 전용 복귀 경로가 없음
    observable: Error Stage scheduler per-tick budget exceeded
    existing_test: artifacts/campaign/quality-probes.ts의 17-action fixture
    expected: 초과 실행 거부와 복귀 안내
    observed: 컴파일되는 17-action 동시 발동이 tick 2에서 throw; 전용 안내 UI는 없음
    reproducer: [한 enterZone 트리거에 동일 벨트 방향 액션 17개를 delay=1로 선언, 빈 입력으로 2틱 실행]
    inverse_case: 현재 승인된 110개 witness에서는 예외 없이 완료
    impact: 승인 콘텐츠 재생을 막지는 않으나 향후 팩 오류의 사용자 복구 경로 미완성
    proposed_probe: 씬에 overflow fixture를 넣고 중단 뒤 메뉴 복귀·저장 보존을 단언
    human_decision_required: false
  - id: GAP-opcode-1
    status: probe-gap
    novelty: novel
    obligation_id: OBL-opcode-1
    obligation: trigger 소유 tripFloor와 armFlyingSpike는 legacy 자동 발동과 구분되어야 함
    derivation: structural-sibling
    authority: runtime의 유한 opcode 집합과 activation 계약
    implementation_evidence: runtime 액션 분기와 sim의 owned 검사 존재
    observable: 그룹 trip 타이머와 zt 및 TRIP/ZFIRE 이벤트
    existing_test: 신호/벨트/레이저/숨은 가시는 직접 검사; 두 opcode의 독립 inverse fixture는 none found
    proposed_probe: 자동 발동 조건을 먼저 통과해 타이머 -1을 확인한 뒤 예약 tick에서 해당 그룹만 시작하는지 단언
    human_decision_required: false
  - id: GAP-preview-1
    status: probe-gap
    novelty: novel
    obligation_id: OBL-preview-1
    obligation: 미리보기와 현재 상태의 독립 트리거/위상 표시를 혼동하지 않아야 함
    derivation: producer-consumer
    authority: CORE_CONTRACT 8
    implementation_evidence: buildPeek은 컴파일된 타깃/조건을 그리고 syncWorld는 현재 위상을 그림
    observable: 위험 실루엣과 조건 연결선
    existing_test: idempotence와 World 불변/재도전은 검사; 독립 연쇄의 오안내를 구별하는 직접 oracle은 none found
    proposed_probe: 독립 트리거 두 개와 비활성 빔을 동시에 캡처하고 안전 구역/거짓 실행 순서가 표시되지 않는지 판독
    human_decision_required: false
  - id: GAP-async-1
    status: probe-gap
    novelty: novel
    obligation_id: OBL-async-1
    obligation: 광고/녹화 이외의 느린 네이티브 콜백도 이전 씬 UI를 갱신하지 않아야 함
    derivation: boundary
    authority: CORE_CONTRACT 4의 표현 수명과 shutdown 경계
    implementation_evidence: saveClip/privacy/menu 경로에 alive 가드가 있으나 모든 경로의 epoch inverse probe는 없음
    observable: 다음 씬에 이전 팝업/공유 결과 표시가 생기지 않음
    existing_test: 지연 clip 완료는 직접 검사; privacy/share/menu의 지연 완료 대조는 none found
    proposed_probe: 각 Promise 완료 전에 씬을 나갔다 재진입한 후 resolve하고 idx/state/panel/save가 그대로인지 단언
    human_decision_required: false
covered_high_risk:
  - obligation_id: OBL-contact-1
    obligation: 실제 지지 폭과 일반/역중력 스프링 끝단만 발사
    distinguishing_test: stages.test.ts의 1px 접촉 및 밑면/역중력 대조
  - obligation_id: OBL-belt-1
    obligation: 동률 반대 벨트는 상쇄하고 공중에는 힘을 추가하지 않음
    distinguishing_test: stages.test.ts의 동률/공중 결과 단언
  - obligation_id: OBL-key-1
    obligation: 열쇠 부분집합별 문 개방과 reset 초기화
    distinguishing_test: stages.test.ts의 서로 다른 문/face/keyMask 대조; quality-probes의 키 없는 출구 미완료
  - obligation_id: OBL-laser-1
    obligation: 그룹 위상 경계와 false-true 재활성화 및 반복 true 무효
    distinguishing_test: stages.test.ts의 경계 tick과 safe interval 재시작 단언
  - obligation_id: OBL-reset-1
    obligation: 예약 큐와 clone 가변 배열의 독립성
    distinguishing_test: stages.test.ts에서 clone reset 후 원본 큐 유지 및 다른 실행 결과
  - obligation_id: OBL-clip-1
    obligation: 이전 녹화 완료가 새 clip/씬 결과를 덮어쓰지 않음
    distinguishing_test: clip.test.ts의 두 완료 순서; review-campaign-ui의 재시작 뒤 늦은 stop 완료
  - obligation_id: OBL-memory-1
    obligation: R은 기억 유지, 명시 restart는 초기화; preview는 물리 불변
    distinguishing_test: review-campaign-ui의 tomb/reveal/peek 및 World 전후 동등 단언
  - obligation_id: OBL-pack-1
    obligation: 후보 진행 저장 차단과 이전 마지막 완료 저장의 후속 해금
    distinguishing_test: review-release의 후보 저장 불변, review-production의 DEV 진입 차단, stages.test.ts의 완료/미완료 저장 대조
unexamined_scope:
  - 모든 묘비 조합과 모든 실패 지점
  - native AdMob/StoreKit 및 iPhone 수명/성능
  - 전체 콜백과 트리거 조합의 과부하
  - 모든 transient 문구의 전수 겹침 검사와 formal blind intent 실험
  - 사람의 재미/난이도/실제 청취
effect_evidence:
  novel_confirmed_findings: [전용 예산 오류 복귀 UI 공백]
  adjudicated_false_positives: []
  coverage_delta: [실행 예산 초과 fixture의 실제 throw 확인, 나머지 3개 구별 검사 공백 구체화]
  recall: unknown-on-live-build
```

표현 검토는 실제 대표 화면을 본 결과다. 스프링·키 이벤트에는 SE/햅틱/효과가 있고, 벨트·문·레이저는 지속 상태를 방향/가림/위상으로 그린다. 지속 상태마다 새 SE가 있어야 한다는 요구는 없으므로 소리 없음 자체를 누락으로 세지 않았다. 의미적 중복과 레이저를 우회하는 점프의 재미는 이 감사의 결함 수에 포함하지 않고 플레이 검수에 남긴다.
