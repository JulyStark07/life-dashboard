$ErrorActionPreference = "Stop"

$projectRoot = "C:\Users\julia\Projects\life-dashboard"
$batPath = Join-Path $projectRoot "scripts\start-dashboard.bat"
$desktop = [Environment]::GetFolderPath("Desktop")
$shortcutPath = Join-Path $desktop "Life Dashboard.lnk"

$shell = New-Object -ComObject WScript.Shell
$shortcut = $shell.CreateShortcut($shortcutPath)
$shortcut.TargetPath = $batPath
$shortcut.WorkingDirectory = $projectRoot
$shortcut.WindowStyle = 1
$shortcut.Description = "Abrir Life Dashboard (datos en disco I:)"
$shortcut.Save()

Write-Host "Acceso directo creado: $shortcutPath"
