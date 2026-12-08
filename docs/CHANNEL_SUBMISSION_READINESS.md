# 출시 자료 대조 — 2026-12-08

이 문서는 제출 완료 증명이 아니다. 광고 수익화가 출시 필수 조건이다.

## 원스토어: 데이터 경로와 신고 대조

대상: PID `0001014659`, H5 SDK 1.2.0, Cloudflare Pages.

| 경로 | 확인한 데이터·용도 | 증거 / 제한 |
|---|---|---|
| 게임 → localStorage | 해금, 사망 수, 클리어 시간, 언어·음소거·효과 설정, 마지막 광고 시각 | `src/save.ts`. 게임사의 저장 서버 업로드 경로 없음 |
| 기기 → Cloudflare | HTML/JS/음원 등 HTTPS 요청의 IP·시스템 구성·트래픽 정보, 콘텐츠 전송·보안 | Cloudflare 정책 §2 End Users, §7. 미국·EEA 중심 처리 및 세계 각지 접근 가능. 한국 한정 처리 근거 없음 |
| 기기 → h5sdk.onestore.net | ESM SDK 파일 요청 | `channels/onestore/entry.ts`. 수신측은 요청 IP 등을 처리할 수 있음. 정확한 보유기간·처리국 미확인 |
| 게임 ↔ 원스토어 앱 브리지 | 초기화 playerId 수신, lifecycle, startGame | playerId는 존재 여부만 검사하고 게임사가 저장·재전송하지 않음. 호스트 자체 처리까지 없다는 뜻은 아님 |
| 게임 → 광고 브리지 | placementId, 보상 요청마다 새 UUID requestId, 광고 표시·보상 수신 조회 | `src/distribution/onestore-ads.ts`. 실제 광고 네트워크의 ID·IP·지역·이벤트 처리는 별도 확인 필요 |
| 게임 → Firebase / 네이티브 AdMob | ONE 웹에서는 초기화·수집하지 않음 | `src/mobile/config.ts`, `analytics.ts`의 iOS/Android 채널 제한. 의존성 존재와 실행을 구분 |

현재 콘솔(읽기 확인): 수집 예, 개인정보 아니오, 대략적 위치 예/광고 목적/서버 미전송,
앱 활동 아니오, 앱 정보·성능 아니오, 기기 ID 예/광고 목적, 국외 이전 아니오.

수정안과 미확정 항목:

- 콘솔 정의는 **기기에 저장하는 데이터도 수집**에 포함한다. 따라서 로컬 플레이 기록을 앱 활동/기타 기록의 앱 기능 목적으로 반영해야 한다. 서버 업로드 여부는 별도로 설명한다.
- IP·브라우저 및 광고 ID의 기능/보안 목적이 빠져 있을 수 있다. SDK 사업자의 항목·목적 표를 확보한 뒤 선택해야 한다.
- 대략적 위치를 광고 목적으로 선언하면서 서버 미전송으로 표시한 상태는 SDK 실제 동작과 대조가 필요하다. 게임 코드에 GPS 접근이 없다는 사실만으로 광고 SDK의 IP 지역 추정이 없다고 판단하지 않는다.
- Cloudflare 공식 정책상 **국외 이전 없음은 근거 부족**이다. 정확한 이전 국가/지역·보유기간을 확인해 신고와 개인정보처리방침을 함께 수정한다. 미국만 선택하고 다른 국가를 누락하거나, 불명확하다는 이유로 전 세계를 임의 선택하지 않는다.
- 게임 내 정책 링크는 `comino.app/girl-privacy`, LINE 콘솔은 `comino.co.jp/privacy`다. 동일한 서비스·채널별 수탁자와 광고 처리 설명이 있는지 확인하고 일치시킨 뒤 최종 배포한다.

이번 대조에서는 불완전한 신고를 다시 저장하거나 검증 요청하지 않았다. 이전 자동 승인 검토도
전송 경로가 검증되지 않은 '국외 이전 없음' 저장을 거절했다. 공식 SDK 원문을 별도 다운로드하려던
터미널 요청은 TLS 인증 오류로 실패했으므로 SDK 네트워크 감사를 완료했다고 보지 않는다.

배포 순서: 광고 ID 발급 → 실제 ID 적용 빌드 → 호스트 실기기 광고/보상 검증 →
SDK 처리 항목·국가·보유기간 대조 및 정책/신고 수정 → 파일 해시 확인 → Cloudflare 업로드 →
심사 의견 입력 및 검증 요청. 현재 호스트는 광고 연동 후보로 갱신하지 않았다.

심사 의견 초안:
> Landscape HTML5 action platformer. Free to play with interstitial and optional rewarded ads. No in-app purchases or external payments. Progress is saved locally. Rewarded stage assistance is granted only after the SDK reports reward receipt; no transferable currency is issued. Use left/right/jump controls. Settings include language, sound, and background motion.

참고: [원스토어 데이터 정의](https://onestore-dev.gitbook.io/dev/docs/apps/product/common-info/main-info/data),
[H5 광고 API](https://onestore-dev.gitbook.io/dev/tools/web-sdk/iaa),
[Cloudflare 개인정보처리방침](https://www.cloudflare.com/privacypolicy/).

## LINE 일본: 설정 완료와 LY 신청 준비

- 연락 이메일 `info@comino.co.jp`와 공개 회사 전화번호를 저장 후 확인했다.
  출처: [COMINO 사업자 공개 정보](https://www.comino.co.jp/tokushoho).
- Review: `https://neon-trickster-line-review.pages.dev/`, LIFF `2013068098-G3ngmSM6`.
- Published: `https://neon-trickster-line-published.pages.dev/`, LIFF `2013068099-c8HZItvJ`.
- 각기 별도 빌드·Cloudflare 프로젝트로 54개 파일 배포 성공. LINE 콘솔의 기본 샘플 URL을
  위 주소로 교체하고 저장 결과를 확인했다. 두 원격 사이트의 일본어 메뉴/1단계 진입과
  관찰한 콘솔 오류 0건을 확인했다. LINE 앱 내 실기기 검증이나 인증·스토어 공개 완료는 아니다.
- LY 신청서에 공개 회사 정보·연락처·미디어명·대상 Endpoint·서비스 설명을 준비했다.
  신청서 입력은 임시 상태이며 제출하지 않았다. 별도 파일의 준비본도 보존한다.
- 필수 잔여: 대표자/신청자 후리가나, 국세청 회사정보 URL, 실제 월간 PV(없으면 사실대로),
  일본 지급 은행·지점·종류·7자리 계좌·카타카나 명의. 계좌는 공개 Git에 기록하지 않는다.
- 새 법적 동의 2건: 구 약관 및 계약의 2027-01-31 종료, 새 규약과 계약기간
  2027-02-01~익년 3월 말 조항. 원문 검토 후 최종 신청 시 사용자의 별도 동의가 필요하다.
- 파트너 심사 → 사이트 심사 → 광고 태그 발급/구현 → 실기기 광고 검증이 남아 있다.
  LINE에는 외부 AdMob 태그를 넣지 않는다.

[LY 신청](https://form-business.yahoo.co.jp/claris/enqueteForm?inquiry_type=publisher_pn_application),
[새 규약](https://www.lycbiz.com/sites/default/files/media/jp/terms-and-policies/pdf/ly/partner_network_terms.pdf),
[구 약관](https://www.lycbiz.com/sites/default/files/media/jp/terms-and-policies/pdf/ly-ads/ly_ads_partner_network_terms_of_use.pdf).

## 토스 한국: 보유 서류 판정과 제출 순서

`doc` 폴더에는 한국 사업자등록증·통신판매업 신고증·일본 법인등기·여권이 있다.
**게임물제작업 신고/등록증, 이 게임의 GCRB/GRAC 등급분류증명서, 별도 서명 이미지는 없다.**
사업자등록증의 게임개발 업종 표시는 게임물제작업 등록증을 대체하지 않는다.
통신판매업 신고증도 대체하지 않는다. 여권 서명을 추출해 사용하지 않는다.

현재 콘솔은 스토어 링크(앱스토어·플레이스토어·MS 스토어·원스토어) 또는
GCRB/GRAC 증명서를 요구한다. GetApps 심사 제출만으로 이 요건 충족을 주장하지 않는다.
원스토어 IARC UUID는 이번 2026년 게임의 국내 등급분류번호 입력값으로 임의 대체하지 않는다.

1. 게임물제작업 등록증/신고번호 확보(기존 발급본이 있다면 해당 자료 확인).
2. 원스토어 출시 후 공개 링크와 GRAC 자체등급분류 조회 결과를 대조하거나 국내 등급분류증명서를 확보.
3. 사업자/게임등록자 명의 일치 확인. 스토리게임즈와 COMINO 명의 차이를 임의 동일시하지 않는다.
   다른 경우 토스 안내에 따른 사유와 적합한 증빙이 필요하다.
4. GRAC 등록자명·자체등급사업자·일자·번호·이용등급·내용정보를 원문대로 입력.
5. 대표자가 제공한 사인/인감 이미지와 주요화면 두 쌍 첨부.
   등급 받은 배포판과 토스 실기기에서 각각 같은 장면을 촬영해야 한다.
6. 실제 광고 SDK ID 반영한 새 AIT 업로드 및 가로 진입/종료·광고·보상 확인 후 최종 검토 요청.

현재 자산은 웹 빌드 캡처이며, 토스 실기기나 등급 받은 배포판의 증거로 가장하지 않는다.
콘솔의 인허가 완료 체크 상태가 보유 증빙을 입증하지 않으므로 최종 제출 전 실제 서류와 재대조한다.

공식 안내: [토스 자체등급분류 정보 입력](https://toss.im/apps-in-toss/blog/self-rated_game_distribution).
등급분류 조회 누락 시 게임명·조회 기간을 확인하고, 계속 없으면 GRAC 확인이 필요하다.
2019년 이전 구글 게임의 Certificate ID 예외는 이 게임에 적용되지 않는다.

## 원스토어 인앱상품 추가 등록

사용자 승인 후 관리형 상품 com.interest.neontrickster.removeads(콘솔 번호 0920130760)를 등록했다. 제목은 '강제 광고 영구 제거', 기본 세전 KRW 3,000, 한국 소비자가 KRW 3,300(VAT 10%)를 저장된 상세 화면에서 확인했다. Web 상태는 등록중이다. 선택형 보상 광고는 유지하는 상품 기획이다. 콘솔 상품 등록만 완료했으며 ONE 결제·영수증 검증·복원·취소/환불·권한 회수 및 광고 제거 동작은 미구현/미검증이다. 출시 전에 IARC 구매 관련 응답도 실제 구현과 대조해야 한다.


## 후속 진행 — 2026-12-09

LINE MINI App 인증 심사를 요청했고 콘솔 Review requested 및 2026/12/09 00:14:12를 확인했다(콘솔 시간대 미표시). 제출 의견에 현재 광고·결제 미활성화와 LY 신청 후 광고 업데이트 계획을 명시했다. LY 신청 폼은 3/3 완료와 담당자 후속 연락 안내를 확인했으며, 정확한 제출 시각·입력 내용은 이번에 확인하지 않았다. 기존 '신청 준비 중' 기록보다 이 관찰 결과가 최신이다.

원스토어는 검증중이며 두 광고 ID는 발급 처리중이다. 로컬 54개 파일 후보를 다시 빌드하고 manifest 해시 대조·host-mocked smoke(3초 idle/6초 input)를 통과했다. 후보 ZIP은 artifacts/channels/onestore/release-preparation에 보존했으며 공개 호스트는 변경하지 않았다. 서버용 V7 영수증 조회·구매확인 모듈 및 모의 테스트 8개를 추가했으나 사용자 인증·주문원장·PNS·환불·복원·실 API 연동·서버 배포는 미완료다. 결제는 여전히 비활성 상태다.

토스는 기존 로그인 탭에서 광고 페이지로 이동했으나 브라우저 연결 시간초과로 광고 상태 재확인에 실패했다. 이전 발급대기 상태를 완료로 변경하지 않았고 서류 부족 상태도 유지한다.


## 토스 광고 재시도 및 보고 정정 — 2026-12-09

Chrome 연결이 복구되어 광고 그룹 3개의 상세를 열었다. 공식 SDK 문서는 콘솔 adGroupId를 그대로 loadFullScreenAd/showFullScreenAd에 넘기도록 하며 별도 SDK ID는 없다. 이전 보고의 '별도 SDK ID 발급 대기'는 잘못된 전제였다. 실제 광고 운영 가능·재고 확보를 확인한 것은 아니다. 개발 테스트는 실 광고 ID가 아닌 공식 테스트 ID를 써야 하며, 토스 Sandbox 앱은 광고를 지원하지 않으므로 콘솔 QR을 사용한다.

기본 로컬 광고 설정을 공식 테스트 ID로 바꾸고 회귀 16개·타입·콘텐츠 검사와 토스 프로덕션 웹/AIT 패키징을 통과했다. 생성된 웹 JS에서 테스트 ID 세 값을 확인했다. 테스트 광고 버전 20261209-3을 콘솔에 등록했고 서버 빌드를 기다린다. 국내 등급·게임물제작업·서명 서류 미비는 계속 남아 있으며 doc 폴더에 신규 증빙은 없다. 이번 업로드는 심사 제출이나 정식 출시가 아니다.


토스 20261209-3 서버 빌드 완료 후 검토 필요 상태와 테스트 버튼을 확인했고, 해당 버전 테스트 QR을 열었다. 광고 실기기 검증은 아직 사용자 확인 전이다. 원스토어 광고 지면은 새로고침 후에도 발급 처리중, LINE changelog 최신은 Review requested, GetApps는 Review in progress로 확인했다. 새 국내 증빙은 doc 폴더에 추가되지 않았다.


## 당일 추가 준비 완료 — 2026-12-09

토스 광고 그룹을 순차 로드하고 같은 테스트 보상형 ID의 캐시를 공유하도록 수정했다. 로딩 제한은 공식 SDK 네트워크 제한 60초보다 긴 65초로 조정했다. 플랫폼 회귀 검사 24개, 타입·콘텐츠·traversal 검사, 프로덕션 빌드와 AIT 패키징을 통과했다. 실제 GameScene + 모의 SDK 실행에서 광고 중 오디오 정지, earned 이후 dismissed에서만 보상 지급, 중도 종료 시 보상 없음, 복귀·입력 및 런타임 오류 0건을 확인했다. 모의 SDK 결과이며 실제 광고 재생 증거는 아니다.

토스 20261209-4 업로드와 서버 빌드 완료(검토 필요)를 확인하고 최신 QR을 열었다. deploymentId는 channels/toss/registration.json에 기록했다. 공식 테스트 ID가 들어 있는 실기기 검증용이며 수익 광고 운영판/심사 제출판이 아니다. 실기기 광고 재생과 국내 등급·게임물제작업·대표자 서명 증빙이 남았다.

원스토어 서버는 V7 영수증 확인·구매확인에 더해 SQLite 영구 주문원장, AES-256-GCM 토큰 저장, 구매자 격리, 복원 재조회 및 확인된 환불의 영구 회수 방어를 구현했다. PNS의 SHA512withRSA 서명과 앱/상품/환경/마켓 검증 모듈도 추가했다. 서버 모의 테스트 총 17개 통과. 실제 결제·배포된 API·사용자 인증·PNS 처리 엔드포인트·환불 폴링은 아직 없으며 게임 결제를 활성화하지 않았다. 준비 순서는 server/onestore/DEPLOYMENT.md에 기록했다.

원스토어 검증중·광고 ID 발급 처리중, LINE Review requested 및 LY 신청 완료 후 심사/광고 태그 대기, GetApps Review in progress 상태다. 현재 원스토어 심사 호스트는 유지했다. 광고가 없는 제출 빌드를 수익화 준비 완료로 간주하거나 승인 즉시 수동 공개하지 않는다. 샤오미는 기존 자동 공개 설정으로 심사 결과를 기다린다. 광고/결제 실제 검증과 각 플랫폼 외부 심사·발급을 로컬 검사로 대체하지 않는다.

## 토스 건너뛰기 광고 로딩 복구 — 2026-12-09

사용자가 20261209-4에서 광고 하나는 재생됐고 스테이지 건너뛰기는 로딩 화면에 머문다고 보고했다. 광고 전체 실기기 검증 완료로 처리하지 않는다. 실제 기기 SDK 지연의 원인은 미확정이다.

기존 어댑터는 각 SDK load에 65초 제한만 두어 대기열의 앞선 load까지 누적 대기했다. 또한 SDK unsubscribe가 throw하면 Promise resolve 전에 탈출할 수 있었다. 전체 전면 대기(대기열 포함)를 12초로 제한하고 늦은 응답은 캐시에만 반영하며 광고를 자동 표시하지 않게 했다. 광고가 이미 열린 뒤에는 임의 timeout으로 게임을 재개하지 않는다. 로딩 실패 요청에서 자동 재로딩은 시작하지 않는다. cleanup 예외가 요청 완료를 막지 않도록 방어했다.

광고 단위 11개 및 플랫폼 회귀 총 27개 통과. 실제 GameScene + 모의 SDK로 미리보기 완료 이후 공유 보상형 로딩 지연, 건너뛰기 요청 종료 후 실패 패널/active=false, 늦은 callback에서 show 없음, 명시적 재시도·중도 종료 시 보상 없음을 확인했다. 모의 실행 오류 0건. 타입·콘텐츠·traversal 및 프로덕션/AIT 빌드 통과. 실제 토스 재시험은 필요하다.

복구 수정본 20261209-5 업로드 후 서버 빌드 완료(검토 필요)와 최신 테스트 QR을 확인했다. 새 deploymentId/해시는 channels/toss/registration.json에 기록했다. 사용자 실기기 재확인은 아직 없으며 adsDeviceVerified=false를 유지한다.
