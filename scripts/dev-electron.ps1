$ErrorActionPreference = "Stop"
$localTemp = Join-Path $env:LOCALAPPDATA "Temp"
$env:TEMP = $localTemp
$env:TMP = $localTemp

Set-Location $PSScriptRoot\..

$bin = Join-Path $PSScriptRoot "..\node_modules\.bin"

Write-Host "Esperando Vite y compilacion Electron..."
& "$bin\wait-on.cmd" "file:dist-electron/main.js" "tcp:127.0.0.1:5173"
if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }

Write-Host "Lanzando Electron..."
& "$bin\electron.cmd" .
