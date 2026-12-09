@echo off
rem Double-click on Windows to preview this branch in DEMO mode (needs Node: https://nodejs.org).
cd /d "%~dp0"
node scripts\preview.mjs --open %*
pause
