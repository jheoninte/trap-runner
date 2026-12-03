# Feel tuning

## Clear / failure ceremony pass · 2026-12-03

This supersedes the older death/clear presentation descriptions below. Clear gets
an emerald screen frame, confirmation title, 24 radial ribbons and the existing
bounded light/burst effects, followed by the result after 950ms. Failure gets a
short frame/title plus 12 breaking fragments; collision is pink and falling is
violet. Cause-specific taunts and the existing ~0.55s automatic retry remain.
The failure shake is capped at 180ms / 0.006. No gameplay camera zoom or new physics
is introduced. Reduced motion skips the added fragments, shake and camera flash.
Only one disposable ceremony container exists; it is destroyed before retry or
result, and Phaser destroys it on scene shutdown. Existing particle budgets hold.

Validation: `tools/review-polish.mjs` captures title/home, IAP, map variants, death,
clear and result at 1882×870, 844×390 and 667×375. Safe-inset tokens simulate notch
geometry in desktop Chromium; this is not an iPhone hardware test. Store calls use
browser-only test doubles for availability, price and transaction status paths.
Actual StoreKit sheet, entitlement persistence and device frame time require iOS.

Result: production build/typecheck, 6 mobile policy tests, the 20-level solver,
existing title/language/settings integration and the new polish browser gate pass.
Captured home, product, clear/failure and result frames were inspected at the above
sizes (self-audit); no browser errors were reported. The new gate additionally
checks scene sizing restoration, effect disposal and reduced-motion behavior.

## Haptic vocabulary · 2026-12-03

- Jump: accepted simulation event only, light 10ms web cue; no extra touch-down pulse.
- Landing: only impact strength >0.3, light; >0.7 medium. Ordinary floor contact stays quiet.
- Trap reveal/fire: short light warning; moving door/trip/tomb impact: medium.
- Death: heavy impact. Real level clear: native success notification / short web double pulse.
- Fake finish retains its trap bump and no longer plays the real-clear haptic.
- Events within 90ms merge by priority; death/clear may override small cues.
- Settings in home/pause use an icon-only persistent toggle. Off suppresses all cues,
  and hidden documents stay quiet. Unsupported web devices silently keep gameplay usable.
- Physics, levels, collision and buffered input are unchanged. Browser motor-call checks
  verify disable/persistence; actual iPhone intensity and comfort need device verification.

## Baseline and register

표현은 playful/기계식. 기존 점프 버퍼, 코요테 타임, 60Hz 시뮬레이션은 유지한다.
약점: 배경 장식과 출구/위험물의 색이 겹침, 밝은 발판이 캐릭터와 경쟁,
착지 위치 피드백 약함, 모든 사망이 붉은 충돌처럼 보임, 힌트가 발판 위에서 흐려짐.

## Implementation and budgets

`src/visuals.ts`에 팔레트 역할, HUD 앵커, 효과 예산을 둔다.
동시 폭발 emitter 4 × 24개, 먼지 emitter 3 × 10개, 이동 입자 24개, 파동 6개,
배경 점 16개. 효과는 종료 시 파괴하고 Scene 종료 시 Phaser가 정리한다.
파동 최대 수는 프레임 누적이 아니라 살아 있는 개수로 센다.
로봇 기울기 ±5도, 가로 변형 0.65–1.5, 세로 변형 0.6–1.6.
흔들림은 사망 시 160ms/0.005. 후처리 블룸, 새 hit stop, 카메라 줌 없음.
`Radiance`는 최대 32개 광원, 6개 사전 할당된 광폭발 묶음, 별 입자 72개를 재사용한다.
이동 빛 입자는 별도 18개 상한, 42ms 최소 간격. 광폭발은 270ms, 클리어 방사광은 620ms.
고정 광원 한 개는 광륜·플레어 2장, 출구는 추가 광주 1장이다. 출구용 슬롯 8개를 예약한다.
활성 중인 기존 위험물의 형상은 줄이지 않는다. 수납 중인 숨은 가시에 광원을 켜지 않는다.
고정 벽·가시는 변형하지 않는다. 함정 경고 시간과 활성 판정은 그대로다.

| Object / event | Feedback |
| :--- | :--- |
| Player jump / land | 민트 납작한 파동, 플레어·별 입자, 먼지, 스쿼시, 접촉 그림자 |
| Moving player | 속도에 따른 기울기; 기존 바닥 이동 입자 + 빛 입자 궤적 |
| Crumble / trapdoor | 원래 발동 순간에 작은 주황 파동 |
| Saw / spike | 단단한 금속 면과 선명한 코랄 실루엣; 크기 유지 |
| Falling block | 기존 떨림·착지 폭발 유지 |
| Flying spike | 발사 전 경로만 표시; 경고 종료 시 제거 |
| Exit | 금색 해치와 기존 맥동; 가짜 문은 작은 기존 단서 유지 |
| Portal / zone | 기존 회전·이동 표시; 포탈 통과 때 국소 파동 |
| Death | 충돌은 붉은 파동, 추락은 보라; 새 UI 알림 없음 |
| Clear | 금색 파동, 수평 플레어·방사광 2회와 제한된 축하 입자 |
| Tomb / fixed wall | 기존 표시 유지; 상시 애니메이션 추가 없음 |
| Near miss | 실제 회피 이벤트가 없어 없음 |

## Validation thresholds

- 빌드 및 타입 검사 통과, 전체 20레벨 솔버 통과.
- sim.ts / 레벨 JSON / 솔버 수정 없음. 렌더러가 World에 쓰는 값 추가 없음.
- idle, 이동·점프, 사망·재시작, 다른 챕터, 복합 함정 화면을 브라우저로 확인.
- 효과 후 잔상과 경고 경로가 남지 않는지 확인.
- 목표 60fps, 실기기 최저 허용 기준은 대표 iPhone에서 지속 55fps 이상.
  이 기준은 목표이며 데스크톱 캡처를 iPhone 성능 검증으로 간주하지 않는다.
- 검수는 변경된 연출 중심. 모든 기존 다국어 알림과 모든 종료 패널의 전수 검수는 아님.

## Readability audit

실제 프레임 검수 결과를 아래에 추가한다. 자동 경계 manifest는 아직 제공하지 않으므로
가독성 결과는 `inspected / self-audit`로 표기하고 자동 검사 통과로 표현하지 않는다.

### Results — 2026-12-03

도구의 self-test는 6종 결함을 검출하며 통과했다. 게임의 실제 사각형 manifest 검사는
실행하지 않았다. 아래는 1280×720 및 844×390 브라우저 프레임의 직접 검수다.

| Element | Moment / reproduction | Finding and repair | Status |
| :--- | :--- | :--- | :--- |
| Death counter | `?reviewLevel=8`, 844×390 | 20px 원본은 축소 시 작음 → 24px | inspected, 재검수 |
| Start hint | 레벨 8·19, ready | 발판에 묻힘 → 어두운 패딩 배경, 최소 alpha 0.75 | inspected |
| Goal / spike / robot | 레벨 8, ready 및 이동 | 금색 해치·코랄 가시·민트 로봇의 색과 실루엣 분리 | inspected / self-audit |
| Flying-spike lane | 레벨 8, 오른쪽 이동 1초 뒤 오른쪽+점프 440ms | 경고 중 붉은 경로·점선·느낌표가 함께 보임 | inspected |
| Collision / counter | 레벨 8, 가시까지 이동 | 사망 횟수 1, 붉은 파동, 가시 실루엣 유지 | inspected |
| Jump / land | 레벨 1, 오른쪽 1380ms → 오른쪽+점프 440ms | 틈 통과, 착지 파동, 입력 반응 유지 | inspected |
| Clear / panel | 위 동작 후 오른쪽 1630ms | 금색·민트 입자 후 읽을 수 있는 결과 패널, 폭발 잔상 제거 | inspected |
| State zone / doors | `?reviewLevel=19` | 구역과 가짜 문/진짜 문의 기존 문법 유지 | inspected |
| HUD plate | `?reviewLevel=19&thumb=1` | HUD 없는 모드에서 빈 판 발견 → 판도 숨김 | inspected, 재검수 |

확인한 입력·클리어 시점의 브라우저 error 로그는 비어 있었다.
사망 후 기존 Poki 광고가 한 번 표시되어 해당 재시작 프레임은 광고에 가렸다.
광고 완료 후의 경고 경로 잔상 여부, 모든 다국어·모든 알림 동시 발생, 모바일 터치 입력,
정확한 경고 첫/중간/끝 프레임과 iPhone 성능은 이번에 확인하지 않았다.
원본과 변경본의 시뮬레이션·레벨·솔버 차이는 없고 20레벨 모두 SOLVED.

## Skill provenance

`abagames/agentic-gamedev-skills`의 `directing-game-visuals`, `maximizing-game-feel`,
`auditing-game-screen-readability`를 사용자 Codex 스킬 폴더에 설치해 사용했다.
확인한 저장소 revision: `212c453`. 게임 저장소에는 외부 스킬 전체를 복사하지 않는다.

## Radiance pass — 2026-12-03

광원 강화 후 레벨 1의 틈 넘기·착지·클리어를 1280×720에서 다시 플레이했다.
민트 착지 플레어와 클리어의 금색 방사광·별 입자를 실제 프레임에서 확인했다.
레벨 8의 가시 실루엣과 발판 립, 레벨 19의 구역·출구·복합 발판은 기본 해상도와
844×390 가로 화면에서 inspected / self-audit. 렌더링 error 로그 없음.
색상 역할과 충돌 크기는 그대로이며 시뮬레이션·레벨 데이터 변경 없음.
20레벨 솔버 통과. GPU 프레임 시간·iPhone 실기기·전체 경고 동시 발생은 미측정.
타일 발광은 8px 투명 여백에만 추가했고 금속 면의 중심과 40px 크기는 유지했다.
