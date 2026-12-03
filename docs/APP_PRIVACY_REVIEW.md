# 출시 전 개인정보 공개 확인

정책 URL은 사용자가 제공한 `https://www.comino.app/girl-privacy`를 사용한다. App Store의 정책 URL은 저장했지만 데이터 수집 라벨은 게시하지 않았다.

현재 구현은 Firebase Analytics를 기본 비활성화하고, 게임 설정에서 사용자가 별도로 켠 경우에만 플레이 이벤트를 전송한다. 사용자 ID·이메일·광고 개인화 동의를 분석 이벤트에 연결하지 않으며 Analytics의 IDFA 지원 없는 의존성을 선택했다. AdMob 요청은 UMP가 요청을 허용한 뒤에만 수행하고 NPA를 지정한다. ATT 요청 코드는 호출하지 않는다.

App Privacy를 ‘데이터 수집 안 함’으로 신고하면 안 된다. 선택 수집과 광고 SDK의 수집도 고려해야 한다. Mac 실기기 검수에서 다음 자료와 최종 SDK 설정을 대조해 Apple의 사용 데이터·식별자·광고 데이터·진단·구매 정보 등의 해당 여부와 이용 목적을 결정한다.

- Google Mobile Ads SDK 공개: https://developers.google.com/admob/ios/privacy/data-disclosure
- Firebase Apple 데이터 수집: https://firebase.google.com/support/privacy
- 실제 포함된 각 네이티브 SDK의 PrivacyInfo.xcprivacy와 Xcode Privacy Report

유럽 메시지는 Neon Trickster 전용으로 게시했고 모든 대상 지역에 거부 선택지를 제공한다. 앱 안의 ‘광고 개인정보 설정’에서 UMP 개인정보 옵션을 다시 연다. 미국 주 규제에 적용할 메시지/처리 설정도 출시 지역과 운영 설정에 맞게 최종 검토한다. 기존 AdMob 계정의 다른 앱 설정은 바꾸지 않는다.

2026-12-03 콘솔 재조회 시 연령 등급은 4+ / 대한민국 전체로 저장되어 있었다. 이 작업에서 새 등급을 제출하지 않았다. 반복되는 만화적 사망·함정 표현이 최종 콘텐츠 설문과 맞는지 출시 전에 검토한다.

정책 문서가 Neon Trickster, INTEREST LLC., AdMob 및 선택형 Google Analytics의 실제 이용을 설명하는지도 최종 확인한다. 이 문서는 심사 공개를 대신하는 법적 선언이 아니다.
