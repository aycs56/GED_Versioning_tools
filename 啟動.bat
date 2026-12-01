@echo off
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo 找不到 Node.js，請先安裝 LTS 版本。
  pause
  exit /b 1
)
if not exist node_modules (
  echo 第一次啟動：安裝相依套件…
  call npm.cmd install
)
call npm.cmd start
