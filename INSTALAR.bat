@echo off
cd /d "%~dp0"
where py >nul 2>&1
if not errorlevel 1 (
  py -3 instalar.py
) else (
  python instalar.py
)
pause
