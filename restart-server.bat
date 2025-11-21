@echo off
chcp 65001 >nul 2>&1
title Game Server
echo ========================================
echo   Restarting Server
echo ========================================
echo.

REM Change to script directory
cd /d "%~dp0"
echo Current directory: %CD%
echo.

REM Check if server.js exists
if not exist "server.js" (
    echo ERROR: server.js not found!
    echo Current directory: %CD%
    echo.
    pause
    exit /b 1
)

REM Check if node is installed
where node >nul 2>&1
if errorlevel 1 (
    echo ERROR: Node.js is not installed or not in PATH!
    echo Please install Node.js from https://nodejs.org
    echo.
    pause
    exit /b 1
)

REM Find and kill existing node processes
echo Stopping existing server processes...
tasklist /FI "IMAGENAME eq node.exe" 2>nul | find /I /N "node.exe">nul
if "%ERRORLEVEL%"=="0" (
    echo Found node processes, stopping them...
    taskkill /F /IM node.exe >nul 2>&1
    timeout /t 2 /nobreak >nul
)

echo.
echo Starting server...
echo Press Ctrl+C to stop the server
echo Server will be available at http://localhost:8000
echo ========================================
echo.

REM Start the server - the window will stay open while server is running
node server.js

REM This will only run when server stops
echo.
echo ========================================
echo   Server stopped
echo ========================================
pause

