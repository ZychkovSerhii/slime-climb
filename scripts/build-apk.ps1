# Local debug APK build (CI is unavailable). Usage: npm run apk
# Output: apk\slime-climb-<branch>-<sha>[-dirty].apk
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
Set-Location $root

# Gradle 8.14 не запускається на Java 25 («Unsupported class file major version 69»), а JBR Android Studio
# з листопада 2026 — саме 25. Тож спершу JDK 21 з ~/.jdks (його ставить Studio), інакше — JBR Studio.
if (-not $env:JAVA_HOME) {
  $jdk21 = Get-ChildItem "$env:USERPROFILE\.jdks" -Directory -Filter '*21*' -ErrorAction SilentlyContinue |
    Sort-Object Name -Descending | Select-Object -First 1
  $env:JAVA_HOME = if ($jdk21) { $jdk21.FullName } else { 'C:\Program Files\Android\Android Studio\jbr' }
}
Write-Output "JAVA_HOME: $env:JAVA_HOME"

# Коміт збірки в статистику забігів (vite.config.js -> __BUILD__); без нього APK писав би 'dev', як dev-сервер.
# Незакомічені зміни в мітку не потрапляють — збирай APK з чистого дерева, щоб мітка означала саме цей код.
$env:BUILD_SHA = (git rev-parse HEAD).Trim()

npm run android:sync
if ($LASTEXITCODE -ne 0) { throw "android:sync failed ($LASTEXITCODE)" }

Push-Location android
try {
  .\gradlew.bat assembleDebug --console=plain
  if ($LASTEXITCODE -ne 0) { throw "gradle assembleDebug failed ($LASTEXITCODE)" }
} finally { Pop-Location }

$branch = (git rev-parse --abbrev-ref HEAD).Trim() -replace '[\\/]', '-'
$sha = (git rev-parse --short HEAD).Trim()
$dirty = if (git status --porcelain) { '-dirty' } else { '' }

$outDir = Join-Path $root 'apk'
New-Item -ItemType Directory -Force $outDir | Out-Null
$out = Join-Path $outDir "slime-climb-$branch-$sha$dirty.apk"
Copy-Item 'android\app\build\outputs\apk\debug\app-debug.apk' $out -Force
Write-Output "APK: $out"
