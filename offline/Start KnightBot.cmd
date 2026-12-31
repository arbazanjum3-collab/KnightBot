@echo off
cd /d "%~dp0"
py -3 --version >nul 2>&1
if not errorlevel 1 (
 py -3 start.py
 exit /b
)
python --version >nul 2>&1
if not errorlevel 1 (
 python start.py
 exit /b
)
start "" "KnightBot-Fixed.html"
