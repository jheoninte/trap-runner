# 패키지 버전 납품 · 2026-12-10

브랜치: `codex/package-version`. 납품 폴더는 `deliveries/Neon-Trickster-Package-2026-12-10`이다.
작업 시작 전의 플랫폼 등록·웹 미리보기 변경은 보존했다. 최초 제작 당시에는 커밋·푸시·스토어 제출을 실행하지 않았다. 2026-12-14 사용자 요청으로 소스를 codex/package-version에 커밋·푸시한다. 스토어 제출은 포함하지 않는다.

## 제품 규칙

150개 스테이지를 처음부터 자유롭게 선택한다. 미리보기와 건너뛰기는 일시정지 또는 재도전
도움 패널에서 횟수/재화/광고/대기 제한 없이 쓴다. 건너뛰기는 클리어 기록을 위조하지 않는다.
기존 물리·묘비·함정 타이밍은 유지한다. 저장 키는 `neon-trickster.package.v1`로 분리한다.
광고·IAP·구매 복원·공유/클립 녹화·외부 링크·분석을 제공하지 않는다.

## Android 1.0.1 (2)

- 설치명: **Neon Trickster**. 패키지 ID: `com.interest.neontrickster.packagegame`.
- Minimum API 27, target/compile SDK 36. 릴리스 빌드 및 별도 패키지 전용 키 서명.
- Capacitor를 제거하고 Android 기본 Activity/WebView만 쓴다. Gradle 런타임 외부 의존성 0개.
- 권한 선언/요청 0개. 인터넷·진동·광고 ID·결제 권한도 없다.
- APK에 포함한 자산만 가상 `https://appassets.androidplatform.net/` 주소로 제공한다.
  실제 서버에 연결하는 주소가 아니다. 원격 요청/탐색/다운로드와 WebView 기기 권한 요청을 차단한다.
- ABI별 JNI 라이브러리가 없는 Java DEX/HTML5 구조다. 기기의 32/64비트 시스템 WebView를 사용한다.
- 네이티브 앱은 인터넷 안내 문구를 제외하며, 게임과 다섯 음원을 로컬에 포함한다.
- 소리·진행은 해당 가상 로컬 origin의 WebView localStorage에 보관한다. 앱 제거/데이터 삭제 시 지워진다.
- 백그라운드 진입은 네이티브 앱 상태 이벤트와 WebView onPause로 처리한다. 복귀 후 게임은 일시정지 유지.

## HTML5

탭 제목은 `Neon Trickster`. 한국어/영어 인터넷 이용 안내를 처음 페이지에 표시한다.
HTTP(S) 서버에서 제공하며 ZIP 루트의 `index.html`이 진입점이다. 파일 더블클릭 방식은 지원하지 않는다.
visibilitychange/blur로 자동 일시정지하며 사용자가 계속하기 전까지 멈춘다. 사운드 설정을 localStorage에
저장해 새로고침/브라우저 재실행 뒤 유지한다. 사생활 보호 모드/사이트 데이터 삭제 시 저장은 사라질 수 있다.

모든 트랙을 stereo 32kHz/64kbps MP3로 줄이고 사용하지 않는 홍보 이미지를 제외한다.
19개 언어와 폰트, 150개 스테이지를 유지한다. 광고/결제/분석/브라우저 SDK와 Capacitor JS도
빌드 별칭으로 제외한다. 게임 엔진 Phaser 및 포함 폰트의 라이선스 문서는 유지한다.

## 재생성

루트 `npm ci`, Node.js, Python 3, ffmpeg, Android SDK 36/build-tools 36 및 JDK 17 이상을 준비한다.
패키지 Android 빌드에는 채널별 npm 설치/Capacitor sync가 필요 없다.

```powershell
npm run build:package
./tools/build-package-apk.ps1 -SkipWeb
```

스크립트는 `%TEMP%/voltarc-android-toolchain/sdk`와 기존 Gradle 캐시를 기본 사용한다.
`-Toolchain`, `-JavaHome`으로 변경할 수 있다. 출력은 `artifacts/channels/package/`다.
첫 릴리스 빌드는 `artifacts/channels/package/private-signing/`에 전용 JKS와 비밀번호 파일을 만든다.
후속 업데이트에 반드시 같은 키를 쓴다. **서명키와 비밀번호를 별도로 안전하게 백업한다.**
이 비공개 폴더는 Git 및 납품 폴더/ZIP에 넣지 않는다. 이전 디버그 서명 APK와는 서명이 달라
업데이트 설치가 안 되므로 이전 테스트 앱은 먼저 제거해야 한다(그 경우 해당 앱 저장도 삭제된다).

검증은 `tools/review-package.mjs`, `tools/assemble-package-delivery.py`,
`tools/review-package-offline.mjs`에 있다. 브라우저 도구는 `PLAYWRIGHT_MODULE` 및 Edge를 사용한다.
마케팅은 `tools/prepare-package-marketing.py`(psd-tools/Pillow),
`tools/capture-package-screenshots.mjs`로 재생성한다. 검수 핸들은 `?packageReview=1`에서만 노출한다.

## 검증과 한계

타입/150개 스키마와 완주 입력/이동 여유/27개 배포 회귀 통과.
HTML5의 제목/안내/사운드 저장/자동 일시정지/무료 도움/150번 선택/저장 격리 통과.
APK의 매니페스트·DEX·ABI·서명과 APK 추출 자산의 오프라인 브라우저 실행/다섯 곡 디코딩 통과.
실제 Android 장치가 없어 설치/시스템 WebView/홈 버튼/32·64비트 실기기는 미검수다.
컴퓨터의 오프라인 실행 검사는 실기기 검사를 대신하지 않는다.
마케팅 원본은 기존 사용자 제공 아트다. 아이콘은 단일 PNG의 선택 영역을 재구성한 3개 래스터 레이어이며
그림 제작 당시의 원본 페인팅 레이어가 아니다. 배너는 일러스트/대비/공식 로고의 3개 독립 레이어다.
세부 규격·지문·증거는 납품 폴더 README와 `04-Verification`을 참조한다.
