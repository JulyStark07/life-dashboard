# Instala dependencias usando TEMP en disco C: (evita EPERM en I:\temp)
$ErrorActionPreference = "Stop"

$localTemp = Join-Path $env:LOCALAPPDATA "Temp"
New-Item -ItemType Directory -Force -Path $localTemp | Out-Null

$env:TEMP = $localTemp
$env:TMP = $localTemp
$env:ELECTRON_CACHE = Join-Path $env:LOCALAPPDATA "electron-cache"
New-Item -ItemType Directory -Force -Path $env:ELECTRON_CACHE | Out-Null

Write-Host "TEMP=$env:TEMP"
Write-Host "ELECTRON_CACHE=$env:ELECTRON_CACHE"
Write-Host "Instalando dependencias..."

npm install @args
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Instalacion completada."
