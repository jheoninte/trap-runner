# Trap Runner (Neon Trickster)

Level Devil 스타일 트릭 플랫포머. Phaser 3 + TypeScript + Vite, 가로 전용, Poki 출시 목표.

## 명령어
- `npm install`
- `npm run dev` – 개발 서버
- `npm run typecheck`
- `npm run solve` – 오프라인 A* 솔버로 모든 레벨이 클리어 가능한지 검증
- `npm run build` – 프로덕션 빌드(`dist/`, Poki 업로드 시 zip으로 압축)

## 구조
- `src/sim.ts` – Phaser 비의존 결정적 시뮬레이션(60Hz 고정 스텝, 40px 타일 32x18)
- `src/levels.ts` – 레벨 정의(ASCII 그리드 빌더)와 솔버용 경로
- `src/scenes/` – Boot / Menu / Game
- `src/art.ts` – 런타임 생성 벡터 네온 텍스처, `src/audio.ts` – WebAudio 합성 사운드
- `src/poki.ts` – Poki SDK 래퍼(광고 차단 시 안전하게 no-op)
- `tools/solve.ts` – 레벨 검증 솔버

## 현재 상태
버티컬 슬라이스(3레벨). 다음: 4~10레벨 확장, 실기기 터치 테스트, Poki 업로드.
