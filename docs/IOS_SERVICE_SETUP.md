# Neon Trickster — iOS 서비스 등록과 구현 상태

작업일: 2026-12-03. 콘솔 저장, 소스 구현, 실기기 검증을 구분한다.
후속 Mac 작업에서 Firebase 설정 확보, CocoaPods 설치, Xcode 서명 빌드 및 TestFlight 업로드를 완료했다. 아래의 이전 미완료 항목은 [최신 인계 기록](WINDOWS_HANDOFF.md)의 결과를 우선한다.
Mac 시작 방법은 `MAC_START.md`를 먼저 참고한다. 이전 `IOS_HANDOFF.md`의 미구현 체크리스트는 이 문서로 갱신한다.

## 저장 확인한 콘솔 설정

- Apple 팀: INTEREST LLC. / `79978S7426`
- Bundle ID: `com.interest.neontrickster`
- App Store 앱: Neon Trickster / Apple ID `6842249260` / SKU `neontrickster-ios`
- https://appstoreconnect.apple.com/apps/6842249260/distribution
- 영어 이름 `Neon Trickster`, 부제 `Rage Platformer` (제공된 전체 제목은 Apple의 30자 제한 초과).
- 한국어 이름 `네온 트릭스터: 빡침 유발 함정 플랫포머`, 부제 `죽고 다시 도전하는 픽셀 액션`.
- 일본어 이름 `ネオントリックスター：死にゲー＆イライラトラップ`, 부제 `初見殺しのピクセルアクション`.
- 3개 언어 상세 설명·프로모션·키워드·지원 URL 저장. 저장된 한/일 원문을 `docs/store/`로 다시 읽어 보존했다.
- 이모지, 미구현 수백 스테이지, 0.1초 부활 및 경쟁 게임 비교 주장은 제외했다.
- 지원: https://www.comino.app/contactus
- 제공된 정책: https://www.comino.app/girl-privacy
- 광고 판매자 파일: https://www.comino.app/app-ads.txt → `/ads.txt`로 리디렉션. `pub-6762072012517736`의 DIRECT 항목이 실제 존재한다.
- 마케팅 URL은 제공된 app-ads.txt/ads.txt가 저장되어 있다. 이 주소는 광고 인증 파일이므로 출시 전 제품 소개 페이지로 변경하는 편이 적절하다.

## IAP

- 비소모품 `Remove Forced Ads`, Apple ID `6842250982`.
- Product ID: `com.interest.neontrickster.removeads`
- 미국 기준 US$2.99 가격 일정 생성, 전체 175개 국가/지역과 향후 지역 제공 설정 저장.
- EN/KR/JP 표시 이름과 설명 저장. 강제 전면 광고를 영구 제거하며 선택형 보상 광고는 유지한다.
- 심사 스크린샷·첫 앱 버전과 함께 심사 제출·Sandbox 실결제 검증은 아직이다. 가족 공유는 켜지 않았다.

## AdMob / Firebase / GA4

- AdMob 앱 ID: `ca-app-pub-6762072012517736~6973380996`
- 전면 `ios_interstitial`: `ca-app-pub-6762072012517736/1145717123`
- 앱 오픈 `ios_app_open`: `ca-app-pub-6762072012517736/2728149690` (2026-12-03 생성 완료)
- 보상 `ios_rewarded_trap_preview`: `ca-app-pub-6762072012517736/1089876803`, 1 Trap Preview
- 보상 `ios_rewarded_skip_level`: `ca-app-pub-6762072012517736/3964074274`, 1 Skip Level
- https://admob.google.com/v2/apps/6973380996/overview?authuser=4
- Firebase: `neon-trickster`, 프로젝트 번호 `642275746972`, Spark 무료 플랜.
- Firebase iOS App ID: `1:642275746972:ios:90a776e3732808dac2f959`
- iOS 앱에 Bundle ID와 App Store Apple ID를 등록했다.
- AdMob–Firebase 연결 완료. 양쪽 콘솔에서 연결됨 확인.
- Analytics 계정: comino (`177405608`), GA4 속성: `566993221`, iOS 스트림: `16467665319`.
- 유럽 UMP 메시지 `Neon Trickster iOS - European regulations` 게시 완료. 이 앱만 대상, 영어 기본/일본어 추가, 모든 지역에 거부 버튼 제공.
- AdMob에 기존 AdSense 지급 계정 확인 경고가 있다. 지급·세금·은행 설정은 변경하지 않았다.
- 스토어 공개 후 AdMob 스토어 링크·앱 준비 상태 심사가 필요하다.

## 추가한 실제 코드

- Capacitor 8 iOS Xcode 프로젝트 생성, 서명 팀·Bundle ID·가로 모드·safe area 설정.
- `src/platform.ts`에서 웹 Poki와 iOS 서비스를 분기. iOS에서는 Poki 스크립트를 로드하지 않는다.
- AdMob: UMP 허용 후 초기화, 기본 테스트 광고, 보상 이벤트와 닫힘 이벤트 분리, 실패/취소 시 보상 없음, 동시 요청 차단.
- 전면 광고는 6스테이지부터 클리어 후 ‘다음’을 누를 때 후보. 첫 1~5스테이지, 사망·재시도·메뉴에는 강제 전면 광고가 없다. 모든 전면 형식은 광고 종료 후 90초 간격을 공유하며 재실행 후에도 유지한다.
- 앱 오픈은 6스테이지 이상을 연 이용자의 콜드 실행 시 타이틀 로딩 화면에서 한 번만 시도한다. 백그라운드 복귀에는 표시하지 않으며 시작 준비가 지연되면 생략한다. 광고 제거 구매자·권한 미확인 이용자는 두 강제 형식 모두 제외한다. 상세 규칙과 검증은 [AD_POLICY.md](AD_POLICY.md).
- StoreKit 2 로컬 플러그인: Apple 서명 거래 검증, 현지 가격, 비소모품 복원, 보류/취소/환불 권한 처리. JS 저장값으로 구매 권한을 만들지 않는다.
- Firebase Analytics: 기본 수집 꺼짐, 별도 선택 후 level_start/level_end/level_skip/ad_reward_earned 이벤트. IDFA 지원 없는 Analytics 의존성을 선택했다.
- Preferences 저장, 네이티브 Haptics, 백그라운드·광고 복귀 입력 초기화와 오디오 정지.
- 일시정지 → 상점 및 개인정보: 구매·복원·광고 동의 재설정·분석 선택·지원·정책 링크.
- 소형 가로 화면 패널 버튼은 44 CSS px 이상으로 구성한다. 브라우저 검수용 `?reviewLevel=1&reviewShop=1`은 개발 빌드에서만 작동한다.
- 앱 아이콘은 사용자가 제공한 ‘ネオン回路を駆けるロボットヒーロー’ ZIP의 iOS 16개 크기를 원본 그대로 적용했다. 1024 RGB 스토어용 포함. 웹 아이콘도 동일 이미지로 교체했다. 전체 크기·원본은 `native-config/app-icons/`에 보관한다. 실행 화면은 기존 단순 로봇을 유지한다. `python tools/build_ios_assets.py`는 제공된 아이콘을 다시 설치하며 이전 임시 아이콘으로 덮어쓰지 않는다.
- 공식 Google iOS 문서에서 SKAdNetwork 50개를 확인해 설정했다(`native-config/skadnetworks.json`).

## 검증과 남은 항목

- TypeScript 검사, 웹 프로덕션 빌드, 광고 정책/보상 타이밍 테스트 6개 통과.
- npm audit: 취약점 0건. Xcode 리소스 준비 스크립트 실행 및 반복 실행 확인.
- 667×375 브라우저에서 상점·개인정보·서비스 미지원 오류 후 복귀 화면 확인. 네이티브 구매/광고 성공 검증을 뜻하지 않는다.
- Firebase plist 다운로드 버튼을 여러 번 시도했지만 자동화 브라우저에서 로컬 파일을 확보하지 못했다. 아직 가짜 설정 파일을 만들지 않았다. `native-config/README.md`의 콘솔에서 파일을 내려받아 추가해야 한다.
- `npm run mac:check`는 현재 Firebase plist 항목을 PENDING으로 표시한다. `node tools/prepare-ios.mjs --release`는 파일이 없으면 실패한다.
- Windows에서는 CocoaPods 의존성 해석·Swift 컴파일·Xcode 서명·iOS 실기기 광고/구매/복원·GA DebugView·TestFlight 업로드를 실행하지 않았다.
- App Privacy 수집 항목, 연령 등급/권한, 심사 연락처, 실제 기기 스크린샷과 빌드는 출시 전 최종 확인이 필요하다. 심사 제출·출시하지 않았다.
- GitHub 인계 브랜치는 `ios-casual`이다. Mac에서 해당 브랜치를 받아 `MAC_START.md` 순서로 진행한다. Firebase 설정 파일과 서명 인증서는 Git에 포함하지 않는다.
