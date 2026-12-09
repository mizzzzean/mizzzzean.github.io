@echo off
rem Double-click on Windows to preview this branch in DEMO mode. It opens the browser by itself.
rem Works from anywhere: it first goes to its own folder.
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 goto nonode
node scripts\preview.mjs %*
pause
exit /b

:nonode
echo.
echo   这台电脑还没有装 Node.js，所以打不开预览。
echo   请到 https://nodejs.org 下载安装（选 LTS 版），装好后再双击这个文件。
echo.
pause
exit /b 1
