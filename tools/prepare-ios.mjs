import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import plist from 'plist';
import xcode from 'xcode';

const root = fileURLToPath(new URL('../', import.meta.url));
const app = path.join(root, 'ios/App/App');
const infoPath = path.join(app, 'Info.plist');
const info = plist.parse(fs.readFileSync(infoPath, 'utf8'));
// Translations live in the web bundle, so declare them explicitly for iOS/App Store.
info.CFBundleDevelopmentRegion = 'en';
info.CFBundleLocalizations = Object.values(JSON.parse(fs.readFileSync(path.join(root, 'native-config/ios-localizations.json'), 'utf8')));
info.SKAdNetworkItems = JSON.parse(fs.readFileSync(path.join(root, 'native-config/skadnetworks.json'), 'utf8'))
  .map(SKAdNetworkIdentifier => ({ SKAdNetworkIdentifier }));
fs.writeFileSync(infoPath, plist.build(info));
const pbxPath = path.join(root, 'ios/App/App.xcodeproj/project.pbxproj');
const expected = {
  BUNDLE_ID: 'com.interest.neontrickster',
  PROJECT_ID: 'neon-trickster',
  GOOGLE_APP_ID: '1:642275746972:ios:90a776e3732808dac2f959',
};
const source = path.join(root, 'native-config/GoogleService-Info.plist');
const target = path.join(app, 'GoogleService-Info.plist');
let firebaseReady = false;
const candidate = fs.existsSync(source) ? source : target;
if (fs.existsSync(candidate)) {
  const values = plist.parse(fs.readFileSync(candidate, 'utf8'));
  for (const [key, value] of Object.entries(expected)) {
    if (values[key] !== value) throw new Error(`Firebase configuration mismatch: ${key}`);
  }
  if (!values.API_KEY) throw new Error('Firebase API_KEY missing from downloaded plist');
  if (source === candidate) fs.copyFileSync(source, target);
  firebaseReady = true;
}

const project = xcode.project(pbxPath);
project.parseSync();
const appGroup = project.findPBXGroupKey({ path: 'App' });
let group = project.findPBXGroupKey({ name: 'Resources' });
if (!group) {
  const resources = project.addPbxGroup([], 'Resources', '.');
  group = resources.uuid;
  project.addToPbxGroup({ fileRef: group, basename: 'Resources' }, appGroup);
}
// Older generated projects serialized a missing group path as the literal
// "undefined", causing Xcode to look in App/undefined for these resources.
project.pbxGroupByName('Resources').path = '"."';
const targetUUID = project.getFirstTarget().uuid;
// Preserve other entitlements; Game Center is required by the GameKit adapter.
const entitlementPath = path.join(app, 'App.entitlements');
const entitlements = fs.existsSync(entitlementPath) ? plist.parse(fs.readFileSync(entitlementPath, 'utf8')) : {};
entitlements['com.apple.developer.game-center'] = true;
fs.writeFileSync(entitlementPath, plist.build(entitlements));
for (const [key, configuration] of Object.entries(project.pbxXCBuildConfigurationSection())) {
  if (key.endsWith('_comment') || !configuration.buildSettings?.PRODUCT_BUNDLE_IDENTIFIER) continue;
  configuration.buildSettings.CODE_SIGN_ENTITLEMENTS = 'App/App.entitlements';
}
for (const name of ['PrivacyInfo.xcprivacy', ...(firebaseReady ? ['GoogleService-Info.plist'] : [])]) {
  if (!project.hasFile(name)) project.addResourceFile(name, { target: targetUUID }, group);
}
fs.writeFileSync(pbxPath, project.writeSync());

// Capacitor owns capacitor_pods; this subspec is intentionally outside that generated block.
const podfile = path.join(root, 'ios/App/Podfile');
let pods = fs.readFileSync(podfile, 'utf8');
if (!pods.includes("pod 'CapacitorFirebaseAnalytics/AnalyticsWithoutAdIdSupport'")) {
  pods = pods.replace('  # Add your Pods here', "  # Add your Pods here\n  pod 'CapacitorFirebaseAnalytics/AnalyticsWithoutAdIdSupport', :path => '../../node_modules/@capacitor-firebase/analytics'");
  fs.writeFileSync(podfile, pods);
}
console.log('iOS resources and Firebase Analytics (without IDFA) configured.');
if (!firebaseReady) {
  console.log('PENDING: download GoogleService-Info.plist into native-config/, then rerun npm run ios:prepare.');
  if (process.argv.includes('--release')) process.exitCode = 1;
} else console.log('Firebase client configuration validated and included in the app target.');
