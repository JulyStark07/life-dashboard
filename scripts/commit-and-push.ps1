# Auto commit+push for life-dashboard (saldo real)
$ErrorActionPreference = "Stop"
$log = "C:\Users\julia\Projects\life-dashboard\_git_result.txt"
Set-Location "C:\Users\julia\Projects\life-dashboard"
"" | Set-Content $log

function Log($m) { Add-Content $log $m; Write-Host $m }

Log "=== toplevel ==="
try { Log (git rev-parse --show-toplevel 2>&1) } catch { Log $_.Exception.Message }

if (-not (Test-Path ".git")) {
  Log "No .git — initializing repo"
  git init -b master
  if (-not (Test-Path .gitignore)) {
@"
node_modules/
dist/
dist-electron/
data/
*.db
*.log
.env
_git_result.txt
.git-status-out.txt
"@ | Set-Content .gitignore
  }
}

Log "=== status ==="
git status | Out-String | Add-Content $log

Log "=== staging ==="
git add src/utils.ts src/pages/FinancePage.tsx src/pages/HomePage.tsx src/styles.css src/types.ts electron/db.ts electron/main.ts src/api.ts src/App.tsx src/components/ActionButtons.tsx package.json README.md scripts/ 2>&1 | Out-String | Add-Content $log
git add -A -- . ':!node_modules' ':!dist' ':!dist-electron' ':!data' ':!*_git_result.txt' 2>&1 | Out-String | Add-Content $log

Log "=== commit ==="
$msg = @"
feat: calculate real account balances as of today

Future income and expenses no longer affect today's balances until their date arrives.
"@
git commit -m $msg 2>&1 | Out-String | Add-Content $log
Log "=== hash ==="
git rev-parse HEAD 2>&1 | Out-String | Add-Content $log

Log "=== push ==="
$remote = git remote 2>&1
if (-not $remote) {
  Log "No remote configured — attempting gh repo create"
  gh repo create life-dashboard --private --source=. --remote=origin --push 2>&1 | Out-String | Add-Content $log
} else {
  git push -u origin HEAD 2>&1 | Out-String | Add-Content $log
}

Log "=== done ==="
git status | Out-String | Add-Content $log
