# Windows에서 개발 이어가기

## Latest handoff: iOS BGM fix and TestFlight build 10 (2026-12-06)

The `ios-casual` branch includes the bundled-MP3 response fix in `src/audio.ts`.
Capacitor/WKWebView can deliver valid MP3 bytes with `status: 0` and `ok: false`.
The former HTTP-only check rejected all four songs and left the same synthesized fallback playing.
The loader now accepts status 0 and validates the bytes through audio decoding; HTTP errors still fail.
Keep this behavior when polishing audio on Windows: normal HTTP browser tests alone miss it.

TestFlight 1.0 (10) was uploaded and processed, and is Testing in `Internal` for the existing single tester.
It contains the BGM fix, all four stage songs and 19 declared iOS languages.
Physical iPhone speaker/interruptions confirmation remains with the tester.
The intended behavior is a shuffled different song on entering a different stage, preserving the current song and position on a same-stage retry.

Windows continuation:

```powershell
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run check:release
npm run dev -- --port 5181
```

With Playwright installed, run the native-response regression against that dev server:

```powershell
$env:PLAYWRIGHT_CHANNEL = "msedge"
node tools/review-ios-audio-response.mjs http://127.0.0.1:5181/
```

`PLAYWRIGHT_MODULE` may point to an existing Playwright package if it is outside this project.
The regression uses real MP3 decoding with native response metadata. Real WebKit custom-scheme reproduction also passed on Mac.
See [IOS_BGM_RESPONSE.md](IOS_BGM_RESPONSE.md) and [TESTFLIGHT_BUILD_10.md](TESTFLIGHT_BUILD_10.md).
After further source changes, use `npm run ios:build` on Mac before archiving; verify source fingerprints and the archived web assets.
The next build must exceed the actual latest App Store Connect build (10 when verified).
Preserve Firebase/signing files and the existing single internal tester. Never commit credentials or tester contact details.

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

## 언어별 둥근 서체 적용 · 2026-12-03

- 영문 Lilita One/Nunito, 한글 나눔스퀘어라운드, 일본어 M PLUS Rounded 1c,
  간체 Resource Han Rounded CN, 번체 GenSen Rounded TW를 로컬 서브셋으로 적용했다.
- 제목·버튼과 본문 굵기를 분리하고, 작은 CJK의 두꺼운 외곽선을 피한다.
  캔버스 텍스트는 고해상도로 렌더링하고 버튼은 가로·세로 크기에 맞춘다.
- 서체 전체는 약 1.07 MB이며 현재 언어만 선로딩한다. 언어 변경 시 서체 준비 후
  화면을 다시 만든다. 자세한 출처·라이선스·재생성 절차는 `../TYPOGRAPHY_DECISION.md` 참고.
- Mac에서 웹 리소스를 다시 빌드·복사한 후 iPhone의 글자 획, 가격 표시와 언어 전환을
  검수한다. 이번 Windows 작업은 TestFlight 업로드를 포함하지 않는다.

## 인게임 텍스트 19개 언어 · 2026-12-03

- 홈의 지구본 언어 버튼 및 설정의 `인게임 텍스트 언어`에서 19개 언어를 선택한다.
  요청한 순서는 `src/langs.ts`에 정의되어 있다. 목록은 스크롤하고 확인 버튼은 고정한다.
- 인도네시아어·태국어·체코어·힌디어·베트남어·폴란드어·말레이어의 UI 번역과
  20개 스테이지 이름을 추가했다. 조작 반전 표시도 모든 언어에서 번역한다.
- 태국어 Mitr와 힌디어 Baloo 2를 OFL 라이선스와 함께 내장했다. 글자 단위 생략은
  결합문자를 분리하지 않도록 그래핌 단위로 처리한다. 전체 서체는 약 1.34 MB다.
- 일시정지 설정에서 언어를 바꾸면 UI만 갱신하고 진행 상태를 유지한다.
- 19개 언어의 문구·글리프 범위·화면과 667/844px 언어 선택·취소·저장·재개를 검증했다.
  Mac에서는 웹 리소스를 다시 빌드·복사하고 iPhone에서 새 언어 표시를 확인한다.
  이번 작업에서는 TestFlight 빌드·업로드를 진행하지 않았다.

## 100개 출시 후보와 업데이트 팩 · 2026-12-03

- 활성 1~100과 별도 후보 101~110을 구현했다. 공유 컴파일러/스케줄러,
  신규 4종, 묘비 접근 공간 보호, 미리보기·리셋·녹화 경쟁 보완을 포함한다.
- `npm run check:release`와 110개 실제 씬 매 틱 재생, 모바일 브라우저,
  배포 빌드 smoke를 통과했다. 전체 폰트는 약 1.44 MB로 갱신됐다.
- 후보 팩은 일반 메뉴/진행 저장에서 분리한다. 640개는 설계 슬롯이며
  완성 스테이지 수가 아니다. 원격 다운로드 구조는 추가하지 않았다.
- 상세 증거·한계·남은 예산 오류 복구/probe 공백은
  [campaign/RELEASE_STATUS.md](campaign/RELEASE_STATUS.md)를 확인한다.
  사람 재미/난이도와 iPhone native 검수, TestFlight는 미완료다.
- 현재 변경은 커밋/푸시하지 않았다. Mac 전달 시 기존 변경을 함께 보존하고
  실제 소스 반영을 확인한 뒤 웹 빌드·Capacitor 복사·서명을 진행한다.
