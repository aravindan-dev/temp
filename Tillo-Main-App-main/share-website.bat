@echo off
cd /d "%~dp0"
set CF=cloudflared
where cloudflared >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles(x86)%\cloudflared\cloudflared.exe" (
    set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
  ) else (
    echo Installing cloudflared...
    winget install -e --id Cloudflare.cloudflared --accept-source-agreements --accept-package-agreements
    set "CF=%ProgramFiles(x86)%\cloudflared\cloudflared.exe"
  )
)
del tunnel.log 2>nul
echo Public URL will appear below and in tunnel.log
"%CF%" tunnel --no-autoupdate --logfile tunnel.log --url http://localhost:5173
pause
