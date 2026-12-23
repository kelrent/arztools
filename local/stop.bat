@echo off
cd /d "%~dp0"
runtime\node\node.exe launch.mjs stop
if errorlevel 1 (
  pause
  exit /b 1
)
