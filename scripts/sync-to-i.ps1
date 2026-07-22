$ErrorActionPreference = "Stop"

$source = "C:\Users\julia\Projects\life-dashboard"
$dest = "I:\life-dashboard"

if (-not (Test-Path "I:\")) {
  Write-Error "El disco I: no está disponible."
}

New-Item -ItemType Directory -Force -Path $dest | Out-Null

$exclude = @("node_modules", "dist", "dist-electron", ".git")

Get-ChildItem -Path $source -Recurse | ForEach-Object {
  $relative = $_.FullName.Substring($source.Length).TrimStart("\")
  $skip = $false
  foreach ($ex in $exclude) {
    if ($relative -eq $ex -or $relative.StartsWith("$ex\")) {
      $skip = $true
      break
    }
  }
  if ($skip) { return }

  $target = Join-Path $dest $relative
  if ($_.PSIsContainer) {
    New-Item -ItemType Directory -Force -Path $target | Out-Null
  } else {
    $targetDir = Split-Path $target -Parent
    if (-not (Test-Path $targetDir)) {
      New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
    }
    Copy-Item -Path $_.FullName -Destination $target -Force
  }
}

New-Item -ItemType Directory -Force -Path "$dest\data" | Out-Null
Write-Host "Proyecto sincronizado en $dest"
