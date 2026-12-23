@echo off
cd /d "%~dp0"
runtime\node\node.exe launch.mjs
if errorlevel 1 (
  pause
  exit /b 1
)
