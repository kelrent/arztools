@echo off
cd /d "%~dp0"
call stop.bat && call start.bat
if errorlevel 1 (
  pause
  exit /b 1
)
