param(
  [Parameter(Mandatory=$true)][string]$SourceDirectory,
  [string]$DataDirectory = (Join-Path $env:LOCALAPPDATA 'BookingSystemPresentation20261203')
)
$ErrorActionPreference = 'Stop'
$repositoryRoot = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot '../..'))
$sourcePath = (Resolve-Path -LiteralPath $SourceDirectory).ProviderPath
$sourceItem = Get-Item -LiteralPath $sourcePath
if ($sourceItem.Parent.FullName -ne $repositoryRoot -or $sourceItem.Name -notmatch '^firebase-export-[a-zA-Z0-9]+$') {
  throw 'Only a Firebase temporary export in this presentation worktree may be recovered.'
}
if (-not (Test-Path -LiteralPath (Join-Path $sourcePath 'firebase-export-metadata.json'))) {
  throw 'Export metadata is missing; preserving all files.'
}
$dataRoot = [IO.Path]::GetFullPath($DataDirectory)
$destinationPath = [IO.Path]::GetFullPath((Join-Path $dataRoot 'export'))
$archivePath = [IO.Path]::GetFullPath((Join-Path $dataRoot ('export-backup-' + [DateTime]::UtcNow.Ticks)))
$recoveredPath = [IO.Path]::GetFullPath((Join-Path $repositoryRoot ('emulator-data/recovered-' + $sourceItem.Name)))
if (-not $destinationPath.StartsWith($dataRoot + '\') -or -not $archivePath.StartsWith($dataRoot + '\') -or -not $recoveredPath.StartsWith($repositoryRoot + '\')) {
  throw 'Unexpected recovery paths; preserving all files.'
}
New-Item -ItemType Directory -Path $dataRoot -Force | Out-Null
if (Test-Path -LiteralPath $destinationPath) {
  Move-Item -LiteralPath $destinationPath -Destination $archivePath
}
New-Item -ItemType Directory -Path $destinationPath | Out-Null
Get-ChildItem -LiteralPath $sourcePath -Force | ForEach-Object {
  Copy-Item -LiteralPath $_.FullName -Destination $destinationPath -Recurse
}
$sourceFiles = @(Get-ChildItem -LiteralPath $sourcePath -File -Recurse)
foreach ($sourceFile in $sourceFiles) {
  $relativePath = $sourceFile.FullName.Substring($sourcePath.Length + 1)
  $copiedFile = Join-Path $destinationPath $relativePath
  if ((Get-FileHash -LiteralPath $sourceFile.FullName).Hash -ne (Get-FileHash -LiteralPath $copiedFile).Hash) {
    throw 'Copied snapshot mismatch; original export and previous backup remain preserved.'
  }
}
if (Test-Path -LiteralPath $recoveredPath) { throw 'Recovered archive already exists; no overwrite performed.' }
New-Item -ItemType Directory -Path (Split-Path -Parent $recoveredPath) -Force | Out-Null
Move-Item -LiteralPath $sourcePath -Destination $recoveredPath
Write-Output "Snapshot recovered and verified ($($sourceFiles.Count) files). Restart imports $destinationPath."
Write-Output "Previous snapshot, when present: $archivePath. No emulator data was reset."
