# Simple server runner
$ErrorActionPreference = "Continue"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# Get script directory
$scriptPath = Split-Path -Parent $MyInvocation.MyCommand.Path
Push-Location $scriptPath

Write-Host "Installing dependencies..." -ForegroundColor Cyan
& npm install

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "Starting server..." -ForegroundColor Green
    Write-Host "Server will be available at http://localhost:8000" -ForegroundColor Yellow
    Write-Host ""
    & npm start
} else {
    Write-Host "Failed to install dependencies" -ForegroundColor Red
}

Pop-Location

