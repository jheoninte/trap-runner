# Game Center 업적 · 2026-12-04

업적 중심으로 구현했다. 순위표·멀티플레이·경쟁 보상은 추가하지 않았다. 캠페인은 Game Center 로그인 없이 플레이할 수 있고, 설정의 **Game Center** 버튼은 iOS에서만 나타난다. 버튼을 누르면 필요한 로그인과 Apple 기본 업적 화면을 연다. 웹에는 가짜 로그인/업적 화면을 제공하지 않는다.

## 업적 12개 / 총 170점

| ID 접미사 | 내용 | 점수 |
| --- | --- | --- |
| first_clear | 첫 실제 캠페인 클리어 | 5 |
| clear_20 | 서로 다른 출시 스테이지 20개 클리어 | 10 |
| clear_50 | 서로 다른 출시 스테이지 50개 클리어 | 20 |
| clear_100 | 출시 100개 모두 클리어 | 50 |
| spring_clear | 같은 시도에서 스프링 사용 후 클리어 | 5 |
| key_clear | 같은 시도에서 열쇠 획득 후 클리어 | 5 |
| laser_clear | 주기 레이저가 있는 스테이지 클리어 | 10 |
| gravity_clear | 같은 시도에서 역중력 진입 후 클리어 | 10 |
| portal_clear | 같은 시도에서 실제 포탈 통과 후 클리어 | 5 |
| clean_10 | 10번을 사망 0·미리보기 미사용으로 클리어 | 10 |
| clean_25 | 25번을 사망 0·미리보기 미사용으로 클리어 | 15 |
| clean_100 | 100번을 사망 0·미리보기 미사용으로 클리어 | 25 |

모든 ID 접두사는 `com.interest.neontrickster.achievement.`다. 원본 문구/점수는 `src/gameCenter/catalogue.json`, Apple 리소스 ID는 `submission/game-center/registration.json`에 있다. 전체 업적은 공개·1회 달성이다. 위험의 정답을 미리 노출하는 숨은 함정 이름은 쓰지 않는다.

App Store Connect의 Neon Trickster / 6842249260에 12개 모두 등록하고, 한국어·영어(미국)의 표시 이름·획득 전/후 설명·1024×1024 PNG를 저장했다. 앱 버전의 Game Center 설정은 켠 뒤 새로고침으로 유지 여부를 확인했다. 업적 상태는 **제출 준비 중**이다. 심사 제출/기존 제출 교체/새 빌드 업로드는 하지 않았다. 다른 언어의 업적 메타데이터는 아직 등록하지 않았다.

## 판정과 저장

- 물리 규칙은 바꾸지 않았다. GameScene의 기존 이벤트를 관찰하고 실제 `onWin`에서만 발견 사실을 저장한다. 스킵은 clear로 세지 않는다. 101 이후 비활성 미리보기는 저장·동기화하지 않는다.
- 캠페인 완료 수는 해금 번호가 아니라 기존 `bestDeaths`의 유효한 0~99 인덱스별 실제 완료 기록으로 계산한다. 오래된 저장도 완주 업적을 소급 반영할 수 있다. 저장에 증거가 없는 과거 기믹 사용·미리보기 미사용은 추정하지 않는다.
- 발견 사실은 현재 시도에 한정한다. 일시정지/복귀에서는 유지하고, 새 시도에서는 초기화한다. 무사망은 해당 레벨 세션의 사망 수와 미리보기 사용 여부로 판정한다. 메뉴에서 새로 도전하는 것은 허용한다.
- 로컬의 `save.gameCenter.earned`에는 업적 키만 저장한다. Apple 계정 식별자나 인증 정보를 저장하지 않는다. 기존 저장 키와 기록을 유지한다. 저장은 기기 캠페인 기준이므로 공유 기기의 다른 Game Center 계정에도 그 기기 진행이 반영될 수 있다. 계정별 캠페인 세이브/클라우드 저장은 이번 범위가 아니다.
- 메뉴 진입·실제 클리어·앱 활성화·명시적인 업적 열기에서 동기화한다. 조용한 동기화에서는 로그인 화면을 표시하지 않는다. 미완료 캠페인 업적에는 부분 진행률을 보낸다.
- 실패한 전송은 로컬 사실을 지우지 않고 다음 동기화에서 다시 시도한다. 전송 중 새 클리어도 별도 drain으로 보낸다. native는 현재 계정의 서버 진행률을 먼저 읽고 증가분만 보고해 낮아지거나 완료 배너가 매번 반복되지 않게 한다. 로드 중 계정 변경은 전송을 거부한다.

## 구현

- `src/gameCenter/achievements.ts`: 엔진 비의존 판정과 기존 기록 집계.
- `src/gameCenter/service.ts`, `src/mobile/gameCenter.ts`: 중복 요청 억제, 오프라인 재시도, optional iOS 어댑터.
- `native/neon-game-center/`: GameKit 기반 로컬 Capacitor 플러그인. 공개 API만 사용한다. 인증 UI는 명시적 버튼 동작일 때만 표시하고, 기본 업적 화면 종료 delegate로 Promise를 완료한다.
- `ios/App/App/App.entitlements`: Game Center 권한. Debug/Release에 연결했다. `ios:prepare`가 기존 entitlements를 보존하며 권한과 서명 경로를 유지한다.
- `tools/generate-game-center-art.mjs`: 기존 벡터 아이콘 스타일을 확장한 배지 원본과 PNG 재생성. 실행 시 Playwright 필요.

업데이트 후보 101~110의 완주 업적은 팩 공개 시 별도 ID로 추가한다. 현재 100개 완주 조건을 나중에 110개로 바꾸지 않는다. 새 ID는 catalogue·native 허용 목록·App Store Connect·테스트에 함께 추가한다. 기존 공개 ID를 재활용하거나 의미를 바꾸지 않는다.

## 확인한 것과 남은 것

- 신규 단위 테스트 7개: 구버전 저장, 스킵/후보 제외, 발견/무사망 대조, 웹·로그인 취소, 오프라인 재전송, 중복 열기, 전송 중 새 클리어.
- 실제 Phaser 씬의 9개 대표 재생에서 기믹/무사망 지급 및 후보 저장 불변을 확인했다. pause/resume의 발견 유지와 retry 초기화를 검사했다. 설정 버튼·중복 입력 차단·닫힌 설정 뒤 늦은 결과도 대역으로 검사했다. 브라우저 오류 0.
- 기존 release gate 및 프로덕션 빌드를 통과했다. Capacitor copy에서 `NeonGameCenterPlugin`의 자동 등록을 확인했다. iOS 사전 검사는 Game Center entitlement·서명 경로·pod·소스 연결을 확인했다. Windows에 없는 Firebase plist 항목은 기존과 같이 PENDING이다.
- **Swift/GameKit 컴파일, Apple 실제 로그인·계정 전환·완료 배너·서버 재전송은 아직 기기에서 확인하지 않았다.** 브라우저 대역은 이 검증을 대체하지 않는다. 권한/서명 적용을 위해 새 native 빌드가 필요하며 기존 TestFlight 앱은 아직 바뀌지 않았다.

```sh
npm run test:game-center
npm run check:release
npm run content:replays
# dev 서버 실행 후, Playwright/Edge 환경에서:
npm run review:game-center
```

## Mac에서 마무리

먼저 이 소스 변경을 보존해 Mac에 반영한다. 이번 작업은 커밋/푸시하지 않았다.

```sh
npm ci
npm run check:release
npx cap sync ios
npm run ios:prepare
bundle exec pod install --project-directory=ios/App
npm run mac:check
npm run ios:open
```

Xcode Signing & Capabilities에 Game Center가 표시되고 해당 App ID/프로비저닝 프로파일에 권한이 허용되는지 확인한다. 자동 서명이 기존 프로파일을 갱신하지 못하면 팀의 App ID에서 Game Center를 켜고 프로파일을 갱신한다. Podfile.lock은 Mac에서 CocoaPods가 생성한 정확한 결과를 사용하고 손으로 체크섬을 꾸미지 않는다.

iPhone에서 로그인하지 않은 상태·취소·오프라인 플레이, 로그인 후 기존 클리어 소급, 실제 발견/무사망 업적, 재시작/복귀, 서버 업적의 중복 배너 없음, 설정에서 업적 화면 열기/닫기, 계정 변경을 검사한다. 그 뒤 새 빌드를 업로드한다. 2026-12-04 App Store Connect에서 본 연결 빌드는 4였으므로 실제 최신 빌드 번호를 확인해 더 높은 번호를 사용한다. `AGENTS.md`의 기존 내부 테스터 한 명과 Internal 그룹을 유지하고 Apple 처리·그룹 포함·테스트 가능 상태를 확인한다. 새 빌드 검증 후 업적 12개를 앱 버전과 함께 심사에 포함한다.
