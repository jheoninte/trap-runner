# 맵·기믹·난이도 다양화 · 2026-12-06

출시 100개 중 14개를 수정했다. 1~20 튜토리얼, 출시 100+미리보기 50, 기존 물리와 BGM을 유지한다. 콘텐츠는 `launch-100.14-encore.3`이다. 현재 로컬 변경이며 커밋·푸시·TestFlight 업로드는 하지 않았다.

## 달라진 플레이

23·25·27·29는 발사 상승→낮은 출구, 상·하층 분리, 역류 출발, 발사대를 피해 돌아오는 구조로 구분했다. 36·39·64·67·87·90·94·95·99·100은 관성 제동, 열쇠 뒤 균열·위험 높이 교체, 낮은 포탈 귀환, 정상 왕복을 보강했다. 가시 수나 이동 거리만으로 난도를 올리지 않았다.

## 검증과 해석

- 전체 release 검사 및 150개 실제 Phaser 씬의 모든 고정 틱 비교를 통과했다. 제작 원본과 저장 JSON 130개가 일치한다.
- 변경 14개 모두 완주한다. 동일한 단순 입력 9종×1800틱에서 우회 완주 0개. 중복 서명/동일 그리드 후보 0개(휴리스틱이며 행동 중복 전체 증명은 아님).
- 일반 오르막 87개: 보호 출발·착지 침범 0, 공간 창 30px 미만 0. 64번 새 빔을 출발 보호 칸 밖으로 이동했고, 29번의 새 일반 점프 1개를 재고에 반영했다.
- 국소 착지 28개 측정, 성공 시작 창 4~33틱; 4틱 미만 0, needsReview 0. 포탈·스프링 등의 복합 비행 16개는 이 방법으로 측정하지 않았다. 수치는 알려진 착지 목표와 제한된 조향/누름 길이의 결과이며 전체 클리어 창·사람 승률이 아니다.
- 39·64·94·95·100의 늦은 도착 입력은 특정 빔을 끌 때만 완주로 바뀐다. 87은 이전 입력의 실패가 빔 제거로 사라지고 새 높은 출발 입력은 성공한다. 단순 장식 위험이 아님을 회귀 검사한다.
- 합법 사망 분기 표본: 변경 맵에서는 36번 3개 셀(542·537·541) 모두 재도전 완주. 나머지 13맵은 정해진 분기 표본에서 합법 묘비가 나오지 않았다. 전체 별도 재도전 검사 55개 표본 미해결 0. 모든 누적 묘비/FIFO 조합을 증명한 것은 아니다.
- 667×375 화면 14장과 27번 도달 가능 접두 상태에서 실제 키보드/멀티터치 12·14틱 누름→해제→역류 벨트 착지를 확인했다. 로드→3초 대기→6초 입력에서 브라우저 오류 0. 실물 iPhone 및 사람의 2~3회 학습·재미는 미검증이다.

솔버 시간은 정밀 입력 해법의 길이다. 6~22초 목표보다 짧은 맵도 있으며 불필요한 대기로 늘리지 않았다. 일반 8~16/후반 5~9틱은 사람에게 보정되지 않은 가설이다. 67번의 4틱 국소 창과 29번의 5틱 귀환은 실기기에서 우선 관찰한다.

| 맵 | 틱 전→후 | 점프 전→후 | 방향 전환 전→후 | 측정한 국소 창 최솟값 |
|---|---:|---:|---:|---:|
| 23 | 206→285 | 5→1 | 0→1 | 복합 비행/미측정 |
| 25 | 247→463 | 4→2 | 1→7 | 7틱 |
| 27 | 202→305 | 7→3 | 0→2 | 28틱 |
| 29 | 212→353 | 4→2 | 2→5 | 5틱 |
| 36 | 129→129 | 1→1 | 1→1 | 복합 비행/미측정 |
| 39 | 200→200 | 1→1 | 1→1 | 7틱 |
| 64 | 227→303 | 6→10 | 1→1 | 8틱 |
| 67 | 266→287 | 0→1 | 0→5 | 4틱 |
| 87 | 220→212 | 4→4 | 2→0 | 14틱 |
| 90 | 233→227 | 1→1 | 1→1 | 복합 비행/미측정 |
| 94 | 203→203 | 5→5 | 1→1 | 10틱 |
| 95 | 222→222 | 5→5 | 1→1 | 6틱 |
| 99 | 329→246 | 5→3 | 1→1 | 17틱 |
| 100 | 282→282 | 5→5 | 5→5 | 19틱 |

## 재검증

`npm run check:release`, `npx tsx tools/verify-generated-campaign.ts`, `npm run content:replays` 후 개발 서버를 5174에서 실행하고 `node tools/review-release.mjs`, `node tools/review-map-diversity.mjs`를 실행한다. Playwright 모듈 위치가 필요하면 `PLAYWRIGHT_MODULE`을 지정한다. 상세 수치/소스·입력 해시는 [MAP_DIVERSITY_POLISH.json](MAP_DIVERSITY_POLISH.json)에 있다. 원시 전후 감사·틱 비교·화면은 로컬 `artifacts/diversity-pass`, `artifacts/local-margins/diversity-20261206-final`에 있다.

## 23 · 높이 날아 낮게 / Dive After Flight / ばねの洞窟 3

- 시그니처: two-launch-high-key-low-catch / spring+keys+triggered-crumble / The high pickup marks the end of climbing; the exit is on the low catch balcony / Brake after the summit pickup and steer the descent inward rather than chase the upper rim
- 1트 가설: 정상까지 올라간 뒤에도 계속 오른쪽으로 진행하면 낮은 출구를 지나친다.
- 2트 파훼: 정상의 열쇠를 얻으면 상승을 끝내고 안쪽 아래 발판으로 내려온다.
- 기승전결: 기: 첫 발사 / 승: 두 번째 발사 / 전: 높은 열쇠와 낮은 출구 / 결: 안쪽 하강 착지
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#..............................#
#.........................K....#
#....................######FF###
#..............................#
#..............................#
#..............................#
#..............................#
#........#####BB#..............#
#..............................#
#......................E.......#
#..................#############
#..P...........................#
######BB#......................#
#..............................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "summit",
      "type": "key",
      "cell": [
        26,
        5
      ]
    },
    {
      "id": "summit-edge",
      "type": "crumble",
      "cells": [
        [
          27,
          6
        ],
        [
          28,
          6
        ]
      ],
      "activation": "trigger"
    }
  ],
  "triggers": [
    {
      "id": "choose-the-low-finish",
      "condition": {
        "event": "collectKey",
        "key": "summit"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "summit-edge",
          "delayTicks": 18
        }
      ]
    }
  ],
  "noTombCells": []
}
```

## 25 · 다시 아래로 / Full Circle / ばねの洞窟 5

- 시그니처: upper-launch-outward-lower-walking-return / spring+crumble+keys / The upper key is only half the task; the second pickup sits below the outward launches / Finish the two launches, descend to the separate lower lane and return over the cracked crossing
- 1트 가설: 위쪽 열쇠만 보고 출구로 서두르면 하층의 두 번째 열쇠가 남는다.
- 2트 파훼: 상층 발사를 끝내고 별도 하층 통로로 내려와 균열 다리를 건넌다.
- 기승전결: 기: 첫 발사 / 승: 상층 접근 / 전: 아래에 남은 열쇠 / 결: 무너지는 하층 귀환
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..........................K...#
#.....................##########
#..............................#
#..............................#
#..............................#
#..............................#
#.........#####BB#.............#
#..............................#
#..............................#
#............K.................#
#.E.P....#######FF##############
######BB#......................#
#........##########............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [],
  "triggers": [],
  "noTombCells": [
    [
      13,
      13
    ],
    [
      13,
      16
    ]
  ]
}
```

## 27 · 역류를 거슬러 / Against the Belt / 逆流 2

- 시그니처: counterflow-start-backtrack-then-ascent / belt+keys+vertical-route / The first objective is down and behind the conveyor spawn rather than toward the visible high exit / Take the low west branch first, run against the current, then launch from the permanent eastern corner
- 1트 가설: 눈앞 높은 출구를 향하면 뒤쪽 아래 열쇠를 놓친다.
- 2트 파훼: 먼저 왼쪽 아래 열쇠를 얻고 역류 벨트를 거슬러 올라 돌 모서리에서 도약한다.
- 기승전결: 기: 역류 시작 / 승: 낮은 목표 회수 / 전: 진행 방향 재판단 / 결: 돌 모서리 도약
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#.......................E...K..#
#.....................##########
#.............P................#
#.........<<<<<<<<<##..........#
#...K..........................#
#########......................#
#..............................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [],
  "triggers": [],
  "noTombCells": [
    [
      8,
      15
    ],
    [
      10,
      13
    ],
    [
      7,
      15
    ],
    [
      11,
      13
    ],
    [
      20,
      13
    ],
    [
      22,
      11
    ],
    [
      19,
      13
    ],
    [
      23,
      11
    ]
  ]
}
```

## 29 · 움직이는 능선 / Moving Ridge / 逆流 4

- 시그니처: moving-ridge-return-via-lower-catch / belt+spring+keys / The second launch is helpful outward but is the wrong landing on the return / Drop onto the lower far catch and jump left of the automatic launcher onto the moving ridge
- 1트 가설: 되돌아올 때 발사대에 그대로 착지하면 정상으로 다시 튀어 오른다.
- 2트 파훼: 낮은 받침에 내려와 발사대 왼쪽으로 점프하여 중간 능선으로 복귀한다.
- 기승전결: 기: 능선 발사 / 승: 높은 열쇠 / 전: 귀환 때는 방해되는 발사대 / 결: 하층 받침에서 복귀
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..........................K...#
#......................#########
#..............................#
#..............................#
#..........EK..................#
#........##>>>>>BB.............#
#.................#####........#
#..............................#
#..............................#
#..P...........................#
#####BB#.......................#
#..............................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [],
  "triggers": [],
  "noTombCells": [
    [
      18,
      11
    ],
    [
      17,
      10
    ],
    [
      19,
      11
    ],
    [
      16,
      10
    ]
  ]
}
```

## 36 · 벽 너머의 약속 / Beyond the Wall / ポータル交差点 1

- 시그니처: portal-brake-and-drop / portal+spikes+keys+triggered-crumble / The high arrival keeps momentum and its marked outer rim starts cracking after arrival / Brake on the permanent inner corner and commit to the inward drop before the outer rim disappears
- 1트 가설: 포탈의 수평 관성을 그대로 유지하면 바깥쪽 가시 또는 갈라지는 가장자리로 향한다.
- 2트 파훼: 안쪽 돌 모서리에서 제동하고 출구 쪽으로 떨어진다.
- 기승전결: 기·승: 기존 열쇠와 포탈 / 전: 관성 및 외곽 균열 / 결: 안쪽 낙하
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: (30,16) solved, (25,16) solved, (29,16) solved. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#........b.....#
#...............#.......##FF#..#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#..P....K....a..#...E..........#
###############.#.######.......#
#...............#.......^^^^^^^#
#...............#.......########
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "arrival-rim",
      "type": "crumble",
      "cells": [
        [
          26,
          8
        ],
        [
          27,
          8
        ]
      ],
      "activation": "trigger"
    }
  ],
  "triggers": [
    {
      "id": "arrival-commitment",
      "condition": {
        "event": "enterZone",
        "region": {
          "c0": 24,
          "c1": 28,
          "r0": 6,
          "r1": 7
        }
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "arrival-rim",
          "delayTicks": 24
        }
      ]
    }
  ],
  "noTombCells": []
}
```

## 39 · 두 방의 비밀 / Two-Room Secret / ポータル交差点 4

- 시그니처: basin-key-two-room-dependency / keys+portal+spring+gates+crumble+laser / The low key opens the divider; the far pickup cracks the return seam and wakes its visible beam / Resolve the low detour before the portal, then jump from the far stone bank across the warned return seam
- 1트 가설: 먼 열쇠를 얻고 원래 길을 그대로 걷다 균열 틈과 켜진 귀환 빔을 만난다.
- 2트 파훼: 낮은 열쇠로 구획을 먼저 열고 먼 돌 둑에서 귀환의 균열과 빔 위상을 읽는다.
- 기승전결: 기: 낮은 열쇠 / 승: 방 사이 이동 / 전: 먼 열쇠의 귀환 변화 / 결: 돌 둑에서 복귀
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#...............#......G.......#
#..P.........a..#..b.E.GL...K..#
######.....####.#.#######FF#####
#.......K.......#..............#
#....####B#.....#..............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "basin-key",
      "type": "key",
      "cell": [
        8,
        16
      ]
    },
    {
      "id": "far-key",
      "type": "key",
      "cell": [
        28,
        14
      ]
    },
    {
      "id": "second-room-gate",
      "type": "gate",
      "cells": [
        [
          23,
          1
        ],
        [
          23,
          2
        ],
        [
          23,
          3
        ],
        [
          23,
          4
        ],
        [
          23,
          5
        ],
        [
          23,
          6
        ],
        [
          23,
          7
        ],
        [
          23,
          8
        ],
        [
          23,
          9
        ],
        [
          23,
          10
        ],
        [
          23,
          11
        ],
        [
          23,
          12
        ],
        [
          23,
          13
        ],
        [
          23,
          14
        ]
      ],
      "requiredKeys": [
        "basin-key"
      ]
    },
    {
      "id": "key-return-seam",
      "type": "crumble",
      "cells": [
        [
          25,
          15
        ],
        [
          26,
          15
        ]
      ],
      "activation": "trigger"
    }
  ],
  "lasers": [
    {
      "id": "return-step",
      "cells": [
        [
          24,
          14
        ]
      ],
      "periodTicks": 150,
      "safeTicks": 90,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": false
    }
  ],
  "triggers": [
    {
      "id": "far-pickup-commits-return",
      "condition": {
        "event": "collectKey",
        "key": "far-key"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "key-return-seam",
          "delayTicks": 12
        },
        {
          "cmd": "setLaserEnabled",
          "target": "return-step",
          "enabled": true,
          "delayTicks": 1
        }
      ]
    }
  ],
  "noTombCells": [
    [
      24,
      14
    ]
  ]
}
```

## 64 · 세 봉우리의 열쇠 / Three Summit Keys / 遠い帰り道 4

- 시그니처: three-key-relay-low-portal-return-climb / keys+gates+portal+triggered-crumble+laser / The final shortcut returns below the exit and the first stair now has a visible clock / Resolve three dependencies, then climb the familiar near stair with a fresh timing decision
- 1트 가설: 마지막 포탈이 출구 높이로 보내줄 것으로 생각하면 아래 도착과 새 빔에 당황한다.
- 2트 파훼: 세 열쇠를 차례로 얻은 뒤 낮은 포탈 도착점에서 첫 계단을 다시 오른다.
- 기승전결: 기·승: 세 열쇠 의존성 / 전: 낮아진 귀환 / 결: 익숙한 계단의 새 위상
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..........G.........G.........#
#..E.......G....K....G.........#
#######....G########.G.........#
#.....L.K..G.........G.....K.a.#
#....####..G.........G..##FF####
#.bP.......G.........G.........#
################################
#..............................#
#..............................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "first",
      "type": "key",
      "cell": [
        8,
        12
      ]
    },
    {
      "id": "second",
      "type": "key",
      "cell": [
        16,
        10
      ]
    },
    {
      "id": "third",
      "type": "key",
      "cell": [
        27,
        12
      ]
    },
    {
      "id": "first-divider",
      "type": "gate",
      "cells": [
        [
          11,
          1
        ],
        [
          11,
          2
        ],
        [
          11,
          3
        ],
        [
          11,
          4
        ],
        [
          11,
          5
        ],
        [
          11,
          6
        ],
        [
          11,
          7
        ],
        [
          11,
          8
        ],
        [
          11,
          9
        ],
        [
          11,
          10
        ],
        [
          11,
          11
        ],
        [
          11,
          12
        ],
        [
          11,
          13
        ],
        [
          11,
          14
        ]
      ],
      "requiredKeys": [
        "first"
      ]
    },
    {
      "id": "second-divider",
      "type": "gate",
      "cells": [
        [
          21,
          1
        ],
        [
          21,
          2
        ],
        [
          21,
          3
        ],
        [
          21,
          4
        ],
        [
          21,
          5
        ],
        [
          21,
          6
        ],
        [
          21,
          7
        ],
        [
          21,
          8
        ],
        [
          21,
          9
        ],
        [
          21,
          10
        ],
        [
          21,
          11
        ],
        [
          21,
          12
        ],
        [
          21,
          13
        ],
        [
          21,
          14
        ]
      ],
      "requiredKeys": [
        "second"
      ]
    },
    {
      "id": "third-floor",
      "type": "crumble",
      "cells": [
        [
          26,
          13
        ],
        [
          27,
          13
        ]
      ],
      "activation": "trigger"
    }
  ],
  "lasers": [
    {
      "id": "home-stair-clock",
      "cells": [
        [
          6,
          12
        ]
      ],
      "periodTicks": 150,
      "safeTicks": 82,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": false
    }
  ],
  "triggers": [
    {
      "id": "third-reaction",
      "condition": {
        "event": "collectKey",
        "key": "third"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "third-floor",
          "delayTicks": 6
        },
        {
          "cmd": "setLaserEnabled",
          "target": "home-stair-clock",
          "enabled": true,
          "delayTicks": 1
        }
      ]
    }
  ],
  "noTombCells": [
    [
      6,
      12
    ],
    [
      8,
      12
    ],
    [
      12,
      10
    ],
    [
      7,
      12
    ],
    [
      13,
      10
    ],
    [
      2,
      13
    ],
    [
      3,
      13
    ],
    [
      6,
      14
    ],
    [
      8,
      14
    ],
    [
      27,
      14
    ],
    [
      29,
      14
    ]
  ]
}
```

## 67 · 레이저 탑 / Laser Tower / ネオン飛行 2

- 시그니처: tower-flight-then-cracked-summit-return / spring+laser+keys+triggered-crumble / The laser flight is followed by a summit objective beyond the finish and a cracking return seam / Read the launch clock, collect the far summit objective and make a deliberate return jump
- 1트 가설: 발사만 타고 출구로 가면 출구 너머 정상 열쇠가 남고 귀환 틈이 벌어진다.
- 2트 파훼: 두 발사 구간을 지난 후 정상 열쇠를 회수하고 갈라지는 이음새를 넘어 돌아온다.
- 기승전결: 기·승: 두 발사 / 전: 출구 너머 열쇠 / 결: 균열 정상 귀환
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#...................L..........#
#...................L..........#
#...................L..........#
#...................L.E.....K..#
#...................L####FF###.#
#...................L..........#
#...................L..........#
#............K......L..........#
#..........#####B#.............#
#..............................#
#..............................#
#..P...........................#
######B###.....................#
#..............................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "tower-end",
      "type": "key",
      "cell": [
        28,
        7
      ]
    },
    {
      "id": "tower-return",
      "type": "crumble",
      "cells": [
        [
          25,
          8
        ],
        [
          26,
          8
        ]
      ],
      "activation": "trigger"
    }
  ],
  "lasers": [
    {
      "id": "upper-flight",
      "cells": [
        [
          20,
          4
        ],
        [
          20,
          5
        ],
        [
          20,
          6
        ],
        [
          20,
          7
        ],
        [
          20,
          8
        ],
        [
          20,
          9
        ],
        [
          20,
          10
        ],
        [
          20,
          11
        ]
      ],
      "periodTicks": 180,
      "safeTicks": 120,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": true
    }
  ],
  "triggers": [
    {
      "id": "tower-turn",
      "condition": {
        "event": "collectKey",
        "key": "tower-end"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "tower-return",
          "delayTicks": 12
        }
      ]
    }
  ],
  "noTombCells": [
    [
      20,
      4
    ],
    [
      20,
      5
    ],
    [
      20,
      6
    ],
    [
      20,
      7
    ],
    [
      20,
      8
    ],
    [
      20,
      9
    ],
    [
      20,
      10
    ],
    [
      20,
      11
    ]
  ]
}
```

## 87 · 진짜 능선 / The Real Ridge / 偽りの地平線 2

- 시그니처: true-high-ridge-false-low-line / ghost-floor+hidden-block+spring+keys+laser / The first key reveals the true ridge and also wakes the far departure clock / Use the genuine ridge, then choose an observed departure or a high jump before the low finish
- 1트 가설: 기존 능선 끝의 낮은 출발을 그대로 쓰면 새 빔에 걸린다.
- 2트 파훼: 진짜 능선을 밝힌 뒤 돌 둑에서 주기를 보거나 높이 도약해 빔을 넘는다.
- 기승전결: 기: 낮은 가짜 선 / 승: 진짜 능선 / 전: 끝의 출발 빔 / 결: 높은 도약과 낮은 출구
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#..............................#
#.......................L......#
#...................K...L......#
#...............##HHHHH##......#
#.........K....................#
#.......#####..................#
#..P........................E..#
########NNNNNNNNNNNNNNNNN#######
#..............................#
#.......#######B#########......#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "near",
      "type": "key",
      "cell": [
        10,
        12
      ]
    },
    {
      "id": "true-ridge",
      "type": "hiddenBlock",
      "cells": [
        [
          18,
          11
        ],
        [
          19,
          11
        ],
        [
          20,
          11
        ],
        [
          21,
          11
        ],
        [
          22,
          11
        ]
      ],
      "activation": "trigger"
    }
  ],
  "lasers": [
    {
      "id": "ridge-descent",
      "cells": [
        [
          24,
          9
        ],
        [
          24,
          10
        ]
      ],
      "periodTicks": 160,
      "safeTicks": 100,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": false
    }
  ],
  "triggers": [
    {
      "id": "show-ridge",
      "condition": {
        "event": "collectKey",
        "key": "near"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "reveal",
          "target": "true-ridge",
          "delayTicks": 1
        }
      ]
    },
    {
      "id": "confirm-ridge-clock",
      "condition": {
        "event": "collectKey",
        "key": "near"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "setLaserEnabled",
          "target": "ridge-descent",
          "enabled": true,
          "delayTicks": 1
        }
      ]
    }
  ],
  "noTombCells": [
    [
      24,
      9
    ],
    [
      24,
      10
    ],
    [
      12,
      12
    ],
    [
      16,
      10
    ],
    [
      11,
      12
    ],
    [
      17,
      10
    ],
    [
      10,
      14
    ]
  ]
}
```

## 90 · 거짓말의 안쪽 / Inside the Lie / 偽りの地平線 5

- 시그니처: inside-the-lie-basin-launch-loop / ghost-floor+spring+keys+portal+gates+belt+crumble / The false upper line hides the key chamber; the far pickup resists the final portal and the home seam warns after arrival / Accept the useful fall, counter-steer after the summit pickup and brake into the last home crossing
- 1트 가설: 상층 열쇠 뒤에도 벨트가 같은 방향으로 밀 것이라 예상하면 귀환 속도가 달라진다.
- 2트 파훼: 열쇠 뒤 바뀐 화살표를 읽고 포탈 귀환 후 균열 시작 바닥에서 빠져나온다.
- 기승전결: 기·승: 발사와 상층 이동 / 전: 벨트 반전 / 결: 포탈 뒤 균열 착지
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#.................G............#
#.................G............#
#.................G............#
#.................G............#
#..P..............G........K.a.#
########NNNNNNNNNNG#####>>>>####
#.................G............#
#.................G............#
#.................G............#
#..............#B#G............#
#..........K......G............#
#........#####....G............#
#.................G............#
#.E..b###.........G............#
###FF###########################
#..............................#
#########......................#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "chamber",
      "type": "key",
      "cell": [
        11,
        11
      ]
    },
    {
      "id": "ascent-divider",
      "type": "gate",
      "cells": [
        [
          18,
          1
        ],
        [
          18,
          2
        ],
        [
          18,
          3
        ],
        [
          18,
          4
        ],
        [
          18,
          5
        ],
        [
          18,
          6
        ],
        [
          18,
          7
        ],
        [
          18,
          8
        ],
        [
          18,
          9
        ],
        [
          18,
          10
        ],
        [
          18,
          11
        ],
        [
          18,
          12
        ],
        [
          18,
          13
        ],
        [
          18,
          14
        ]
      ],
      "requiredKeys": [
        "chamber"
      ]
    },
    {
      "id": "upper-key",
      "type": "key",
      "cell": [
        27,
        5
      ]
    },
    {
      "id": "upper-resistance",
      "type": "belt",
      "cells": [
        [
          24,
          6
        ],
        [
          25,
          6
        ],
        [
          26,
          6
        ],
        [
          27,
          6
        ]
      ]
    },
    {
      "id": "home-mouth",
      "type": "crumble",
      "cells": [
        [
          3,
          15
        ],
        [
          4,
          15
        ]
      ],
      "activation": "trigger"
    }
  ],
  "triggers": [
    {
      "id": "the-last-push-is-backwards",
      "condition": {
        "event": "collectKey",
        "key": "upper-key"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "setBeltDirection",
          "target": "upper-resistance",
          "direction": -1,
          "delayTicks": 1
        }
      ]
    },
    {
      "id": "home-arrival-seam",
      "condition": {
        "event": "enterZone",
        "region": {
          "c0": 5,
          "c1": 7,
          "r0": 13,
          "r1": 14
        }
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "home-mouth",
          "delayTicks": 24
        }
      ]
    }
  ],
  "noTombCells": [
    [
      13,
      11
    ],
    [
      15,
      9
    ],
    [
      12,
      11
    ],
    [
      16,
      9
    ],
    [
      9,
      14
    ],
    [
      10,
      14
    ],
    [
      11,
      14
    ],
    [
      12,
      14
    ],
    [
      13,
      14
    ],
    [
      2,
      16
    ],
    [
      5,
      16
    ],
    [
      6,
      16
    ],
    [
      7,
      16
    ],
    [
      8,
      16
    ]
  ]
}
```

## 94 · 봉인된 벽 / Sealed Wall / 試練の炉 4

- 시그니처: sealed-wall-key-and-launch-loop / portal+keys+gate+spring+laser+crumble / The first key opens the portal while cracking its own stair; the far room requires a separate launch rhythm / Leave the cracked key stair onto the permanent portal bank, then stop and reread the far flight clock
- 1트 가설: 첫 열쇠 뒤 그 자리를 계속 안전한 발판으로 여기면 가장자리가 무너진다.
- 2트 파훼: 영구 돌 둑을 출발점으로 쓰고 조금 짧아진 먼 발사 위상에 맞춘다.
- 기승전결: 기·승: 기존 공간 경로 / 전: 첫 열쇠의 균열 / 결: 먼 발사와 귀환
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#........L.....#
#.E...2.........#........L.....#
#########.......#........L.K.1.#
#...............#........L######
#...............#........L.....#
#.........K.Ga..#........L.....#
#........#FF###.#........L.....#
#..P............#...b....L.....#
###############.#.#####B########
#...............#..............#
#...............#..............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "stair-key",
      "type": "key",
      "cell": [
        10,
        12
      ]
    },
    {
      "id": "portal-lock",
      "type": "gate",
      "cells": [
        [
          12,
          12
        ]
      ],
      "requiredKeys": [
        "stair-key"
      ]
    },
    {
      "id": "portal-stair",
      "type": "crumble",
      "cells": [
        [
          10,
          13
        ],
        [
          11,
          13
        ]
      ],
      "activation": "trigger"
    }
  ],
  "lasers": [
    {
      "id": "far-flight",
      "cells": [
        [
          25,
          7
        ],
        [
          25,
          8
        ],
        [
          25,
          9
        ],
        [
          25,
          10
        ],
        [
          25,
          11
        ],
        [
          25,
          12
        ],
        [
          25,
          13
        ],
        [
          25,
          14
        ]
      ],
      "periodTicks": 150,
      "safeTicks": 86,
      "warningTicks": 30,
      "phaseOffsetTicks": 60,
      "initiallyEnabled": true
    }
  ],
  "triggers": [
    {
      "id": "stair-key-no-loiter",
      "condition": {
        "event": "collectKey",
        "key": "stair-key"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "portal-stair",
          "delayTicks": 20
        }
      ]
    }
  ],
  "noTombCells": [
    [
      25,
      7
    ],
    [
      25,
      8
    ],
    [
      25,
      9
    ],
    [
      25,
      10
    ],
    [
      25,
      11
    ],
    [
      25,
      12
    ],
    [
      25,
      13
    ],
    [
      25,
      14
    ],
    [
      10,
      14
    ],
    [
      12,
      14
    ],
    [
      13,
      14
    ]
  ]
}
```

## 95 · 두 세계의 시험 / Two-World Trial / 試練の炉 5

- 시그니처: ceiling-portal-normal-return-stair / gravity+portal+keys+laser / The portal ends inverted gravity; the far key switches the beam from the low outward line to the high return / Reset the idea of floor at the portal, then read the changed beam height from the far stone bank
- 1트 가설: 중력이 복귀해도 처음 낮은 빔만 경계하면 위쪽 귀환 빔을 놓친다.
- 2트 파훼: 먼 정상중력 열쇠에서 낮은 빔이 꺼지고 상층 빔이 켜지는 변화를 읽는다.
- 기승전결: 기: 두 중력 / 승: 포탈 통과 / 전: 위험 높이 교체 / 결: 정상중력 귀환
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#...............#..............#
#...............#..............#
#...............#..............#
#......########.#..............#
#..........K.a..#..............#
#...............#..............#
#...............#..............#
#...............#.......L......#
#...............#.......L......#
#...............#..E....L......#
#...............#.######L......#
#...............#.......L...K..#
#...............#........#######
#...............#...b..........#
#..P............#.##############
###############.#..............#
#...............#..............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [
    {
      "type": "g",
      "c0": 8,
      "c1": 14,
      "r0": 4,
      "r1": 16
    }
  ],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "normal-key",
      "type": "key",
      "cell": [
        28,
        12
      ]
    }
  ],
  "lasers": [
    {
      "id": "outward-low",
      "cells": [
        [
          24,
          12
        ]
      ],
      "periodTicks": 180,
      "safeTicks": 108,
      "warningTicks": 30,
      "phaseOffsetTicks": 90,
      "initiallyEnabled": true
    },
    {
      "id": "normal-world-return",
      "cells": [
        [
          24,
          8
        ],
        [
          24,
          9
        ],
        [
          24,
          10
        ],
        [
          24,
          11
        ]
      ],
      "periodTicks": 160,
      "safeTicks": 90,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": false
    }
  ],
  "triggers": [
    {
      "id": "normal-room-changes-height",
      "condition": {
        "event": "collectKey",
        "key": "normal-key"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "setLaserEnabled",
          "target": "outward-low",
          "enabled": false,
          "delayTicks": 1
        },
        {
          "cmd": "setLaserEnabled",
          "target": "normal-world-return",
          "enabled": true,
          "delayTicks": 1
        }
      ]
    }
  ],
  "noTombCells": [
    [
      24,
      8
    ],
    [
      24,
      9
    ],
    [
      24,
      10
    ],
    [
      24,
      11
    ],
    [
      24,
      12
    ],
    [
      25,
      12
    ],
    [
      23,
      10
    ],
    [
      26,
      12
    ],
    [
      22,
      10
    ],
    [
      20,
      13
    ],
    [
      24,
      14
    ],
    [
      28,
      14
    ]
  ]
}
```

## 99 · 공간을 접어 / Folded Space / トリックスターの王冠 4

- 시그니처: three-key-roof-gap-return-or-portal-recovery / portal+keys+gates+crumble / The third key cracks the roof between the player and the now-visible high home exit / Turn on the eastern stone bank and jump the warned roof seam; a missed jump can recover through the lower portal circuit
- 1트 가설: 지붕 열쇠 뒤에도 아래 출구로 돌아가려 하면 이제 출구가 지붕 반대편에 있다.
- 2트 파훼: 갈라지는 지붕을 가로질러 서쪽 출구로 점프하거나 아래 포탈 회로로 회복한다.
- 기승전결: 기·승: 기존 포탈 의존성 / 전: 지붕에 놓인 최종 출구 / 결: 붕괴 지붕 귀환
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#..E.2.....K....#..............#
######FFFF#####.#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#...............#..............#
#.........K.Ga..#........K.G.1.#
#.......#######.#.......########
#....P..........#..b...........#
###############.#.##############
#...............#..............#
#...............#..............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "near",
      "type": "key",
      "cell": [
        10,
        12
      ]
    },
    {
      "id": "far",
      "type": "key",
      "cell": [
        25,
        12
      ]
    },
    {
      "id": "roof",
      "type": "key",
      "cell": [
        11,
        6
      ]
    },
    {
      "id": "first-lock",
      "type": "gate",
      "cells": [
        [
          12,
          12
        ]
      ],
      "requiredKeys": [
        "near"
      ]
    },
    {
      "id": "second-lock",
      "type": "gate",
      "cells": [
        [
          27,
          12
        ]
      ],
      "requiredKeys": [
        "far"
      ]
    },
    {
      "id": "roof-middle",
      "type": "crumble",
      "cells": [
        [
          6,
          7
        ],
        [
          7,
          7
        ],
        [
          8,
          7
        ],
        [
          9,
          7
        ]
      ],
      "activation": "trigger"
    }
  ],
  "triggers": [
    {
      "id": "roof-release",
      "condition": {
        "event": "collectKey",
        "key": "roof"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "roof-middle",
          "delayTicks": 12
        }
      ]
    }
  ],
  "noTombCells": [
    [
      10,
      14
    ],
    [
      12,
      14
    ],
    [
      13,
      14
    ],
    [
      25,
      14
    ],
    [
      27,
      14
    ],
    [
      29,
      14
    ]
  ]
}
```

## 100 · 백 번째 장난 / The Hundredth Trick / トリックスターの王冠 5

- 시그니처: hundredth-trick-three-key-fleeing-loop / combined-route+spring+portal+laser+fleeing-exit+crumble+keys+switched-clock / The final far key wakes a tall home clock before the return portal reaches the already-cracked finish bridge / Read both launch clocks, stop on the permanent final arrival bank and combine the last beam crossing with the reacted home seam
- 1트 가설: 마지막 열쇠 뒤 포탈만 타면 끝이라고 생각하면 새 최종 빔에 늦게 진입한다.
- 2트 파훼: 마지막 도착의 영구 돌 둑에서 위상을 보고 빔과 기존 균열 다리를 연속해서 넘는다.
- 기승전결: 기·승: 두 발사 / 전: 마지막 열쇠의 귀환 빔 / 결: 관찰 둑→빔→균열 출구
- 위험 미리보기: 균열은 해당 F 셀, 빔은 L 셀과 아래 overlay의 발동 조건·지연·위상으로 표시한다. 영구 돌 둑과 기존 회복 경로를 유지한다. 경고 30틱은 명목값이며 사람이 볼 수 있는 반응 창과 같다고 주장하지 않는다.
- 묘비 점검: 사망 분기 표본에서 합법 셀 없음; 임의 공중 묘비를 재시도 증거로 세지 않음. 키·문·포탈/출발 보호 셀 정책을 유지한다.

32×18 LevelDef의 rows:

```text
################################
#.......L.......#..............#
#.......L.......#..............#
#.......L.......#..............#
#.......L.......#..............#
#..r....L...2...#..............#
####FF##..#####.#..............#
#........L......#........L.....#
#........L......#........L.....#
#........L..Ka..#........L.KR.1#
#........L#####.#........L######
#........L......#........L.....#
#........L......#........L.....#
#........L......#........L.....#
#..P.K...L......#...b....L.....#
#######B#######.#.#####B########
#...............#..............#
#...............#..............#
```

나머지 LevelDef 필드(위 rows와 합쳐 사용):

```json
{
  "zones": [],
  "schemaVersion": 1,
  "bindings": [
    {
      "id": "last-home-gap",
      "type": "crumble",
      "cells": [
        [
          4,
          6
        ],
        [
          5,
          6
        ]
      ],
      "activation": "trigger"
    },
    {
      "id": "last-summit-key",
      "type": "key",
      "cell": [
        27,
        9
      ]
    }
  ],
  "lasers": [
    {
      "id": "near-flight",
      "cells": [
        [
          9,
          7
        ],
        [
          9,
          8
        ],
        [
          9,
          9
        ],
        [
          9,
          10
        ],
        [
          9,
          11
        ],
        [
          9,
          12
        ],
        [
          9,
          13
        ],
        [
          9,
          14
        ]
      ],
      "periodTicks": 180,
      "safeTicks": 108,
      "warningTicks": 30,
      "phaseOffsetTicks": 90,
      "initiallyEnabled": true
    },
    {
      "id": "far-flight",
      "cells": [
        [
          25,
          7
        ],
        [
          25,
          8
        ],
        [
          25,
          9
        ],
        [
          25,
          10
        ],
        [
          25,
          11
        ],
        [
          25,
          12
        ],
        [
          25,
          13
        ],
        [
          25,
          14
        ]
      ],
      "periodTicks": 150,
      "safeTicks": 88,
      "warningTicks": 30,
      "phaseOffsetTicks": 60,
      "initiallyEnabled": true
    },
    {
      "id": "home-finale-clock",
      "cells": [
        [
          8,
          1
        ],
        [
          8,
          2
        ],
        [
          8,
          3
        ],
        [
          8,
          4
        ],
        [
          8,
          5
        ]
      ],
      "periodTicks": 160,
      "safeTicks": 82,
      "warningTicks": 30,
      "phaseOffsetTicks": 0,
      "initiallyEnabled": false
    }
  ],
  "triggers": [
    {
      "id": "last-arrival",
      "condition": {
        "event": "enterZone",
        "region": {
          "c0": 10,
          "c1": 14,
          "r0": 4,
          "r1": 5
        }
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "startCrumble",
          "target": "last-home-gap",
          "delayTicks": 18
        }
      ]
    },
    {
      "id": "last-key-home-clock",
      "condition": {
        "event": "collectKey",
        "key": "last-summit-key"
      },
      "priority": 0,
      "maxFires": 1,
      "cooldownTicks": 0,
      "actions": [
        {
          "cmd": "setLaserEnabled",
          "target": "home-finale-clock",
          "enabled": true,
          "delayTicks": 1
        }
      ]
    }
  ],
  "noTombCells": [
    [
      8,
      1
    ],
    [
      8,
      2
    ],
    [
      8,
      3
    ],
    [
      8,
      4
    ],
    [
      8,
      5
    ],
    [
      9,
      7
    ],
    [
      25,
      7
    ],
    [
      9,
      8
    ],
    [
      25,
      8
    ],
    [
      9,
      9
    ],
    [
      25,
      9
    ],
    [
      9,
      10
    ],
    [
      25,
      10
    ],
    [
      9,
      11
    ],
    [
      25,
      11
    ],
    [
      9,
      12
    ],
    [
      25,
      12
    ],
    [
      9,
      13
    ],
    [
      25,
      13
    ],
    [
      9,
      14
    ],
    [
      25,
      14
    ],
    [
      12,
      8
    ],
    [
      13,
      8
    ]
  ]
}
```

