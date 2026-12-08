# Mac에서 이어 시작하기

## 맵·기믹·난이도 다양화 · 2026-12-06 (로컬 작업)

출시 맵 23·25·27·29의 상승/하강·상하층·역류·귀환 구조를 구분하고,
36·39·64·67·87·90·94·95·99·100의 관성·열쇠 이후 균열·귀환 위상을 보강했다.
콘텐츠는 `launch-100.14-encore.3`이며 출시 100 + 미리보기 50을 유지한다.
제작 원본과 생성 JSON, 완주 입력, 동작 회귀 검사와 모바일 검증 도구를 함께 갱신했다.
기존 물리와 BGM은 유지한다. 상세 맵/검증 범위는
[MAP_DIVERSITY_POLISH.md](campaign/MAP_DIVERSITY_POLISH.md)에 있다.

전체 release, 150개 실제 씬 틱 비교, 14개 모바일 화면과 키보드/터치 착지를 확인했다.
실물 iPhone에서는 29번 귀환 점프와 67번 중간 발사대 진입의 조작 여유를 우선 확인한다.
이 맵 변경은 `codex/multiplatform-release`의 별도 캠페인 커밋으로 보존한다.
Xcode Archive/TestFlight 업로드는 아직 하지 않았다. 플랫폼 공통 코드가 포함된 브랜치의
설치·빌드 순서는 [PLATFORM_BRANCHES.md](PLATFORM_BRANCHES.md)를 먼저 따른다.
기존 `ios-casual`에는 이 변경을 자동 병합하지 않는다.

## 시작할 때 예전 BGM이 먼저 나오는 문제 수정 · 2026-12-06

MP3 로딩 전에 자동으로 켜지던 예전 합성 BGM을 제거했다. 첫 곡이 준비될 때까지 음악만
대기하며 효과음과 조작은 유지한다. 메뉴→게임에서는 메뉴 곡을 25ms로 종료하고,
스테이지→스테이지는 기존 곡을 유지하다 새 곡으로 크로스페이드한다. 재도전 연속 재생과
iOS status-0 음원 처리는 유지했다. 광고/백그라운드 복귀가 겹쳐 재개 요청이 대기 중이어도
실제 다음 조작에서 오디오를 재개하도록 보완했다.

수정 전/후 재현, 지연·실패·손상 음원·빠른 전환·효과음·광고 복귀, 전체 release,
복사된 프로덕션 번들의 시작 합성음 0회 및 4곡 재생을 통과했다.
이 수정은 `ios-casual` 후속 인계에 포함한다. 아래 순서로 Mac에서 새 빌드를 만든다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run ios:open
```

기존 Firebase plist와 서명을 유지하고 현재 App Store Connect 최신 빌드보다 큰 번호를 쓴다.
이 Windows 작업에서 Archive/TestFlight 업로드는 하지 않았다. 새 빌드를 설치한 iPhone에서
첫 실행·메뉴→게임·광고/백그라운드 복귀를 확인한다. 상세: [MUSIC_STARTUP_FIX.md](MUSIC_STARTUP_FIX.md).

## 배경·폴리싱 전체 GitHub 인계 · 2026-12-06

이번 `ios-casual` 인계는 두 차례 배경 작업 전체를 포함한다. 장소 5종/분위기 4단계,
조용한 방, 재도전 고정 배경, 장소별 타일 몸체·소품, 진입/구간 클리어 연출,
19개 언어의 배경 움직임 설정과 텍스처 캐시를 함께 반영한다.
기존 난이도 개선·iOS BGM status-0 수정·스토어 19개 언어 설정도 포함된 최신 브랜치다.
아래 작업 기록의 ‘로컬/커밋·푸시하지 않았다’는 당시 상태이며 이번 인계에 포함됐다.

Mac의 기존 로컬 변경과 비공개 Firebase plist/서명을 보존한 뒤 실행한다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run check:release
npm run ios:open
```

`ios:open`은 최신 웹 빌드·iOS 복사·설정·지문 검사를 마친 뒤 Xcode를 연다.
추가 네이티브 의존성은 없다. `ios/App/App.xcworkspace`에서 현재 App Store Connect
최신 빌드보다 큰 번호로 Archive한다(직전 인계 확인 값은 1.0 (10)).
업로드 시 `AGENTS.md`의 기존 내부 테스터 한 명과 `Internal` 그룹 기준을 유지한다.
처리 완료·그룹 빌드 포함·테스트 가능 상태를 확인한다.
전체 release·150개 실제 씬 틱 비교·모바일/Canvas·복사된 프로덕션 파일 검증을 통과했다.
Windows에서는 Xcode Archive나 TestFlight 업로드를 하지 않았다. iPhone에서 전환,
발판/함정 가독성, 설정 off/모션 감소, 연속 플레이 발열을 확인한다.
상세는 [ATMOSPHERE_PLACES.md](ATMOSPHERE_PLACES.md)를 참고한다.

## 장소별 지형·소품·진입/완료 연출 · 2026-12-06 (로컬 후속 작업)

장소별 배경에 맞춰 타일 몸체와 소품을 통일했다. 발판 접촉선·함정 단서·알파/크기는 보존한다.
새 장소의 배경을 기존 페이드 안에서 먼저 보여주고, 20개 구간의 실제 클리어 때 먼 구조물에
작은 빛을 켠다. 재도전은 빛을 초기화하고 같은 배경 텍스처를 재사용한다.
설정의 `배경 움직임`은 19개 언어를 지원하며 끄면 배경 움직임이 즉시 멈춘다.
시스템 모션 감소에서는 새 진입 효과를 건너뛰고 완료 조명을 정적으로 표시한다.

전체 릴리스 검사, 150개 실제 씬의 모든 틱 비교, 28개 배경 표본/Canvas 대체 렌더러,
지형 픽셀 보존·설정 저장·캐시·진입 입력 차단·클리어 단발성 검사와 복사된 프로덕션
번들의 4곡 재생/다음 스테이지/재도전을 통과했다. 상세는 [ATMOSPHERE_PLACES.md](ATMOSPHERE_PLACES.md).
두 배경 작업 모두 아직 로컬 변경이며 커밋·푸시·Xcode Archive·TestFlight 업로드는 하지 않았다.
GitHub 인계 후 Mac에서는 `npm ci`, `npm run ios:open`으로 최신 파일을 준비한다.
기존 Firebase plist·서명을 유지하고 실제 iPhone 성능/조작과 새 TestFlight 설치를 확인한다.

## 장소별 배경·분위기 개선 · 2026-12-06 (로컬 작업)

1~100을 20개씩 수정 동굴·황동 기관실·침수 저장고·중력 실험실·폐쇄 온실로 구분했다.
각 장소는 5개 단위로 입구/내부/심부/핵심 구역의 색온도·광원·구조가 달라진다.
10개마다 조용한 방을 두고 재도전·재실행에서는 같은 배경을 유지한다.
메뉴 페이지도 장소 배경을 공유한다. 101~120 미리보기에는 관측소를 적용했으며,
출시 100 + 미리보기 50, 기존 레벨/물리/조작/BGM 수정은 유지한다.

전체 릴리스 검사, 최종 빌드, 28개 대표 화면/재도전, 모바일 화면·Canvas·모션 감소,
기존 iOS status-0 BGM 회귀를 통과했다. 로컬 iOS 복사본의 최신 소스 지문도 확인했다.
세부 범위·아트 출처·측정 한계는 [ATMOSPHERE_PLACES.md](ATMOSPHERE_PLACES.md)를 참고한다.
이번 배경 작업은 아직 커밋·푸시하지 않았고 iOS Archive/TestFlight 업로드도 실행하지 않았다.
GitHub 인계 후 Mac에서는 기존처럼 `npm ci`와 `npm run ios:open`으로 새 빌드를 준비한다.
Firebase plist와 서명 설정은 Mac의 기존 비공개 파일을 유지한다.

## 스테이지 BGM 재점검·오래된 iOS 웹 번들 방지 · 2026-12-06

현재 소스의 곡 선택은 정상이다. 실제 9개 스테이지 진입에서 네 곡 셔플·연속 중복 방지·
재시도 연속 재생을 확인했다. 그러나 Windows 작업 폴더의 `ios/App/App/public`은
한국시간 12월 4일 오전 8시경 생성된 오래된 파일이었고, 스테이지 4곡 선택 코드가 없었다.
이 폴더는 생성물이므로 Git pull만으로 갱신되지 않는다. 사용자의 설치된 iPhone 빌드가
같은 상태인지는 Windows에서 확인하지 못했다. 이전 검증은 최신 개발 소스만 확인해
실제 네이티브 복사본의 갱신 여부를 보장하지 못했다.

이제 `npm run ios:open`은 **웹 빌드 → iOS 복사 → 네이티브 설정 → 복사본 검사 → Xcode 열기**를
실행한다. Xcode를 열기 전에 파일만 준비하려면 `npm run ios:build`를 쓴다.
빌드에 소스·음원 지문을 기록하고, `mac:check`에서도 현재 소스/`dist`/iOS 복사본을 대조한다.
이전 JS·누락된 음원·소스 변경 후 남은 이전 `dist`를 감지하면 재빌드를 요구한다.

```sh
git switch ios-casual
git pull --ff-only origin ios-casual
npm ci
npm run ios:open
```

Firebase plist와 서명 설정은 기존 Mac 파일을 유지한다. 이후 큰 빌드 번호로 Archive·업로드하고,
TestFlight에서 그 빌드를 설치한 뒤 **다른 스테이지로 진행할 때 곡이 바뀌는지** 확인한다.
같은 스테이지의 사망·재도전은 현재 곡과 재생 위치를 유지하는 것이 의도한 동작이다.
`npm run test:ios-web`은 오래된/누락된 파일 검출을 검증한다.
복사된 프로덕션 번들의 브라우저 검증은 `node tools/review-ios-music.mjs`로 실행한다
(기본 주소 `http://127.0.0.1:4175/`, 해당 복사본을 서빙하고 Playwright/Chromium 준비 필요).
Windows에서 재빌드·복사 후 이 검증을 통과했다. 실제 Next 처리와 전환을 거친 5개 스테이지에서
서로 다른 디코딩 음원 4개, 이전 소스 종료, 같은 스테이지 재도전의 연속 재생,
로딩·3초 대기·6초 실제 입력 중 브라우저 오류 없음을 확인했다.
실제 iOS 빌드·기기 스피커·TestFlight 설치 버전은 Mac/iPhone에서 확인해야 한다.

## App Store 지원 언어 표시 · 2026-12-06

iOS `Info.plist`의 `CFBundleLocalizations`에 실제 게임 번역 19개를 선언했다.
영어·한국어·일본어·중국어 간체/번체·인도네시아어·말레이어·체코어·독일어·스페인어·
프랑스어·이탈리아어·폴란드어·브라질 포르투갈어·베트남어·튀르키예어·러시아어·태국어·힌디어다.
웹 번들에서 처리하는 번역도 iOS가 인식하도록 명시하며, `ios:prepare`가
`native-config/ios-localizations.json`의 목록을 다시 반영한다. `test:languages`는
실제 `LANGS`와 매핑/번들 선언의 일치를, `mac:check`는 번들 선언을 검사한다.

아래 Mac 빌드 순서대로 새 빌드 번호로 Archive·업로드한다. App Store의 ‘언어’ 표시는
새 바이너리 처리 및 해당 버전의 스토어 반영 후 확인한다. 스토어 설명·스크린샷의
현지화 목록은 별도 설정이다. 이 변경만으로 현재 공개 버전의 표시가 즉시 바뀌지는 않는다.

## 전체 변경 GitHub 인계 · 2026-12-06

이번 인계 대상은 `ios-casual`의 `launch-100.13-encore.3`다. 41~150 디자인 감사와
함정 개선, 75 착지 공간, 모바일 출구 수치·열쇠 표시, 91/120 완주 입력 단축,
스테이지별 BGM 셔플, 전용 로컬 스킬과 검증 도구를 함께 반영한다.
출시 100개 + 미리보기 50개 구성을 유지한다. 아래 각 작업 기록의 ‘커밋·푸시하지 않았다’는
작업 당시 상태이며, 이번 인계 커밋에 포함된 변경은 GitHub에서 내려받을 수 있다.

Mac의 기존 로컬 변경을 보존한 뒤 실행한다.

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

기존 Firebase plist와 서명 설정을 유지하고 `ios/App/App.xcworkspace`를 사용한다.
App Store Connect 최신 값보다 큰 빌드 번호를 지정한다. 이번 인계에서는 네이티브 의존성을
추가하지 않았다. Windows에서 전체 릴리스 검사와 150개 실제 씬 재생을 통과했으며,
Mac 빌드·실제 iPhone의 조작/음악/발열·사람의 체감 난도 확인은 남아 있다.
상세 증거와 측정 한계는 [PACE_INPUT_POLISH.md](campaign/PACE_INPUT_POLISH.md)를 참고한다.
이번 작업에서 iOS 빌드나 TestFlight 업로드는 실행하지 않았다. 업로드 시에는 `AGENTS.md`의
기존 내부 테스터 한 명 및 `Internal` 그룹 배포·처리 확인 기준을 따른다.

## 착지 여유·모바일 목표 표시 개선 · 2026-12-06

로컬 `launch-100.13-encore.3`: 75의 컨베이어 사이에 영구 돌 모서리를 추가하고,
출구 수집 수치·열쇠 아이콘이 상단 HUD와 화면 가장자리를 피하도록 공통 배치를 보정했다.
91/120의 긴 대기는 필수 대기가 아닌 저장 해법의 과도한 중립 입력이었으며,
맵을 바꾸지 않고 최대 연속 중립 입력을 170→40틱으로 줄인 완주 입력을 저장했다.
국소 착지 검사와 80의 합법 묘비 발판 경로도 추가했다. 출시 100 + 후보 50은 유지한다.

전체 릴리스 검사, 150개 실제 씬 틱 비교, 모바일 키보드/터치, 110개 맵의 목표 표시
표본 검사를 통과했다. [범위·증거·측정 한계](campaign/PACE_INPUT_POLISH.md)를 참고한다.
실제 iPhone·사람 난도 검증과 Mac 빌드/업로드는 남아 있으며 커밋·푸시는 하지 않았다.

## 41~150 전용 디자인 감사와 최종 폴리싱 · 2026-12-05

로컬 `launch-100.12-encore.3`: 41~150 전체 110개를 감사하고 73~79·84·115 총 9개를 개선했다.
추격 정착점, 중력 챕터의 서로 다른 귀환 판단, 열쇠 뒤 활성화되는 광선과 귀환 붕괴를 적용했다.
77의 열쇠 HUD 가림과 78의 출구 잘림도 배치를 조정해 독립 화면 재검토를 통과했다.
출시 100 + 미리보기 50, 기존 1~40·물리·렌더·오디오는 이번 작업에서 보존했다.

전체 릴리스 검사, 130개 제작 원본 일치, 110개 씬 틱 비교와 최종 변경 범위 재검증,
합법 단일 묘비 표본, 실제 키보드/터치 횡단을 통과했다. 84는 탐색 한도 소진 후
관찰 둑에서 대기하는 전체 완주 입력을 작성·재생했다. 불가능으로 판정하지 않았다.
[전체 맵 점검표·수정 9개 ASCII·검증 한계](campaign/TRAP_DESIGN_41_150.md)를 참고한다.
전용 스킬은 `.codex/skills/trap-level-designer/SKILL.md`, 반복 감사는 `npm run audit:trap-stages -- review-20261205 --tombs`다.
사람의 학습·재미·실제 iPhone 검증은 남아 있다. 커밋·푸시·네이티브 복사·TestFlight 업로드는 하지 않았다.

## 스테이지별 무작위 BGM 수정 · 2026-12-05

스테이지 진입 시 제공된 네 곡을 셔플 목록에서 하나씩 선택한다. 네 곡을 모두 쓰면
다시 섞으며 연속 스테이지의 곡 중복을 방지한다. 같은 스테이지의 사망·재시도에서는
현재 재생 위치를 유지하고, 곡이 끝나면 같은 곡을 반복한다. 다른 스테이지에서는
새 곡 로딩 후 0.9초 크로스페이드한다. 아래의 기존 ‘곡 끝에서 다음 곡’ 설명을 대체한다.
타입 검사·프로덕션 빌드·브라우저 입력 스모크를 통과했다. `npm run review:stage-music`에서
실제 9개 스테이지 진입/재시도, 네 곡 셔플·연속 중복 방지·곡 반복·느린 로딩 중 이동,
메뉴·광고·백그라운드 복귀와 캐시 제한을 확인했다. iPhone 청취 검증은 남아 있다.
iOS 복사·빌드·TestFlight 업로드는 하지 않았다.

## 납득 가능한 귀환 함정 보강 · 2026-12-05

로컬 `launch-100.11-encore.2`: 46·47 제보를 기준으로 46~50·56·97·98 총 8개를 개선했다.
열쇠 이후 균열 붕괴·새 층의 광선·솟는 가시, 중간 섬의 두 시계, 역중력 귀환 점프를 넣었다.
관찰 둑·도약 준비 공간·회복 포탈을 유지하며, 50의 포탈 바로 앞 한 칸은 묘비 생성에서 보호한다.
전체 릴리스 검사, 150개 씬 틱 비교, 묘비 표본과 실제 키보드/터치 검증을 통과했다.
범위와 사람 체감 검증 한계는 [FAIR_TRAP_PASS.md](campaign/FAIR_TRAP_PASS.md)에 기록했다.
이 항목은 앞선 GitHub 인계 커밋 이후의 로컬 변경이며 새 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 오늘 작업 전체 GitHub 인계 · 2026-12-05

최신 대상은 `ios-casual`의 `launch-100.10-encore.2`다. 오늘의 스테이지 개선/Encore 팩,
72·113·141 난이도 조정, 스테이지 BGM 4곡과 효과음, 렌더 비용/효과 풀링·접지 보정,
네온·HUD·탄성·접촉·조명 연출과 검증 도구를 함께 반영한다.
출시 100개 + 미리보기 50개 구성을 유지한다. 101~150은 자동으로 일반 캠페인에 열리지 않는다.

Mac의 기존 로컬 변경을 보존한 다음 다음 순서로 빌드한다.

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

기존 Firebase plist와 서명 설정을 유지한다. `ios/App/App.xcworkspace`에서 현재 App Store Connect의
최신 값보다 큰 빌드 번호를 사용한다. 업로드 시 `AGENTS.md`에 지정한 기존 내부 테스터 한 명과
`Internal` 그룹 정책을 유지하고 처리 완료·빌드 포함·테스트 가능 상태를 확인한다.
Windows에서는 iOS 빌드/업로드를 실행하지 않았다. 실기기에서 프레임 시간·발열,
모션 감소·음악/효과음·연속 재시도와 113의 새 귀환 경로를 확인한다.

## 113 중심 추격 난이도 조정 · 2026-12-05

`launch-100.10-encore.2`: 제보한 113의 먼 열쇠가 귀환 광선과 상단 붕괴를 작동시킨다.
하단 관찰 둑과 상단 우회를 모두 검증했다. 같은 계열인 72는 상행/하행 분리와 감속,
141은 서쪽으로 먼저 달아나는 문과 광선 왕복으로 조정했다. 나머지 147개 정의는 유지한다.
출시 100 + 미리보기 50을 유지하며 113/141은 미리보기다. 전체 검사와 150개 씬 재생 통과.
설계·측정·사람 검증 한계는 [BALANCE_CHASE.md](campaign/BALANCE_CHASE.md)를 참고한다.
커밋·푸시·TestFlight 업로드는 하지 않았다.

## HUD·VFX 스튜디오 폴리싱 · 2026-12-05

HUD·버튼·조작 데크·일시정지 패널을 절삭 금속 프레임으로 통일하고 주 동작을 강조했다.
포탈 8프레임 회로, 스프링 glyph 압축, 출구 해금의 작은 native preFX underlay를 추가했다.
공식 Phaser 스킬은 4.3용이므로 실제 코드는 3.90 API로 대조했으며 엔진 업그레이드는 없다.
전체 릴리스 검사, 150개 씬 틱 비교, 모바일 실입력, 19개 언어 캡처와 Canvas/모션 감소를 검증했다.
세부 증거와 GPU 비용 한계는 [STUDIO_VISUAL_POLISH.md](STUDIO_VISUAL_POLISH.md)를 참고한다.
실제 iPhone의 60fps/발열은 미검증이며 커밋·푸시·TestFlight 배포는 하지 않았다.

## 효과음 폴리싱 · 2026-12-05

기존 Web Audio에 게임 전용 17종 SE/jingle·작은 변주·중복/동시 발음 제한을 적용했다.
착지 충격 강약, 붕괴 시작/완료, 레이저 경고/활성을 구분하며 중요 SE에서 음악만 잠깐 낮춘다.
BGM 파일·셔플·씬 간 재생과 물리·맵은 유지한다. 전체 릴리스 검사, 실제 출력/음악 믹스,
오디오 복귀와 150개 씬 틱 비교를 검증했다. `npm run test:sfx`가 릴리스 검사에 포함된다.
검증 한계·튜닝·실기기 청취 항목은 [SFX_POLISH.md](SFX_POLISH.md)를 참고한다.
커밋·푸시·네이티브 복사·TestFlight 업로드는 하지 않았다.

## 추가 네온 연출 · 2026-12-05

고속 도약·도망문 잔상, 열쇠→출구 빛 궤적/해금 링, 점진적 위험 경고를 추가했다.
Phaser 3.90의 씬 소유 풀을 사용하며 물리·맵·입력·BGM은 유지한다.
전체 릴리스 검사와 150개 실제 씬 틱 비교, 기존 효과 검사, 새 연출의 반복/초기화·입력을 검증했다.
스위치·검증 한계·실기기 확인 항목은 [juice-changes.md](../juice-changes.md)를 참고한다.
실제 iPhone 60fps/발열은 미검증이며 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 효과 풀링·접지·섬광 개선 · 2026-12-05

착지 먼지·파편·링을 씬별 풀로 재사용하고, 바닥/천장 접지와 카메라 추적 기준을 보정했다.
전체 화면 플래시는 국소 효과와 약한 테두리 펄스로 교체했다. 물리·맵·입력 규칙은 유지한다.
전체 릴리스 검사, 150개 씬 틱 비교, 효과/시간/카메라/접지 181개 검사와 브라우저 스모크 통과.
효과 예산·전후 측정·실기기 확인 항목은 [FEEL_TUNING.md](../FEEL_TUNING.md)를 참고한다.
실제 iPhone 60fps 검증은 남아 있으며 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 표시 비용 최적화 · 2026-12-05

레이저와 출구 수치를 상태 변경 시에만 다시 그리고 조명의 반복 설정을 줄였다.
화질·효과 수·물리·맵·녹화 설정은 유지한다. 150개 실제 씬 재생과 전체 릴리스 검사 통과.
전후 측정과 실기기 60fps 확인 범위는 [PERFORMANCE_60FPS.md](PERFORMANCE_60FPS.md)를 참고한다.

## 111~150 Encore 후보 제작 · 2026-12-05

`launch-100.9-encore.1`: 기존 맵이 없던 111~150을 새 업데이트 팩으로 제작했다.
기존 1~110은 보존했다. 현재는 **출시 100 + 미리보기 50**이며 후보를 일반 캠페인에 활성화하지 않았다.
150개 정의/해법, 새 40개 실제 씬 틱 비교, 재시도·복구·실제 입력을 검증했다.
[campaign/POLISH_111_150.md](campaign/POLISH_111_150.md)에 설계·수정 근거와 확인 한계를 기록했다.
커밋·푸시·TestFlight 업로드는 하지 않았다.

## 92~110 스테이지 폴리싱 · 2026-12-05

`launch-100.9` / 업데이트 `afterhours 3`: 92~100의 종합 도전과 101~110의 경로/목표/시간 변주,
총 19개를 개선했다. 기존 1~91은 보존하며 101~110은 **미리보기 상태**를 유지한다.
전체 릴리스 검사·19개 실제 씬 틱 비교·재시도/복구와 키보드/터치 입력을 확인했다.
상세 내용은 [campaign/POLISH_92_110.md](campaign/POLISH_92_110.md) 참고.
커밋·푸시·TestFlight 업로드는 하지 않았다.

## 80~91 스테이지 폴리싱 · 2026-12-05

`launch-100.8`: 양 끝을 포함한 12개 맵을 조작 반전 경계·거짓 길 아래 복구·열쇠로 열리는
귀환 동선·3단 스프링과 광선 관찰 중심으로 개선했다. 72~79·92 이후는 이번 범위에 포함하지 않는다.
전체 릴리스 검사와 12개 실제 씬 틱 비교, 대표 재시도 및 키보드/터치 입력을 확인했다.
상세 변경과 검증 범위는 [campaign/POLISH_80_91.md](campaign/POLISH_80_91.md) 참고.
커밋·푸시·TestFlight 업로드는 하지 않았다.

## 70~71 스테이지 추가 폴리싱 · 2026-12-05

`launch-100.7`: 70의 방별 발사 주기/마지막 귀환 점프와 71의 두 번 방향을 바꾸는
추격을 개선했다. 이번 범위는 70·71 두 맵이며 기존 30~69는 보존했다.
도망문과 수집 수치/아이콘이 함께 이동하도록 공통 표시도 보정했다.
상세 변경과 검증은 [campaign/POLISH_70_71.md](campaign/POLISH_70_71.md) 참고.
커밋·푸시·TestFlight 업로드는 하지 않았다.

## 61~70 스테이지 폴리싱 · 2026-12-05

`launch-100.6`: 61~65는 열쇠 이후의 경로 변화, 66~70은 비행/착지의 관찰과 유턴으로
재구성했다. 기존 30~60과 물리·오디오 작업은 보존했다. 범위 지정 검증 도구를 재사용했다.
세부 변경과 확인 범위는 [campaign/POLISH_61_70.md](campaign/POLISH_61_70.md) 참고.
이번 배치도 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 51~60 스테이지 폴리싱 · 2026-12-05

`launch-100.5`: 51~55의 붕괴/귀환 동선과 56~60의 소멸 발판/위상 판단을 개선했다.
기존 30~50과 물리·오디오 작업은 보존했다. 설계·복구·검증 근거는
[campaign/POLISH_51_60.md](campaign/POLISH_51_60.md)에 기록했다.
이번 배치도 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 41~50 스테이지 폴리싱 · 2026-12-05

`launch-100.4`에서 41~45는 열쇠 순서/탐색/귀환, 46~50은 광선 관찰/위상/경로 변화로
재구성했다. 방출기 위 묘비 생성을 제작 규칙으로 막고 42·47의 낙하 복귀를 검증한다.
내용과 150번까지 재사용할 배치 작업 절차는
[campaign/POLISH_41_50.md](campaign/POLISH_41_50.md)에 기록했다.
기존 30~40 수정과 BGM 작업을 보존했다. 이번 배치도 커밋·푸시·TestFlight 배포는 하지 않는다.

## 30~40 스테이지 폴리싱 · 2026-12-05

콘텐츠 `launch-100.3`에서 30~40번(11개)을 서로 다른 귀환·열쇠 순서·포탈 판단으로
재구성했다. 32·34의 도약 보호 공간은 유지했고, 35·40의 높은 발판은 모바일 HUD와
겹치지 않게 조정했다. 원본 물리·나머지 스테이지·업데이트 팩은 유지한다.
전체 출시 검사와 11개 실제 씬 재생, 32·34 키보드/멀티터치 검사를 통과했다.
사람의 난이도·재미 평가는 아직 필요하다. 세부 설계/검증은
[campaign/POLISH_30_40.md](campaign/POLISH_30_40.md)에 기록했다.
이 작업은 커밋·푸시·네이티브 복사·TestFlight 업로드를 포함하지 않는다.

## 스테이지 BGM 교체 · 2026-12-05

사용자 제공 4곡을 `public/audio/bgm_stage_1.mp3`~`bgm_stage_4.mp3`에 추가했다.
대응 원본·음량·길이는 `STAGE_MUSIC_ASSETS.json`에 기록했다. 앞뒤 무음을 정리하고
180ms 루프 경계를 블렌딩했다. 플레이 중에는 셔플 목록으로 네 곡을 한 번씩 재생하며,
곡 끝 0.9초에 다음 곡을 크로스페이드한다. 다음 곡을 아직 못 받으면 현재 곡을 루프한다.
사망·재시도·다음 스테이지에서는 전역 오디오 재생을 유지하고 메뉴에서만 메뉴곡으로 전환한다.
다음 곡 하나만 미리 디코딩하고 지난 곡은 해제해 메모리 증가를 제한한다.

Windows의 타입 검사/프로덕션 빌드, 실제 브라우저의 네 곡 디코딩·셔플·화면 전환 및
광고/백그라운드 복귀 검사를 통과했다. 검사는 `npm run review:stage-music`으로 실행한다
(개발 서버 5174, Playwright 필요). 실제 iPhone에서 곡 경계 청취·효과음 대비 음량과
광고/잠금 화면 복귀를 확인해야 한다. 이 작업은 iOS 리소스 복사·빌드·업로드를 포함하지 않는다.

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

- 최신 [탄성·접촉·조명 폴리싱](CRAFTED_FEEL.md): 68 스프링 도약, 46 레이저 예열,
  역중력 착지와 연속 사망/재시도에서 접지·시선·입자 가독성을 확인한다.
  모션 감소 ON/OFF와 녹화 동시 실행 시 GPU 프레임 시간·메모리·발열을 비교한다.
  Windows 브라우저 검사는 iPhone 60fps 실측을 대신하지 않는다.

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
