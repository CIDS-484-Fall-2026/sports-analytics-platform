@echo off
setlocal
cd /d "%~dp0"

echo ============================================
echo Running Python unit tests
echo ============================================
python -m unittest discover -s . -p "test*.py"
if errorlevel 1 goto :failed

echo.
echo ============================================
echo Running React unit tests
echo ============================================
cd /d "%~dp0frontend"
set CI=true
npm test -- --watchAll=false
if errorlevel 1 goto :failed

echo.
echo ============================================
echo All unit tests passed.
echo ============================================
pause
exit /b 0

:failed
echo.
echo ============================================
echo One or more unit test suites failed.
echo ============================================
pause
exit /b 1
