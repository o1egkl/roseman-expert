@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul || (echo Install Node.js 24 from https://nodejs.org/ & pause & exit /b 1)
where gh >nul 2>nul || (echo Install GitHub CLI from https://cli.github.com/ & pause & exit /b 1)
echo Upload source to private o1egkl/roseman-expert and enable public Pages without personal data.
node scripts/publish.mjs
if errorlevel 1 echo Publication did not complete. See details above.
pause
