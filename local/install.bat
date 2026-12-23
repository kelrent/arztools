@echo off
cd /d "%~dp0"
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0install.ps1"
if errorlevel 1 (
  pause
  exit /b 1
)
