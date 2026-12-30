@echo off
setlocal
for /f "tokens=2 delims=:" %%P in ('chcp') do set "GED_CP=%%P"
chcp 65001 >nul
call "%~dp0啟動.bat" --openvpn
set "GED_EXIT=%errorlevel%"
if defined GED_CP chcp %GED_CP% >nul
exit /b %GED_EXIT%
