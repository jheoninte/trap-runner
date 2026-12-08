param([string]$Toolchain = (Join-Path $env:TEMP 'voltarc-android-toolchain'), [string]$InputApk = '', [string]$OutputApk = '')
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$out = Join-Path $repo 'artifacts/channels/xiaomi'
$signing = Join-Path $out 'signing'
New-Item -ItemType Directory -Path $signing -Force | Out-Null
$keystore = Join-Path $signing 'neon-trickster-release.jks'
$credentialFile = Join-Path $signing 'release-password.dpapi.xml'
$keytool = Join-Path $Toolchain 'jdk/jdk-21.0.13.1+2/bin/keytool.exe'
$env:JAVA_HOME = Join-Path $Toolchain 'jdk/jdk-21.0.13.1+2'
$signer = Join-Path $Toolchain 'sdk/build-tools/36.0.0/apksigner.bat'
if ((Test-Path $keystore) -and !(Test-Path $credentialFile)) { throw 'Existing signing key has no local credential. Refusing to replace it.' }
if (!(Test-Path $keystore)) {
  if (Test-Path $credentialFile) { throw 'Credential exists without signing key. Restore the key before continuing.' }
  $bytes = [byte[]]::new(32)
  [Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
  $password = [Convert]::ToBase64String($bytes)
  $secret = ConvertTo-SecureString $password -AsPlainText -Force
  [pscredential]::new('neon-trickster', $secret) | Export-Clixml -LiteralPath $credentialFile
  $env:NEON_ANDROID_KEY_PASSWORD = $password
  & $keytool -genkeypair -keystore $keystore -storetype JKS -alias neon-trickster -keyalg RSA -keysize 4096 -validity 10000 -dname 'CN=Neon Trickster, O=COMINO, C=JP' -storepass:env NEON_ANDROID_KEY_PASSWORD -keypass:env NEON_ANDROID_KEY_PASSWORD
  if ($LASTEXITCODE -ne 0) { throw 'Signing key creation failed; preserve files and inspect before retrying.' }
}
try {
  $credential = Import-Clixml -LiteralPath $credentialFile
  $env:NEON_ANDROID_KEY_PASSWORD = $credential.GetNetworkCredential().Password
  if (!$InputApk) { $InputApk = Join-Path $out 'neon-trickster-release-unsigned.apk' }
  if (!$OutputApk) { $OutputApk = Join-Path $out 'neon-trickster-release.apk' }
  & $signer sign --ks $keystore --ks-key-alias neon-trickster --ks-pass env:NEON_ANDROID_KEY_PASSWORD --key-pass env:NEON_ANDROID_KEY_PASSWORD --out $OutputApk $InputApk
  if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
  & $signer verify --verbose --print-certs $OutputApk
  if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
} finally {
  Remove-Item Env:NEON_ANDROID_KEY_PASSWORD -ErrorAction SilentlyContinue
  $password = $null
  $credential = $null
}
