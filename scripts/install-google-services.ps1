# Copy google-services.json from Downloads (or custom path) into the Android app module.
param(
    [string]$SourcePath = "$env:USERPROFILE\Downloads\google-services.json"
)

$target = Join-Path $PSScriptRoot "..\DermaScan\app\google-services.json" | Resolve-Path -ErrorAction SilentlyContinue
if (-not $target) {
    $target = (Join-Path (Split-Path $PSScriptRoot -Parent) "DermaScan\app\google-services.json")
}

if (-not (Test-Path $SourcePath)) {
    Write-Host "Khong tim thay file: $SourcePath"
    Write-Host "Dat file google-services.json vao Downloads hoac chay:"
    Write-Host "  .\install-google-services.ps1 -SourcePath 'C:\duong\dan\google-services.json'"
    exit 1
}

Copy-Item -Path $SourcePath -Destination $target -Force
Write-Host "Da copy vao: $target"
Write-Host "Mo Android Studio -> Sync Project -> Run app."
