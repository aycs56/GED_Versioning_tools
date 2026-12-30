@echo off
setlocal
set "GED_CODEPAGE="
for /f "tokens=2 delims=:" %%P in ('chcp') do set "GED_CODEPAGE=%%P"
chcp 65001 >nul
set "GED_START=start"
if "%~1"=="" set "GED_START=start:vpn"
if /i "%~1"=="--openvpn" set "GED_START=start:vpn"
call :launch
set "GED_EXIT=%errorlevel%"
if defined GED_CODEPAGE chcp %GED_CODEPAGE% >nul
exit /b %GED_EXIT%

:launch
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 找不到 Node.js，請先安裝 LTS 版本。
  pause
  exit /b 1
)
if not exist "node_modules\parse5\package.json" (
  echo 安裝相依套件…
  call npm.cmd install
  if errorlevel 1 exit /b 1
)
call npm.cmd run %GED_START%
