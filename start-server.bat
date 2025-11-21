@echo off
cd /d "%~dp0"
echo ========================================
echo   Starting Game Server
echo ========================================
echo.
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

echo Node.js found!
echo Starting server on http://localhost:8000
echo Press Ctrl+C to stop the server
echo ========================================
echo.

REM Start the server
node server.js

REM If we get here, server stopped
echo.
echo ========================================
echo   Server stopped
echo ========================================
pause

