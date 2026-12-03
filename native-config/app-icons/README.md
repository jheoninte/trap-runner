# 사용자 제공 앱 아이콘

2026-12-03 사용자가 제공한 `ネオン回路を駆けるロボットヒーロー.zip`의 크기별 PNG와 카탈로그를 보관한다.

- `source.png`: 함께 제공한 1254×1254 RGB 원본.
- `apple-devices/AppIcon.appiconset/`: 제공된 Apple 전체 크기와 Contents.json.
- `apple-devices/Messages Icon.stickersiconset/`: 제공된 메시지용 아이콘.
- `android/`: 제공된 Android 크기별 아이콘과 설정. 현재 iOS 프로젝트에서는 사용하지 않는다.
- 활성 iOS 카탈로그: `ios/App/App/Assets.xcassets/AppIcon.appiconset/`의 iOS 16개 크기. Mac/watchOS 슬롯은 원본 폴더에 보존한다.
- 웹 아이콘: `public/icons/`의 192px favicon과 180px Apple touch icon.

`python tools/build_ios_assets.py`를 실행하면 준비된 iOS PNG를 바이트 변경 없이 다시 복사한다. iOS Contents.json은 제공된 카탈로그에서 iOS 슬롯만 선택한다. 기존 실행 화면 생성은 유지하며 아이콘을 새로 그리거나 확대·자르지 않는다.
