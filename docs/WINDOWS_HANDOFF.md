# Windows에서 개발 이어가기

## 모바일 화면 폴리싱 · 2026-12-03

- 설정 제목을 중앙 정렬하고 상단 닫기 버튼을 제거했다. 하단에 이용약관
  (`https://www.comino.app/girl-service`), 기존 개인정보처리방침/고객지원 링크와
  언어 창과 같은 중앙 확인 버튼을 배치했다. 이용약관은 12개 언어로 번역하고 내장 폰트를 갱신했다.
- 함정 미리보기/스킵 버튼은 480×104, 닫기 버튼은 104×104 논리픽셀로 확대했다.
  상단 아이콘은 최소 52 CSS px이며 미리보기와 겹치지 않게 배치했다.
- 작은 게임 캔버스(폭 1100 CSS px 미만)는 월드 카메라를 1.22배 확대하고 캐릭터를 따라간다.
  지형·함정·문·캐릭터가 함께 확대되어 충돌 판정과 표시 비율이 일치한다.
  전체 맵을 한 화면에 표시하던 이전 방식에서 변경됐으며, HUD/조작 데크는 별도 카메라에 고정한다.
- 좌/우/점프를 누르는 동안 버튼 배경과 테두리 색을 변경하고, 손을 떼거나 일시정지하면 복원한다.
- 다음/스킵 이동은 260ms 페이드 아웃과 380ms 페이드 인으로 연결하고 입장 중 플레이 입력을 막는다.
  동작 줄이기 설정에서는 각 100ms로 줄인다. 스테이지 이름은 24px, 패딩과 실제 폭 기준 `...`를 적용한다.
- `tools/review-mobile-polish.mjs`는 667/844px에서 설정 정렬, 실제 터치 입력,
  월드 확대, 스테이지 전환/입력 차단/카메라 정리를 검증하고 스크린샷을 저장한다.
- Windows에서 웹 빌드와 브라우저 검증을 수행했다. iOS 실기기 확대 시야/판독성 검수와
  새 TestFlight 빌드는 Mac에서 진행한다.


## 추가 UI 개선 · 2026-12-03

- `ios-casual`의 Poki SDK 로더와 래퍼를 제거했다. iOS 전면·보상 광고는 AdMob만 사용한다.
  웹 미리보기에서는 광고 요청과 보상 지급을 하지 않는다. 기존 네이티브 광고 빈도,
  UMP, 구매 권한 검사와 광고 닫힘 후 복귀 정책은 유지한다.
- 홈 및 일시정지의 광고 제거 배지는 원본 SVG이며, 같은 배지를 사용하는 그래픽 구매
  팝업에 실제 StoreKit 가격·취소/대기/오류 안내·구매 복원을 연결했다. 웹에는 가격이 없다.
- 언어 적용은 하단 중앙의 넓은 체크 버튼. 영상 아이콘은 텍스트 바로 앞에 16 논리픽셀 여백.
  언어 창의 별도 닫기 버튼은 없으며 체크 버튼이 적용과 닫기를 함께 수행한다.
- 상단 메뉴/소리/일시정지 버튼은 48 CSS-pixel 터치 영역을 유지한다. 첫 조작 유도는
  이동/점프 입력 후 사라지고 저장된다. 잠긴 스테이지는 자주색 배경과 자물쇠로 구분한다.
- 게임 캔버스는 1280×852: 기존 1280×720 맵 아래에 132px 터치 전용 데크를 더했다.
  맵/물리/판정은 수정하지 않았고 전체 필드가 보인다. 좌/우/점프 영역은 맵을 가리지 않는다.
- 브라우저 회귀 검사: `tools/review-title.mjs`, `tools/review-polish.mjs`, `tools/review-onboarding.mjs`.
  후자는 화면 크기 1882×870, 844×390, 667×375에서 구매 흐름(서비스 대역),
  팝업 경계, 터치 영역 크기와 입력 해제, 화면 전환을 검증한다.
  onboarding 검사는 광고 실패/재시도/복귀, 첫 조작 안내 저장, 잠금/해제를 검증한다.
  Playwright와 브라우저 설치가 별도로 필요하며, Windows 기본은 Edge, Mac 기본은
  Playwright Chromium이다. `PLAYWRIGHT_MODULE`/`PLAYWRIGHT_CHANNEL`로 설치 경로를 지정할 수 있다.
- 이번 Windows 변경은 iOS 재빌드/업로드하지 않았다. Mac에서 새 빌드 후 실제 AdMob,
  StoreKit 및 iPhone의 터치 여백을 확인해야 한다. 기존 TestFlight 배포 기준을 따른다.

2026-12-03 Mac 빌드·TestFlight 배포 후 인계 기록이다. 작업 브랜치는 `ios-casual`이며, `main`은 기존 웹/Poki 배포용이다.

## 소스 동기화와 실행

기존 PC 작업 내용을 먼저 커밋하거나 stash한 뒤 실행한다. 로컬 커밋과 원격이 갈라져 `--ff-only`가 실패하면 로컬 작업을 보존하고 차이를 확인한다.

```powershell
git fetch origin
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run build
npm run test:mobile
npm run dev
```

처음 받는 PC에서는 `git clone --branch ios-casual https://github.com/jheoninte/trap-runner.git` 후 생성된 폴더로 이동한다. Node.js 22 이상이 필요하다. 레벨·물리를 수정하면 `npm run solve`도 실행한다. Windows에서는 게임 소스·화면·레벨을 개선하고, iOS 네이티브 빌드와 서명·업로드는 Mac에서 수행한다.

## 이번에 반영한 Mac 빌드 수정

- AdMob의 필수 의존성 `@webview-native-ui/engine`을 직접 npm 의존성으로 추가하고, Podfile에 로컬 `WebViewNativeUIEngine` Pod를 연결했다.
- `tools/prepare-ios.mjs`에서 Resources 그룹의 누락 경로가 문자열 `undefined`로 기록되던 문제를 수정했다. 기존 잘못된 경로도 재실행 시 `.`으로 복구한다.
- Firebase plist를 앱 리소스로 연결하고, Xcode workspace 및 네이티브 의존성 잠금 파일을 포함했다.
- 빌드 2부터 `ITSAppUsesNonExemptEncryption=false`를 포함했다. 앱 소스와 종속성을 검토했으며 독자 암호화 구현 없이 Apple OS의 CommonCrypto/Security 및 HTTPS 기능을 사용하는 현재 구성에 적용한다. 암호화 기능·SDK 변경 시 다시 검토한다. [Apple 기준](https://developer.apple.com/documentation/security/complying-with-encryption-export-regulations).

## TestFlight 결과

- 앱: Neon Trickster, Bundle ID `com.interest.neontrickster`, Apple 앱 ID `6842249260`.
- 팀: INTEREST LLC. / `79978S7426`.
- 버전 1.0 빌드 1: 서명·업로드·Apple 처리 완료. 암호화 정보 저장 후 `Internal` 그룹에 포함되어 테스트 중임을 확인했다.
- 버전 1.0 빌드 2: 암호화 선언을 포함해 서명·업로드 성공. 마지막 확인에서는 Apple 후처리 중이었다. 처리 후 그룹 포함 여부를 다시 확인한다.
- `Internal` 그룹 ID: `e150efd4-9653-46c4-a64a-8fa60c20392d`. 사용자가 지정한 내부 테스터 한 명만 등록했고 초대됨 상태를 확인했다. 향후 Xcode 빌드 자동 배포를 켰다. 개인 이메일은 이 공개 저장소에 기록하지 않는다.
- 다음 iOS 업로드는 빌드 번호 3 이상을 사용하고, Apple 처리 완료·그룹 배정·테스터 상태까지 확인한다.
- [App Store Connect](https://appstoreconnect.apple.com/apps/6842249260/testflight/ios).

## 검증 범위와 남은 일

TypeScript와 웹 프로덕션 빌드, 모바일 광고 정책 테스트 6개, iOS 설정 검사, CocoaPods 설치, Xcode Release 아카이브, 엄격한 코드 서명 검증을 통과했다. 아카이브의 웹 파일 15개가 검증한 빌드와 일치하고 Firebase 설정 및 개인정보 매니페스트가 포함됨을 확인했다.

실제 iPhone에서 게임 성능·터치·광고·동의 UI·StoreKit 구매/복원·Analytics DebugView를 확인해야 한다. TestFlight는 기본 테스트 광고 설정이다. App Store 심사 제출이나 출시는 하지 않았다.

Firebase `GoogleService-Info.plist`, 서명 개인키, provisioning profile 및 로컬 배포 아카이브·로그는 Git에 포함하지 않는다. Firebase 파일은 Mac의 `native-config/`와 앱 리소스 폴더에 보관되어 있으며, 새 Mac에서는 [native-config 안내](../native-config/README.md)에 따라 같은 앱의 설정을 확보한다. Windows의 웹 개발에는 이 파일이 필요하지 않다.
