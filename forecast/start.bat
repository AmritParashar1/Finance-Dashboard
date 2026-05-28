@echo off
cd /d "%~dp0"

echo.
echo  GARCH Forecast Service - NSE Intelligence Dashboard
echo.

if not exist "venv" goto :setup
echo  [FORECAST] Virtual environment found.
goto :start

:setup
echo  [FORECAST] Creating virtual environment...
python -m venv venv
if errorlevel 1 goto :err_venv
echo  [FORECAST] Installing dependencies (first run, ~60 seconds)...
venv\Scripts\pip install --quiet --upgrade pip
venv\Scripts\pip install --quiet -r requirements.txt
if errorlevel 1 goto :err_pip
echo  [FORECAST] Dependencies installed.

:start
echo  [FORECAST] Starting on http://localhost:8000
venv\Scripts\uvicorn main:app --host 0.0.0.0 --port 8000 --reload
goto :eof

:err_venv
echo  [ERROR] Could not create virtual environment. Is Python 3.11+ on PATH?
pause
exit /b 1

:err_pip
echo  [ERROR] pip install failed. Check requirements.txt and internet access.
pause
exit /b 1
