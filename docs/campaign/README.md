# Neon Trickster — 100-stage launch / 500+ expansion

작성일: 2026-12-03. 핵심 경험: 짧은 재도전 · 알아내는 즐거움 · 읽을 수 있는 장난 · 후반부 기믹 조합.

## 현재 상태

- 2026-12-04 수정: 현재 버전은 **launch-100.2**다. 32·34 진행 막힘과 관련 원형, 스프링 접근 열쇠, 검증 입력 모델을 수정했다. [TRAVERSAL_REPAIR.md](TRAVERSAL_REPAIR.md)가 최신 검사 결과와 빌드 차단 규칙이다. 아래 100.1 기록은 이전 Windows 후보의 이력이다.

- `launch-100.1` 웹 출시 후보를 구현했다. 활성 스테이지 1~100과 분리된 업데이트 후보 101~110이 있다. iOS 배포와 사람 플레이 승인은 완료되지 않았다.
- `src/stages/runtime.ts`가 v1 오버레이를 검증·컴파일하고 결정론 스케줄러를 실행한다. World·씬·미리보기·솔버가 같은 상태를 사용한다. `showCue`와 미리보기 `labelKey`는 예약 항목이며 컴파일 시 거부한다.
- 전체 110개의 클리어 입력을 현재 물리에서 재생했고, 실제 Phaser 씬에서도 매 고정 틱 상태가 일치했다. 이전의 67/80 결과는 초기 초안의 역사 기록으로 대체됐다. 상세 범위와 한계는 [RELEASE_STATUS.md](RELEASE_STATUS.md)에 있다.
- 기존 1~20 JSON, 저장 키, 레벨 ID를 유지한다. 이전 입력의 5틱 단위 회귀 비교를 통과했다. 기존 다국어·폰트·UI 변경을 보존하며 새 콘텐츠 문구도 폰트에 포함했다.
- `structure-catalogue.json`의 640개는 향후 **후보 설계 슬롯**이다. 640개 플레이 가능 맵, 서로 다른 판단, 재미, 도달 가능성을 증명하는 자료가 아니다.

## 기준 문서

1. [CORE_CONTRACT.md](CORE_CONTRACT.md): 데이터, 실행 순서, 상태 수명, 묘비, 물리 접촉, 솔버 계약.
2. [VERTICAL_SLICES.md](VERTICAL_SLICES.md): V01~V10의 동선·시그니처·검증 항목과 Gate 1/2.
3. [CONTENT_PLAN.md](CONTENT_PLAN.md): 출시 100개의 진행과 500개 이상을 위한 제작·중복 판별 기준.
4. `../../src/stages/contracts.ts`, `../../src/stages/runtime.ts`: 타입 및 실행 구현.
5. [UPDATE_WORKFLOW.md](UPDATE_WORKFLOW.md): 새 팩 제작·검증·활성화 절차.
6. [RELEASE_STATUS.md](RELEASE_STATUS.md): 최종 자동 검사와 남은 기기/플레이 검수.

## 검증 상태

공유 실행·콘텐츠 자동 검증은 통과했다. V01~V10의 최초 복합 기획을 각각 그대로 만든 것은 아니며, 실제 대표 맵과 경계 fixture로 나누어 검증했다. Gate 1/2의 사람 플레이 부분은 미완료다. iOS 패키징과 TestFlight는 Mac에서 별도로 진행하며 기존 `AGENTS.md`의 테스터 기준을 따른다. 커밋·푸시·업로드는 수행하지 않았다.
