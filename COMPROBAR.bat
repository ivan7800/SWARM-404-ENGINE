@echo off
setlocal
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 check.py %*
) else (
  python check.py %*
)
set "result=%errorlevel%"
pause
exit /b %result%
