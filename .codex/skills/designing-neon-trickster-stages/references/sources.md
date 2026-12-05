# 참고 원문과 적용 범위

2026-12-05에 아래 공개 원문을 읽었다. GitHub API rate limit으로 commit SHA는 확보하지 못했다. 링크는 master 기준이므로 후속 인용/코드 이식 시 해당 리비전과 라이선스를 다시 확인한다. 외부 코드·맵·문구·자산은 이 스킬에 복사하지 않았다.

| 출처 | 확인한 내용 | 이 프로젝트에서 도출할 설계 질문 |
| --- | --- | --- |
| [VVVVVV README](https://github.com/TerryCavanagh/VVVVVV/blob/master/README.md), [Map.cpp](https://github.com/TerryCavanagh/VVVVVV/blob/master/desktop_version/src/Map.cpp) | 게임 소스 공개, 방 제목 기여자 Bennett Foddy, `setroomname` 등 방 이름 처리 | 짧은 방의 공간 배치와 제목이 다음 행동을 예고하는가? 짧은 재도전에서 학습이 남는가? |
| [Celeste README](https://github.com/NoelFB/Celeste/blob/master/README.md), [Player.cs](https://github.com/NoelFB/Celeste/blob/master/Source/Player/Player.cs) | 일부 class를 학습 자료로 공개. `JumpGraceTime=.1f`, `VarJumpTime=.2f`, `HalfGravThreshold=40f`와 관련 상태 | 관용 규칙이 고정되어야 레벨 간격을 신뢰할 수 있다. 기존 Neon 물리를 기준으로 설계하고 다른 게임 수치를 이식하지 않는다. |
| [LDtk README](https://github.com/deepnight/ldtk/blob/master/README.md) | 2D 레벨 에디터, 빌드·관련 도구 안내 | 챕터 전체를 비교할 때 기믹·판단·긴장/이완·트리거 관계를 나란히 기록한다. 에디터를 도입하려면 기존 JSON/생성기 연결을 별도 작업으로 설계한다. |

마지막 열은 이 프로젝트를 위한 **적용 제안**이다. 해당 저장소가 Neon Trickster의 난도를 검증했거나 자동 난도 솔버를 제공한다는 뜻은 아니다. 방 제목을 이용한 구체적 심리 반전의 효과나 LDtk의 특정 워크플로 성능은 위 소스 확인만으로 입증하지 않았다.

라이선스 구분:

- [VVVVVV LICENSE](https://github.com/TerryCavanagh/VVVVVV/blob/master/LICENSE.md)는 custom source-available 조건이며 상업 목적 수정/재배포를 제한한다. 자유로운 상업용 오픈소스로 취급하지 않는다. 여기서는 학습 후 독자 설계만 한다.
- Celeste README의 MIT 범위는 저장소 코드이며 상용 게임/자산 전체가 아니다. 소스 일부를 직접 가져오는 별도 작업에는 해당 파일의 고지와 라이선스를 유지한다.
- LDtk는 편집 도구 참고다. 이번 스킬은 설치·맵 변환·의존성 추가를 수행하지 않는다. 실제 채택 시 선택 버전의 라이선스와 export 호환성을 확인한다.

일반 8~16틱, 도전 5~9틱, 초입 3초, 종결 1~2초, 챕터당 묘비 반전 2~3개는 사용자가 제안한 **튜닝 시작 가설**이다. 위 저장소에서 실증된 수치로 인용하지 않는다.
