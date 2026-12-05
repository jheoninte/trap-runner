> 2026-12-05: 현재 구성은 출시 100개 + 업데이트 미리보기 50개(101~150), `launch-100.9-encore.1`이다. 현재 검증은 [POLISH_111_150.md](POLISH_111_150.md)를 참고한다. 아래 수량·버전·검증 표는 초기 출시 후보의 역사 기록이다.

# 출시 후보 상태 · 2026-12-03

> 2026-12-04 현재 콘텐츠는 **launch-100.2**다. 32·34번과 관련 생성 원형을 수정하고 솔버 입력을 실제 누름/해제 규칙으로 고쳤다. 아래 100.1 당시 증거의 한계 및 현재 재검증은 [TRAVERSAL_REPAIR.md](TRAVERSAL_REPAIR.md)를 먼저 확인한다. 현재 빌드는 전체 witness와 177개 일반 오르막의 보호 공간·입력 여유 검사도 요구한다.

콘텐츠 버전 `launch-100.1`. **Windows/웹 출시 후보 구현과 아래 자동 검증은 완료했다. iOS 출시 승인·배포 완료 상태는 아니다.** 커밋, 푸시, TestFlight 업로드를 하지 않았다.

## 구현된 범위

- 기존 1~20을 유지하고 신규 21~100을 추가했다. 스프링, 컨베이어, 열쇠/잠금문, 주기 레이저와 기존 기믹을 조합한다.
- 업데이트 후보 101~110은 별도 Afterhours 팩이다. 개발 미리보기에서만 직접 진입하며 활성 캠페인 저장과 분리된다. 일반 출시 메뉴에는 100개가 나타난다.
- v1 데이터 컴파일, 정수 참조, 고정 슬롯 예약 큐, 순서·연쇄 한도, reset/clone, 묘비 금지 셀, 공통 레이저 위상, 미리보기 연결을 구현했다.
- 20개씩 생성하는 메뉴 페이지, 스와이프·키보드·터치, 잠긴 페이지 입력 보호, 재도전/새로 시작 구분, 녹화 경쟁과 늦은 콜백 차단, 효과 정리와 점프 효과음 믹스를 보완했다.
- 19개 언어의 이름/힌트·챕터/화면 문구를 내장 폰트에 반영했다. 640개 구조 슬롯은 장기 기획 후보이며 640개의 완성 맵이 아니다.

## 확인한 증거

| 검사 | 결과 | 범위와 한계 |
| --- | --- | --- |
| `npm run check:release` | 통과 | 타입 검사, 단위 테스트 22개, legacy, solve, content, retry, production build |
| 기존 1~20 회귀 | 20개 일치 | 변경 전 입력/상태의 **5틱 macro 경계** 비교. 과거 매 틱 baseline이라고 부르지 않음 |
| fresh 클리어 | 110개 통과 | 현재 sim의 실제 입력 witness 재생. 탐색이 보장하는 것은 해당 경로의 성공 |
| 실제 Phaser 씬 재생 | 110개 매 틱 일치 | Node fingerprint와 매 고정 틱 비교, 브라우저 오류 0. full-state 비암호학적 fingerprint 사용 |
| 묘비 재도전 | 합법 단일 묘비 56 context, 미해결 0 | 76개 맵은 이 표집에서 합법 context를 얻지 못함. 복수 묘비 조합 전수 검사 아님 |
| 콘텐츠 | 110개 스키마/witness, 19언어 통과 | 정확한 문자열 시그니처 경고 0. 의미적 중복·재미 인증 아님 |
| 모바일 브라우저 | 667×375, 844×375 통과 | 실제 키 100ms, CDP 터치, 페이지/스와이프/잠금, 19언어 구성, 미리보기/reset, 일시정지 언어 변경, 지연 clip 완료 차단 |
| 프로덕션 smoke | 통과, 오류 0 | 배포 빌드 로딩/idle/실제 입력/게임 틱 진행/DEV 미리보기 진입 차단. native 동작 증거 아님 |
| 폰트 | 글리프/출처·라이선스 검사 통과 | UI 및 110개 이름·힌트·챕터, 두 굵기. 전체 WOFF2 1,437,020 bytes |
| 오디오 | 대표 합성 믹스 peak 0.3983, 잔존 SE source 0 | jump RMS 0.02383, 같은 구간 BGM 0.02018. 실제 기기 청취 검수 아님 |
| 독립 가독성 표본 | 개선 후 재검토 | 스프링 방향, 꺼진 빔 점선, 붕괴 가장자리, 출구 열쇠 아이콘을 판독. 정식 blind intent gate 아님 |
| 기믹/정책 표본 | 기록 완료 | 스프링/벨트 제거 시 같은 입력 실패. 키 없이 출구 완료 불가. 24개 레이저 맵의 각 60개 시작 지연 중 9개 맵에서 레이저 유무가 결과를 바꿈 |

검증 데이터와 화면은 로컬 ignored `artifacts/campaign/`에 있다. `replay-1-55.json`, `replay-56-110.json`, `retry-1-110.json`, `ui/checks.json`, `production-smoke.json`, `audio-check.json`, `quality-probes.json`, `coverage-method.json`을 참고한다. 최초 sim·입력 baseline 일부는 보관했지만 변경 전 전체 배포본을 보관한 것은 아니다.

`validate-campaign`의 idle/right/rightHoldJump/rightMash 4개 고정 정책에서 21~110 중 45번만 rightMash로 통과했다. 이를 사람 난이도 지표로 사용하지 않는다. 최적 입력의 이벤트(점프/스프링/키/포탈/반전) 간 최대 간격은 표본에서 141틱이었다. 지루함·실패 피로도의 사람 평가를 대신하지 않는다.

## 남은 항목

1. **사람 플레이**: 24번 공중 귀환의 감속, 49번 열쇠 왕복과 빔, 61번 귀로 변화, 97~100 마지막 조합에서 첫 실패 원인과 바꿀 행동이 읽히는지 확인한다. 45번 연타 통과가 의도한 학습 완급인지, 일부 레이저를 점프로 무시하는 것이 의미 있는 선택인지 검토한다. 실제 시도 횟수·클리어 시간·스킵·미리보기 이해를 수집한다. 재미·난도 판정은 **uncalibrated**다.
2. **Mac/iPhone**: WKWebView 성능·발열·메모리, 노치/홈 인디케이터/멀티터치, 19언어 렌더링, 소리·햅틱·녹화 공유, 백그라운드 복귀, 실제 AdMob/UMP·StoreKit 구매/복원을 확인한다.
3. **TestFlight/심사**: Mac에서 빌드 번호를 올려 Archive/Validate/업로드한다. `AGENTS.md`의 기존 내부 테스터 한 명과 Internal 그룹을 유지하고 처리 완료·그룹 포함·테스트 가능 상태를 확인한다. App Privacy·스토어 메타데이터·스크린샷도 별도 확정한다.
4. **확장 운영 보강**: 예약 큐 초과는 예외로 중단하지만 씬의 전용 오류 복귀 UI는 아직 없다. 현재 승인 witness에서는 발생하지 않았다. 팩 활성화 전에 최대 동시 발동을 포함한 검증이 필요하다. 액션별/비동기 경로별 추가 probe 공백은 [COVERAGE_AUDIT.md](COVERAGE_AUDIT.md)에 기록했다.

충돌 swept 검사 전 종류, 수치 민감도 전수, 모든 위상/사망/묘비 조합, 모든 문구/일시 메시지의 겹침을 자동 인증하지 않았다. 고정 입력·경계 fixture·표본 화면 중심 검증이며, 정식 blind intent 실험과 사람 청취는 실행하지 않았다. 이를 통과로 표시하지 않는다.

## 재현

```sh
npm run check:release
npm run content:replays
# 별도 터미널: npm run dev (아래 URL을 실제 포트에 맞춘다)
node tools/review-release.mjs http://127.0.0.1:5174/ 1 55
node tools/review-release.mjs http://127.0.0.1:5174/ 56 110
node tools/review-campaign-ui.mjs http://127.0.0.1:5174/
node tools/review-audio.mjs
# 별도 터미널: node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4174 --strictPort
node tools/review-production.mjs http://127.0.0.1:4174/
python tools/prepare-fonts-portable.py --check
```

브라우저 검사는 Playwright와 Chromium/Edge가 필요하다. 설치 환경에 따라 `PLAYWRIGHT_MODULE`과 `PLAYWRIGHT_EXECUTABLE`을 지정한다. 폰트 검사에는 fontTools가 필요하며 재생성 출처/라이선스는 `TYPOGRAPHY_DECISION.md`를 따른다. 새 팩 절차는 [UPDATE_WORKFLOW.md](UPDATE_WORKFLOW.md), Mac 절차는 [../MAC_START.md](../MAC_START.md)를 따른다.
