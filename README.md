# Trap Runner (Neon Trickster)

2026-12-03 iOS 인계: [Windows 개발 재개 및 배포 기록](docs/WINDOWS_HANDOFF.md), [Mac 실행 안내](docs/MAC_START.md), [서비스 등록·구현 상태](docs/IOS_SERVICE_SETUP.md).
Mac에서 Firebase 설정 확보, 네이티브 의존성 설치, 서명 아카이브와 TestFlight 업로드를 완료했다. 실기기 광고·결제·복원 검증은 별도 단계다.

Level Devil 스타일 트릭 플랫포머. Phaser 3 + TypeScript + Vite, 가로 전용, Poki 출시 목표.

## 명령어
- `npm install`
- `npm run dev` – 개발 서버
- `npm run typecheck`
- `npm run solve` – 오프라인 A* 솔버로 모든 레벨이 클리어 가능한지 검증
- `npm run build` – 프로덕션 빌드(`dist/`, Poki 업로드 시 zip으로 압축)

## 구조
- `src/sim.ts` – Phaser 비의존 결정적 시뮬레이션(60Hz 고정 스텝, 40px 타일 32x18)
- `src/levels/levelNN.json` – 레벨 데이터(ASCII 그리드 + 구역 + 솔버용 경로 + 11개 언어 이름/힌트). 새 레벨 추가: JSON 작성 → `src/levels.ts`에 import/등록 → `npm run solve`
- `src/levels.ts` – 레벨 JSON 로더(범례 주석 포함)
- `src/langs.ts`, `src/i18n.ts` – 11개 언어(en, fr, it, de, es, tr, pt-BR, ru, zh-CN, ja, ko)
- `src/clip.ts` – 시도 단위 클립 녹화/공유(숏폼)
- `src/scenes/` – Boot / Title(아트 타이틀·시작/계속) / Menu(레벨 선택) / Game
- `public/art/title-key-art.png` – 사용자가 제공한 타이틀 아트. 시작 화면에 국소 발광·입자·조작 UI를 합성한다.
- `src/art.ts`, `src/digitalArt.ts`, `src/cavernArt.ts` – 남청색 크리스털 동굴, 청록 금속 발판, 분홍 함정, 은색 로봇과 녹색 출구. 첨부 컨셉에서 추출한 소재는 `public/art/cavern/`, 시각 규칙은 `VISUAL_DESIGN.md`. `src/audio.ts` – WebAudio 합성 사운드
- `src/poki.ts` – Poki SDK 래퍼(광고 차단 시 안전하게 no-op)
- `tools/solve.ts` – 레벨 검증 솔버

## 광고 정책 (Poki)
- 전면 광고: 죽어서 재시작할 때마다, 다음 레벨로 갈 때, 일시정지 해제 때마다 `commercialBreak`를 요청(Poki 가이드: 자연스러운 정지 지점마다 가능한 한 많이 신호). 실제 노출 여부와 빈도는 Poki가 결정하므로 자체 타이머·횟수 제한은 두지 않는다
- 리워드 광고: 3번 죽으면 "레벨 건너뛰기" 버튼, 항상 "함정 미리보기" 버튼(대기 화면에서)
- R 키: 즉시 재시작(광고·사망 횟수 없음)

## 고유 메카닉: 묘비
- 가시·톱날·떨어지는 천장·가짜 문에 죽으면 그 자리에 묘비(단단한 블록)가 남아 다음 시도에서 발판이 된다. 낭떠러지/허공에서의 죽음은 남기지 않는다.
- 레벨당 보유 개수는 JSON의 `tombs`(기본 3, 가시가 많은 레벨 8·13·17·18·19·20은 2). 클리어 화면과 공유 문구에 묘비 수가 들어간다.

## 현재 상태
20레벨(4챕터×5, 챕터별 배경 팔레트), 11개 언어, 숏폼 클립. 이전 10레벨은 `src/levels/legacy/`에 보관(미사용). 다음: 모바일 실기기 테스트, 레벨 난이도 튜닝, Poki 업로드 점검.
