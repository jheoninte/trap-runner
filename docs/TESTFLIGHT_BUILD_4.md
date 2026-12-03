# TestFlight 1.0 (4)

Deployment date: 2026-12-03 (JST). Recorded on 2026-12-04.

- App: Neon Trickster, App Store Connect ID `6842249260`.
- Source: `ios-casual`, commit `83d4eb9`.
- Bundle ID: `com.interest.neontrickster`.
- Build ID: `fa697564-b841-4980-a3d9-6dbb961421f4`.
- Upload succeeded at 19:41 JST. Apple processing completed.
- Internal group includes build 1.0 (4), with Testing status and 90 days remaining when checked.
- The existing single internal tester was retained. Invitation accepted; previous build 1.0 (3) installed. Build 4 is available through the same group.
- Automatic distribution of Xcode builds remains enabled. No additional testers were added.

## Validation

- Clean npm dependency installation and `npm run check:release` passed.
- Capacitor web assets copied; Firebase resources prepared and validated.
- CocoaPods installation and `npm run mac:check` passed.
- Release archive and strict code signature verification passed.
- All 49 archived web files matched the validated dist files.
- Firebase configuration and privacy manifest were included.
- Build number 4 was supplied as a build override; source project version settings were not changed.
- Default test ads retained. No App Store review submission or production release performed.

## Service integration audit

AdMob application ID and all four ad unit IDs matched console registration. Firebase reported the iOS app linked to AdMob. The European consent message was published. Firebase project, bundle ID, app ID and App Store ID matched the local configuration. GA4 property `566993221` and iOS stream `16467665319` matched the Firebase application.

GA4 showed no data received in the preceding 48 hours. Analytics collection defaults to off and is enabled only after user consent. Native event delivery in DebugView was not verified. AdMob still required app review/store linkage and displayed an AdSense payment-account warning.

Real-device gameplay, performance, ad presentation, StoreKit purchase/restore and Analytics event receipt remain unverified in this deployment.

[Build in App Store Connect](https://appstoreconnect.apple.com/apps/6842249260/testflight/ios/fa697564-b841-4980-a3d9-6dbb961421f4)

Local archives, logs, Firebase configuration files and signing materials remain excluded from Git. Tester contact details are not recorded in this document.
