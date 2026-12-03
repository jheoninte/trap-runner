# Mac에서 이어 시작하기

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
