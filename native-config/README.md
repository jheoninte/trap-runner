# Firebase iOS configuration

Download `GoogleService-Info.plist` for **Neon Trickster iOS** from the Firebase console:
https://console.firebase.google.com/u/4/project/neon-trickster/settings/general/ios:com.interest.neontrickster

Place the original file in this directory, then run `npm run ios:prepare`.
The file is excluded from Git and is copied into the Xcode target by the preparation script.
Do not use a service-account JSON key. The iOS app needs only this client configuration file.

Expected identifiers:

- `BUNDLE_ID`: `com.interest.neontrickster`
- `GOOGLE_APP_ID`: `1:642275746972:ios:90a776e3732808dac2f959`
- `PROJECT_ID`: `neon-trickster`
