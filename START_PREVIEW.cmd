@echo off
setlocal
cd /d "%~dp0" || exit /b 1
title Silicon Studio - Global Routing 04
where py >nul 2>nul
if errorlevel 1 goto builtin
py -3 -c "from http.server import ThreadingHTTPServer" >nul 2>nul
if errorlevel 1 goto builtin
py -3 -B launch_preview.py
goto done
:builtin
powershell.exe -NoLogo -NoProfile -File "%~dp0tools\routing_preview.ps1" -Site "%~dp0site"
:done
if errorlevel 1 pause
