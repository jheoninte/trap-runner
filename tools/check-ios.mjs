import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import plist from 'plist';
import { inspectIOSWebBundle } from './ios-web-bundle.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => fs.readFileSync(path.join(root, file), 'utf8');
const info = plist.parse(read('ios/App/App/Info.plist'));
const results = [];
const check = (name, ok) => { results.push(ok); console.log(`${ok ? 'OK' : 'PENDING'}: ${name}`); };
const webProblems = inspectIOSWebBundle(root);
check('iOS web bundle/audio match current source and build', webProblems.length === 0);
for (const problem of webProblems.slice(0, 6)) console.log(`  ${problem}`);
const localizations = Object.values(JSON.parse(read('native-config/ios-localizations.json')));
check(`App Store supported languages (${localizations.length})`,
  info.CFBundleDevelopmentRegion === 'en'
  && Array.isArray(info.CFBundleLocalizations)
  && info.CFBundleLocalizations.length === localizations.length
  && new Set(info.CFBundleLocalizations).size === localizations.length
  && localizations.every(locale => info.CFBundleLocalizations.includes(locale)));
check('AdMob app ID', info.GADApplicationIdentifier === 'ca-app-pub-6762072012517736~6973380996');
check('Landscape only', info.UISupportedInterfaceOrientations.every(value => value.includes('Landscape')));
check('Analytics opt-in default', info.FIREBASE_ANALYTICS_COLLECTION_ENABLED === false);
check('No Analytics IDFA collection', info.GOOGLE_ANALYTICS_IDFA_COLLECTION_ENABLED === false);
check('StoreKit plugin', read('native/neon-purchases/ios/Sources/NeonPurchasesPlugin.swift').includes('Transaction.currentEntitlements'));
check('Game Center entitlement', plist.parse(read('ios/App/App/App.entitlements'))['com.apple.developer.game-center'] === true);
check('Game Center signed target', read('ios/App/App.xcodeproj/project.pbxproj').includes('CODE_SIGN_ENTITLEMENTS = App/App.entitlements'));
check('Game Center native adapter', read('native/neon-game-center/ios/Sources/NeonGameCenterPlugin.swift').includes('GKAchievement.report'));
check('Game Center pod', read('ios/App/Podfile').includes("pod 'NeonTricksterGameCenter'"));
check('Firebase Analytics native dependency', read('ios/App/Podfile').includes('AnalyticsWithoutAdIdSupport'));
check('Signing team', read('ios/App/App.xcodeproj/project.pbxproj').includes('79978S7426'));
const firebasePath = path.join(root, 'ios/App/App/GoogleService-Info.plist');
let configOK = false;
if (fs.existsSync(firebasePath)) {
  const config = plist.parse(fs.readFileSync(firebasePath, 'utf8'));
  configOK = config.PROJECT_ID === 'neon-trickster'
    && config.BUNDLE_ID === 'com.interest.neontrickster'
    && config.GOOGLE_APP_ID === '1:642275746972:ios:90a776e3732808dac2f959' && !!config.API_KEY;
}
check('Firebase plist downloaded and validated', configOK);
console.log('Native compilation, CocoaPods resolution, StoreKit Sandbox and Firebase DebugView require macOS/Xcode.');
if (results.some(ok => !ok)) process.exitCode = 1;
