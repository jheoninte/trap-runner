# 32·34번 진행 막힘과 생성 규칙 수정 · 2026-12-04

콘텐츠 버전: **launch-100.2**. 출시 52개와 업데이트 후보 10개의 배치/동선을 수정했다. 기존 1~20 JSON과 `src/sim.ts`의 물리·충돌 규칙은 바꾸지 않았다. 스테이지 ID와 저장 기록을 유지한다.

## 원인과 선택

1. 생성기는 변주용 가시를 중간 발판의 마지막 셀에 넣었다. 그 셀이 다음 높은 발판으로 가는 필수 출발점인지 확인하지 않았다.
2. switchback·long-zigzag·return-balcony·double-back 원형은 상층 귀환 발판이 아래쪽 오르막 점프의 머리 공간을 가렸다. 가시만 지워도 32·34번 문제 점프의 정밀 프로브 성공 출발 범위는 0px였다.
3. 이전 솔버는 버튼을 계속 누른 상태에서도 매 5틱마다 새 `jumpDown`을 보낼 수 있었다. 일부 클리어 증거는 실제 입력보다 유리한 입력 모델을 사용했다. 기존의 솔버 통과만으로 이 문제를 걸러냈다고 볼 수 없었다.
4. 새 입력 모델로 전수 재검증하면서 68번에서는 필수 열쇠가 자동 스프링 위에 있고 솔버의 접근 waypoint와 떨어져 있음을 확인했다. 열쇠를 놓친 채 발사될 수 있었다.

후보로 전역 점프력 증가, 가시만 삭제, 필수 이동 공간 보호와 원형 동선 수정을 비교했다. 전역 물리 변경은 기존 1~20과 조작 감각을 바꾸므로 채택하지 않았다. 가시 삭제만으로는 낮은 천장이 남아 재현이 해소되지 않았다. **실제 맵 데이터와 생성 원형을 고치는 방식**을 채택했다. 특정 번호에서 충돌을 무시하거나 플레이어를 보정하는 예외는 없다.

## 바꾼 규칙

- 일반 오르막의 출발 끝 2셀과 착지 시작 2셀에 안정된 바닥을 보장한다. 해당 공간의 고정/숨은 바닥 가시·레이저를 제거한다. 스프링 위의 바닥 가시·레이저도 같은 검사 대상이다.
- 일반 발판 경로의 1~2칸 오르막은 발판 사이 빈 공간을 최대 3칸으로 제한한다. 마지막 프레임의 코요테 점프에 기대지 않도록 지지면을 확장한다. 일반 중력에서 3칸 이상 높은 곳은 눈에 보이는 스프링으로 보조한다.
- 상층 귀환 원형의 발판을 출발 아크에서 옮겨 머리 공간을 확보했다. 붕괴/반응 바닥 맵은 중간 발판을 넓혀, 안전한 가장자리 사이에 실제로 무너지는 구간을 유지한다. 예약 붕괴 overlay도 보호 셀을 대상으로 삼지 않는다.
- 레이저 입문 맵의 끝부분 레이저를 제거한 뒤 주 기믹 자체가 없어지는 경우에는, 관찰할 수 있는 안정된 발판 안쪽으로 옮긴다. 평지의 정상적인 함정과 붕괴·레이저 수업은 보존한다.
- 필수 열쇠가 스프링 위에 놓이면 발사 직전의 안정된 접근 셀로 이동한다. 관련 waypoint와 바인딩은 최종 데이터에서 함께 생성한다.
- `src/stages/replay-input.ts`를 솔버와 브라우저 재생이 공유한다. 버튼을 놓은 뒤 눌렀을 때만 `jumpDown`이 발생하고, `h`는 이미 누른 버튼만 유지한다. 1~20의 과거 회귀 fixture는 당시의 **원래 저수준 입력 테이프**를 그대로 재생한다. 과거 fixture의 입력 형식을 바꾸어 기준을 다시 만들지 않았다. 새 클리어 증거는 전부 새 입력 계약으로 검증한다.

## 재발 방지와 증거

`tools/traversal-safety.ts`는 스폰/목표 waypoint에서 일반 오르막 이동을 추출한다. 실제 World 충돌과 발판·트랩 판정을 사용해 발판 끝의 출발 위치를 5px 간격으로 검사한다. 6·9·12·18·30·90틱의 합법적인 점프 유지 입력을 비교하고, 한 유지 길이에 대해 연속 성공 출발 범위가 30px 이상인지 검사한다. 기본 달리기 300px/s에서 100ms에 해당하는 기하 검사 기준이며 사람 난도 인증은 아니다. 숨은 가시는 활성화된 상태에서도 검사한다.

| 검사 | 수정 전 | 수정 후 |
| --- | --- | --- |
| 32번 문제 오르막 | 성공 출발 범위 0px | 85px |
| 34번 문제 오르막 | 성공 출발 범위 0px | 85px |
| 신규/후보 90개 보호 공간 | 보호 공간을 침범한 배치 존재 | 위반 0 |
| 일반 오르막 점프 | 입력 여유가 없는 원형 존재 | 추출된 177구간 모두 30px 이상 |
| 실제 입력 클리어 | 일부 과거 증거가 반복 누름을 허용 | 1~110 모두 합법 입력 witness 재생 성공 |
| 실제 Phaser 씬 | 이전 검사 입력 모델의 한계 존재 | 110개 매 고정 틱 Node와 일치, 브라우저 오류 0 |
| 32·34 현장 입력 | 사용자 진행 막힘 보고 | 준비 상태를 주입한 뒤 실제 키보드/멀티터치 4회 오르막 통과 |
| 재도전 묘비 | 이전 버전 표본과 구분 | 현재 맵에서 얻은 합법 단일 묘비 53개 모두 통과, 78개 맵은 이번 표집에서 합법 표본 없음 |

추가 회귀 테스트 7개는 원래 32·34 fixture의 실패→성공, 전체 보호 공간/입력 여유, 생성기·지연 붕괴 overlay, 좌우 대칭, 평지 함정 유지, 실제 누름/해제 계약, 필수 열쇠/스프링과 스프링 위 위험을 검사한다. 원형 생성값과 저장 JSON도 비교해 재생성 시 수정이 사라지지 않게 한다.

`npm run build`는 **타입 → 전체 콘텐츠/witness → 보호 공간/점프 여유 → Vite** 순서로 실행한다. 다시 막힌 맵이 들어오면 빌드를 중단한다. `npm run check:release`에는 `test:traversal`도 포함한다.

```sh
npm run test:traversal
node node_modules/tsx/dist/cli.mjs tools/verify-generated-campaign.ts
node node_modules/tsx/dist/cli.mjs tools/audit-traversal.ts release --check
npm run check:release
npm run content:replays
# dev 서버와 Playwright 준비 후
node tools/review-traversal.mjs
node tools/review-release.mjs http://127.0.0.1:5174/ 1 55
node tools/review-release.mjs http://127.0.0.1:5174/ 56 110
```

로컬 증거는 ignored `artifacts/traversal/`에 있다. `before/levels.json`은 수정 전 원본을 보존하며 덮어쓰지 않는다. 영구 재현 fixture는 `tools/fixtures/blocked-uphill.json`이다. 맵 아트는 기존 자산을 사용했다.

## PatchEvidence

```yaml
patch_id: launch-100.2 / traversal-clearance
root_cause_hypothesis: 끝 함정과 낮은 귀환 천장이 필요한 점프 공간을 차단했고 기존 검증 입력이 이를 놓쳤음
violated_invariant: 필수 오르막 출발/착지는 위험 없는 지지면을 가지며 합법 입력의 연속 성공 출발 범위가 30px 이상
fail_to_pass:
  repro_id: original-stage-32-and-34
  pre_patch: 원본 fixture 모두 0px, 보호 셀 침범
  post_patch: 둘 다 85px, 보호 셀 침범 없음
pass_to_pass:
  checks_run: 110
  checks_passed: 110
  reach: 새 입력으로 전체 클리어 재생; 기존 물리의 legacy 20개 raw trace도 유지
adversarial_cases:
  - condition: 왼쪽 진행 대칭과 활성 숨은 가시
    reached_surface: geometry/input
    status: run-pass
    evidence: mirrored 보호 결과 동일; 활성 숨은 가시를 포함한 전체 177개 입력 구간 통과
  - condition: 지연 붕괴와 새 시도/묘비
    reached_surface: ordering/persistence
    status: run-pass
    evidence: overlay 생성 후 보호 셀 검사와 실제 사망에서 얻은 단일 묘비 표본 재검증
  - condition: 키보드와 멀티터치
    reached_surface: input
    status: run-pass
    evidence: 32/34 각각 실제 키 및 동시 방향/점프 터치로 목표 발판 착지
cross_configuration: 물리는 고정 60Hz; 화면은 844x390 실제 입력 경로. native iPhone은 미실행
performance_impact: 추가 geometry 검사와 탐색은 제작/빌드 도구에만 존재; 런타임 물리 루프에 추가 검사 없음
fix_shape:
  changes_first_divergent_write: yes, 생성기가 잘못 배치하던 실제 셀과 원형 경로를 수정
  clamps_output: no
  special_cases_reported_input: no
  constant_only: no
  crosses_lifetime_boundary: no
inverse_test: 평지 가시는 유지; 레이저/붕괴 주 기믹도 남아 있으며 보호 조건에만 배치 제한
untested_scope: 모든 묘비 조합·위상·입력 실수 전수, 사람 난도 보정, native iPhone
confidence: high for reported geometry; bounded for overall playability
human_decisions_required: 수정한 32/34의 출발 여유가 실제 플레이에서도 충분한지 기기에서 재확인
```

이 검사는 일반 비중첩 오르막의 기하와 실제 클리어 경로를 보강한다. 포탈 이동·역중력·스프링 발사의 전 입력 여유를 같은 단순 점프 모델로 판정하지 않는다. 이들은 전체 witness/씬 재생으로 검증한다. 모든 이용자의 입력 실수나 모든 묘비·위상 조합을 보증하지 않는다. TestFlight 앱에 반영하려면 Mac에서 새 리소스를 복사하고 native 빌드를 업로드해야 한다.
