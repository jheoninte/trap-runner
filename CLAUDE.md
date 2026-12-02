# Neon Trickster — 작업 지침 (ios-casual 브랜치)

이 브랜치는 웹/Poki 버전(`main`)을 **iOS 캐주얼 게임**으로 발전시키는 작업용이다.
먼저 `docs/IOS_HANDOFF.md`를 읽을 것(상태, 구조, 환경 세팅, iOS 체크리스트, 위험 요소가 모두 있다).

## 핵심 규칙
- `main`에 직접 푸시하지 않는다(GitHub Pages가 자동 배포되며 Poki 심사 링크가 걸려 있다).
- 로직은 `src/sim.ts`, 표시는 `src/scenes/GameScene.ts`. 새 함정은 sim → 렌더 → 레벨 JSON 순서로 추가하고 `tools/solve.ts`의 상태 키도 갱신한다.
- 레벨/물리를 바꾸면 `npm run typecheck`와 `npm run solve`를 반드시 실행한다.
- 레벨은 `src/levels/levelNN.json`(+ `src/levels.ts`에 등록). 텍스트는 `src/i18n.ts`(11개 언어 한 줄씩).
- 이미지 에셋은 없고 그래픽은 `src/art.ts`가 런타임에 생성한다.
- 커밋/푸시는 사용자가 요청할 때만 한다. 비밀키·토큰·개인정보는 절대 커밋하지 않는다.
- Windows에서는 iOS 빌드/서명이 불가능하다. Mac 또는 클라우드 macOS 빌드가 필요하다(지침서 0장).
