param([string]$Toolchain = (Join-Path $env:TEMP 'voltarc-android-toolchain'), [string]$JavaHome = '', [switch]$SkipWeb, [switch]$Debug)
$ErrorActionPreference = 'Stop'
$repo = Split-Path $PSScriptRoot -Parent
$bundledJava = Join-Path $Toolchain 'jdk/jdk-21.0.13.1+2'
if ($JavaHome) { $env:JAVA_HOME = $JavaHome }
elseif (Test-Path (Join-Path $bundledJava 'bin/java.exe')) { $env:JAVA_HOME = $bundledJava }
elseif (!(Test-Path "$env:JAVA_HOME/bin/java.exe")) {
  $installedJava = Get-ChildItem -LiteralPath 'C:/Program Files/Eclipse Adoptium' -Directory | Sort-Object Name -Descending | Select-Object -First 1
  if (!$installedJava) { throw 'JDK 17 or newer is required. Pass -JavaHome.' }
  $env:JAVA_HOME = $installedJava.FullName
}
$env:ANDROID_HOME = Join-Path $Toolchain 'sdk'
$env:ANDROID_USER_HOME = Join-Path $repo 'artifacts/channels/package/android-user'
$env:GRADLE_USER_HOME = Join-Path $repo 'artifacts/channels/xiaomi/gradle-admob'
$env:PATH = "$env:JAVA_HOME\bin;$env:PATH"
if (!$SkipWeb) {
  & node (Join-Path $PSScriptRoot 'build-package.mjs')
  if ($LASTEXITCODE -ne 0) { throw 'Package web build failed.' }
}
$project = Join-Path $repo 'channels/package/android'
$assets = Join-Path $project 'app/src/main/assets'
New-Item -ItemType Directory -Force -Path $assets | Out-Null
$webTarget = Join-Path $assets 'public'
$resolvedTarget = [IO.Path]::GetFullPath($webTarget)
if (!$resolvedTarget.StartsWith([IO.Path]::GetFullPath($project) + [IO.Path]::DirectorySeparatorChar)) { throw 'Assets target is outside the package project.' }
if (Test-Path $webTarget) { Remove-Item -LiteralPath $webTarget -Recurse -Force }
Copy-Item -LiteralPath (Join-Path $repo 'artifacts/channels/package/web') -Destination $webTarget -Recurse
# The offline Android edition must not show the HTML5 internet-access notice.
$indexPath = Join-Path $webTarget 'index.html'
$html = [IO.File]::ReadAllText($indexPath)
$html = [regex]::Replace($html, '<aside id="connection-notice"[\s\S]*?</aside>', '')
[IO.File]::WriteAllText($indexPath, $html, [Text.UTF8Encoding]::new($false))
$sdkPath = ($env:ANDROID_HOME.Replace('\', '/')).Replace(':', '\:')
Set-Content -LiteralPath (Join-Path $project 'local.properties') -Value "sdk.dir=$sdkPath" -Encoding ascii
Push-Location $project
try {
  $taskName = if ($Debug) { ':app:assembleDebug' } else { ':app:assembleRelease' }
  & .\gradlew.bat --offline --no-daemon --console=plain $taskName
  if ($LASTEXITCODE -ne 0) { throw 'Package APK build failed.' }
  $output = Join-Path $repo 'artifacts/channels/package/neon-trickster-package.apk'
  if ($Debug) {
    Copy-Item -LiteralPath 'app/build/outputs/apk/debug/app-debug.apk' -Destination $output -Force
  } else {
    $privateDir = Join-Path $repo 'artifacts/channels/package/private-signing'
    New-Item -ItemType Directory -Force -Path $privateDir | Out-Null
    $keyFile = Join-Path $privateDir 'package-release.jks'
    $passwordFile = Join-Path $privateDir 'password.txt'
    if (!(Test-Path $keyFile)) {
      if (Test-Path $passwordFile) { throw 'Signing password exists without its key. Recover the key before rebuilding.' }
      $randomBytes = New-Object byte[] 48
      $rng = [Security.Cryptography.RandomNumberGenerator]::Create()
      $rng.GetBytes($randomBytes); $rng.Dispose()
      [IO.File]::WriteAllText($passwordFile, [Convert]::ToBase64String($randomBytes), [Text.UTF8Encoding]::new($false))
      & "$env:JAVA_HOME/bin/keytool.exe" -genkeypair -keystore $keyFile -storetype JKS -alias package -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Neon Trickster Package, O=Game Studio, C=KR' -storepass:file $passwordFile -keypass:file $passwordFile
      if ($LASTEXITCODE -ne 0) { throw 'Release signing key generation failed.' }
    }
    $buildTools = Join-Path $env:ANDROID_HOME 'build-tools/36.0.0'
    $aligned = Join-Path $repo 'artifacts/channels/package/package-aligned.apk'
    & "$buildTools/zipalign.exe" -f -p 4 'app/build/outputs/apk/release/app-release-unsigned.apk' $aligned
    if ($LASTEXITCODE -ne 0) { throw 'APK alignment failed.' }
    & "$buildTools/apksigner.bat" sign --ks $keyFile --ks-key-alias package --ks-pass "file:$passwordFile" --out $output $aligned
    if ($LASTEXITCODE -ne 0) { throw 'APK signing failed.' }
    & "$buildTools/apksigner.bat" verify $output
    if ($LASTEXITCODE -ne 0) { throw 'APK signature verification failed.' }
  }
} finally { Pop-Location }
