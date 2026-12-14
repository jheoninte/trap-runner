# LINE 광고 연동

## 2026-12-14 광고 완료 후 로딩 패널 잔존 수정

광고가 실제 표시된다는 사용자 확인 후, 완료 뒤 로딩 패널이 남는 두 번째 문제를 신고받았다. 사용자 화면에는 함정 미리보기로 표시된 윤곽이 이미 보였다.

- 원인: GameScene.peekWithAd(false)의 성공 분기는 peeked/buildPeek/state=ready를 적용하지만 requestReward가 만든 로딩 패널을 닫지 않았다. 광고 SDK 대기 자체가 끝나지 않은 것으로 보이는 UI 잔존 문제였다.
- 수정: 성공 분기에서 hidePanel() 호출. 광고 획득/닫힘 판단과 실패 경로는 변경하지 않았다.
- 이전 검증 한계: requestReward 반환값과 어댑터만 확인하여 실제 peekWithAd 성공 뒤의 패널 잔존을 놓쳤다. 이번에는 실제 씬의 전체 보상 소비 경로와 이동 재개를 확인했다.
- 수정 전: 보상 이벤트+닫힘 후 peeked=true/state=ready/패널=true로 재현하여 실패했다. 수정 후에는 peeked=true/state=ready/패널=false, 키보드 이동 재개를 확인했다.
- 추가 확인: 보상 전 닫힘은 미리보기 없이 실패 패널 유지, 실패 후 재시도 성공 시 패널 제거, 이전 요청/중복 이벤트가 보상을 추가하지 않음, trouble panel 경유 완료 후 동일 스테이지 재시작·미리보기 유지, 스킵 완료 시 다음 스테이지로 1회 전환. 실제 광고 요청 없이 빌드된 페이지+SDK 대역으로 수행했다. 11개 관련 회귀 테스트·타입/LINE 빌드도 통과했다.
- 증거: artifacts/line-ads-panel-fix-20261214/{before.json,after.json,adversarial.json,before.png,after.png}. 재현 스크립트 artifacts/test-line-ads-panel.mjs (--before는 이전 배포 스냅샷으로 실패 재현).
- 실제 LINE 휴대폰의 수정 배포 재확인은 남아 있다.

## 2026-12-14 실제 기기 실패 신고 후 수정

사용자가 LINE 앱 내 보상광고 미완료 화면을 보고했다. 이 화면만으로 광고 미배정/스크립트 실패/동의 취소를 구분할 수 없어 원인을 확정하지 않았다.

- LINE WebView에서 억제될 수 있는 window.confirm 의존을 제거하고 문서 내 비동기 광고 동의창으로 교체했다. 명시적 광고 보기 버튼 이후에만 요청한다. 취소/닫기/페이지 이탈은 동의로 처리하지 않는다.
- 실패 패널에 LINE ADS 진단 코드를 추가했다: consent_cancelled, sdk_load_failed, offline_or_background, noFill, noAd:1(미배정), noAd:2(표시 오류), closed_without_reward, request_failed.
- 예외 메시지/이용자 식별정보는 화면에 노출하거나 전송하지 않는다. 이벤트의 공개 숫자 코드만 구분한다.
- 7개 광고 수명주기 단위 테스트와 빌드된 페이지의 브라우저 확인을 통과했다. 브라우저 기본 confirm을 강제로 false로 만들어도 HTML 동의 후 광고 요청이 진행됨을 확인했다. 동의 취소 시 요청 0회, 획득+닫힘/닫힘만/광고 없음, 실제 오류 코드 표시를 확인했다.
- 실물 기기의 실제 YADS 응답은 아직 확보하지 못했다. 같은 문제가 지속되면 새 패널의 LINE ADS 코드를 확인해야 한다.

## 2026-12-14 운영 광고 태그 연동

사용자가 발급하여 전달한 운영 태그 3종을 LINE 공개용 엔드포인트에 연결했다.

| 지면 | DS |
| --- | --- |
| 스테이지 완료 전면광고 | 35267_1284704 |
| 함정 미리보기 보상광고 | 57121_1284705 |
| 스테이지 건너뛰기 보상광고 | 60165_1284724 |

- 공개 호스트 `neon-trickster-line-published.pages.dev`, 운영 LIFF `2013068099-c8HZItvJ`, LINE 내부 브라우저에서만 활성화한다. 개발·심사·데스크톱 브라우저에는 운영 광고를 요청하지 않는다.
- LIFF 초기화 완료 후 어댑터를 설치한다. YADS 스크립트는 최초 광고 요청 때 async로 한 번 로드하며 실패 후 명시적 요청에서 다시 시도할 수 있다. 자동 광고 재요청은 없다.
- 보상형은 요청 전 게임 내 HTML 동의창으로 광고·구체적인 보상·영상 가능성을 설명하고 동의를 받는다. rewardAdGranted를 기록하고 adClosed 이후 게임에 보상을 반환한다. noAd/noFill이면 보상이 없다.
- 요청마다 같은 문서에 새 광고 컨테이너를 먼저 만든다. SDK 내부 DOM은 읽거나 변경하지 않는다. 실패/종료 이벤트 후 리스너와 컨테이너를 정리한다.
- 전면광고는 6단계 이후, 공유 90초 제한을 유지한다. 공개된 표시 시작 이벤트가 없어 광고 요청 시점에 보수적으로 공유 제한을 기록한다(광고 없음도 포함).
- SDK 로딩은 요청 전 8초 제한이다. 요청 이후에는 공식 noAd/noFill/adClosed 이벤트까지 잠금과 오디오 중지를 유지한다. 공식 취소/표시 API가 없으므로 임의 타이머로 열린 광고 아래 게임을 재개하지 않는다. SDK가 종료 이벤트를 전혀 보내지 않는 비정상 경우에는 앱 재실행이 필요할 수 있다.
- 공식 전면광고 2026년 11월 사양의 adClosed/noAd/noFill을 확인했다: https://portal.yadui.business.yahoo.co.jp/partnerportal/files/LY-ads-interstitial-ad-specification.pdf
- 검증: 9개 회귀 테스트, TypeScript, 콘텐츠/횡단 감사, LINE 운영 빌드 통과. 빌드된 페이지에서 LIFF/YADS 대역으로 실제 어댑터→GameScene 연결, 완료+닫힘/닫힘만/실패, 3초 대기·6초 입력과 오류 0건을 확인했다. 실제 운영 광고 반복 요청은 하지 않았다.
- 실제 LINE 기기에서 광고 표시·닫기·보상·가로 화면과 LINE 메뉴 간섭은 아직 확인되지 않았다. 검증용 태그는 전달받지 않았으며 개발 호스트에는 운영 태그를 활성화하지 않았다.

아래는 12월 11일 당시의 이력으로, 태그 미발급/어댑터 미설치 설명은 당시 상태다.

## 2026-12-11 진행 상태

LINE 일본 미니앱은 LY Ads Network Display Ads(Web)를 사용한다. 앱의 LINE 인증·공개와 광고 사이트 심사는 별도다.

기존 파트너 관리 도구 접근을 확인하고, 다음 두 사이트의 심사를 실제로 신청했다.

| 용도 | 사이트 ID | 엔드포인트 | 접수 상태 |
| --- | --- | --- | --- |
| 운영 | 430298 | https://neon-trickster-line-published.pages.dev/ | 審査中 |
| 비과금 검증 | 430318 | https://neon-trickster-line-dev.pages.dev/ | 審査中 |

접수 시각은 각각 콘솔 `2026/12/11 22:42:56`, `22:44:05`이며 콘솔 시간대는 표시되지 않았다.
관리 화면: https://ads-network-partner.yahoo.co.jp/16570/list/sites

현재 발급된 광고 태그가 없으며, LINE용 광고 어댑터도 아직 설치하지 않았다. 광고 송출·보상 지급·실기기 광고 검증 완료를 의미하지 않는다. 승인 전 태그/DS를 임의 생성하거나 다른 앱의 광고 ID를 재사용하지 않는다.

## 반영·배포한 심사 준비

- LINE 설정의 지원 링크를 COMINO 공식 게임/운영사·문의 페이지로 연결했다.
- 광고 표시 시 LY의 정보 수집·이용 사실, LY 개인정보보호방침 적용, 정보 이용 중지 설명과 옵트아웃 링크를 추가했다.
- 일본어 본문/굵은 글꼴의 새 글리프를 기존 원본·라이선스에서 보완했다. 다른 언어의 글꼴 원본은 변경하지 않았다.
- 개발·심사·공개용 호스트에 각각 올바른 LIFF ID를 유지하여 배포했다. 실제 HTML/JavaScript 해시와 화면·운영사/약관/개인정보/옵트아웃 링크·idle/input 브라우저 검사를 통과했다.
- 앱 내에서 광고를 요청하거나 광고 시청 보상을 지급하도록 활성화하지 않았다.

## 승인 후 실행 순서

1. 두 사이트의 심사 결과를 확인한다. 공식 안내상 통상 3영업일, 내용 확인 시 최대 5영업일 정도이며, 승인 메일 후 태그 발급까지 약 1영업일이 더 걸릴 수 있다. 확정 기한은 아니다.
2. 승인된 운영/검증 환경마다 별도의 **通常タグ**를 발급한다. 인앱 전면 광고, 함정 미리보기, 스테이지 건너뛰기의 세 지면은 서로 다른 DS를 사용한다. 검증 태그는 운영에 쓰지 않는다.
3. 검증용 광고 표시는 제공자 매뉴얼이 지정한 비과금 hosts 설정과 실기기 조건을 따른다. 운영 광고를 반복 노출·클릭하여 테스트하지 않는다.
4. `channels/line/entry.ts`에서 `await liff.init()` 완료 후에만 YADS를 준비한다. 발급된 태그의 DS와 공식 스크립트 `https://yads.c.yimg.jp/js/yads-async.js`를 변경하지 않고 사용한다. LINE에서는 페이지가 만든 iframe으로 감싸지 않는다.
5. 기존 `installDistributionAds` / `DistributionAds` 경계에 연결한다. 강제 광고는 기존 `AdPolicy`의 6단계 이후·90초 공유 제한을 유지하고 플레이 도중 끼워 넣지 않는다. 배너로 조작 영역을 가리지 않는다.
6. 보상형 요청 전에 광고·보상 내용·영상 재생 가능성을 설명하고, 사용자가 광고 보기를 선택했을 때만 요청한다. 기존 광고 보기 버튼만으로 영상 가능성과 보상 내용이 충분히 표시되는지 별도 확인한다.
7. 공식 `rewardAdGranted` 이벤트가 있어야 보상을 인정한다. `adClosed`만으로 보상을 주지 않는다. 중복/지연 이벤트와 `noFill`+`noAd` 이중 실패를 같은 요청에서 한 번만 처리한다. 실패나 광고 부재 시 보상을 주지 않고 사용자에게 알린다. 임의 내부 DOM으로 표시 상태를 추정하지 않는다.
8. 전면 광고는 별도 공식 전면 광고 사양을 추가로 확인한다. 공개 SDK가 제공하지 않는 취소·표시 이벤트를 추정하지 않는다. 실제 광고가 열린 상태에서 임의 로딩 제한시간으로 게임을 재개하지 않는다.
9. Full-Flex/가로 화면에서 LINE 메뉴와 광고 닫기 버튼의 충돌 여부를 확인하고, 필요하면 공식 `--yads-viewport-user-offset-*`를 설정한다. 강제 44px 적용은 실제 메뉴 스타일 확인 뒤 판단한다.
10. 요청 실패·광고 부재·오프라인·중복 탭·뒤로가기·백그라운드·지연 콜백·재시도·완료/중도 종료를 검증하고, LINE 실기기의 실제 광고와 보상·게임 복귀를 확인한 후 운영 태그를 활성화한다.

## 공식 사양과 근거

- LINE 광고 허용 네트워크 및 절차: https://developers.line.biz/en/docs/line-mini-app/service/line-mini-app-ads/
- LINE 미니앱 광고 안내: https://s.yimg.jp/images/listing/partnerportal/document/yahooads_networkpartner_lineminiapp.pdf
- 파트너 포털: https://portal.yadui.business.yahoo.co.jp/partnerportal/pages/lineminiapp/
- YADS 공통 사양: https://portal.yadui.business.yahoo.co.jp/partnerportal/files/LY-ads-yads-common-specification.pdf
- 보상형 사양: https://portal.yadui.business.yahoo.co.jp/partnerportal/files/LY-ads-reward-ad-specification.pdf
- LINE 삽입 시 주의사항: https://portal.yadui.business.yahoo.co.jp/partnerportal/files/LY-ads-line-mini-app-implementation-notes.pdf
- 사이트 신청/검증 절차: https://portal.yadui.business.yahoo.co.jp/partnerportal/files/NetworkPartnerTool_Manual.pdf

태그 발급 전에는 샘플 DS, 가짜 광고 표시, 모의 보상으로 실제 광고 연동 완료를 보고하지 않는다.

## 사용자 실기기 확인 · 2026-12-14

사용자가 광고 표시 및 시청 완료 후 로딩 패널 수정본의 정상 동작을 확인했다. 각 광고 지면·기종·모든 실패 조건을 별도로 실기기 검증했다는 의미는 아니다.
