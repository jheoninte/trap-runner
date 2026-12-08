param([string]$Toolchain = (Join-Path $env:TEMP 'voltarc-android-toolchain'), [string]$GradleCache = '', [switch]$Release)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$env:JAVA_HOME = Join-Path $Toolchain 'jdk/jdk-21.0.13.1+2'
$env:ANDROID_HOME = Join-Path $Toolchain 'sdk'
$env:ANDROID_USER_HOME = Join-Path $repo 'artifacts/channels/xiaomi/android-user'
$env:GRADLE_USER_HOME = if ($GradleCache) { $GradleCache } else { Join-Path $repo 'artifacts/channels/xiaomi/gradle-admob' }
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
if (!(Test-Path (Join-Path $env:ANDROID_HOME 'platforms/android-36/android.jar'))) { throw 'Android SDK 36 toolchain is required.' }
$project = Join-Path $repo 'channels/xiaomi'
$env:VITE_ADMOB_LIVE = if ($Release) { 'true' } else { 'false' }
& node (Join-Path $PSScriptRoot 'build-channel.mjs') xiaomi
if ($LASTEXITCODE -ne 0) { throw 'Xiaomi web build failed.' }
Push-Location $project
try {
  & node node_modules/@capacitor/cli/bin/capacitor sync android
  if ($LASTEXITCODE -ne 0) { throw 'Capacitor sync failed.' }
  $sdkPath = ($env:ANDROID_HOME.Replace('\', '/')).Replace(':', '\:')
  Set-Content -LiteralPath 'android/local.properties' -Value "sdk.dir=$sdkPath" -Encoding ascii
  Push-Location android
  try {
    $buildTask = if ($Release) { 'assembleRelease' } else { 'assembleDebug' }
    & .\gradlew.bat --no-daemon --console=plain $buildTask
    if ($LASTEXITCODE -ne 0) { throw 'Android debug build failed.' }
  } finally { Pop-Location }
  if ($Release) {
    Copy-Item -LiteralPath 'android/app/build/outputs/apk/release/app-release-unsigned.apk' -Destination (Join-Path $repo 'artifacts/channels/xiaomi/neon-trickster-release-unsigned.apk') -Force
  } else {
    Copy-Item -LiteralPath 'android/app/build/outputs/apk/debug/app-debug.apk' -Destination (Join-Path $repo 'artifacts/channels/xiaomi/neon-trickster-debug.apk') -Force
  }
} finally { Pop-Location }
