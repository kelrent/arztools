@echo off
if "%~1"=="" (
  start "" "https://admin.nexytools.tech/api/user/adminlist.php"
  echo Sign in via VK if required. Save the JSON with Ctrl+S.
  echo Drag the saved file onto import-admins.bat to import the list.
  pause
  exit /b 0
)
set "source=%~f1"
cd /d "%~dp0"
if not exist "data" mkdir "data"
runtime\php\php.exe import-admins.php "%source%"
if errorlevel 1 (
  pause
  exit /b 1
)
pause
