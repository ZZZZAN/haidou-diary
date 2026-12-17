@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Install Node.js 24 from https://nodejs.org/ and try again.
  pause
  exit /b 1
)
node "%~dp0source\build-win.mjs"
if errorlevel 1 (
  echo Build failed. Please review the error above.
  pause
  exit /b 1
)
echo Build and offline tests passed.
start "" "%~dp0outputs"
