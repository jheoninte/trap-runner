> 2026-12-03 업데이트: 아래 문서는 이전 기획·초기 상태 기록입니다. 현재 서비스 등록·구현 상태는 [IOS_SERVICE_SETUP.md](IOS_SERVICE_SETUP.md), Mac 실행 순서는 [MAC_START.md](MAC_START.md)를 먼저 확인하세요.

# Neon Trickster — iOS 캐주얼 버전 인수인계 지침서

브랜치: `ios-casual` (웹/Poki 버전은 `main`에 그대로 두고, 이 브랜치에서 iOS용으로 발전시킨다)
목표: 지금의 웹 게임을 더 화려하고 완성도 높게 다듬어 **iOS 캐주얼 게임**으로 출시.
이 문서만 읽으면 다른 Windows PC에서도 바로 이어서 작업할 수 있게 쓴 것이다.

---

## 0. 먼저 알아둘 현실 (중요)
1. **Windows에서는 iOS 앱을 빌드/서명/제출할 수 없다.** Xcode(macOS)가 필요하다.
   방법은 둘 중 하나: ① Mac(실기기 또는 빌려 쓰는 Mac) 사용 ② 클라우드 macOS 빌드(Codemagic, GitHub Actions macOS runner, Xcode Cloud 등).
   Windows PC에서는 **게임 개발·디자인·테스트(브라우저)** 까지 하고, 마지막 iOS 패키징만 Mac/클라우드에서 한다.
2. **Apple Developer Program 가입(연 99달러)** 이 있어야 TestFlight/App Store에 올릴 수 있다. (요금·정책은 가입 전에 Apple 공식 페이지로 재확인할 것)
3. 이 브랜치는 Poki 웹 제출 버전(`main`)과 **분리**되어 있다. `main`에 푸시하면 GitHub Pages가 자동 배포되니, iOS 작업은 이 브랜치에서만 하자.
4. 웹의 **Poki SDK는 iOS 앱에서 쓸 수 없다.** 광고/보상은 AdMob 등 모바일 광고 SDK로 교체해야 한다(아래 5장).

---

## 1. Windows PC에서 작업 시작하기
필요: Git, Node.js 22 이상, (권장) VS Code 또는 Claude Code.

```powershell
git clone https://github.com/jheoninte/trap-runner.git
cd trap-runner
git switch ios-casual
npm install
npm run dev            # 개발 서버 (브라우저에서 확인, 포트는 터미널에 표시)
```

자주 쓰는 명령:
| 명령 | 용도 |
|---|---|
| `npm run dev` | 개발 서버 |
| `npm run typecheck` | 타입 검사 |
| `npm run solve` | **모든 레벨이 클리어 가능한지** 솔버로 검증 (레벨/물리 수정 후 반드시 실행) |
| `npm run build` | 프로덕션 빌드(`dist/`) |
| `npm run preview` | 빌드 결과 확인(포트 4173) |

주의:
- 개발 서버는 첫 로딩이 느릴 수 있다(Vite가 모듈을 하나씩 변환). 정상이다.
- 줄바꿈: Windows에서 Git이 LF→CRLF 경고를 낸다. 무시해도 된다.
- `.claude/` 폴더는 로컬 설정이라 커밋하지 않는다.

---

## 2. 현재 상태 요약 (main 기준)
- **엔진**: Phaser 3.90 + TypeScript + Vite. 캔버스 1280×720(16:9), 60Hz 고정 스텝 시뮬레이션.
- **콘텐츠**: 20레벨(4챕터×5), 11개 언어(en fr it de es tr pt ru zh ja ko), 챕터별 배경 팔레트.
- **고유 메카닉**: 묘비 — 가시/톱날/천장 블록/가짜 문 등에 죽으면 그 자리에 단단한 묘비 블록이 남아 다음 시도에서 발판이 된다(레벨당 `tombs` 개수 제한).
- **함정 종류**: 유령 바닥, 숨은 블록, 숨은 가시, 떨어지는 천장, 부서지는/사라지는 바닥, 트랩도어, 트립와이어 바닥, 날아오는 가시/가시 벽, 도망가는 문(최대 4번 도망), 가짜 문(즉사/시작점으로 되돌림/"THE END?" 가짜 클리어), 포탈, 중력 반전, 조작 반전, 톱날.
- **숏폼**: 죽음 슬로모션+놀리는 문구, 한 번 시도 단위 클립 녹화/공유(`src/clip.ts`).
- **오디오**: 효과음은 WebAudio 합성(용량 0). 메뉴 음악 1곡만 mp3(`public/audio/bgm_menu.mp3`), 게임 중 BGM은 합성 아르페지오.
- **웹 배포**: GitHub Pages(`.github/workflows/pages.yml`) — https://jheoninte.github.io/trap-runner/ , Poki 지원서 제출 완료(`submission/` 참고).

### 폴더 구조
```
src/
  sim.ts          # Phaser 비의존 결정적 시뮬레이션(물리, 모든 함정 로직). 레벨 검증 솔버가 이것을 그대로 사용
  levels.ts       # 레벨 JSON 로더(타일 범례 주석 포함)
  levels/levelNN.json   # 레벨 데이터: ASCII 격자(32x18) + 구역 + 솔버 경로 + 11개 언어 이름
  levels/legacy/  # 이전 10레벨 보관(미사용)
  scenes/         # BootScene(로딩) / MenuScene(레벨 선택) / GameScene(실제 플레이, 가장 큼)
  art.ts          # 런타임 벡터 그래픽 텍스처 생성(이미지 파일 없음)
  audio.ts        # WebAudio 효과음 + 음악 로더
  i18n.ts, langs.ts   # 번역(키 하나에 11개 언어 한 줄)
  haptics.ts      # 진동(Vibration API) — iOS에서는 동작 안 함, 교체 필요
  poki.ts         # Poki SDK 래퍼 — iOS에서는 제거/교체
  clip.ts         # 캔버스 녹화 공유
  chapters.ts     # 챕터 팔레트
tools/solve.ts    # 오프라인 A* 솔버(전체 레벨 클리어 가능성 증명)
submission/       # Poki 제출 자료(스크린샷, 썸네일, 메모)
```

### 알아야 할 설계 원칙
- **로직은 `sim.ts`에, 표시는 `GameScene.ts`에.** 새 함정을 만들면 ① `sim.ts`(규칙) ② `GameScene.ts`(렌더/효과) ③ 레벨 JSON 순서로 추가하고 `tools/solve.ts` 상태 키(`key()` 함수)에 새 상태를 넣어야 솔버가 정확해진다.
- **레벨은 데이터.** 새 레벨 = JSON 추가 → `src/levels.ts`에 import/등록 → `npm run solve`.
- 솔버는 "클리어 가능"을 증명할 뿐 **재미/난이도는 사람이 직접 플레이해서 조정**해야 한다.

---

## 3. iOS 출시 경로 (권장: Capacitor 래핑)
가장 빠르고 현재 코드를 그대로 쓰는 방법.
1. **Capacitor**로 `dist/`(웹 빌드)를 네이티브 iOS 앱 껍데기(WKWebView)에 담는다.
2. 필요한 네이티브 기능은 Capacitor 플러그인으로 교체:
   - 진동 → `@capacitor/haptics` (웹 Vibration API는 iOS에서 안 됨)
   - 저장 → `@capacitor/preferences` (localStorage는 앱 삭제/WebView 정리에 약함)
   - 화면/상태바 → `@capacitor/status-bar`, 안전 영역(safe-area) 처리
   - 광고/결제 → AdMob 플러그인, StoreKit(인앱결제)
   - 공유 → `@capacitor/share` (클립 공유)
3. **성능이 부족하면**(WebView에서 효과를 많이 쓰면 프레임이 떨어질 수 있음) 대안: Unity/Godot/네이티브(SwiftUI+SpriteKit)로 재구현. 이 경우 `sim.ts`(순수 로직)와 레벨 JSON/솔버 아이디어는 그대로 이식 가능하다.
4. 빌드·서명·제출은 **Mac 또는 클라우드 macOS**에서: `npx cap add ios` → `npx cap sync` → Xcode로 열기(또는 Codemagic 등) → TestFlight → App Store Connect 심사.

Windows에서 미리 해둘 수 있는 것: Capacitor 설정 파일, 플러그인 코드 교체, 안전 영역/세로·가로 대응, 해상도별 UI 점검(브라우저 모바일 에뮬레이션), 아이콘/스플래시 원본 제작.

---

## 4. iOS용으로 바꿔야 하는 것 (체크리스트)
- [ ] `poki.ts` 제거 → 광고/보상 래퍼 교체(전면광고 타이밍·보상형 "함정 미리보기/레벨 건너뛰기" 유지). Poki 전용 로직(`gameLoadingFinished` 등) 삭제
- [ ] `haptics.ts` → Capacitor Haptics로 교체(죽음/클리어/경고 패턴은 유지)
- [ ] `save.ts` → Preferences 사용(+ iCloud 저장은 선택)
- [ ] 터치 조작 재설계: 현재는 하단 3분할 터치 영역. 아이폰 노치/홈 인디케이터 안전 영역, 한 손 조작, 가로/세로 지원 여부 결정
- [ ] 오디오: iOS WebView 자동재생 제한(첫 터치 후 재생)은 이미 `audio.unlock()`으로 처리. 음소거 스위치/백그라운드 일시정지 동작 점검
- [ ] 클립 저장: 현재 webm → iOS는 webm 재생/저장이 약함. mp4(H.264)로 인코딩하거나 `Share` 시트로 이미지/짧은 영상 공유로 변경
- [ ] 개인정보/ATT: 광고 SDK를 쓰면 App Tracking Transparency 문구, 개인정보 처리방침 URL, 앱 개인정보 라벨 작성
- [ ] 앱 이름/번들 ID/아이콘/스플래시/스크린샷(여러 기기 크기)/연령 등급 준비
- [ ] 외부 링크·로그인 없음 유지(가족용 콘텐츠 기조)

---

## 5. "더 화려하게" 퀄리티업 아이디어 (우선순위 순)
1. **연출 패스**: 파티클/트레일 강화, 화면 흔들림·블룸 느낌의 글로우, 함정 발동 전조 연출, 클리어 시 카메라 줌+색 폭발, 챕터 전환 연출.
2. **캐릭터/UI 아트**: 지금은 코드 생성 벡터. 캐릭터 표정 변화(죽을 때 x_x 등), 애니메이션(달리기/점프/착지 스쿼시), 챕터별 타일 테마(바닥 재질/배경 레이어 패럴랙스).
3. **사운드/음악**: 챕터별 BGM(Suno, 상업 권리 있는 유료 플랜 사용), 효과음 퀄리티 업(합성 → 샘플 믹스). 오디오 용량은 앱이라 웹보다 여유가 있다.
4. **메타/성장**: 별 3개 평가(사망 횟수·시간), 스킨 해금(묘비 모양/캐릭터), 일일 챌린지, 진행 저장·업적, 묘비 컬렉션.
5. **튜토리얼 대신 플레이로 가르치기**: 초반 5레벨의 감정 곡선 재점검, 힌트 시스템(광고 없이 약한 힌트 → 보상형 강한 힌트).
6. **수익화 설계(iOS)**: 전면광고 빈도/보상형 광고 위치/광고 제거 인앱결제(IAP) 중 무엇을 쓸지 결정하고 이 중 "광고 제거" IAP가 캐주얼에서 흔한 선택.

---

## 6. 주의/위험
- **저작권/라이선스**: 메뉴 음악은 Suno 유료 플랜(상업 이용 가능) 곡. 새 곡을 만들 때도 같은 플랜 상태에서 만들 것. AI 사용 이력(프롬프트/작업 기록)은 Apple 심사나 스토어에서 요구할 수 있으니 보관.
- **콘텐츠 심사**: 죽음 묘사는 귀여운 만화 톤을 유지(Apple도 연령 등급 설문 있음).
- **웹 제출본 보호**: Poki 심사 중인 링크는 `main` 배포다. iOS 작업이 `main`에 섞이지 않게 주의.
- 솔버는 점프 높이를 제한적으로 모델링하므로(풀 점프 포함 확장함) 레벨 수정 후에도 `npm run solve`를 꼭 돌리고, 마지막엔 **사람이 직접 클리어**해 본다.
- 브라우저 테스트가 느리면(개발 서버 첫 로딩) 빌드본(`npm run build && npm run preview`)으로 확인하는 편이 빠르다.

---

## 7. 첫 주 추천 작업 순서
1. PC 환경 세팅(1장) → `npm run dev`로 한 판 플레이 → `npm run solve` 통과 확인
2. Mac 또는 클라우드 빌드 환경 결정(Codemagic 등) + Apple Developer 가입
3. Capacitor 도입(`npm i @capacitor/core @capacitor/cli @capacitor/ios`, `npx cap init`) — 빈 껍데기로 TestFlight까지 한 번 올려 보는 "배관 확인" 먼저
4. Poki/Haptics/저장 교체(4장 체크리스트 앞 3개)
5. 연출·아트 업그레이드(5장 1~2번)를 레벨 1~5 중심으로 먼저 → 반응을 보고 확장

---

## 8. 연락/참조 링크
- 웹 라이브: https://jheoninte.github.io/trap-runner/
- 저장소: https://github.com/jheoninte/trap-runner (브랜치 `ios-casual`)
- Poki 제출 메모: `submission/SUBMISSION.md`
- Poki 개발자 문서(웹 버전 참고): https://developers.poki.com/guide
