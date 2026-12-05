# 효과음 폴리싱 · 2026-12-05

기존 Web Audio 엔진을 유지하고, 네온 픽셀 캐릭터의 가벼운 도약과 전기·기계 함정에 맞는
이벤트 효과음 17종을 구성했다. ZzFX나 새 런타임 의존성·음원 파일은 추가하지 않았다.
사용자 제공 BGM 파일·셔플·크로스페이드·씬 간 재생 위치는 유지한다.

## 발견과 선택

`juice-scan --audio`의 런타임 50파일/52개 순간 후보와 실제 `AudioEngine.sfx`,
`GameScene.processEvents/syncWorld`, 음악 그래프와 복귀 처리를 읽었다.
음향 작업에는 `juice-apply`와 `designing-retro-arcade-sound-kits`의 이벤트 경계·길이·믹스 검증을 사용했다.
scan/apply 스킬의 갱신 예정일은 지났고 evergreen 플러그인은 없어 자동 갱신하지 못했다.
외부 예제를 그대로 옮기지 않고 사용한 Web Audio API를 타입 검사와 Chromium 실제 렌더로 검증했다.

| ID | 발견 | 대안 / 선택과 근거 |
|---|---|---|
| A-01 | 점프/착지가 고정된 단일 음색이고 착지 강도를 쓰지 않음 | 전체 음량 증폭보다 음색 층과 몸통·변주를 선택. P-09/P-11, impact 3 / effort 2 |
| A-02 | 붕괴 시작·완료가 같고 여러 타일에서 같은 틱에 중첩 | 예고와 파괴를 분리하고 오디오 시계로 동종 배치를 합침. P-10/P-15, impact 2 / effort 2 |
| A-03 | 레이저 경고/활성에 전용 소리가 없음 | 반복 경보 대신 실제 경계에 짧은 charge/discharge. 먼 장치는 생략. P-10/P-13, impact 3 / effort 1 |
| A-04 | 음악과 중요한 효과음이 같은 전경을 경쟁 | 전역 BGM 감량보다 짧고 복구되는 focus gain 선택. P-11/J9, impact 2 / effort 2 |
| A-05 | 광고/배경 전환에서 효과음이 정지된 채 남을 수 있음 | 음악 transport는 유지하고 SE만 취소. 복귀에 과거 소리를 몰아 재생하지 않음. impact 2 / effort 1 |

일괄 요청 범위 안에서 기본 키트 → 실제 믹스 → 음색 몸통 보완 → 점프의 고음 보강 순으로 확인했다.
첫 짧은 envelope는 기존 fallback 믹스 검사에서 점프 RMS가 음악의 1.1배에 미달했다.
크기를 무작정 키우지 않고 감쇠 중간 지점과 짧은 고음 층을 보완해 같은 검사를 통과했다.

## 소리의 역할

| 이벤트 | 표현 | 종류 |
|---|---|---|
| jump / land | 탄력 있는 상승음+고음 윤곽 / 충격에 비례하는 발소리+먼지 | SE |
| spring | 낮은 코일→밝은 상승 배음+짧은 스냅 | SE |
| crumble / crumbleBreak | 작은 균열 두 번 / 낮은 충돌+파편 | SE |
| laserWarn / laserFire | 두 단계 충전 / 짧은 전기 방출 | SE |
| die / thud | 전기 파열+추락하는 몸통 / 낮은 충돌+잔해 | SE |
| key / reveal | C/E/G 보상음 / 더 작은 C/G 회로음 | SE |
| teleport / flip | 교차하는 스윕 / 속이 빈 짧은 스캔 | SE |
| pop / fall / click | 핀 해제 / 낙하 모터 / 작은 UI 확인음 | SE |
| win | 기존 C장조 상승 모티프를 유지한 짧은 종결음 | jingle |

톤은 기존 oscillator, 잡음은 기존 1초 noise buffer를 재사용한다.
보상/UI의 고정 음높이는 C장조를 기준으로 하며 detune하지 않는다.
행동·기계·위험 스윕은 의도적인 비선율적 예외다.
제공된 네 MP3의 조성을 확인했다고 주장하지 않는다. 음계 검사는 키트 내부의 기준만 검증한다.
attract/demo 중 자동으로 SE를 재생하는 경로는 없다. UI 클릭은 실제 입력에서만 난다.

## 설정·수명·예산

`src/sfx-kit.ts`의 `SFX_TUNING`:

- `enabled`: false면 이전 14종 recipe로 돌아간다. 추가 이벤트는 기존 유사 소리로 처리한다.
- `variation`: 행동음 4종 pitch 배율 0.975/1.015/0.99/1.03과 ±4% gain 변주.
  같은 pitch variant를 연속 선택하지 않는다. 보상/UI는 gain만 변주한다.
- `musicDucking`: 중요 SE에서 음악만 14~28% 낮춘다. 공격 12ms, 유지 100ms, 복구 220ms.
  겹치면 더 깊은 값을 유지하고 `cancelAndHoldAtTime`으로 진행 중인 gain을 연결한다.
  reset·음소거·광고·background 진입은 자동화를 취소하고 focus gain을 1로 복원한다.
- 논리적인 동시 이벤트 8개/voice 24개. 낮은 우선순위 그룹을 교체할 때만 6ms fade tail이 잠깐 겹칠 수 있다.
  이 tail도 reset에서 취소한다. 잡음 batch 65~100ms, 레이저 경고 240ms 등 이벤트별 중복 제한이 있다.
- 레이저 음향은 캐릭터에서 가로 420px/세로 240px 안에서만 경계 진입 시 난다.
  READY·일시정지·같은 상태 재렌더는 소리를 반복하지 않는다. 판정·경고 틱은 유지한다.
- SE 최대 0.6초 / jingle 최대 1.6초 / 프로그램 최대 24단계 제한을 테스트로 강제한다.

생성/재생은 `SfxPlayer`가 맡고 씬에서는 추상 이벤트만 요청한다.
타이밍은 AudioContext 시계에만 의존하며 Phaser 배속과 별개다. JS 타이머·새 listener는 없다.
종료된 source·envelope·filter·group gain은 연결을 해제한다. 재시도는 cooldown도 비워 첫 소리가 누락되지 않는다.

## 검증

- `npm run check:release`: 전체 릴리스 검사와 빌드 통과. 새 `test:sfx`도 포함한다.
  후속 음색/음악 gain 보완에는 타입·키트 검사·출력 렌더·최종 빌드를 다시 실행했다.
- `npm run test:sfx`: 17종의 SE/jingle 길이·단계·수치·음계 계약 통과.
- `npm run review:sfx`: 브라우저의 실제 출력 그래프로 17종/서로 다른 변주를 렌더하고,
  네 BGM의 큰 음량 구간×jump/spring/laserWarn/die의 16개 믹스를 측정했다.
  각 단독 소리 peak는 약 0.056~0.294, 음악 믹스 최대 약 0.337,
  480개 요청을 보낸 1초 스트레스는 약 0.580으로 샘플 클리핑이 없었다.
- 최종 점프의 1~4kHz 대역 RMS는 고음 층 추가 전 0.0073에서 0.0158로 증가했다.
  선택한 BGM 구간의 같은 대역은 0.0070~0.0205였다. 모든 음악보다 크다고 주장하지 않는다.
- `tools/review-audio.mjs`: fallback BGM/SE 대표 중첩의 peak·점프 전경·효과 정리 통과.
  최종 측정에서 jump window RMS는 SE 0.0348 / fallback 음악 0.0202였다.
- 실제 씬 이벤트 이름/착지 강도/레이저 경계·동일 상태 중복·READY 무음,
  실제 gesture 뒤 AudioContext running, 음소거·광고·배경 복귀와 cooldown 초기화를 검증했다.
- `review:stage-music`: 실제 4곡 디코드·셔플·씬/재시도 연속 재생·광고/배경 복귀·2곡 캐시 상한 통과.
  HMR query가 붙은 실제 씬의 audio 모듈을 읽도록 검사 도구를 보정했다.
  초기 timeout은 다른 singleton을 검사하던 harness 원인이었으며 엔진 수정으로 숨기지 않았다.
- 150개 실제 씬의 모든 고정 틱이 기존 Node trace와 일치했다. 기존 181개 효과 검사와
  네온 표현의 1,803개 확인도 통과했다. 물리·맵·진행 규칙은 바꾸지 않았다.

스캐너의 `no_pitch_variation`은 사후에도 남았다. 테이블의 pitch 배율과 위임된 synth를 인식하지 못하는 오탐이다.
대신 실제 렌더한 파형 hash의 차이와 음계/변주 정책을 확인했다. scanner 점수가 개선됐다고 주장하지 않는다.

재현: 개발 서버 5174 실행 후 `npm run review:sfx` (Playwright/Chromium 필요).
원본 사본이 있으면 전후 비교도 수행하고, 새 checkout에서는 원본 없이 현재 소리의 계약 검사를 실행한다.
로컬 `artifacts/audio-polish/`에 JSON, baseline 사본, `effects-preview.wav`, `effects-with-music.wav`를 저장한다.
미리듣기 순서는 jump→land→spring→crumble→crumbleBreak→laserWarn→laserFire→key→teleport→die다.

실제 사람의 청취와 iPhone 스피커/이어폰에서의 최종 믹스 평가는 남아 있다.
특히 반복 점프의 피로감, 46번 레이저의 경고 구별, 68번 스프링·착지의 강약,
음악 4곡과 보상음의 조성 관계를 확인한다. 음악 파일·네이티브 리소스 복사·서명·TestFlight 배포는 이번 범위에 없다.
