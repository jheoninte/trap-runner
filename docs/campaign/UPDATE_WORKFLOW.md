# 업데이트 팩 제작과 활성화

2026-12-04부터 `npm run build`도 전체 콘텐츠 witness와 오르막 보호 공간/입력 여유 검사를 강제한다. `npm run test:traversal`과 `tools/verify-generated-campaign.ts`로 생성 원형·저장 JSON의 일치를 확인한다. 스프링 위 필수 열쇠, 오르막 끝 가시/레이저/불안정 바닥을 새 팩에 넣지 않는다. 상세 기준과 재현 fixture는 [TRAVERSAL_REPAIR.md](TRAVERSAL_REPAIR.md)를 따른다. 기존 완주 입력의 갱신은 실제 누름/해제 계약을 사용하는 현재 솔버로 수행한다.

현재 활성 팩은 `launch`(1~100), 후보는 `afterhours`(101~110)와 `encore`(111~150)다. 원격 콘텐츠 다운로드는 구현하지 않았다. 앱에 포함한 데이터와 매니페스트를 빌드해서 배포한다.

1. 기존 ID와 저장 키를 유지하고 새 레벨은 마지막 ID 다음에 추가한다. 5개 단위 챕터, 동선/기믹/트릭/해결 판단 시그니처와 실패 후 수정 행동을 작성한다. 640개 catalogue 슬롯을 그대로 출시 수량으로 세지 않는다.
2. `src/updates/`에 팩을 작성한다. 새 팩이면 `src/levels.ts`의 `packs` 레지스트리에 import/등록하고, `src/content-manifest.json`의 `packs`에 `status: "preview"`로 추가한다. `activePacks`에는 아직 넣지 않는다. 챕터 테마는 `chapterThemes` 끝에 추가한다.
3. `schemaVersion: 1`과 선택 overlay를 사용한다. 필수 출발/착지 공간은 `noTombCells`, 긴 빔은 명시 레이저 그룹, 예약 액션은 다음 틱 이후로 정의한다. 지원되지 않는 `showCue`/`labelKey`는 사용하지 않는다. 스테이지별 실행 스크립트를 만들지 않는다.
4. 이름·힌트·챕터를 19개 언어로 채운다. DEV 서버의 `?reviewLevel=101`처럼 실제 ID로 직접 확인한다. 후보의 clear/skip은 출시 진행을 저장하지 않는다. 프로덕션에서는 이 진입 쿼리가 무시된다.
5. `npm run check:release`, `npm run content:replays`, 브라우저 scene/UI/production 검사와 폰트 검사를 실행한다. 새 팩 범위에 실제 입력 witness와 합법 묘비 표본을 남긴다. 트리거 최대 동시 발동·용량 경계도 따로 확인한다. 문자열 중복 경고 0과 솔버 성공만으로 승인하지 않는다.
6. 사람 플레이에서 실패 원인·대응·재도전 시간·미리보기 오안내를 확인한 뒤 팩 상태를 `ready`로 바꾸고 `activePacks` 끝에 추가한다. 예: Afterhours 승인 시 `expectedActiveLevels`는 110, `contentVersion`은 새 값으로 올린다. 파일 내부 version/상태 표기도 함께 맞춘다. 활성 ID는 1부터 연속이어야 하며 로더가 개수/상태를 검사한다.
7. 이전 마지막 스테이지를 완료한 저장, 미완료 저장, 신규 저장을 모두 확인한다. `reconcileProgress`가 이전 마지막 완료 기록을 유지하며 새 첫 스테이지를 해금한다. 이전 최고 기록을 초기화하지 않는다.
8. Mac에서 웹 자산을 다시 빌드·복사하고 기기 검수 후 TestFlight 배포 기준을 적용한다. 실제 배포는 `AGENTS.md`, `docs/MAC_START.md`를 따른다.

`npm run content:generate`는 21~100, Afterhours/Encore 후보 파일, 구조 catalogue를 **다시 쓴다**. 수동 튜닝을 먼저 보존하고 diff를 검토한다. 생성기는 매니페스트를 자동 활성화하지 않으며 후보 파일을 preview로 생성한다. 이미 승인한 팩을 재생성할 때 상태/버전을 다시 맞춰야 한다. 일반적인 한 맵 수정에는 전체 재생성이 필요하지 않다.

새 기믹/액션을 추가한다면 계약 → 컴파일러/World → 이벤트·렌더·미리보기·오디오 → clone/reset/솔버 key → 경계/역조건 fixture → 레벨 순서로 확장한다. 기존 1~20의 회귀 기준과 전체 witness를 다시 실행한다. 탐색 한도 초과는 미해결이며 불가능 증명이 아니다.
