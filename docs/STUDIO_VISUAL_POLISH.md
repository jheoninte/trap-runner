# HUD·VFX 추가 폴리싱 · 2026-12-05

기존 네온 동굴·픽셀 로봇·단일 캔버스 방향을 유지하면서 HUD, 조작 데크, 버튼/일시정지/재시도 패널,
포탈·스프링·출구 해금의 표현을 다듬었다. 물리·맵·진행·저장·오디오는 이번 작업에서 바꾸지 않았다.

## 사용한 스킬과 버전 경계

- `D1124423017/game-dev-studio@3530551ffc38836fe29b9e9056a63d82d73f214d` (MIT)를 사용자 스킬로 설치했다.
  Focused Review의 UI visual / motion / VFX와 runtime visual QA 절차를 적용했다. 다음 턴부터 자동 발견 가능하다.
- Phaser 공식 저장소 `b7a2fd61891e8ee284ef0dea3692a18b68ebe7e7`의 `skills/animations`,
  `skills/filters-and-postfx`를 읽었다. 두 스킬의 대상 버전은 **4.3.0**, 이 게임은 **3.90.0**이다.
  오작동하는 API가 다음 작업에 자동 적용되지 않도록 공식 4.x 스킬은 전역 설치하지 않았다.
- 공식 가이드의 전역 animation key 재사용, Sprite 수명, 내부/외부 filter 구분과 padding 주의를 참고했다.
  실제 코드는 설치된 Phaser 3.90의 `AnimationManager`, `AnimationState`, `Components.FX`와 타입에 대조했다.
  `filters.internal` 대신 **3.x `Image.preFX.addGlow/enable/disable`**만 사용한다. Phaser 버전 변경은 없다.

## 선택한 시각 목표와 범위

시각 목표는 기존 `VISUAL_DESIGN.md`와 작업 전 같은 seed의 실제 화면이다.
캐릭터/발판/위험/목표 자산은 보존하고 기존 발판의 절삭 모서리·금속 홈·청록 접점을 UI로 확장한다.
새 문구, 폰트, 레이아웃 동선, DOM/React 레이어, 외부 이미지 패키지는 없다.
이미 있는 코드/픽셀 자산의 스타일을 잇는 패널·회로 선이므로 native Graphics/CanvasTexture로 제작했다.

| 표면 | 목적 / 최종 표현 | 상태와 수명 |
|---|---|---|
| HUD/아이콘 | 어두운 불투명 받침, 절삭 모서리, 이중 베벨과 열린 청록 접점 | 위치·문구·48 CSS px 이상 hit area 유지 |
| 공용 버튼 | 차가운 금속 면과 눌림 음영, 동일한 모서리/간격 | rest / hover / pressed, 입력 지연 없음 |
| 일시정지/재시도 | 같은 프레임을 사용하고 계속하기/재시도를 민트 primary로 구분 | 광고·메뉴 등 보조 동작은 어두운 면 |
| 조작 데크 | 오목한 금속 패드와 명확한 눌림 테두리 | 기존 132px 데크와 멀티터치 영역 유지 |
| 포탈 | 기존 색상/내부 형상 바깥에 끊어진 순환 회로 | 64×64 8프레임, 12fps, atlas 512×64 하나, 장식 최대 8개 |
| 스프링 | 발동 직후 glyph만 안쪽으로 압축 후 복원 | 28%, 160ms, 4개 슬롯, 바닥/천장/양면 방향별 고정점 |
| 출구 해금 | 원래 문 뒤의 작은 native Glow underlay | 260ms, strength .65, padding 8; 카메라 shader 없음 |

화면 중앙은 플레이어와 함정을 위한 여백으로 유지한다. 새 파티클이나 전체 화면 bloom/왜곡은 없다.
고정 표시 객체 증가는 WebGL에서 출구 underlay 1개 + 포탈 수(최대 8)다.
스프링 슬롯은 기존 Graphics의 포즈만 읽고 복원하며 새 표시 객체를 생성하지 않는다.
FX의 실제 render-target 메모리나 GPU 프레임 비용을 이 객체 수로 대신 추정하지 않는다.

## 검토 중 바꾼 판단

처음 문 자체에 native Glow를 적용하자 기존 조명과 겹쳐 문 윤곽이 사라졌다.
강도 축소만으로 해결되지 않아 문은 원래 pipeline에 두고, shader를 뒤의 별도 underlay에 적용했다.
같은 해금 프레임에서 문·화살표·키 수치가 다시 분리되어 보이는 것을 확인하고 이 구성을 유지했다.

고정 UI를 shader로 꾸미는 방법은 타깃과 pass를 늘리므로 채택하지 않았다.
기존 단일 캔버스/폰트/아이콘을 유지하고, 상태별 재그리기와 작은 텍스처를 재사용한다.
스프링은 타일/collider를 압축하지 않고 별도 glyph만 변형한다.

## 수명·모션 감소

- `StudioEffects`는 씬 소유다. 기존 `resetRunEffects`/epoch 경계에서 spring pose, glow, animation을 초기화한다.
- 효과 시계는 delta×scene clock timeScale이다. Clock pause 중에는 누적하지 않는다.
  Sprite animation timeScale도 맞춰 사망 배속과 정지에 반응하게 했다.
- 전역 animation은 `anims.exists`로 한 번만 만든다. 씬 종료 시 Sprite와 underlay는 씬이 정리한다.
  global animation listener, delayed callback, 새 JS timer는 없다.
- OS 모션 감소에서는 새 포탈 회로를 정지 프레임으로 표시하고 기존 내부 포탈 회전도 생략한다.
  새 spring recoil과 native glow는 생략한다. 포탈/출구 원래 형상은 유지한다.
- Canvas에서는 native preFX를 생성하지 않으며 기존 국소 조명이 해금 확인을 유지한다.

`src/studio-effects.ts`의 `STUDIO_VISUAL.portalAnimation/springRecoil/localGoalGlow`로 새 VFX를 끌 수 있다.
UI 프레임은 `src/ui-skin.ts`의 `drawTechPanel`, 아이콘 면은 `src/digitalArt.ts`에 있다.
원복할 때 HEAD 전체를 복원하면 앞선 작업도 잃는다. 이번 작업 직전 사본과 전후 캡처는 로컬
`artifacts/studio-polish/baseline`, `before`, `after`에 보관한다.

## 검증 결과

| 검사 | 결과 / 범위 |
|---|---|
| 전체 릴리스 검사 | Passed — `npm run check:release`, 후속 표시 보완 뒤 최종 타입/빌드도 재실행 |
| 실제 씬 재생 | Passed — 150개 전체 고정 틱이 기존 Node trace와 일치 |
| Studio runtime | Passed — 전후 동일 seed/상태, 전 10장·후 12장 캡처, 64개 확인. 실제 클리어 결과창 포함 |
| Shader/animation | Passed — 실제 WebGL preFX 켜짐/꺼짐, 원래 문 pipeline 보존, Sprite frame 진행/정지/배속 |
| 수명 | Passed — 100회 pulse/reset에서 객체·animation key·timer 증가 없음, spring 양방향/양면 복원 |
| 모바일 입력/복귀 | Passed — paging/swipe, 잠긴 레벨, 키보드 alias, 실제 터치, 재시도/언어 변경/미리보기 격리 |
| 텍스트/폰트 | Passed — 19개 언어 실제 캡처, 폰트 로드, 스테이지명/기록, 설정/구매창 경계와 언어 적용·취소 |
| 기존 표현 | Passed — 기존 181개 효과/시간/접지 검사와 네온 1,803개 확인 |
| CPU 비교 | Passed (제한된 proxy) — 동일 4맵×각 9,000 syncWorld 호출. 전 중앙값 0.0021~0.0063ms, 후 0.0023~0.0054ms |
| iPhone GPU/60fps | Not run — Windows 브라우저 결과로 실기기 성능·발열을 확정하지 않음 |
| 독립 블라인드/사람의 손맛 | Not run — 캡처를 작업자가 비교했고 실제 사용자의 최종 평가는 남음 |

CPU 비교는 정지 씬의 표시 동기화만 측정한다. shader가 켜진 프레임의 GPU 비용·녹화·디스플레이 cadence를 포함하지 않는다.
19언어 검사는 첫 실행 중 소스 편집으로 개발 서버가 reload되어 중단됐고, 편집을 멈춘 뒤 전체를 다시 통과했다.
콘솔 오류·예외·크래시는 최종 검사에서 없었다. runtime visual QA는 위 캡처 범위에 한해 Passed다.

재현: 개발 서버 5174 실행 뒤 `npm run review:studio` (Playwright/Chromium 필요).
대표 장면은 38번 포탈, 43번 출구 해금, 68번 HUD/스프링/일시정지다.
실기기에서는 작은 화면의 CTA 구별, 연속 재시도, 모션 감소, 해금 순간의 프레임 시간·발열을 확인한다.
커밋·푸시·네이티브 리소스 복사·TestFlight 업로드는 하지 않았다.
