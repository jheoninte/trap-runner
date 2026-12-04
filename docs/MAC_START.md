# Mac에서 이어 시작하기

## 최신 GitHub 인계 · 2026-12-04

이번 `ios-casual` 인계에는 `launch-100.2` 진행 막힘 수정과 재발 방지 검사,
Game Center 업적 12개/네이티브 플러그인, 입력·오디오 복귀·화면 전환 보완이
포함된다. 아래 개별 작업의 '커밋/푸시하지 않음' 문구는 작업 당시 기록이다.
현재 인계 후에는 다음 순서로 이어간다. Mac의 로컬 수정·Firebase plist·서명은 보존한다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run check:release
npx cap sync ios
npm run ios:prepare
bundle exec pod install --project-directory=ios/App
npm run mac:check
npm run ios:open
```

새 Game Center 플러그인이 있으므로 이번에는 `cap copy`만 하지 않고 `cap sync ios`로
네이티브 의존성도 갱신한다. Game Center 권한이 포함된 프로비저닝 프로파일로
서명하고, 실제 최신 빌드 번호보다 높은 번호를 사용한다(마지막 확인된 연결 빌드 4).
실기기에서 32·34번 이동, Game Center 로그인/업적, 터치·오디오 복귀를 우선 확인한다.
이 GitHub 인계는 TestFlight 업로드를 포함하지 않는다. 업로드 후에는 `AGENTS.md`의
기존 내부 테스터 한 명/`Internal` 그룹 기준으로 처리 완료와 테스트 가능 상태를 확인한다.

## 진행 막힘 수정 · 2026-12-04

현재 콘텐츠 `launch-100.2`는 32·34번의 끝 가시/낮은 귀환 천장과 관련 원형,
68번의 스프링 위 열쇠를 수정했다. 기존 물리와 1~20 JSON은 유지했다.
실제 누름/해제 입력으로 전체 110개를 재검증했으며 빌드에 보호 공간/입력 여유
검사가 추가됐다. [campaign/TRAVERSAL_REPAIR.md](campaign/TRAVERSAL_REPAIR.md) 참고.
같은 소스를 Mac에 반영해 `npm ci` → `npm run check:release` →
`npx cap copy ios`와 기존 Game Center/Pod/서명 절차를 진행한다.
기존 TestFlight 빌드는 자동으로 바뀌지 않으며 이 수정의 업로드는 하지 않았다.

## Game Center 업적 추가 · 2026-12-04

12개 업적(총 170점), iOS 전용 설정 진입, 로컬 판정/오프라인 재동기화,
GameKit Capacitor 플러그인과 Game Center 서명 권한을 추가했다.
App Store Connect에는 한국어·영어 설명/배지를 등록하고 버전의 Game Center를 켰다.
업적은 제출 준비 중이며 새 native 빌드·실기기 로그인/전송은 아직 검증하지 않았다.
이번 변경은 커밋/푸시하지 않았다. Mac에 같은 소스를 반영한 뒤 `npm ci`와
`npx cap sync ios`, `npm run ios:prepare`, Bundler Pod 설치가 필요하다.
기존 TestFlight에는 자동 반영되지 않는다. 확인한 연결 빌드는 4였으므로 실제
최신 빌드보다 높은 번호를 사용한다. 상세 구현/기기 검수는 [GAME_CENTER.md](GAME_CENTER.md).

## GitHub 인계본으로 이어가기 · 2026-12-03

Windows의 전체 게임 변경을 `ios-casual` 브랜치로 인계한다. 활성 캠페인 100개,
분리된 업데이트 후보 101~110, 19개 언어와 내장 폰트/라이선스, UI·녹화·게임
런타임 보완 및 최신 전면/앱 오픈 광고를 포함한다. Mac의 로컬 수정과 Firebase
설정·서명 파일을 먼저 보존한 뒤 아래 순서로 진행한다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run check:release
npx cap copy ios
npm run ios:prepare
bundle exec pod install --project-directory=ios/App
npm run mac:check
npm run ios:open
```

`--ff-only`가 실패하면 로컬 커밋과 원격 변경을 확인해 보존하며 통합한다. 로컬
작업을 지우는 reset을 사용하지 않는다. 개발 도구와 산출물은 GitHub에 포함하지
않으므로 `node_modules`와 `dist`는 위 명령으로 재생성한다. 정상 빌드에는 Python이
필요하지 않다. 전체 자동 검사에 필요한 레벨 해답/회귀 fixture는 저장소에 포함한다.

**다음 Mac 작업:** 새 네이티브 빌드에서 AppDelegate의 Google 광고 비개인화
설정을 컴파일하고, 실제 iPhone에서 광고·구매 및 터치를 확인한다. 게임은 60FPS
목표 설정과 이펙트 제한이 있으나 **실기기 지속 60FPS는 아직 미검증**이다. 후반
레이저/파티클 집중, 녹화 활성, 광고 복귀 및 장시간 플레이의 프레임 시간·발열·메모리를
측정한다. 상세 남은 항목은 [campaign/RELEASE_STATUS.md](campaign/RELEASE_STATUS.md).

TestFlight는 이번 GitHub 인계로 갱신되지 않는다. 다음 업로드는 기존 2보다 높은
빌드 번호로 만들고, `AGENTS.md`대로 기존 내부 테스터 한 명만 유지해 Apple 처리
완료·Internal 그룹 포함·초대/테스트 가능 상태까지 확인한다.

## 광고 노출 구조 변경 · 2026-12-03

6스테이지 클리어 후 ‘다음’에서 인터스테셜 후보로 바꾸고, 모든 전면 형식에 광고
종료 후 90초 공통 간격을 저장한다. 앱 오픈 광고는 6스테이지 이상을 해금한 이용자의
콜드 실행 중 타이틀 로딩에서 한 번만 시도한다. AdMob `ios_app_open` 생성과 운영 ID
연결을 완료했다. 규칙·테스트/운영 ID·Mac 실기기 검수는 [AD_POLICY.md](AD_POLICY.md)를 따른다.
AppDelegate에 Google 광고 비개인화 전역 설정이 추가되어 새 네이티브 빌드가 필요하다.
이 변경은 Windows 소스 작업이며 TestFlight에 업로드하지 않았다.

## 100개 캠페인 출시 후보 · 2026-12-03

Windows 작업에는 활성 1~100, 비활성 업데이트 후보 101~110, 공유 오버레이
런타임·묘비/레이저/리셋 보완, 메뉴 페이지와 녹화 경쟁 수정이 포함된다.
19개 언어의 새 문구를 포함한 서체는 1,437,020 bytes다. 상세 자동 증거와
미완료 항목은 [campaign/RELEASE_STATUS.md](campaign/RELEASE_STATUS.md),
팩 활성화는 [campaign/UPDATE_WORKFLOW.md](campaign/UPDATE_WORKFLOW.md)를 따른다.

이 Windows 변경은 위 GitHub 인계본에 포함한다. Mac에서 `ios-casual`을 pull한 뒤
활성 100개 캠페인과 최신 광고 소스가 반영됐는지 확인한다.
이후 `npm ci` → `npm run check:release` → `npx cap copy ios` →
`npm run ios:prepare` → 아래 Pod/mac:check/Xcode 절차를 사용한다.
현재 버전은 웹 후보이며 iPhone 실기기·사람 난이도 검수는 남아 있다.
TestFlight 업로드 뒤 처리 완료, Internal 빌드 포함, 기존 한 명의 테스트 가능
상태를 반드시 확인한다. 기존 2보다 높은 빌드 번호를 사용한다.

## 채팅 작업 통합 · 2026-12-03

타이틀·언어별 로고, 네온 동굴 아트, 전체 화면 배경·구매 팝업과 기존 iOS 작업에
최신 모바일 UI 폴리싱을 통합했다. 설정 팝업 정렬·약관 링크, 확대된 게임 시야와
상단 버튼, 터치 눌림 표시, 다음 스테이지 페이드 전환, 스테이지 이름·기록 간격 및
12개 언어 내장 폰트 갱신이 포함된다. 상세 변경은 `WINDOWS_HANDOFF.md`를 참고한다.
아래와 같은 `ios-casual` 갱신·빌드 절차를 사용한다. 이번 통합은 TestFlight 업로드를 포함하지 않는다.

## Windows 작업 반영 · 2026-12-03

이번 커밋에는 자동 타이틀 로딩/카피라이트, 12개 언어 선택(번체 추가), 내장 폰트와
라이선스, 진동 설정, 그래픽 광고 제거 배지/구매 팝업, 잠긴 스테이지의 자물쇠와 색상,
확대된 상단 터치 버튼 및 하단 조작 데크가 포함된다. 배경 변주와 사망/클리어 연출도
포함한다. Poki를 제거했으며 iOS 광고는 AdMob만 사용한다. 보상 광고 실패 시에는
보상을 적용하지 않고 재시도/복귀 안내를 표시한다. 웹에는 실제 광고와 결제가 없다.

기존 Mac 체크아웃에서 로컬 변경을 먼저 보존하고 아래 순서로 새 iOS 웹 리소스를 반영한다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run test:mobile
npm run build
npx cap copy ios
npm run ios:prepare
bundle exec pod install --project-directory=ios/App
npm run mac:check
npm run ios:open
```

기존 Mac의 Firebase plist와 서명 설정을 유지한다. 새 Mac이라면 아래 첫 실행 절차를
따른다. 폰트 파일은 저장소에 포함되어 있어 정상 빌드에 Python이 필요하지 않다.
폰트 문구 범위를 바꿀 때만 `TYPOGRAPHY_DECISION.md`와 `tools/prepare-fonts.py`를 따른다.

Windows에서 프로덕션 빌드, 광고 정책 테스트 6개, 다국어/구매 팝업과 터치 UI의
브라우저 회귀 검사를 통과했다. 광고·구매 응답은 브라우저 검사에서 대역을 사용했다.
실제 iPhone에서는 AdMob 로딩/실패/중도 종료/완료, 구매·복원, 햅틱 강도,
노치/홈 인디케이터와 48px 상단 버튼, 첫 조작 안내의 저장을 우선 확인한다.
이번 Windows 작업에서는 iOS 재빌드나 TestFlight 업로드를 하지 않았다.
다음 빌드는 기존 2보다 높은 번호를 쓰고 `AGENTS.md`의 기존 내부 테스터 배포 기준을 따른다.

GitHub의 `ios-casual` 브랜치에서 현재 게임·iOS 프로젝트·서비스 연동 코드·제공된 아이콘을 받는다.

```sh
git clone --branch ios-casual https://github.com/jheoninte/trap-runner.git
cd trap-runner
```

이미 Mac에 이 저장소가 있다면 작업 내용을 보존한 뒤 `git switch ios-casual`과 `git pull --ff-only origin ios-casual`로 갱신한다. 소스 ZIP도 별도 인계본으로 사용할 수 있다.

필요 환경: Node.js 22 이상, Xcode와 iOS SDK, Ruby/Bundler 및 CocoaPods. Apple Developer 팀은 INTEREST LLC. (`79978S7426`).

## 첫 실행

1. Firebase 콘솔에서 **Neon Trickster iOS**의 `GoogleService-Info.plist`를 내려받아 프로젝트의 `native-config/`에 넣는다. 상세 주소와 기대 ID는 그 폴더 README에 있다.
2. 프로젝트 루트에서:

```sh
npm ci
npm run build
npx cap copy ios
npm run ios:prepare
bundle install
bundle exec pod install --project-directory=ios/App --repo-update
npm run mac:check
npm run ios:open
```

`ios/App/App.xcworkspace`를 연다. `.xcodeproj`만 열면 Pods가 연결되지 않는다. Xcode에서 해당 팀의 기존 계정으로 로그인하고, 실제 기기를 선택해 서명·실행한다. 인증서/개인키는 ZIP에 포함하지 않았다.

현재 CocoaPods 프로젝트는 설치한 플러그인의 SDK 버전에 고정되어 있다. Google은 2026-12-02 이후 새 Google Mobile Ads SDK를 CocoaPods에 게시하지 않으므로, 이후 SDK 업그레이드는 SPM 전환을 검토한다. 2026-12-03 Mac에서 Pod 설치와 네이티브 아카이브 성공을 확인했다. 재현에 필요한 `Podfile.lock`, `Gemfile.lock`, workspace 파일을 저장소에 포함한다.

최신 빌드·테스터 상태와 Windows 재개 절차는 [WINDOWS_HANDOFF.md](WINDOWS_HANDOFF.md)를 확인한다. 다음 업로드는 기존 빌드 2와 중복되지 않도록 빌드 번호 3 이상을 사용한다. `Internal` 그룹에는 사용자가 지정한 기존 내부 테스터 한 명만 유지하며, Xcode 빌드 자동 배포가 켜져 있다.

## 실기기 확인 순서

- 홈/일시정지의 ADS 배지 → 구매 팝업에서 StoreKit 현지 가격 표시. 개인정보 설정은 일시정지 메뉴에서 연다.
- Sandbox 구매 성공, 취소, Ask to Buy 보류, 구매 복원, 재설치·재실행·오프라인·환불에 따른 권한 확인.
- 광고 제거 전/후 강제 광고 차단. 선택형 보상 광고는 구매 후에도 유지.
- 기본 Google 테스트 광고로 미리보기/스킵 완료, 중도 종료, 오프라인, 백그라운드 복귀 확인. 광고가 닫히기 전 게임이 재개되면 안 된다.
- UMP 유럽 메시지와 거부 선택, 앱 내 개인정보 설정에서 선택 재설정 확인. 미국 주 규제 메시지와 최종 SDK 데이터 공개도 검토.
- 분석 수집은 기본 꺼짐. 설정에서 동의 후 Xcode 실행 인수 `-FIRDebugEnabled`로 GA4 DebugView에서 이벤트 확인. 동의를 끄면 추가 전송이 중단돼야 한다.
- 개인정보 링크·고객지원 링크, 소리·진동·저장·클립 공유를 iPhone에서 점검.
- Xcode Archive → Validate → TestFlight 업로드. 이후 실제 기기 스크린샷과 IAP 심사 스크린샷을 첨부하고 App Privacy/연령 등급/심사 연락처를 확정한다.

## 빌드 기본값

개발과 TestFlight에서는 테스트 광고가 기본이다. 운영 광고는 충분한 실기기 검수 후 `VITE_ADMOB_LIVE=true npm run build`로 명시적으로 켜고 웹 파일을 다시 복사한다. AdMob 지급 계정 경고는 계정 소유자가 해결해야 한다.

추가 소스 변경 후 `npm run ios:sync`로 빌드·복사·플러그인 갱신·설정 파일 반영을 수행할 수 있다. CocoaPods가 PATH에 없다면 위의 Bundler 명령을 별도로 실행한다.

서비스 식별자와 콘솔 저장 상태는 `IOS_SERVICE_SETUP.md`가 기준이다.
