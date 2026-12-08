import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync, copyFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { resolve } from 'node:path';

// Packages the existing integration candidate; never deploys or submits it.
const root = resolve(import.meta.dirname, '..');
const read = path => readFileSync(resolve(root, path), 'utf8').replace(/^\uFEFF/, '');
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const inventory = (directory, relative = '') => readdirSync(resolve(directory, relative)).sort().flatMap(name => {
  const path = relative ? `${relative}/${name}` : name;
  const file = resolve(directory, path);
  return statSync(file).isDirectory() ? inventory(directory, path)
    : [{ path, bytes: statSync(file).size, sha256: hash(readFileSync(file)) }];
});
const registration = JSON.parse(read('channels/onestore/registration.json'));
const manifest = JSON.parse(read('artifacts/channels/onestore/build-manifest.json'));
const webRoot = resolve(root, 'artifacts/channels/onestore/web');
const files = inventory(webRoot);
if (manifest.channel !== 'onestore') throw new Error('Wrong channel manifest');
if (files.length !== manifest.files.length || files.some(file => !manifest.files.some(expected =>
  expected.path === `web/${file.path}` && expected.sha256 === file.sha256))) {
  throw new Error('Build does not match its manifest; run build:onestore again');
}
const blocked = [];
if (!registration.adsIntegrated) blocked.push('Production ad IDs must be applied and an ads-enabled build deployed');
if (!registration.adsDeviceVerified) blocked.push('Real ONE store interstitial/rewarded receipt tests are missing');
if (!registration.inAppProduct?.purchaseIntegrationComplete) blocked.push('Remove-ads purchase requires server receipt validation, acknowledgement, restoration and refund handling');
if (!registration.inAppProduct?.devicePurchaseVerified) blocked.push('Sandbox purchase, restore, interruption and refund tests are missing');
if (registration.inAppProduct?.iarcPurchaseDisclosureReviewRequired) blocked.push('Recheck IARC purchase disclosure against the final purchasing build');
const destination = resolve(root, 'artifacts/channels/onestore/release-preparation');
mkdirSync(destination, { recursive: true });
const sourceFiles = ['src', 'channels/onestore'].flatMap(folder => inventory(resolve(root, folder))
  .map(file => ({ ...file, path: `${folder}/${file.path}` })));
const record = {
  status: blocked.length ? 'blocked-integration-candidate' : 'manual-review-required',
  releaseReady: false,
  preparedAt: new Date().toISOString(),
  productId: registration.productId,
  webAid: registration.webAid,
  sourceFingerprint: hash(JSON.stringify(sourceFiles)),
  buildTimestamp: manifest.builtAt,
  files,
  blockers: blocked,
  basicInfo: { disposition: 'User requested keeping the saved console fields unchanged', independentlyVerified: false },
  neverVerifiedByThisScript: ['host/device acceptance', 'legal declaration accuracy', 'store approval', 'production purchases'],
};
writeFileSync(resolve(destination, 'readiness.json'), JSON.stringify(record, null, 2) + '\n');
copyFileSync(resolve(root, 'docs/ONESTORE_RELEASE_RUNBOOK.md'), resolve(destination, 'RUNBOOK.md'));
console.log(JSON.stringify({ status: record.status, fileCount: files.length,
  bytes: files.reduce((sum, file) => sum + file.bytes, 0), blockers: blocked }, null, 2));
