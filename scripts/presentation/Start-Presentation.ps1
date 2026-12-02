param(
  [ValidateSet('emulators','app','seed')][string]$Mode = 'app',
  [string]$NodeExecutable = 'node',
  [string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'BookingSystemPresentation20261203')
)
$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
Set-Location -LiteralPath $repositoryRoot
# Process-only variables; never read service accounts or copy production configuration.
$allowedEnvironment = @('PATH','SYSTEMROOT','WINDIR','APPDATA','LOCALAPPDATA','USERPROFILE','USERNAME','USERDOMAIN','HOMEDRIVE','HOMEPATH','HOME','COMSPEC','PATHEXT','PROGRAMFILES','PROGRAMFILES(X86)','PROGRAMDATA','ALLUSERSPROFILE','NUMBER_OF_PROCESSORS','OS','JAVA_HOME','SYSTEMDRIVE','PROCESSOR_ARCHITECTURE','PSMODULEPATH','TEMP','TMP')
Get-ChildItem Env: | Where-Object { $_.Name -notin $allowedEnvironment } | ForEach-Object { Remove-Item -LiteralPath ('Env:'+$_.Name) }
$env:GCLOUD_PROJECT = 'demo-booking-system'
$env:GOOGLE_CLOUD_PROJECT = $env:GCLOUD_PROJECT
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:58763'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:59763'
$env:FIREBASE_STORAGE_EMULATOR_HOST = '127.0.0.1:59863'
$env:VITE_USE_EMULATORS = 'true'
$env:VITE_FIREBASE_PROJECT_ID = $env:GCLOUD_PROJECT
$env:VITE_FIREBASE_API_KEY = 'demo-api-key'
$env:VITE_FIREBASE_APP_ID = 'demo-app-id'
$env:VITE_FIREBASE_AUTH_DOMAIN = 'demo-booking-system.firebaseapp.com'
$env:VITE_FIREBASE_STORAGE_BUCKET = 'demo-booking-system.appspot.com'
$env:VITE_FIREBASE_MESSAGING_SENDER_ID = 'demo-sender'
$env:VITE_RECAPTCHA_SITE_KEY = '6LeIxAcTAAAAAJcZVRqyHh71UMIEGNQ_MXjiZKhI'
$resolvedNode = (Get-Command $NodeExecutable -ErrorAction Stop).Source
$env:PATH = ([IO.Path]::GetDirectoryName($resolvedNode)) + ';' + $env:PATH
New-Item -ItemType Directory -Path $DataDirectory -Force | Out-Null
$env:PRESENTATION_CACHE_DIRECTORY = Join-Path $DataDirectory 'vite-cache'
$npmCommand = 'C:/Program Files/nodejs/node_modules/npm/bin/npm-cli.js'
if (-not (Test-Path -LiteralPath $npmCommand)) { throw 'npm CLI path unavailable; install Node/npm or adapt this tool path for your machine.' }
if ($Mode -eq 'emulators') {
  foreach ($ownedPort in @(59763,58763,58963,59863,55363,54763,54863,54963)) {
    if (Get-NetTCPConnection -State Listen -LocalPort $ownedPort -ErrorAction SilentlyContinue) { throw "Port $ownedPort is occupied; no existing service was stopped." }
  }
  & $resolvedNode $npmCommand --prefix functions run build
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  $arguments = @('emulators:start','--project',$env:GCLOUD_PROJECT,'--config','firebase.presentation.json','--only','auth,firestore,storage,functions','--export-on-exit',(Join-Path $DataDirectory 'export'))
  if (Test-Path -LiteralPath (Join-Path $DataDirectory 'export/firebase-export-metadata.json')) { $arguments += @('--import',(Join-Path $DataDirectory 'export')) }
  & $resolvedNode 'node_modules/firebase-tools/lib/bin/firebase.js' @arguments
  exit $LASTEXITCODE
}
if ($Mode -eq 'seed') {
  $seedMarker = Join-Path $DataDirectory 'canonical-fixtures-created.txt'
  if (Test-Path -LiteralPath $seedMarker) { throw 'Fixtures already created in this private data directory; do not overwrite presentation progress.' }
  & $resolvedNode 'node_modules/tsx/dist/cli.mjs' 'scripts/seed-emulator.ts'
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  & $resolvedNode 'node_modules/tsx/dist/cli.mjs' 'scripts/seed-presentation.ts'
  if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }
  [IO.File]::WriteAllText($seedMarker,'Local canonical fixtures created. Preserve emulator export for later sessions.')
  exit 0
}
$env:BOOKING_PRESENTATION = 'true'
& $resolvedNode 'node_modules/vite/bin/vite.js' --mode presentation
exit $LASTEXITCODE
